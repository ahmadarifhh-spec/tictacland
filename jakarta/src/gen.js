// Membangun geometri satu petak kota (512 m) dari data peta. Murni hitungan: jalan di Web Worker.
import earcut from '../vendor/earcut.js';
import { LAPIS as L, TANAH as G, PI_ as P, PAPAN } from './lapis.js';
import { jamBuka, kenali } from './jam.js';
export const TILE=512, PER=4;
const TAU=Math.PI*2, {sin,cos,hypot,floor,ceil,min,max,abs,round,sqrt,atan2}=Math;

export function rng(s){ s=(s^0x9e3779b9)>>>0; return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296 } }
const hash=(a,b)=>{ let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0; h=Math.imul(h^h>>>13,1274126177); return (h^h>>>16)>>>0 };

export function decode(buf,off){
  const d=new DataView(buf,off), H=[...Array(11)].map((_,i)=>d.getUint32(i*4,true));
  const [nB,nP,nR,nA,nX,lB,lP,lR,lA,lX,lJ]=H; let o=44; const kelIdx=new Uint8Array(buf.slice(off+o,off+o+16)); o+=16;
  const B=new Float32Array(nB*8);
  for(let i=0;i<nB;i++,o+=10){ const a=d.getUint8(o+6)/256*TAU;
    B.set([d.getUint16(o,true)/64,d.getUint16(o+2,true)/64,d.getUint8(o+4)/4,d.getUint8(o+5)/4,a,d.getUint8(o+7),d.getUint8(o+8),d.getUint8(o+9)],i*8); }
  const Po=[]; for(let i=0;i<nP;i++){ const f=d.getUint8(o),t=d.getUint8(o+1),s=d.getUint8(o+2),n=d.getUint8(o+3); o+=4; const p=new Float32Array(n*2);
    for(let k=0;k<n*2;k++,o+=2)p[k]=d.getInt16(o,true)/20; Po.push({f,t,s,p}); }
  const R=[]; for(let i=0;i<nR;i++){ const k=d.getUint8(o),fl=d.getUint8(o+1),w=d.getUint8(o+2)/10,n=d.getUint8(o+3),nm=d.getUint16(o+4,true); o+=6; const p=new Float32Array(n*3);
    for(let q=0;q<n;q++){ p[q*3]=d.getUint16(o,true)/10;p[q*3+2]=d.getUint16(o+2,true)/10;o+=4; if(fl&2){p[q*3+1]=d.getUint8(o)/10;o++} }
    R.push({k,one:!!(fl&1),h:!!(fl&2),moto:!!(fl&4),fly:!!(fl&8),w,nm,p}); }
  const A=[]; for(let i=0;i<nA;i++){ const k=d.getUint8(o),nr=d.getUint8(o+1); o+=2; const c=[],hl=[]; for(let r=0;r<nr;r++){ const n=d.getUint16(o,true);o+=2; if(r)hl.push(c.length/2); for(let q=0;q<n;q++,o+=4)c.push(d.getUint16(o,true)/10,d.getUint16(o+2,true)/10); } A.push({k,c,hl}); }
  const X=new Float32Array(nX*3); for(let i=0;i<nX;i++,o+=5)X.set([d.getUint8(o),d.getUint16(o+1,true)/10,d.getUint16(o+3,true)/10],i*3);
  const [names,kel]=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+o,lJ)));
  const T={B,Po,R,A,X,names,kel,kelIdx}; lebarkan(T); return T;
}

/* Lebar jalan arteri di data peta hanya nilai bawaan (2 lajur). Dilebarkan mendekati keadaan sebenarnya selama tidak menabrak bangunan. */
const PROTOKOL=/Sudirman|Thamrin|Medan Merdeka/, BUSWAY=/Sudirman|Thamrin|Medan Merdeka (Barat|Selatan)|Gajah Mada|Hayam Wuruk|Sisingamangaraja|Gatot Subroto|Rasuna Said|Siswondo Parman|MT Haryono|Jenderal Suprapto|Matraman|Kramat Raya|Salemba|Mampang Prapatan|Buncit|Warung Jati|Kyai Tapa|Daan Mogot|Suryopranoto|Perintis Kemerdekaan|Pramuka|Jalan Pemuda|Jatinegara|Otto Iskandardinata|Yos Sudarso|Ahmad Yani|Gunung Sahari|Panglima Polim|Sultan Agung|Galunggung|Latumeten|Pluit Selatan|Tubagus Angke/;
function lebarkan(T){ let bg=null; for(const r of T.R){ if(r.k>4||r.k<1||r.h||r.fly)continue; const nm=T.names[r.nm]||'',pr=PROTOKOL.test(nm),bw=r.k<=2&&r.one&&BUSWAY.test(nm); const t=pr&&r.one?16.4:bw?13.6:r.k===1?13.2:r.k===2?(r.one?10.2:13):r.k===3?(r.one?7:9.6):r.one?5.4:7; if(r.w<t){ bg=bg||new BGrid(T.B,T.Po); let c=(t-r.w)/2+r.w/2+1.7; const p=r.p,L=c; for(let i=0;i+5<p.length&&c>r.w/2;i+=3){ const l=hypot(p[i+3]-p[i],p[i+5]-p[i+2]),n=max(1,ceil(l/5)); for(let q=0;q<=n;q++)c=min(c,bg.dist(p[i]+(p[i+3]-p[i])*q/n,p[i+2]+(p[i+5]-p[i+2])*q/n,L)) } r.w=max(r.w,floor((c-1.7)*4)/2) } r.bw=bw&&r.w>=9.4 } }

/* ---------- indeks ruang ---------- */
export class Grid{ constructor(cs,x0,z0,n){ this.cs=cs;this.x0=x0;this.z0=z0;this.n=n;this.c=new Array(n*n) }
  add(xa,za,xb,zb,v){ const {cs,x0,z0,n,c}=this; for(let j=max(0,floor((za-z0)/cs));j<=min(n-1,floor((zb-z0)/cs));j++)for(let i=max(0,floor((xa-x0)/cs));i<=min(n-1,floor((xb-x0)/cs));i++)(c[j*n+i]||(c[j*n+i]=[])).push(v) }
  at(x,z){ const i=floor((x-this.x0)/this.cs),j=floor((z-this.z0)/this.cs); return i<0||j<0||i>=this.n||j>=this.n?null:this.c[j*this.n+i] } }
export function segDist(x,z,ax,az,bx,bz){ const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz; let t=l?((x-ax)*dx+(z-az)*dz)/l:0; t=t<0?0:t>1?1:t; return hypot(x-ax-dx*t,z-az-dz*t) }
class RoadGrid{ constructor(){ this.s=[]; this.g=new Grid(16,-64,-64,40) }
  road(r,id,ox,oz){ const p=r.p,hw=r.w/2; for(let i=0;i+5<p.length;i+=3){ const a=[p[i]+ox,p[i+2]+oz,p[i+3]+ox,p[i+5]+oz,hw,r.k,id,(p[i+1]+p[i+4])/2]; const q=this.s.push(a)-1,m=hw+6;
    this.g.add(min(a[0],a[2])-m,min(a[1],a[3])-m,max(a[0],a[2])+m,max(a[1],a[3])+m,q); } }
  // jarak ke tepi jalan terdekat (negatif = di dalam jalan)
  edge(x,z,skip=-1,kmax=8,kmin=0){ const c=this.g.at(x,z); let b=6,k=-1; if(c)for(const q of c){ const s=this.s[q]; if(s[6]===skip||s[5]>kmax&&s[5]!==11||s[5]<kmin||s[7]>.4)continue; const d=segDist(x,z,s[0],s[1],s[2],s[3])-s[4]; if(d<b){b=d;k=s[5]} } this.k=k; return b } }
export class BGrid{ // bangunan: tumbukan
  constructor(B,Po){ this.B=B;this.Po=Po; this.g=new Grid(16,-32,-32,36); for(let i=0;i<B.length/8;i++){ const o=i*8,r=hypot(B[o+2],B[o+3])/2; this.g.add(B[o]-r,B[o+1]-r,B[o]+r,B[o+1]+r,i) }
    Po.forEach((q,i)=>{ let a=1e9,b=1e9,c=-1e9,d=-1e9; for(let k=0;k<q.p.length;k+=2){a=min(a,q.p[k]);c=max(c,q.p[k]);b=min(b,q.p[k+1]);d=max(d,q.p[k+1])} this.g.add(a,b,c,d,-1-i) }) }
  dist(x,z,lim=3){ const c=this.g.at(x,z); let m=lim; if(c)for(const i of c){ let d; if(i>=0){ const B=this.B,o=i*8,cs=cos(B[o+4]),sn=sin(B[o+4]),dx=x-B[o],dz=z-B[o+1],u=abs(dx*cs+dz*sn)-B[o+2]/2,v=abs(-dx*sn+dz*cs)-B[o+3]/2; d=u<0&&v<0?max(u,v):hypot(max(u,0),max(v,0)) } else d=polyDist(this.Po[-1-i].p,x,z); if(d<m)m=d } return m } }
export function polyDist(p,x,z){ let ins=false,m=1e9; for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){ const xi=p[i],zi=p[i+1],xj=p[j],zj=p[j+1]; if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins; m=min(m,segDist(x,z,xi,zi,xj,zj)) } return ins?-m:m }

/* ---------- penampung geometri ---------- */
class GB{ constructor(cap=8192){ this.nv=0;this.ni=0;this.ja=this.jb=0;this.al(cap) }
  al(c){ const o=this; const g=(T,k,a)=>{const n=new T(c*k); if(a)n.set(a); return n}; o.P=g(Float32Array,3,o.P);o.N=g(Int8Array,4,o.N);o.U=g(Float32Array,2,o.U);o.C=g(Uint8Array,4,o.C);o.L=g(Uint8Array,4,o.L);o.I=g(Uint32Array,2,o.I); o.cap=c }
  need(n){ if(this.nv+n>this.cap||(this.ni+n*2)>this.cap*2)this.al(this.cap*2+n) }
  v(x,y,z,nx,ny,nz,u,v,c,l,a){ const i=this.nv++; this.P[i*3]=x;this.P[i*3+1]=y;this.P[i*3+2]=z;const N=this.N,k=i*4;N[k]=nx*127;N[k+1]=ny*127;N[k+2]=nz*127;this.U[i*2]=u;this.U[i*2+1]=v;const C=this.C;C[k]=c>>16&255;C[k+1]=c>>8&255;C[k+2]=c&255;C[k+3]=a;this.L[k]=l;this.L[k+1]=this.ja;this.L[k+2]=this.jb; return i }
  q(){ const n=this.nv,I=this.I,i=this.ni; I[i]=n-4;I[i+1]=n-3;I[i+2]=n-2;I[i+3]=n-4;I[i+4]=n-2;I[i+5]=n-1;this.ni+=6 }
  t(){ const n=this.nv,I=this.I,i=this.ni; I[i]=n-3;I[i+1]=n-2;I[i+2]=n-1;this.ni+=3 }
  // dinding A->B (kiri ke kanan dilihat dari luar)
  wall(ax,az,bx,bz,y0,y1,l,c,a,snap=true,vm=0){ const dx=bx-ax,dz=bz-az,len=hypot(dx,dz); if(len<.05||y1-y0<.02)return; this.need(4); const nx=-dz/len,nz=dx/len,u=snap?max(1,round(len/l.w)):len/l.w,v=vm||(y1-y0)/l.h;
    this.v(ax,y0,az,nx,0,nz,0,0,c,l.i,a);this.v(bx,y0,bz,nx,0,nz,u,0,c,l.i,a);this.v(bx,y1,bz,nx,0,nz,u,v,c,l.i,a);this.v(ax,y1,az,nx,0,nz,0,v,c,l.i,a);this.q() }
  quad(p,l,c,a,uv){ this.need(4); const [a0,a1,a2,b0,b1,b2,c0,c1,c2,d0,d1,d2]=p; let ux=b0-a0,uy=b1-a1,uz=b2-a2,vx=d0-a0,vy=d1-a1,vz=d2-a2; let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; const m=hypot(nx,ny,nz)||1; nx/=m;ny/=m;nz/=m; const lu=uv?uv[0]:hypot(ux,uy,uz)/l.w,lv=uv?uv[1]:hypot(vx,vy,vz)/l.h;
    this.v(a0,a1,a2,nx,ny,nz,0,0,c,l.i,a);this.v(b0,b1,b2,nx,ny,nz,lu,0,c,l.i,a);this.v(c0,c1,c2,nx,ny,nz,lu,lv,c,l.i,a);this.v(d0,d1,d2,nx,ny,nz,0,lv,c,l.i,a);this.q() }
  tri(p,l,c,a){ this.need(4); const [a0,a1,a2,b0,b1,b2,c0,c1,c2]=p; let ux=b0-a0,uy=b1-a1,uz=b2-a2,vx=c0-a0,vy=c1-a1,vz=c2-a2; let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; const m=hypot(nx,ny,nz)||1,w=hypot(ux,uy,uz); this.v(a0,a1,a2,nx/m,ny/m,nz/m,0,0,c,l.i,a);this.v(b0,b1,b2,nx/m,ny/m,nz/m,w/l.w,0,c,l.i,a);this.v(c0,c1,c2,nx/m,ny/m,nz/m,w/2/l.w,(max(a1,b1,c1)-min(a1,b1,c1))/l.h,c,l.i,a);this.t() }
  // kotak terorientasi; o=kerangka {x,z,c,s}, pusat lokal (lx,lz)
  box(o,lx,lz,w,d,y0,y1,side,c,a,top,ct,front){ const X=(u,v)=>o.x+u*o.c-v*o.s,Z=(u,v)=>o.z+u*o.s+v*o.c,x0=lx-w/2,x1=lx+w/2,z0=lz-d/2,z1=lz+d/2; const f=front||side;
    this.wall(X(x0,z1),Z(x0,z1),X(x1,z1),Z(x1,z1),y0,y1,f,c,a);this.wall(X(x1,z1),Z(x1,z1),X(x1,z0),Z(x1,z0),y0,y1,side,c,a);this.wall(X(x1,z0),Z(x1,z0),X(x0,z0),Z(x0,z0),y0,y1,side,c,a);this.wall(X(x0,z0),Z(x0,z0),X(x0,z1),Z(x0,z1),y0,y1,side,c,a);
    if(top)this.quad([X(x0,z1),y1,Z(x0,z1),X(x1,z1),y1,Z(x1,z1),X(x1,z0),y1,Z(x1,z0),X(x0,z0),y1,Z(x0,z0)],top,ct??c,a) }
  out(){ return {P:this.P.slice(0,this.nv*3),N:this.N.slice(0,this.nv*4),U:this.U.slice(0,this.nv*2),C:this.C.slice(0,this.nv*4),L:this.L.slice(0,this.nv*4),I:this.I.slice(0,this.ni)} } }

class FB{ // permukaan tanah datar, digambar berurutan (yang belakangan menimpa)
  constructor(){ this.P=[];this.C=[];this.I=[] }
  v(x,z,l,c,a){ this.P.push(x,0,z); this.C.push(c,a,l,0); return this.P.length/3-1 }
  quad(ax,az,bx,bz,cx,cz,dx,dz,l,c=255,a=255,a2=a){ const i=this.v(ax,az,l,c,a);this.v(bx,bz,l,c,a);this.v(cx,cz,l,c,a2);this.v(dx,dz,l,c,a2); const s=(bx-ax)*(dz-az)-(bz-az)*(dx-ax); if(s<0)this.I.push(i,i+1,i+2,i,i+2,i+3);else this.I.push(i,i+2,i+1,i,i+3,i+2) }
  disc(x,z,r,l,c=255){ const n=r>3?14:8,m=this.v(x,z,l,c,255); for(let i=0;i<n;i++)this.v(x+cos(i/n*TAU)*r,z+sin(i/n*TAU)*r,l,c,255); for(let i=0;i<n;i++)this.I.push(m,m+1+(i+1)%n,m+1+i) }
  poly(c,hl,l,cc=255){ const t=earcut(c,hl.length?hl:null),b=this.P.length/3; for(let i=0;i<c.length;i+=2)this.v(c[i],c[i+1],l,cc,255); for(let i=0;i<t.length;i+=3){ const [A,B,C]=[t[i],t[i+1],t[i+2]]; const s=(c[B*2]-c[A*2])*(c[C*2+1]-c[A*2+1])-(c[B*2+1]-c[A*2+1])*(c[C*2]-c[A*2]); if(s<0)this.I.push(b+A,b+B,b+C);else this.I.push(b+A,b+C,b+B) } }
  ribbon(p,hw,l,c=255,off=0){ const n=p.length/3; let pa=null; for(let i=0;i<n;i++){ const x=p[i*3],z=p[i*3+2]; let dx=0,dz=0; if(i){const u=x-p[i*3-3],w=z-p[i*3-1],m=hypot(u,w)||1;dx+=u/m;dz+=w/m} if(i<n-1){const u=p[i*3+3]-x,w=p[i*3+5]-z,m=hypot(u,w)||1;dx+=u/m;dz+=w/m} let m=hypot(dx,dz)||1;dx/=m;dz/=m; let k=1; if(i&&i<n-1)k=min(1.6,2/max(m,.8)); const q=[x-dz*(off-hw)*k,z+dx*(off-hw)*k,x-dz*(off+hw)*k,z+dx*(off+hw)*k]; if(pa)this.quad(pa[0],pa[1],pa[2],pa[3],q[2],q[3],q[0],q[1],l,c); pa=q } }
  out(){ return {P:new Float32Array(this.P),C:new Uint8Array(this.C),I:new Uint32Array(this.I)} } }

/* ---------- warna ---------- */
const CAT=[0xf1ece0,0xe9dcc0,0xd8e4dc,0xbfd9d6,0xf0d9c4,0xc9dbe8,0xf3e3a8,0xd6c3b0,0xe6b9a0,0xb9d4b0,0xf5f2ec,0xcfcac0,0xe3cfd6,0xa9c6cf,0xead0a0],
 KUSAM=[0xc9c2b4,0xb8b2a6,0xd2c6b0,0xbdc4bc,0xcdbfae], GENT=[0xffffff,0xe8d8d0,0xd8c0b0,0xc9a896,0xf0e0d8], SENG=[0xffffff,0xd8dde0,0xc8b8a8,0x9fb6c4,0xb9a08c,0x8fae9c], DAK=[0xffffff,0xe6e2da,0xd0ccc4],
 MENARA=[0xffffff,0xe8eef4,0xd9e6ea,0xf0e8dc,0xcfd8e2];
const pick=(a,r)=>a[floor(r*a.length)%a.length];
const DIR3=(p,i)=>{ const x=p[i+3]-p[i],z=p[i+5]-p[i+2],l=hypot(x,z)||1; return [x/l,z/l,l] };

export function build(tx,tz,get,q){ // q: kualitas 0..2
  const T=get(tx,tz); if(!T)return null; const {B,Po,R,A,X}=T;
  const seed=hash(tx,tz), rnd=rng(seed), chunks=[new GB,new GB,new GB,new GB], sg=new GB(1024), base=new FB,road=new FB,mark=new FB, lines=[], plates=[], npc=[], PG=[];
  const pagar=(ax,az,bx,bz,h,t=.14)=>{ const l=hypot(bx-ax,bz-az); if(l>.3)PG.push((ax+bx)/2,(az+bz)/2,l,t,atan2(bz-az,bx-ax),h/3,15,0) };
  const props=[...Array(48)].map(()=>[]); const put=(t,x,y,z,r=0,s=1,v=rnd())=>{ props[t].push(x,y,z,r,s,v) };
  const ck=(x,z)=>chunks[(x<256?0:1)+(z<256?0:2)];
  const rg=new RoadGrid; R.forEach((r,i)=>{ if(!(r.k>=9&&r.k!==11))rg.road(r,i,0,0) });
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if(i||j){ const n=get(tx+i,tz+j); if(n)n.R.forEach((r,k)=>{ if(r.k>8&&r.k!==11)return; const p=r.p; for(let q=0;q<p.length;q+=3){const x=p[q]+i*512,z=p[q+2]+j*512; if(x>-24&&x<536&&z>-24&&z<536){rg.road(r,1e5+k,i*512,j*512);break}} }) }
  const bg=new BGrid(B,Po), pintu=[]; 
  const free=(x,z,m=1)=>x>0&&z>0&&x<512&&z<512&&rg.edge(x,z)>m*.6&&bg.dist(x,z)>m&&!water[(z>>2)*128+(x>>2)];

  /* --- tanah, taman, air --- */
  const water=new Uint8Array(128*128); let hasW=false;
  const LAPK={1:G.rumput,2:G.rumput,3:G.rumput,4:G.rumput,5:G.lapangan,6:G.paving,7:G.paving,8:G.tanah,9:G.rumput,10:G.air,11:G.air,12:G.air};
  const ord=k=>k===10||k===11||k===12?2:k===5?1:0;
  for(const a of [...A].sort((a,b)=>ord(a.k)-ord(b.k))){ if(a.c.length<6)continue; base.poly(a.c,a.hl,LAPK[a.k]??G.tanah);
    const n0=a.hl.length?a.hl[0]*2:a.c.length; let ar=0,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9; for(let i=0,j=n0-2;i<n0;j=i,i+=2){ ar+=a.c[j]*a.c[i+1]-a.c[i]*a.c[j+1]; x0=min(x0,a.c[i]);x1=max(x1,a.c[i]);z0=min(z0,a.c[i+1]);z1=max(z1,a.c[i+1]) } ar=abs(ar/2);
    const rings=[a.c.slice(0,n0)]; a.hl.forEach((h,i)=>rings.push(a.c.slice(h*2,(a.hl[i+1]??a.c.length/2)*2)));
    const ins=(x,z)=>polyDist(rings[0],x,z)<0&&!rings.slice(1).some(r=>polyDist(r,x,z)<0);
    if(a.k===10){ hasW=true; for(let j=max(0,floor(z0/4));j<min(128,ceil(z1/4));j++)for(let i=max(0,floor(x0/4));i<min(128,ceil(x1/4));i++){ if(ins(i*4+2,j*4+2))water[j*128+i]=1 }
      // turap beton kali
      if(ar>150)for(const r of rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){ const len=hypot(r[i]-r[j],r[i+1]-r[j+1]); if(len<1||(r[i]<.2&&r[j]<.2)||(r[i]>511.8&&r[j]>511.8)||(r[i+1]<.2&&r[j+1]<.2)||(r[i+1]>511.8&&r[j+1]>511.8))continue; const n=ceil(len/6); for(let k=0;k<n;k++){ const ax=r[j]+(r[i]-r[j])*k/n,az=r[j+1]+(r[i+1]-r[j+1])*k/n,bx=r[j]+(r[i]-r[j])*(k+1)/n,bz=r[j+1]+(r[i+1]-r[j+1])*(k+1)/n; if(rg.edge((ax+bx)/2,(az+bz)/2)<.6)continue; const o={x:(ax+bx)/2,z:(az+bz)/2,c:(bx-ax)/len*n,s:(bz-az)/len*n}; ck(o.x,o.z).box(o,0,0,len/n+.02,.25,0,.75,L.beton,0xd8d4cc,0,L.beton) } } }
    const dens={1:110,9:60,2:420,4:260}[a.k]; if(dens){ const n=min(260,ar/dens*(q?1:.5)); for(let i=0;i<n;i++){ const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0); if(ins(x,z)&&free(x,z,1.6)){ const r=rnd(); put(r<.5?P.pohonA:r<.8?P.pohonB:r<.92?P.semak:P.palem,x,0,z,rnd()*6,.8+rnd()*.5) } } }
    if(a.k===4)for(let i=0;i<min(420,ar/9);i++){ const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0),gx=round(x/1.7)*1.7,gz=round(z/2.8)*2.8; if(ins(gx,gz)&&free(gx,gz,.8))put(P.nisan,gx,0,gz,0,.9+rnd()*.2) }
  }

  /* --- jalan --- */
  const SW={2:2.4,3:2,4:1.5,11:1.2,1:1.8}, order=[8,6,7,5,4,3,11,2,1,0];
  for(const r of R){ const gr=r.k===5||r.k===6||r.k===7; if(r.fly)continue; if(gr)base.ribbon(r.p,r.w/2+.45,G.semen,150); else if(SW[r.k]&&!r.h){ base.ribbon(r.p,r.w/2+SW[r.k]*.8,G.paving,225); } if(r.k===9||(r.k===10&&!r.h))base.ribbon(r.p,2.1,G.balas) }
  const ROADL=r=>r.k<=4||r.k===11?G.aspal:r.k===5?(r.moto||r.w<3.4?G.semen:G.aspalTua):r.k===7?G.semen:r.k===8?G.paving:(hash(r.nm,r.p[0]*10)%3?G.semen:G.paving);
  for(const k of order)for(const r of R)if(r.k===k){ const flat=!r.h; const l=ROADL(r); if(flat){ road.ribbon(r.p,r.w/2,l,k>4?235:255); const p=r.p,n=p.length; road.disc(p[0],p[2],r.w/2,l,k>4?235:255); road.disc(p[n-3],p[n-1],r.w/2,l,k>4?235:255) } }
  const crossPts=[]; for(let i=0;i<X.length;i+=3)if(X[i]===4)crossPts.push([X[i+1],X[i+2]]);
  R.forEach((r,id)=>{ const p=r.p,hw=r.w/2,big=r.k<=4||r.k===11;
    if(r.h)elevated(r,id);
    if(r.k===9||r.k===10)rails(r);
    const lanes=r.one?max(1,floor(r.w/3.1)):max(2,2*round(r.w/6.6)); let acc=0;
    for(let i=0;i+5<p.length;i+=3){ const [dx,dz,len]=DIR3(p,i); if(len<.3)continue; const nx=-dz,nz=dx; // sisi kanan arah jalan
      const flat=max(p[i+1],p[i+4])<.3;
      if(flat&&big&&r.w>5.5){ // marka
        const st=4,n=max(1,round(len/st)),s=len/n; for(let q=0;q<n;q++){ const a=q*s,cx=p[i]+dx*(a+s/2),cz=p[i+2]+dz*(a+s/2); const near=rg.edge(cx,cz,id,5); if(near<.4)continue;
          const M=(o,w,l0,l1,c,al=235)=>{ const x=p[i]+dx*(a+l0)+nx*o,z=p[i+2]+dz*(a+l0)+nz*o,x2=p[i]+dx*(a+l1)+nx*o,z2=p[i+2]+dz*(a+l1)+nz*o; mark.quad(x-nx*w,z-nz*w,x+nx*w,z+nz*w,x2+nx*w,z2+nz*w,x2-nx*w,z2-nz*w,c,255,al) };
          M(-hw+.35,.06,0,s,0);M(hw-.35,.06,0,s,r.k<=2?1:0); const on=((acc+a)/8|0)%2===0; for(let e=1;e<lanes;e++){ const o=-hw+r.w*e/lanes; if(!r.one&&e===lanes/2){M(o-.1,.05,0,s,r.k<4?1:0);if(r.k<4)M(o+.1,.05,0,s,1)}else if(on)M(o,.06,0,s,0) }
          if(/Thamrin|Sudirman/.test(T.names[r.nm])&&r.one&&r.k<=2)M(-hw+1.1,.62,0,s,2,215);
          if(r.bw){ M(hw-1.75,1.62,0,s,4,150); const sx=p[i]+dx*(a+s/2)+nx*(hw-3.55),sz=p[i+2]+dz*(a+s/2)+nz*(hw-3.55); if(rg.edge(cx,cz,id,5)>2.5)ck(min(511,max(0,sx)),min(511,max(0,sz))).box({x:sx,z:sz,c:dx,s:dz},0,0,min(s*.62,2.4),.3,0,.24,L.beton,(q&1)?0xd8b030:0xd6d2c8,0,L.beton) }
        } }
      if(flat&&SW[r.k]){ // trotoar + kanstin
        const st=2,n=max(1,round(len/st)),s=len/n; for(const sd of [-1,1])for(let q=0;q<n;q++){ const m=(q+.5)*s,bx=p[i]+dx*m,bz=p[i+2]+dz*m; if(rg.edge(bx+nx*sd*(hw+.25),bz+nz*sd*(hw+.25),id)<.15)continue;
            let w=SW[r.k],med=false; for(let e=.6;e<=w*2;e+=.45){ const d=rg.edge(bx+nx*sd*(hw+e),bz+nz*sd*(hw+e),id); if(d<=0){ if(rg.k<=4||rg.k===11){w=min(w,e/2+.05);med=true}else w=min(w,e-.3); break } } if(w<.25)continue;
            const e0=hw+.02,e1=hw+w,y=.16,gb=ck(min(511,max(0,bx)),min(511,max(0,bz))),a0=q*s,a1=(q+1)*s+.01,V=(a,o)=>[p[i]+dx*a+nx*sd*o,p[i+2]+dz*a+nz*sd*o]; const [ax,az]=V(a0,e0),[cx,cz]=V(a1,e0),[ex,ez]=V(a1,e1),[fx,fz]=V(a0,e1);
            const kc=(floor((acc+q*s)/2)&1)&&r.k<=3?0x23262a:0xf2f2ee; const I0=.16,V2=(a,o)=>V(a,o),[gx,gz]=V2(a0,e0+I0),[hx,hz]=V2(a1,e0+I0);
            if(sd>0){ gb.wall(cx,cz,ax,az,0,y,L.kanstin,kc,0,true,1); gb.quad([ax,y,az,cx,y,cz,hx,y,hz,gx,y,gz].length?[cx,y,cz,ax,y,az,gx,y,gz,hx,y,hz]:0,L.kanstin,kc,0); gb.quad([hx,y,hz,gx,y,gz,fx,y,fz,ex,y,ez],L.paving,med?0x9fb27c:0xffffff,0) }
            else { gb.wall(ax,az,cx,cz,0,y,L.kanstin,kc,0,true,1); gb.quad([ax,y,az,cx,y,cz,hx,y,hz,gx,y,gz],L.kanstin,kc,0); gb.quad([gx,y,gz,hx,y,hz,ex,y,ez,fx,y,fz],L.paving,med?0x9fb27c:0xffffff,0) }
            const u=acc+q*s, hh=hash(round(bx*3),round(bz*3))%1000/1000, [ox,oz]=V((a0+a1)/2,med?hw+w:hw+min(w-.35,1.5));
            if(floor(u/s)%7===(sd>0?1:4)&&w>.5&&bg.dist(ox,oz)>1.1){ put(r.k<=3?(hh<.62?P.pohonA:hh<.9?P.pohonB:P.palem):hh<.86?P.pohonB:P.palem,ox,y,oz,hh*6,.75+hh*.5) } else if(med&&w>.45&&(q&1))put(P.semak,ox,y,oz,hh*6,.6+hh*.4);
            if(w>.45&&bg.dist(ox,oz)>.5){ const g=hash(round(bx*7),round(bz*5)),v=g%100; if(med?v<55:v<5){ const [fx1,fz1]=V((a0+a1)/2+(g%17/17-.5),med?hw+w*(.5+g%5*.2):hw+w-.12); put(P.paku,fx1,y-.02,fz1,g%63/10,.7+(g>>7)%50/70); if(v%3===0){const [f2,f3]=V((a0+a1)/2+.5,med?hw+w*.6:hw+w-.3);put(P.paku,f2,y-.02,f3,g%31/5,.6+(g>>9)%40/70)} } }
            if(r.k<=4&&floor(u/s)%(r.k<=3?15:12)===8&&(sd>0||!med)){ const [lx,lz]=V((a0+a1)/2,hw+.35); if(bg.dist(lx,lz)>.4)put(P.lampu,lx,y,lz,atan2(-nx*sd,-nz*sd),r.k<=3?1:.8) }
            const muka=!med&&w>1&&bx>1&&bz>1&&bx<511&&bz<511, Q=e=>V((a0+a1)/2,hw+w+e), hadap=atan2(-nx*sd,-nz*sd), luang=(e,m,j=.6)=>{const [x,z]=Q(e);return bg.dist(x,z)>m&&rg.edge(x,z,id)>j};
            if(muka&&r.k<=3&&w>SW[r.k]*.7&&luang(.7,2.4,1)&&luang(2.2,1.2,.6)){ // batas halaman gedung: tanaman pagar, tembok rendah, atau pagar besi, dengan celah gerbang
              const zn=floor(u/46),jn=hash(r.nm*7+zn,sd*31+r.k)%5,cl=(u%46+46)%46; if(cl>5){ const A0=V(a0,hw+w+.5),A1=V(a1,hw+w+.5),o={x:(A0[0]+A1[0])/2,z:(A0[1]+A1[1])/2,c:dx,s:dz},l=s+.02;
                if(jn<3){ gb.box(o,0,0,l,.72,0,.3,L.beton,0xcac6bc,0,L.beton); gb.box(o,0,0,l,.6,.28,.82+hh*.16,L.hijauan,0xffffff,0,L.hijauan); pagar(A0[0],A0[1],A1[0],A1[1],.9,.7) }
                else { const cw=jn===3?0xd6cfc0:0xb8a48c; gb.box(o,0,0,l,.22,0,.6,L.plester,cw,0,L.beton); const c2=[0x5a646c,0x5f8068,0xe4e0d4][zn%3&3]; const f=[A0[0],A0[1],A1[0],A1[1]]; gb.wall(f[0],f[1],f[2],f[3],.6,1.9,L.pagar,c2,0); gb.wall(f[2],f[3],f[0],f[1],.6,1.9,L.pagar,c2,0); if(q%2===0)gb.box({x:A0[0],z:A0[1],c:dx,s:dz},0,0,.32,.32,0,2.05,L.plester,cw,0,L.beton); pagar(A0[0],A0[1],A1[0],A1[1],1.9,.24) } }
              if(cl>9&&cl<38&&hash(zn,r.nm+sd)%3===0&&luang(4.6,2.6,2.6)&&luang(6.4,1,1)){ const n=floor(cl/2.7); if(floor((cl-s)/2.7)<n&&hh<.8){ const [x,z]=Q(4.8); put(P.mobil,x,0,z,hadap+(hh<.4?0:Math.PI),1,hash(round(x*9),round(z*9))%997/997) } } }
            if(muka&&r.k<=3&&hash(r.nm,floor(u/64)+sd*9)%5===0&&(q&1)){ const [x,z]=V((a0+a1)/2,hw+.55); if(bg.dist(x,z)>.6)put(P.umbul,x,y,z,atan2(dx,dz)+(sd>0?0:Math.PI),1,hash(r.nm,floor(u/64))%5/5+.1) }
            if(muka&&r.k<=2&&hash(floor(u/s),r.nm*3+sd)%150===7&&luang(1.6,2.6,1.2)){ const [x,z]=Q(1.7); put(P.baliho,x,0,z,atan2(-dx,-dz)*(sd>0?1:1)+(sd>0?.3:-.3),1) }
            if(muka&&r.k>=2&&r.k<=4&&hh>.915&&hh<.932&&luang(.9,1.7,1)){ const [x,z]=Q(.55); put(P.tenda,x,y*.4,z,hadap,1); const sn=[-nx*sd,-nz*sd]; npc.push(x-sn[0]*.7+dx*.8,0,z-sn[1]*.7+dz*.8,hadap,2,x+dx*-.7+sn[0]*.1,0,z+dz*-.7+sn[1]*.1,hadap+Math.PI,3,x+dx*.1+sn[0]*.1,0,z+dz*.1+sn[1]*.1,hadap+Math.PI,3) }
            if(muka&&r.k>=2&&r.k<=5&&hh>.905&&hh<=.915&&luang(.2,1.05,.6)){ const [x,z]=Q(.1); put(P.kios,x,y*.5,z,hadap,1); npc.push(x+dx*1.25,y*.5,z+dz*1.25,hadap,4) }
            if(!med&&w>1.2&&hh>.955&&r.k<=4){ const [lx,lz]=V((a0+a1)/2,hw+w-.5); if(bg.dist(lx,lz)>.9){ const g=floor(rnd()*3); put(P.gerobakA+g,lx,y,lz,atan2(-nx*sd,-nz*sd),1); const [mx,mz]=V((a0+a1)/2+1.6,hw+w-.4); npc.push(mx,y,mz,atan2(-nx*sd,-nz*sd),6+g*2) } } } }
      acc+=len }
    // tiang listrik dan kabel semrawut
    if((r.k===5||r.k===4||(r.k===6&&r.w>1.8))&&!r.h){ let d=6,prev=null,sd=(hash(r.nm,7)&1)?1:-1,tot=0; for(let i=0;i+5<p.length;i+=3)tot+=DIR3(p,i)[2]; if(tot>16){ let a=0; for(let i=0;i+5<p.length;i+=3){ const [dx,dz,len]=DIR3(p,i); while(d<a+len){ const t=d-a,o=hw+(r.k===4?.5:.18),x=p[i]+dx*t-dz*sd*o,z=p[i+2]+dz*t+dx*sd*o; if(rg.edge(x,z,id)>.1&&x>0&&z>0&&x<512&&z<512){ const hgt=r.k===6?.82:1; put(P.tiang,x,0,z,atan2(dx,dz),hgt); const top=[x,8.1*hgt,z]; if(prev&&hypot(prev[0]-x,prev[2]-z)<48){ const nn=r.k===6?3:5; for(let c=0;c<nn;c++)cable(prev,top,c*.28-.4+(rnd()-.5)*.1,(c-(nn-1)/2)*.22,.5+rnd()*.9) } prev=top } d+=26+rnd()*6 } a+=len } } }
    if(r.k===5&&!r.h&&r.w>2.6){ let a=0; for(let i=0;i+5<p.length;i+=3){ const [dx,dz,len]=DIR3(p,i); if(len>16&&hash(round(p[i]*4),round(p[i+2]*4))%6===0){ const t=len*.5,h=hw+.7,cx=p[i]+dx*t,cz=p[i+2]+dz*t; if(cx>2&&cz>2&&cx<510&&cz<510&&rg.edge(cx-dz*h,cz+dx*h,id)>.3&&rg.edge(cx+dz*h,cz-dx*h,id)>.3){ const gb=ck(cx,cz),q0=[cx-dz*h*.8,cz+dx*h*.8],q1=[cx+dz*h*.8,cz-dx*h*.8]; gb.wall(q0[0],q0[1],q1[0],q1[1],4.1,4.95,L.spanduk,0xffffff,0,true,1);gb.wall(q1[0],q1[1],q0[0],q0[1],4.1,4.95,L.spanduk,0xffffff,0,true,1); for(const y of[4.1,4.95])lines.push(cx-dz*h,y,cz+dx*h,cx+dz*h,y,cz-dx*h); for(const e of[-1,1])gb.box({x:cx-dz*h*e,z:cz+dx*h*e,c:dx,s:dz},0,0,.07,.07,0,5,L.beton,0x8a7a5c,0) } } a+=len } }
    // papan nama jalan + gapura gang
    const nmv=T.names[r.nm]; const [d0x,d0z,l0]=DIR3(p,0);
    for(const end of [0,1]){ const e=end?p.length-3:0,x=p[e],z=p[e+2]; if(x<.2||z<.2||x>511.8||z>511.8||r.h)continue; const [ddx,ddz,ll]=end?DIR3(p,p.length-6).map((v,i)=>i<2?-v:v):[d0x,d0z,l0]; rg.edge(x,z,id,5); const kk=rg.k, ed=rg.edge(x,z,id,5);
      if(ed<0&&kk>=0&&kk<r.k&&r.k<=7){ const off=-ed+1.6+0, px=x+ddx*off,pz=z+ddz*off; if(nmv)plates.push(px-ddz*(hw+.35),pz+ddx*(hw+.35),atan2(ddx,ddz),r.nm);
        if((r.k===6||(r.k===5&&r.w<4.4))&&hash(round(x),round(z))%5<2&&ll>4)put(P.gapura,px,0,pz,atan2(ddx,ddz),r.w/3); else if(r.k===5&&hash(round(z),round(x))%9===0&&ll>6)put(P.portal,px,0,pz,atan2(ddx,ddz),r.w/4) } }
  });
  function cable(a,b,dy,off,sag){ const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1,ox=-dz/l*off,oz=dx/l*off,n=6; let px=a[0]+ox,py=a[1]+dy,pz=a[2]+oz; for(let i=1;i<=n;i++){ const t=i/n,x=a[0]+dx*t+ox,z=a[2]+dz*t+oz,y=a[1]+(b[1]-a[1])*t+dy-sag*4*t*(1-t); lines.push(px,py,pz,x,y,z);px=x;py=y;pz=z } }
  function rails(r){ const p=r.p; for(let i=0;i+5<p.length;i+=3){ const [dx,dz,len]=DIR3(p,i); if(len<.2)continue; const mx=(p[i]+p[i+3])/2,mz=(p[i+2]+p[i+5])/2,o={x:mx,z:mz,c:dx,s:dz},y=(p[i+1]+p[i+4])/2; if(abs(p[i+1]-p[i+4])>1)continue; const gb=ck(mx,mz); for(const s of r.k===10&&r.w>6?[-2.6,-1.5,1.5,2.6]:[-.54,.54])gb.box(o,0,s,len+.05,.07,y+.02,y+.17,L.beton,0x6b5a50,0,L.beton,0xa8a4a0);
      if(r.k===9&&!r.h){ for(const sd of[-1,1])if(rg.edge(mx-dz*sd*3.4,mz+dx*sd*3.4)>.3&&rnd()<.96)for(let a=-len/2;a<len/2-.5;a+=3){ const X=mx+dx*(a+1.5)-dz*sd*3.4,Z=mz+dz*(a+1.5)+dx*sd*3.4; if(rg.edge(X,Z)>.4&&bg.dist(X,Z)>.3)gb.wall(X-dx*1.5*sd,Z-dz*1.5*sd,X+dx*1.5*sd,Z+dz*1.5*sd,0,1.7,L.pagar,0xb8bcc0,0),gb.wall(X+dx*1.5*sd,Z+dz*1.5*sd,X-dx*1.5*sd,Z-dz*1.5*sd,0,1.7,L.pagar,0xb8bcc0,0) } } } }
  function elevated(r,id){ const p=r.p,hw=r.w/2,rail=r.k===9||r.k===10,ped=r.k===8; let acc=(hash(p[0],p[2])%20); let pa=null; const n=p.length/3;
    for(let i=0;i<n;i++){ const x=p[i*3],y=max(p[i*3+1],.03),z=p[i*3+2]; let dx=0,dz=0; if(i){const [u,w]=DIR3(p,i*3-3);dx+=u;dz+=w} if(i<n-1){const [u,w]=DIR3(p,i*3);dx+=u;dz+=w} const m=hypot(dx,dz)||1;dx/=m;dz/=m; const q={x,y,z,lx:x+dz*hw,lz:z-dx*hw,rx:x-dz*hw,rz:z+dx*hw,dx,dz};
      if(pa){ const a=pa,b=q,len=hypot(b.x-a.x,b.z-a.z); if(len>.1){ const gb=ck(min(511,max(0,x)),min(511,max(0,z))),top=rail||ped?L.beton:L.aspal,th=ped?.35:rail?1.4:1.1;
        gb.quad([a.lx,a.y,a.lz,a.rx,a.y,a.rz,b.rx,b.y,b.rz,b.lx,b.y,b.lz],top,ped?0xd0d0cc:0xffffff,0);
        const side=(A,B,ay,by,bh,lo)=>{ const y0=max(0,min(ay,by)-th),deep=max(ay,by)<4.2&&!ped?0:-1; const yb0=deep===0?0:max(0,ay-th),yb1=deep===0?0:max(0,by-th); gb.quad([A[0],yb0,A[1],B[0],yb1,B[1],B[0],by+bh,B[1],A[0],ay+bh,A[1]],L.beton,0xe2ded6,0); };
        const bh=ped?1.1:rail?1.2:.85; side([b.lx,b.lz],[a.lx,a.lz],b.y,a.y,bh); side([a.rx,a.rz],[b.rx,b.rz],a.y,b.y,bh);
        // sisi dalam pagar
        const inn=(A,B,ay,by)=>gb.quad([A[0],ay,A[1],B[0],by,B[1],B[0],by+bh,B[1],A[0],ay+bh,A[1]],L.beton,0xc8c4bc,0); inn([a.lx+a.dz*-.2,a.lz+a.dx*.2],[b.lx+b.dz*-.2,b.lz+b.dx*.2],a.y,b.y); inn([b.rx+b.dz*.2,b.rz-b.dx*.2],[a.rx+a.dz*.2,a.rz-a.dx*.2],b.y,a.y);
        if(min(a.y,b.y)>th+.6)gb.quad([a.rx,a.y-th,a.rz,a.lx,a.y-th,a.lz,b.lx,b.y-th,b.lz,b.rx,b.y-th,b.rz],L.beton,0xb0aca4,0);
        if(!rail&&!ped&&r.w>5){ const ln=max(2,round(r.w/3.4)); for(let e=1;e<ln;e++)if((floor(acc/9)&1)===0){ const o=-hw+r.w*e/ln,W=.07,F=(s,oo)=>[s.x-s.dz*oo,s.y+.025,s.z+s.dx*oo]; gb.quad([...F(a,o-W),...F(a,o+W),...F(b,o+W),...F(b,o-W)],L.putih,0xf0f0ea,0) } }
        if(floor((acc+len)/28)>floor(acc/28)&&y>3.6&&!ped||ped&&floor((acc+len)/14)>floor(acc/14)){ if(rg.edge(x,z,id,5)>(ped?.3:1)){ const o={x,z,c:dz,s:-dx}; gb.box(o,0,0,ped?.4:rail?1.8:min(r.w*.35,3.4),ped?.4:1.7,0,y-th,L.beton,0xcfcac2,0); if(!ped)gb.box(o,0,0,r.w*.86,1.9,y-th-1,y-th+.05,L.beton,0xc6c2ba,0,L.beton) } }
        acc+=len } } pa=q } }

  /* --- bangunan --- */
  const uPrev={}; let salah=0; // satu bangunan bermasalah tidak boleh menggagalkan seluruh petak
  for(let i=0;i<B.length/8;i++){ const o=i*8; try{ bangun(B[o],B[o+1],B[o+2],B[o+3],B[o+4],B[o+5],B[o+6],B[o+7]===16?0:B[o+7],i) }catch(e){ if(!salah++)console.error('bangunan',tx,tz,i,e) } }
  function jamKe(g,k,seed){ const p=PAPAN[k]||PAPAN[18],J=k?jamBuka(kenali(k,(seed>>>0)%p[1]),seed&7):null; g.ja=J?round(J[0]*10):0;g.jb=J?round(J[1]*10):0 }
  function sign(o,lx,lz,w,h,y,code,seed,rot=0,sv=seed){ const r=PAPAN[code]||PAPAN[18],id=r[0]+(seed>>>0)%r[1],cu=id%4,cv=floor(id/4); const X=(u,v)=>o.x+u*o.c-v*o.s,Z=(u,v)=>o.z+u*o.s+v*o.c; let a=[X(lx-w/2,lz),Z(lx-w/2,lz)],b=[X(lx+w/2,lz),Z(lx+w/2,lz)]; if(rot){ a=[X(lx,lz+rot*-w/2),Z(lx,lz+rot*-w/2)];b=[X(lx,lz+rot*w/2),Z(lx,lz+rot*w/2)] }
    const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz),nx=-dz/l,nz=dx/l; jamKe(sg,code,sv); sg.need(4); const u0=(cu+.004)/4,u1=(cu+.996)/4,v1=1-(cv+.02)/32,v0=1-(cv+.98)/32; sg.v(a[0],y,a[1],nx,0,nz,u0,v0,0xffffff,0,255);sg.v(b[0],y,b[1],nx,0,nz,u1,v0,0xffffff,0,255);sg.v(b[0],y+h,b[1],nx,0,nz,u1,v1,0xffffff,0,255);sg.v(a[0],y+h,a[1],nx,0,nz,u0,v1,0xffffff,0,255);sg.q() }
  function roof(gb,o,w,d,y,kind,l,c,over=.35){ const X=(u,v)=>o.x+u*o.c-v*o.s,Z=(u,v)=>o.z+u*o.s+v*o.c,V=(u,yy,v)=>[X(u,v),yy,Z(u,v)],W=w/2+over,D=d/2+over;
    if(kind==='gx'||kind==='gz'){ const gx=kind==='gx',half=gx?D:W,h=half*(l===L.seng||l===L.gudang?.3:.55),yy=y-over*(h/half)*.6; if(gx){ gb.quad([...V(-W,yy,D),...V(W,yy,D),...V(W,yy+h,0),...V(-W,yy+h,0)],l,c,0);gb.quad([...V(W,yy,-D),...V(-W,yy,-D),...V(-W,yy+h,0),...V(W,yy+h,0)],l,c,0); gb.tri([...V(w/2,y,d/2),...V(w/2,y,-d/2),...V(w/2,yy+h-.05,0)],L.plester,0xd8d2c6,0);gb.tri([...V(-w/2,y,-d/2),...V(-w/2,y,d/2),...V(-w/2,yy+h-.05,0)],L.plester,0xd8d2c6,0) }
      else { gb.quad([...V(W,yy,D),...V(W,yy,-D),...V(0,yy+h,-D),...V(0,yy+h,D)],l,c,0);gb.quad([...V(-W,yy,-D),...V(-W,yy,D),...V(0,yy+h,D),...V(0,yy+h,-D)],l,c,0); gb.tri([...V(-w/2,y,d/2),...V(w/2,y,d/2),...V(0,yy+h-.05,d/2)],L.plester,0xd8d2c6,0);gb.tri([...V(w/2,y,-d/2),...V(-w/2,y,-d/2),...V(0,yy+h-.05,-d/2)],L.plester,0xd8d2c6,0) } return h }
    if(kind==='hip'){ const m=min(W,D),h=m*.55,rx=W-m,rz=D-m,yy=y-.15; gb.quad([...V(-W,yy,D),...V(W,yy,D),...V(rx,yy+h,rz),...V(-rx,yy+h,rz)],l,c,0);gb.quad([...V(W,yy,-D),...V(-W,yy,-D),...V(-rx,yy+h,-rz),...V(rx,yy+h,-rz)],l,c,0);gb.quad([...V(W,yy,D),...V(W,yy,-D),...V(rx,yy+h,-rz),...V(rx,yy+h,rz)],l,c,0);gb.quad([...V(-W,yy,-D),...V(-W,yy,D),...V(-rx,yy+h,rz),...V(-rx,yy+h,-rz)],l,c,0); return h }
    if(kind==='shed'){ const h=min(1.4,D*.22); gb.quad([...V(-W,y+.02,D),...V(W,y+.02,D),...V(W,y+h,-D),...V(-W,y+h,-D)],l,c,0); gb.wall(X(w/2,-d/2),Z(w/2,-d/2),X(-w/2,-d/2),Z(-w/2,-d/2),y,y+h*.95,L.plester,0xc8c2b8,0); gb.tri([...V(w/2,y,d/2),...V(w/2,y,-d/2),...V(w/2,y+h*.95,-d/2)],L.plester,0xc8c2b8,0);gb.tri([...V(-w/2,y,-d/2),...V(-w/2,y,d/2),...V(-w/2,y+h*.95,-d/2)],L.plester,0xc8c2b8,0); return h }
    // dak beton dengan tembok pinggir
    gb.quad([...V(-w/2,y,d/2),...V(w/2,y,d/2),...V(w/2,y,-d/2),...V(-w/2,y,-d/2)],l,c,0); return 0 }
  function parapet(gb,o,w,d,y,h,c,l=L.plester){ const X=(u,v)=>o.x+u*o.c-v*o.s,Z=(u,v)=>o.z+u*o.s+v*o.c,W=w/2,D=d/2,t=.14; const S=[[-W,D,W,D],[W,D,W,-D],[W,-D,-W,-D],[-W,-D,-W,D]]; for(const [a,b,e,f] of S){ gb.wall(X(a,b),Z(a,b),X(e,f),Z(e,f),y,y+h,l,c,0); const k=1-t/W,k2=1-t/D; gb.wall(X(e*k,f*k2),Z(e*k,f*k2),X(a*k,b*k2),Z(a*k,b*k2),y,y+h,l,c,0); gb.quad([X(a,b),y+h,Z(a,b),X(e,f),y+h,Z(e,f),X(e*k,f*k2),y+h,Z(e*k,f*k2),X(a*k,b*k2),y+h,Z(a*k,b*k2)],l,c,0) } }
  function skirt(o,w,d){ const X=(u,v)=>o.x+u*o.c-v*o.s,Z=(u,v)=>o.z+u*o.s+v*o.c,e=.95,W=w/2,D=d/2,S=[[-W,D,W,D],[W,D,W,-D],[W,-D,-W,-D],[-W,-D,-W,D]]; for(const [a,b,c,f] of S){ const ux=a+(a>0?e:-e),uz=b+(b>0?e:-e),vx=c+(c>0?e:-e),vz=f+(f>0?e:-e); mark.quad(X(a,b),Z(a,b),X(c,f),Z(c,f),X(vx,vz),Z(vx,vz),X(ux,uz),Z(ux,uz),3,0,120,0) } }
  // detail muka: meteran listrik dan pipa, teralis jendela lantai atas rumah kampung
  function meter(o,u,v,a,e){ if(e()<.75)put(P.meter,o.x+u*o.c-(v+.02)*o.s,0,o.z+u*o.s+(v+.02)*o.c,-a,1) }
  function tral(o,w,d,a,y,e){ if(e()<.25)return; const un=max(1,round(w/6.4)),uw=w/un,rp=max(1,round(uw/6)),tw=uw/rp; for(let i=0;i<un*rp;i++)for(const [c,s] of[[-1.48,1],[1.45,1]])if(e()<.85){ const u=-w/2+tw*(i+.5)+c*tw/6,v=d/2+.03; put(P.teralisP,o.x+u*o.c-v*o.s,y+1.68,o.z+u*o.s+v*o.c,-a,min(1.15,max(.6,tw/6))) } }
  // pintu yang bisa dimasuki: x, z, arah hadap, jenis papan, nomor papan, lebar
  function pt(x,z,r,k,seed,w){ if(x<0||z<0||x>=512||z>=512)return; const nx=sin(r),nz=cos(r); if(bg.dist(x+nx*1.15,z+nz*1.15)<.5&&bg.dist(x+nx*1.6,z+nz*1.6)<.6)return; if(k===16)k=18; const q={20:19,21:17,22:15,25:14,26:10}[k]||k,p=PAPAN[q]||PAPAN[18],ix=k===23||k===24?0:(seed>>>0)%p[1]; pintu.push(x,z,r,k,k===26&&ix===2?3:ix,w,seed&7) }
  function bangun(x,z,w,d,a,f,t,shop,id){
    const h0=hash(x*64,z*64),r=rng(h0),o={x,z,c:cos(a),s:sin(a)},gb=ck(x,z),al=1+h0%254, fx=-o.s,fz=o.c; const X=(u,v)=>x+u*o.c-v*o.s,Z=(u,v)=>z+u*o.s+v*o.c;
    const fe=rg.edge(X(0,d/2+.5),Z(0,d/2+.5)), kj=rg.k, gap=fe+.5, muka=gap<5.5; // jarak muka bangunan ke jalan
    if(w*d>30&&q)skirt(o,w,d);
    if(q&&f<9){ // hijau liar di kaki tembok, sulur dari tepi atap
      const e=rng(h0^0x3c5a), S0=[[X(0,d/2+.24),Z(0,d/2+.24),o.c,o.s,w,1],[X(0,-d/2-.24),Z(0,-d/2-.24),o.c,o.s,w,0],[X(w/2+.24,0),Z(w/2+.24,0),-o.s,o.c,d,0],[X(-w/2-.24,0),Z(-w/2-.24,0),-o.s,o.c,d,0]];
      for(const [cx,cz,ux,uz,len,dp] of S0){ if(e()<(dp?.86:.8))continue; const n=min(3,1+floor(e()*len*.25)),m=(e()-.5)*len*.6; for(let i=0;i<n;i++){ const u=dp?(e()<.5?-1:1)*(len*(.3+e()*.18)):max(-len*.48,min(len*.48,m+(e()-.5)*2.4)),px=cx+ux*u,pz=cz+uz*u; if(px<0||pz<0||px>512||pz>512||bg.dist(px,pz)<.1||rg.edge(px,pz)<.22)continue; put(P.paku,px,.0,pz,e()*6,.75+e()*.95) } }
      if(f<5&&t<3&&e()<.14){ const yt=(t===0||t===14?3:3.4)*min(max(f,1),3)-.02,n=1+floor(e()*3),s=e()<.5?1:-1; for(let i=0;i<n;i++){ const u=s*w*(.2+e()*.28); if(rg.edge(X(u,d/2+.35),Z(u,d/2+.35))>-.2)put(P.rambat,X(u,d/2+.36),yt,Z(u,d/2+.36),e()*6,.7+e()*.6) } } }
    const S4=(y0,y1,front,side,c,back)=>{ if(front)gb.wall(X(-w/2,d/2),Z(-w/2,d/2),X(w/2,d/2),Z(w/2,d/2),y0,y1,front,c,al,true,1);gb.wall(X(w/2,d/2),Z(w/2,d/2),X(w/2,-d/2),Z(w/2,-d/2),y0,y1,side,c,al);gb.wall(X(w/2,-d/2),Z(w/2,-d/2),X(-w/2,-d/2),Z(-w/2,-d/2),y0,y1,back||side,c,al);gb.wall(X(-w/2,-d/2),Z(-w/2,-d/2),X(-w/2,d/2),Z(-w/2,d/2),y0,y1,side,c,al) };
    const kanopi=(y,dep,l,c,ww=w)=>{ const D=d/2; gb.quad([X(-ww/2,D+dep),y-.28,Z(-ww/2,D+dep),X(ww/2,D+dep),y-.28,Z(ww/2,D+dep),X(ww/2,D),y+.12,Z(ww/2,D),X(-ww/2,D),y+.12,Z(-ww/2,D)],l,c,0); gb.quad([X(ww/2,D+dep),y-.3,Z(ww/2,D+dep),X(-ww/2,D+dep),y-.3,Z(-ww/2,D+dep),X(-ww/2,D),y+.1,Z(-ww/2,D),X(ww/2,D),y+.1,Z(ww/2,D)],l,0x8a8680,0) };
    if((t===0||t===1)&&muka&&kj>=0&&kj<=4&&w>3.4&&d>3&&h0%100<(kj<=3?72:46)){ t=2; f=max(2,min(4,f+(h0>>9)%2)) }
    const isW=t===14||((t===0||t===1)&&muka&&w>2.4&&(shop===3||(!shop&&h0%100<(t===0?8:3))));
    if(isW){ // warung kelontong
      const fh=2.8,c=pick(CAT,r()); gb.need(4); jamKe(gb,3,h0>>5); gb.wall(X(-w/2,d/2),Z(-w/2,d/2),X(w/2,d/2),Z(w/2,d/2),0,fh,L.warung,c,al,true,1); gb.ja=gb.jb=0; S4(0,fh,null,L.plester,c); for(let k=1;k<min(f,3);k++)S4(fh*k,fh*(k+1),L.kampungAtas,L.plester,c); const H=fh*max(1,min(f,3)); r()<.6?roof(gb,o,w,d,H,'shed',L.seng,pick(SENG,r())):roof(gb,o,w,d,H,'gx',L.genteng,pick(GENT,r()));
      kanopi(2.75,min(1.5,max(.7,gap*.8)),L.seng,pick([0x3f79b5,0xb8452f,0xffffff,0x3f8f63,0xd8a23a],r())); sign(o,0,d/2+.1,min(w*.92,4),min(.62,w*.16),2.8,3,h0>>5); if(muka)pt(X(0,d/2),Z(0,d/2),-a,3,h0>>5,min(w,3.4)); if(q&&muka){const e=rng(h0^0x71);put(P.renceng,X(-w*.2,d/2+.22),2.42,Z(-w*.2,d/2+.22),-a,min(1,w/4));if(gap>1)put(P.dagangan,X(w*.32,d/2+.42),0,Z(w*.32,d/2+.42),-a,.9);meter(o,-w/2+.2,d/2,a,e);for(let j=1;j<min(f,3);j++)tral(o,w,d,a,fh*j,e)}
      if(muka){ const fz2=d/2+.5; if(gap>.9)put(P.galon,X(-w*.32,fz2),0,Z(-w*.32,fz2),-a,1); if(gap>1.3)put(P.kursi,X(w*.3,fz2+.35),0,Z(w*.3,fz2+.35),-a+r(),1); npc.push(X(w*.12,d/2+.55),0,Z(w*.12,d/2+.55),atan2(fx,fz)+r()-.5,14+(r()<.5?1:0)) } return }
    if(t===0){ // rumah kampung padat
      const fh=3,n=min(f,3),c=r()<.72?pick(CAT,r()):pick(KUSAM,r()),fr=r()<.5?L.kampungA:L.kampungB,sd=r()<.2?L.bata:r()<.74?L.sampingK:L.plester,cs=sd===L.bata?0xffffff:r()<.5?c:pick(KUSAM,r());
      const un=max(1,round(w/6.4)),FR=[L.kampungA,L.kampungB,L.kampungC,L.kampungD],uw=w/un; for(let k=0;k<un;k++){ const c1=un>1&&k?pick(r()<.72?CAT:KUSAM,r()):c,f1=FR[(h0>>4)+k*3+floor(r()*4)&3],u0=-w/2+uw*k,u1=u0+uw; for(let j=0;j<n;j++)gb.wall(X(u0,d/2),Z(u0,d/2),X(u1,d/2),Z(u1,d/2),fh*j,fh*(j+1),j?L.kampungAtas:f1,f1===L.kampungD&&!j?0xffffff:c1,al+k,true,1) } const H=fh*n;
      gb.wall(X(w/2,d/2),Z(w/2,d/2),X(w/2,-d/2),Z(w/2,-d/2),0,H,sd,cs,al,false);gb.wall(X(w/2,-d/2),Z(w/2,-d/2),X(-w/2,-d/2),Z(-w/2,-d/2),0,H,sd,cs,al,false);gb.wall(X(-w/2,-d/2),Z(-w/2,-d/2),X(-w/2,d/2),Z(-w/2,d/2),0,H,sd,cs,al,false);
      const rr=r(); if(rr<.4)roof(gb,o,w,d,H,w>d?'gx':'gz',L.genteng,pick(GENT,r())); else if(rr<.72)roof(gb,o,w,d,H,'shed',r()<.6?L.seng:L.asbes,pick(SENG,r())); else { roof(gb,o,w,d,H,'dak',L.dak,pick(DAK,r())); parapet(gb,o,w,d,H,.55+r()*.4,c); if(w*d>26){ if(r()<.55)put(P.toren,X(-w*.25,-d*.22),H,Z(-w*.25,-d*.22),r()*6,1); if(r()<.5&&w>3.5)put(P.jemuran,X(w*.1,d*.12),H,Z(w*.1,d*.12),-a,1) } }
      if(muka){ if(r()<.55)kanopi(2.75,min(1.1,max(.4,gap*.6)),r()<.6?L.seng:L.asbes,pick(SENG,r()),w*(.5+r()*.5)); const g=gap; if(g>.55){ const k=1+floor(r()*3); for(let e=0;e<k;e++){ const u=(r()-.5)*w*.9; put(P.pot,X(u,d/2+.28),0,Z(u,d/2+.28),r()*6,.7+r()*.6) } } if(g>1&&r()<.34){ const u=(r()-.5)*w*.5; put(P.motor,X(u,d/2+.6),0,Z(u,d/2+.6),-a+(g>2?(r()-.5)*.6:Math.PI/2),1) } if(g>1.2&&r()<.12)put(P.jemuran,X(0,d/2+.7),0,Z(0,d/2+.7),-a,.9); if(r()<.05)put(P.sampah,X(w*.4,d/2+.4),0,Z(w*.4,d/2+.4),r()*6,1); if(r()<.05)npc.push(X(0,d/2+.6),0,Z(0,d/2+.6),atan2(fx,fz),r()<.5?1:0) } if(q){const e=rng(h0^0x72);meter(o,-w/2+.22,d/2,a,e);for(let j=1;j<n;j++)tral(o,w,d,a,fh*j,e);if(muka&&gap>.3&&n>1&&e()<.3)put(P.balkon,X(0,d/2),fh,Z(0,d/2),-a,min(1,w/4.6))}
      if(shop&&muka&&shop!==8&&shop!==14){sign(o,0,d/2+.09,min(w*.9,3.6),min(.55,w*.15),2.35,shop,h0>>5);pt(X(0,d/2),Z(0,d/2),-a,shop,h0>>5,min(w,3))} return }
    if(t===1){ const fh=3.4,n=min(max(f,1),3),c=pick(CAT,r()); for(let k=0;k<n;k++)S4(fh*k,fh*(k+1),k?L.rumahAtas:L.rumah,k?L.rumahAtas:L.plester,c,L.plester); const H=fh*n; r()<.72?roof(gb,o,w,d,H,'hip',L.genteng,pick(GENT,r()),.7):(roof(gb,o,w,d,H,'dak',L.dak,0xffffff),parapet(gb,o,w,d,H,.8,c)); if(r()<.3)put(P.toren,X(-w*.3,-d*.3),H*.9,Z(-w*.3,-d*.3),0,1.1);
      if(gap>2.6&&gap<9){ const g=min(gap-.4,5),yy=1.7,c2=pick([0x2b2f33,0x6b4a2c,0xe8e4da],r()),D=d/2+g; const F=(u0,v0,u1,v1)=>{ const A=[X(u0,v0),Z(u0,v0)],B=[X(u1,v1),Z(u1,v1)]; gb.wall(A[0],A[1],B[0],B[1],0,yy,L.pagar,c2,0);gb.wall(B[0],B[1],A[0],A[1],0,yy,L.pagar,c2,0) }; if(rg.edge(X(-w/2,D),Z(-w/2,D))>.2&&rg.edge(X(w/2,D),Z(w/2,D))>.2){ F(-w/2,D,w/2,D);F(w/2,D,w/2,d/2);F(-w/2,d/2,-w/2,D); pagar(X(-w/2,D),Z(-w/2,D),X(w/2,D),Z(w/2,D),yy);pagar(X(w/2,D),Z(w/2,D),X(w/2,d/2),Z(w/2,d/2),yy);pagar(X(-w/2,d/2),Z(-w/2,d/2),X(-w/2,D),Z(-w/2,D),yy); if(g>4&&r()<.5)put(P.mobil,X(w*.2,d/2+g/2),0,Z(w*.2,d/2+g/2),-a+Math.PI/2*(r()<.5?0:2)+Math.PI/2,1); else if(r()<.6)put(r()<.5?P.palem:P.pohonB,X(-w*.3,d/2+g*.5),0,Z(-w*.3,d/2+g*.5),r()*6,.6) } }
      if(shop&&muka&&shop!==8){sign(o,0,d/2+.1,min(w*.6,4.5),.7,2.7,shop,h0>>5);if(gap<=2.6)pt(X(0,d/2),Z(0,d/2),-a,shop,h0>>5,min(w,3))} return }
    if(t===2){ const g=3.8,fh=3.4,n=max(2,min(f,6)),c=pick(CAT,r()),H=g+fh*(n-1),bays=max(1,round(w/4.8)),bw=w/bays,ATAS=[L.rukoA,L.rukoB,L.rukoD,L.rukoE],satu=bays>1&&r()<.4,UP=[],up0=pick(ATAS,r()),kc=r()<.14&&w>7,lo=0;
      const dagang=shop&&![8,14,15,16,17].includes(shop)?shop:0, KODE=[1,1,3,4,11,13,6,5,18,2,12,7,9,1,3], KB=[]; for(let k=0;k<bays;k++)KB.push(k===0&&dagang?dagang:KODE[(h0>>3)+k*4+(h0>>(k%9+7))&15]??11);
      const MUKA={1:L.tokoMakan,2:L.kafe,3:L.rukoBuka,4:L.tokoBaju,5:L.tokoSalon,6:L.tokoBengkel,7:L.tokoKaca,9:L.tokoKaca,10:L.tokoKaca,11:L.tokoHP,12:L.tokoMakan,13:L.tokoBengkel,18:L.tokoKaca};
      for(let k=0;k<bays;k++){ const u0=-w/2+bw*k,u1=u0+bw,tt=r(),c1=satu||!k?c:pick(CAT,r()),up=kc?L.rukoC:satu?up0:pick(ATAS,r()); KB[k]=tt<.2&&!(k===0&&dagang)?-KB[k]:KB[k]; const bwh=KB[k]<0?(r()<.6?L.rukoTutup:L.rukoTutup2):MUKA[KB[k]]||L.rukoBuka; if(KB[k]>0)jamKe(gb,KB[k],(h0>>4)+k*7); gb.wall(X(u0,d/2),Z(u0,d/2),X(u1,d/2),Z(u1,d/2),0,g,bwh,c1,al+k,true,1); gb.ja=gb.jb=0; gb.wall(X(u0,d/2),Z(u0,d/2),X(u1,d/2),Z(u1,d/2),g,H,up,kc?0xffffff:c1,al+k*3,true,up===L.rukoC?(n-1)/2:n-1); UP.push(up); if(k)gb.box(o,u0,d/2+.05,.16,.1,0,H,L.beton,0xd8d2c4,0) }
      gb.wall(X(w/2,d/2),Z(w/2,d/2),X(w/2,-d/2),Z(w/2,-d/2),0,H,L.plester,c,al,false);gb.wall(X(w/2,-d/2),Z(w/2,-d/2),X(-w/2,-d/2),Z(-w/2,-d/2),0,H,L.kampungAtas,c,al);gb.wall(X(-w/2,-d/2),Z(-w/2,-d/2),X(-w/2,d/2),Z(-w/2,d/2),0,H,L.plester,c,al,false);
      if(r()<.3)roof(gb,o,w,d,H,'gx',L.genteng,pick(GENT,r()),.15); else { roof(gb,o,w,d,H,'dak',L.dak,pick(DAK,r())); parapet(gb,o,w,d,H,.9,c); if(r()<.7)put(P.toren,X(-w*.25,-d*.25),H,Z(-w*.25,-d*.25),0,1.15); if(r()<.4)put(P.ac,X(w*.2,-d*.1),H,Z(w*.2,-d*.1),-a,1) }
      const BK=k=>q&&n>1&&gap>1.4&&(UP[k]===L.rukoD||UP[k]===L.rukoE)&&(h0>>(k%11+4))%5<4;
      for(let k=0;k<bays;k++){ const u=-w/2+bw*(k+.5),cd=abs(KB[k]); if(KB[k]>0)pt(X(u,d/2),Z(u,d/2),-a,cd,(h0>>4)+k*7,min(bw*.8,3.6)); if(KB[k]>0||r()<.5){ const m=BK(k)?.92*min(1.25,bw/round(max(1,bw/4.5))/4.5):0; sign(o,u,d/2+.16+m,bw*.94,min(1.05,bw*.2),g-.32,cd,(h0>>4)+k*7); gb.box(o,u,d/2+.07+m,bw*.95,.14,g-.36,g-.28+min(1.05,bw*.2),L.putih,0x50545a,0,L.putih) }
        if(r()<.5&&cd!==2)kan(u,bw); if(r()<.26){ const vh=2.4; sign(o,u+bw*.46,d/2+.75,1.3,.5,g+1.2+r(),cd,(h0>>6)+k,1,(h0>>4)+k*7); sign(o,u+bw*.46-.03,d/2+.75,1.3,.5,g+1.2,cd,(h0>>6)+k,-1,(h0>>4)+k*7) } if(r()<.5)put(P.ac,X(u,d/2+.18),g+fh*.35,Z(u,d/2+.18),-a,.8) }
      if(q){ const e=rng(h0^0x73); for(let k=0;k<bays;k++){ const u=-w/2+bw*(k+.5),up=UP[k],rp=max(1,round(bw/4.5)),tw=bw/rp,s=min(1.25,tw/4.5),A=(p,x,y,v,k=1)=>put(p,X(x,d/2+v),y,Z(x,d/2+v),-a,k); if(e()<.85)A(P.kabelD,u,g+.98,.09,bw/4.5); if(e()<.7)meter(o,u-bw/2+.24,d/2,a,e); for(let j=1;j<min(n,4);j++)for(let i=0;i<rp;i++){ const uu=u-bw/2+tw*(i+.5),y=g+fh*(j-1); if(up===L.rukoA){ if(e()<.8)for(const w0 of[-1.06,1.06])A(P.teralisT,uu+w0*tw/4.5,y+1.87,.03,min(1.12,s)); if(e()<.5)A(P.ac,uu,y+.42,.2,.72) } else if(up===L.rukoD||up===L.rukoE){ if(j===1?BK(k):e()<.82&&gap>1)A(P.balkon,uu,y,0,s); if(e()<.45)A(P.ac,uu+tw*.42,y+2.2,.2,.72) } else if(up===L.rukoB){ if(j>1&&e()<.4&&gap>1)A(P.balkon,uu,y,0,s); else if(e()<.6)A(P.ac,uu+tw*.3,y+.3,.2,.72) } }
        const cd=KB[k]; if(cd>0&&gap>.75){ gb.box(o,u,d/2+.28,bw*.86,.56,0,.13,L.beton,0xc9c4b8,0,L.beton); const x=u+(e()<.5?-1:1)*bw*.36; if(cd===3||cd===18||cd===7||cd===13){ if(gap>1.2)A(P.dagangan,x,.13,.4,.95); if(cd===3)A(P.renceng,u,2.55,.2,.9) } else if(gap>1.5)A(P.papanB,x,0,.95) } } }
      function kan(u,bw){ const D=d/2,y=g-.45,dep=min(1.5,max(.6,gap*.7)),c3=pick([0x2f5f9e,0xa8382c,0x2f7a4f,0xd9a432,0x5a5f66],r()); gb.quad([X(u-bw*.47,D+dep),y-.45,Z(u-bw*.47,D+dep),X(u+bw*.47,D+dep),y-.45,Z(u+bw*.47,D+dep),X(u+bw*.47,D),y,Z(u+bw*.47,D),X(u-bw*.47,D),y,Z(u-bw*.47,D)],L.seng,c3,0);gb.quad([X(u+bw*.47,D+dep),y-.47,Z(u+bw*.47,D+dep),X(u-bw*.47,D+dep),y-.47,Z(u-bw*.47,D+dep),X(u-bw*.47,D),y-.02,Z(u-bw*.47,D),X(u+bw*.47,D),y-.02,Z(u+bw*.47,D)],L.seng,c3,0) }
      if(gap>2&&muka){ const m=floor(w/1.1*r()); for(let e=0;e<m;e++){ const u=-w/2+.6+e*.95; put(P.motor,X(u,d/2+1.3),.0,Z(u,d/2+1.3),-a+.25,1) } } return }
    if(t===9||t===10&&f<4){ const g=max(4.5,min(9,f*4.2)),wh=t===9?pick([0xffffff,0xf4f6ee,0xe6f2e6,0xf6efd8],r()):0xf6f2ea; S4(0,g,L.masjid,L.masjid,wh); pt(X(0,d/2),Z(0,d/2),-a,t===9?23:24,h0>>5,min(w*.6,4)); roof(gb,o,w,d,g,'dak',L.dak,0xffffff); parapet(gb,o,w,d,g,.7,wh); const R=min(w,d)*.32;
      if(t===9){ kubah(gb,X(0,0),g+.5,Z(0,0),R,pick([0x2f8f5b,0xc9a13a,0xd8dde0,0x2b7f8f],r())); if(w*d>70){ const mx=X(w*.42,d*.42),mz=Z(w*.42,d*.42),mh=g+7+min(16,sqrt(w*d)*.6); gb.box({x:mx,z:mz,c:o.c,s:o.s},0,0,1.5,1.5,0,mh,L.plester,wh,0,L.dak); gb.box({x:mx,z:mz,c:o.c,s:o.s},0,0,2.1,2.1,mh*.8,mh*.8+.5,L.plester,wh,0,L.dak); kubah(gb,mx,mh,mz,.9,0x2f8f5b) } }
      else { roof(gb,o,w*.96,d*.96,g+.1,'gz',L.genteng,0xc9a896,.3); gb.box(o,0,d*.36,.35,.3,g+3,g+min(9,3+w*.4),L.putih,0xf0f0f0,0,L.putih); gb.box(o,0,d*.36,1.6,.3,g+min(9,3+w*.4)-1.4,g+min(9,3+w*.4)-1.05,L.putih,0xf0f0f0,0,L.putih) } return }
    if(t===6){ const H=min(12,max(5.5,f*4)); S4(0,H,L.gudang,L.gudang,pick([0xffffff,0xcfe0ea,0xe6dcc6,0xbfd2c4],r())); roof(gb,o,w,d,H,w>d?'gx':'gz',L.seng,pick(SENG,r()),.4); if(muka&&w>9)sign(o,0,d/2+.12,min(w*.5,9),min(1.6,w*.08),H-2.4,18,2);if(muka&&w>9)pt(X(0,d/2),Z(0,d/2),-a,18,2,4); return }
    if(t===13){ const H=min(6,4*f); for(const u of [-.42,0,.42])for(const v of [-.4,.4])gb.box(o,u*w,v*d,.35,.35,0,H,L.beton,0xe4e0d8,0); roof(gb,o,w,d,H,w>d?'gx':'gz',L.seng,0xc8d4dc,.5); const X0=o; gb.box(X0,0,0,w,d,H-.12,H,L.beton,0xb8b4ac,0,L.beton); return }
    if(t===8||t===11&&f<5){ const fh=3.6,n=min(f,6),c=t===8?pick([0xffffff,0xf4ead0,0xdfeee4],r()):0xf2f6f6; for(let k=0;k<n;k++)S4(fh*k,fh*(k+1),L.sekolah,L.sekolah,c); const H=fh*n; n<4?roof(gb,o,w,d,H,'hip',L.genteng,pick(GENT,r()),.8):(roof(gb,o,w,d,H,'dak',L.dak,0xffffff),parapet(gb,o,w,d,H,.8,c)); if(muka)sign(o,0,d/2+.12,min(w*.5,6),.9,3.1,t===8?14:17,h0>>5); pt(X(0,d/2),Z(0,d/2),-a,t===8?25:21,h0>>5,3); return }
    menara(gb,o,w,d,f,t,shop,h0,r,al,muka) }
  function kubah(gb,x,y,z,R,c){ const n=14,m=6; for(let j=0;j<m;j++)for(let i=0;i<n;i++){ const f=(a,b)=>{ const p=b/m*Math.PI/2,k=cos(p)*(1+.12*sin(p*2)); return [x+cos(a/n*TAU)*R*k,y+sin(p)*R*1.15+(b===m?R*.12:0),z-sin(a/n*TAU)*R*k] }; gb.quad([...f(i,j),...f(i+1,j),...f(i+1,j+1),...f(i,j+1)],L.putih,c,0) } gb.box({x,z,c:1,s:0},0,0,.08,.08,y+R*1.2,y+R*1.55,L.putih,0xd8b84a,0) }
  function menara(gb,o,w,d,f,t,shop,h0,r,al,muka){ // gedung bertingkat
    const lob=5,fh=t===5?3.2:3.8,H=lob+fh*(f-1),S=t===3?pick([L.kacaBiru,L.kacaHijau,L.kacaBiru,L.acp,L.sirip],r()):t===5?(r()<.5?L.apartemen:L.balkon):t===12||t===11?L.hotel:t===7?L.mal:pick([L.pita,L.grid,L.sirip,L.acp,L.kacaBiru,L.sirip],r()),c=S===L.sirip||S===L.acp||S===L.balkon||S===L.apartemen||S===L.pita||S===L.grid||S===L.hotel?pick([0xffffff,0xf0e2c8,0xe0e4e8,0xead2b4,0xd8dcd8],r()):t===7?pick([0xffffff,0xf0e0c8,0xd8e8ea],r()):pick(MENARA,r());
    const B=(lx,lz,ww,dd,y0,y1,l,cc)=>gb.box(o,lx,lz,ww,dd,y0,y1,l,cc,al,L.dak,0xffffff);
    if(t!==5)pt(o.x-(d/2)*o.s,o.z+(d/2)*o.c,atan2(-o.s,o.c),t===12?22:t===11?21:t===7?20:shop&&shop!==8&&(muka||t===3)?shop:26,h0>>5,4.4);
    B(0,0,w,d,0,lob,L.lobi,0xffffff); gb.box(o,0,0,w+.5,d+.5,lob-.35,lob+.1,L.beton,0xe8e4dc,0,L.beton);
    if(f>=16){ const k=.84+.1*r(),cut=H*(.7+r()*.2); B(0,0,w,d,lob,cut,S,c); B(0,0,w*k,d*k,cut,H,S,c); const m=r(); if(m<.5){ gb.box(o,0,0,w*k*.55,d*k*.55,H,H+5,L.gudang,0xd0d4d8,0,L.dak); gb.box(o,0,0,.3,.3,H+5,H+14+r()*12,L.putih,0xd84a3a,0) } else { parapet(gb,o,w*k,d*k,H,3.2,0xe0e4e8,S); gb.box(o,w*k*.12,0,w*k*.4,d*k*.4,H,H+3,L.gudang,0xc8ccd0,0,L.dak) }
      if(r()<.6)for(const u of [-.5,.5])for(const v of [-.5,.5])gb.box(o,u*w,v*d,.9,.9,lob,cut+1.5,L.beton,0xf0eee8,0,L.beton) }
    else { B(0,0,w,d,lob,H,S,c); parapet(gb,o,w,d,H,1.1,0xe8e4dc); if(w*d>120)gb.box(o,-w*.2,-d*.15,w*.25,d*.3,H,H+2.8,L.plester,0xe0dcd2,0,L.dak); put(P.ac,o.x+w*.2*o.c,H,o.z+w*.2*o.s,0,1.6) }
    if(muka||t===7||t===12||t===3)sign(o,0,d/2+.4,min(w*.55,t===7?14:9),min(1.6,w*.1),lob+.2,t===12?15:t===11?17:t===7?19:shop&&shop!==8?shop:10,h0>>5) }
  // bangunan bentuk bebas
  for(const b of Po){ const p=b.p,n=p.length/2; let cx=0,cz=0; for(let i=0;i<n;i++){cx+=p[i*2]/n;cz+=p[i*2+1]/n} const h0=hash(cx*20,cz*20),r=rng(h0),gb=ck(min(511,max(0,cx)),min(511,max(0,cz))),t=b.t,f=b.f,al=1+h0%254; const tall=t===3||t===4||t===5||t===12||t===7||t===11; const lo=tall?5:t===2?3.8:0,fh=t===6?4:t===5?3.2:3.7,H=lo+fh*(lo?max(1,f-1):f);
    const S=t===3?pick([L.kacaBiru,L.kacaHijau,L.acp,L.sirip],r()):t===5?(r()<.5?L.apartemen:L.balkon):t===7?L.mal:t===12?L.hotel:t===6?L.gudang:t===9?L.masjid:t===8||t===11?L.sekolah:t===2?pick([L.rukoA,L.rukoE,L.rukoD],r()):t===4?pick([L.pita,L.grid,L.sirip,L.acp],r()):t===0?L.kampungAtas:L.rumahAtas,c=tall?pick([0xffffff,0xf0e2c8,0xe0e4e8],r()):pick(CAT,r());
    if(t===13){ const tr=earcut(p); for(let i=0;i<tr.length;i+=3)top(5.2,tr,i,0xd0d8de,L.seng); for(let i=0;i<n;i+=1){ const j=(i+1)%n,l=hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]); gb.wall(p[i*2],p[i*2+1],p[j*2],p[j*2+1],4.5,5.2,L.beton,0xe8e8e4,0,false); if(l>5)gb.box({x:p[i*2]*.98+cx*.02,z:p[i*2+1]*.98+cz*.02,c:1,s:0},0,0,.4,.4,0,4.6,L.beton,0xe4e0d8,0) } continue }
    for(let i=0;i<n;i++){ const j=(i+1)%n; let ax=p[i*2],az=p[i*2+1],bx=p[j*2],bz=p[j*2+1]; if(lo)gb.wall(ax,az,bx,bz,0,lo,t===2?pick([L.rukoBuka,L.tokoMakan,L.tokoKaca,L.tokoBaju,L.tokoHP],r()):L.lobi,0xffffff,al,hypot(bx-ax,bz-az)>4); gb.wall(ax,az,bx,bz,lo,H,S,c,al,hypot(bx-ax,bz-az)>4); gb.wall(ax,az,bx,bz,H,H+1,L.plester,0xe8e4dc,0,false); gb.wall(bx,bz,ax,az,H,H+1,L.plester,0xe8e4dc,0,false) }
    const tr=earcut(p); for(let i=0;i<tr.length;i+=3)top(H,tr,i,0xffffff,t===6?L.seng:L.dak);
    function top(y,tr,i,cc,l){ gb.need(4); const T=[tr[i],tr[i+1],tr[i+2]],s=(p[T[1]*2]-p[T[0]*2])*(p[T[2]*2+1]-p[T[0]*2+1])-(p[T[1]*2+1]-p[T[0]*2+1])*(p[T[2]*2]-p[T[0]*2]); if(s>0)T.reverse(); for(const k of T)gb.v(p[k*2],y,p[k*2+1],0,1,0,p[k*2]/l.w,p[k*2+1]/l.h,cc,l.i,0); gb.t() }
    if(tall){ for(let i=0;i<4;i++){ const x=cx+(r()-.5)*14,z=cz+(r()-.5)*14; if(polyDist(p,x,z)<-3)gb.box({x,z,c:1,s:0},0,0,3+r()*5,3+r()*4,H,H+1.6+r()*2,L.gudang,0xd4d8dc,0,L.dak) } let bi=0,bl=0; for(let i=0;i<n;i++){ const j=(i+1)%n,l=hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]),e=rg.edge((p[i*2]+p[j*2])/2,(p[i*2+1]+p[j*2+1])/2); if(l*(e<6?3:1)>bl){bl=l*(e<6?3:1);bi=i} } const j=(bi+1)%n,l=hypot(p[j*2]-p[bi*2],p[j*2+1]-p[bi*2+1]),c=(p[j*2]-p[bi*2])/l,s=(p[j*2+1]-p[bi*2+1])/l; sign({x:(p[bi*2]+p[j*2])/2,z:(p[bi*2+1]+p[j*2+1])/2,c,s},0,.3,min(l*.5,16),min(2.4,l*.09),lo+.6,t===12?15:t===11?17:t===7?19:10,h0>>5) }
    if(t!==5&&t!==6&&(tall||t===2||t===8||t===9||t===10)){ let bi=-1,bl=0; for(let i=0;i<n;i++){ const j=(i+1)%n,l=hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]),e=rg.edge((p[i*2]+p[j*2])/2,(p[i*2+1]+p[j*2+1])/2),q=l*(e<6?3:e<14?1.6:1); if(l>3&&q>bl){bl=q;bi=i} } if(bi>=0){ const j=(bi+1)%n,l=hypot(p[j*2]-p[bi*2],p[j*2+1]-p[bi*2+1]); let nx=-(p[j*2+1]-p[bi*2+1])/l,nz=(p[j*2]-p[bi*2])/l; const mx=(p[bi*2]+p[j*2])/2,mz=(p[bi*2+1]+p[j*2+1])/2; if(polyDist(p,mx+nx*.8,mz+nz*.8)<0){nx=-nx;nz=-nz} pt(mx,mz,atan2(nx,nz),t===12?22:t===11?21:t===7?20:t===8?25:t===9?23:t===10?24:t===2?4:26,h0>>5,min(l*.5,4.4)) } } }

  /* --- batas lahan kosong di tepi jalan kecil --- */
  R.forEach((r,id)=>{ if(r.h||r.fly||r.k<4||r.k>6||r.w<1.6)return; const p=r.p,hw=r.w/2,e0=hw+(SW[r.k]||.55)+.35; let acc=0;
    for(let i=0;i+5<p.length;i+=3){ const [dx,dz,len]=DIR3(p,i); if(len<2){acc+=len;continue} const n=max(1,round(len/2.5)),s=len/n; for(const sd of[-1,1]){ const sah=[]; for(let q=0;q<n;q++){ const u=acc+(q+.5)*s,zn=floor(u/34),cl=u-zn*34,h=hash(r.nm*13+zn*7,round(p[0]*3)*2+(sd>0?1:0)),jn=h%10; if(jn>8||cl<4.5)continue; const V=(a,e)=>[p[i]+dx*a-dz*sd*e,p[i+2]+dz*a+dx*sd*e],A=V(q*s,e0),B=V((q+1)*s,e0),m=V((q+.5)*s,e0),f=V((q+.5)*s,e0+3.4); if(m[0]<1||m[1]<1||m[0]>511||m[1]>511||!free(m[0],m[1],1.5)||bg.dist(f[0],f[1])<1.6||rg.edge(A[0],A[1],id)<1.2||rg.edge(B[0],B[1],id)<1.2||rg.edge(f[0],f[1],id)<1||npc.some((v,k)=>k%5===0&&abs(v-m[0])<1.2&&abs(npc[k+2]-m[1])<1.2))continue; sah.push([q,zn,h,jn,A,B,m]) }
     for(let k=0;k<sah.length;k++){ const [q,zn,h,jn,A,B,m]=sah[k]; let a=k,b=k; while(a>0&&sah[a-1][0]===sah[a][0]-1&&sah[a-1][1]===zn)a--; while(b<sah.length-1&&sah[b+1][0]===sah[b][0]+1&&sah[b+1][1]===zn)b++; if(b-a<3)continue; // sekat pendek yang berdiri sendirian tidak dibangun
      const gb=ck(m[0],m[1]),o={x:m[0],z:m[1],c:dx,s:dz}; if(jn<3){ const cw=[0xb9b2a2,0xc9c0aa,0x9fae9c,0xc4a890][(h>>5)&3]; gb.box(o,0,0,s+.02,.16,0,2.05+(h>>8)%3*.15,L.plester,cw,0,L.beton,0xa8a498); if(q%2===0)gb.box(o,-s/2,0,.24,.26,0,2.2+(h>>8)%3*.15,L.beton,0xc8c2b4,0,L.beton) }
      else if(jn<4)gb.box(o,0,0,s+.02,.05,.05,2.1,L.seng,[0xffffff,0x7fa6c4,0x9cc0a4,0xd8c8a8][(h>>5)&3],0,L.seng); else { gb.box(o,0,0,s+.02,.2,0,.55,L.plester,0xc4bcab,0,L.beton); for(const w of[1,-1])gb.wall(w>0?A[0]:B[0],w>0?A[1]:B[1],w>0?B[0]:A[0],w>0?B[1]:A[1],.55,1.75,L.pagar,(h>>5)&1?0x68727a:0x6a8c78,0) }
      pagar(A[0],A[1],B[0],B[1],jn<4?2.05:1.7,.2) } } acc+=len } });

  /* --- titik nyata dari peta --- */
  for(let i=0;i<X.length;i+=3){ const k=X[i],x=X[i+1],z=X[i+2],h=hash(x*10,z*10); if(k===1){ if(bg.dist(x,z)>.8&&rg.edge(x,z)>-.2)put(h%3?P.pohonA:P.pohonB,x,0,z,h%6,.8+(h%50)/100) }
    else if(k===2||k===3||k===4){ // cari jalan besar terdekat
      let b=20,S=null; for(const s of rg.s){ if(s[5]>4&&s[5]!==11||s[7]>.4)continue; const d=segDist(x,z,s[0],s[1],s[2],s[3]); if(d<b){b=d;S=s} } if(!S)continue; const l=hypot(S[2]-S[0],S[3]-S[1])||1,dx=(S[2]-S[0])/l,dz=(S[3]-S[1])/l,t=max(0,min(l,(x-S[0])*dx+(z-S[1])*dz)),cx=S[0]+dx*t,cz=S[1]+dz*t; const sd=((x-cx)*-dz+(z-cz)*dx)>0?1:-1;
      if(k===4&&S[5]<=4){ const hw=S[4]; for(let o=-hw+.5;o<hw-.3;o+=1){ const A=(u,v)=>[cx+dx*u-dz*v,cz+dz*u+dx*v]; const [a,b2]=A(-1.7,o),[c,d]=A(-1.7,o+.5),[e,f]=A(1.7,o+.5),[g,hh]=A(1.7,o); mark.quad(a,b2,c,d,e,f,g,hh,0,255,240) } }
      else if(k===2)put(P.lampuMerah,cx-dz*sd*(S[4]+.5),.1,cz+dx*sd*(S[4]+.5),atan2(-dx*sd*-1,-dz*sd*-1),1);
      else if(k===3){ const px=cx-dz*sd*(S[4]+1.5),pz=cz+dx*sd*(S[4]+1.5); if(bg.dist(px,pz)>1.3&&rg.edge(px,pz)>.7){ put(P.halte,px,.14,pz,atan2(dz*sd,-dx*sd),1); npc.push(px+dx,.16,pz+dz,atan2(dz*sd,-dx*sd),0) } } }
    else if(k===7)put(P.menara,x,0,z,0,1); else if(k===8)put(P.sutet,x,0,z,0,1); else if(k===6&&rg.edge(x,z)<1)put(P.portal,x,0,z,0,1) }
  // pekarangan: pohon, pisang, pos ronda
  const nY=q?520:240; for(let i=0;i<nY;i++){ const x=rnd()*512,z=rnd()*512; if(!free(x,z,1.05))continue; const c=bg.dist(x,z),v=rnd(); if(c>=3&&v<.5)continue; put(v<.3?P.pohonB:v<.5?P.pohonA:v<.68?P.pisang:v<.8?P.semak:v<.9?P.palem:v<.94?P.tumpukBan:v<.97&&c>1.6?P.posRonda:P.pot,x,0,z,rnd()*6,.55+rnd()*.5) }
  if(q){ const e=rng(seed^77); for(let i=0;i<900;i++){ const x=e()*512,z=e()*512,c=bg.dist(x,z); if(c>1.1||!free(x,z,.3))continue; for(let k=0;k<1+e()*2;k++)put(P.paku,x+(e()-.5)*1.1,0,z+(e()-.5)*1.1,e()*6,.7+e()) } }
  { // luruskan: benda dan warga yang menancap di tembok atau berdiri di badan jalan digeser keluar; yang tak punya tempat dibuang
    const geser=(x,z,rt,rj,k=5,km=7)=>{ const f=(a,b)=>min(bg.dist(a,b,2)-rt,rg.edge(a,b,-1,km)-rj); let v=f(x,z); if(v>=0)return[x,z]; const x0=x,z0=z; for(let n=0;n<k&&v<0;n++){ const gx=f(x+.15,z)-f(x-.15,z),gz=f(x,z+.15)-f(x,z-.15),m=hypot(gx,gz); if(m<.02)break; const s=min(1.2,.06-v); x+=gx/m*s;z+=gz/m*s; v=f(x,z) } return v>-.08?[x,z]:hypot(x-x0,z-z0)<.01&&v>-.15?[x0,z0]:null };
    const A=[['tiang',.12,.05,3],['lampu',.15,.05,3],['lampuMerah',.15,.1,8],['papanB',.05,-.1,3],['motor',.3,-1.2,4],['mobil',.8,-1.4,4],['dagangan',.05,-.1,3],['sampah',.25,.1,3],['pohonA',.4,.15,4],['pohonB',.35,.15,4],['palem',.4,.15,4],['pisang',.4,.1,3],['semak',.2,.1,3],['kursi',.2,0,3],['galon',.1,0,3],['jemuran',.35,.1,3],['tumpukBan',.3,.1,3],['umbul',.1,0,3]];
    for(const [n,rt,rj,k] of A){ const a=props[P[n]],b=[]; for(let i=0;i<a.length;i+=6){ if(a[i+1]>.6){ b.push(...a.slice(i,i+6)); continue } const q=geser(a[i],a[i+2],rt,rj,k); if(q)b.push(q[0],a[i+1],q[1],a[i+3],a[i+4],a[i+5]) } props[P[n]]=b }
    const b=[]; for(let i=0;i<npc.length;i+=5){ const q=npc[i+1]>.6?[npc[i],npc[i+2]]:geser(npc[i],npc[i+2],.28,.05,5,5); if(!q)continue; for(const [n,r] of[['jemuran',.75],['motor',.7]]){ const a=props[P[n]]; for(let j=0;j<a.length;j+=6){ const dx=q[0]-a[j],dz=q[1]-a[j+2],m=hypot(dx,dz); if(m<r&&a[j+1]<.6){ const w=(r-m)/(m||1),X=q[0]+(m?dx:1)*w,Z=q[1]+dz*w; if(bg.dist(X,Z)>.25){q[0]=X;q[1]=Z} } } } b.push(q[0],npc[i+1],q[1],npc[i+3],npc[i+4]) } npc.length=0; npc.push(...b) }
  { // rapikan: benda yang saling menembus dibuang menurut urutan penting; penjualnya ikut hilang bersama gerobaknya
    const U=[['halte',2.7],['lampuMerah',.3],['tiang',.25],['lampu',.22],['gapura',.3],['tenda',2.1],['kios',1.25],['gerobakA',1.3],['gerobakB',1.3],['gerobakC',1.3],['baliho',.7],['posRonda',1.5],['mobil',1.9],['pohonA',.3],['pohonB',.25],['palem',.3],['umbul',.2],['pisang',.8],['motor',.45],['jemuran',.9],['semak',.4],['tumpukBan',.6],['kursi',.6],['galon',.5],['sampah',.5],['dagangan',.7],['papanB',.4]], g=new Map, buang=[], SAMA={mobil:2,kios:2.4,tiang:1,pohonB:1.2,pohonA:2,gerobakA:1.6,gerobakB:1.6,gerobakC:1.6,motor:.42,tenda:3.2};
    for(const [n,r] of U){ const a=props[P[n]],b=[]; for(let i=0;i<a.length;i+=6){ const x=a[i],z=a[i+2],cx=floor(x/6),cz=floor(z/6); let ok=a[i+1]<.6; if(!ok){b.push(...a.slice(i,i+6));continue} for(let j=-1;j<2&&ok;j++)for(let k=-1;k<2&&ok;k++){ const c=g.get((cx+j)*997+cz+k); if(c)for(const o of c)if((o[3]!==n||SAMA[n])&&hypot(o[0]-x,o[1]-z)<(o[3]===n?SAMA[n]:o[2]+r)){ok=false;break} } if(ok){ const q=cx*997+cz; (g.get(q)||g.set(q,[]).get(q)).push([x,z,r,n]); b.push(...a.slice(i,i+6)) } else if(/tenda|kios|gerobak/.test(n))buang.push([x,z,n==='tenda'?1.6:1.75]) } props[P[n]]=b }
    if(buang.length){ const b=[]; for(let i=0;i<npc.length;i+=5)if(!buang.some(o=>hypot(o[0]-npc[i],o[1]-npc[i+2])<o[2]))b.push(...npc.slice(i,i+5)); npc.length=0; npc.push(...b) } }
  // sebar warga nongkrong
  if(hasW)for(let j=0;j<128;j++)for(let i=0;i<128;i++)if(water[j*128+i]&&rg.edge(i*4+2,j*4+2)<2)water[j*128+i]=0;

  const roads=R.map(r=>({bw:r.bw,k:r.k,one:r.one,moto:r.moto,w:r.w,nm:r.nm,h:r.h,p:r.p})), sig=[]; for(let i=0;i<X.length;i+=3)if(X[i]===2)sig.push(X[i+1],X[i+2]);
  return { tx,tz,chunks:chunks.map(c=>c.out()),sign:sg.out(),base:base.out(),road:road.out(),mark:mark.out(),lines:new Float32Array(lines),props:props.map(a=>new Float32Array(a)),npc:new Float32Array(npc),pintu:new Float32Array(pintu),plates:new Float32Array(plates),
    B:PG.length?Float32Array.from([...B,...PG]):B,Po,roads,sig:new Float32Array(sig),water:hasW?water:null,names:T.names,kel:T.kel,kelIdx:T.kelIdx } }

export function buildFar(tx,tz,get,minF){ // kota di kejauhan: kotak sederhana
  const T=get(tx,tz); if(!T)return null; const gb=new GB(4096),base=new FB,road=new FB; const {B,Po,R,A}=T;
  for(const a of A)if(a.c.length>=6)base.poly(a.c,a.hl,{10:G.air,11:G.air,12:G.air,6:G.paving,7:G.paving,8:G.tanah}[a.k]??G.rumput);
  for(const k of [5,4,3,11,2,1,0])for(const r of R)if(r.k===k){ if(r.h){ const p=r.p; for(let i=0;i+5<p.length;i+=3){ const [dx,dz,l]=DIR3(p,i),h=r.w/2; if(l<.1)continue; const y=p[i+1],y2=p[i+4]; const a=[p[i]+dz*h,y,p[i+2]-dx*h],b=[p[i]-dz*h,y,p[i+2]+dx*h],c=[p[i+3]-dz*h,y2,p[i+5]+dx*h],d=[p[i+3]+dz*h,y2,p[i+5]-dx*h]; gb.quad([...a,...b,...c,...d],L.aspal,0xffffff,0); gb.wall(d[0],d[2],a[0],a[2],max(0,min(y,y2)-1.2),max(y,y2)+.8,L.beton,0xe0dcd4,0,false);gb.wall(b[0],b[2],c[0],c[2],max(0,min(y,y2)-1.2),max(y,y2)+.8,L.beton,0xe0dcd4,0,false) } } else road.ribbon(r.p,r.w/2,k<=4||k===11?G.aspal:G.aspalTua) }
  for(let i=0;i<B.length/8;i++){ const q=i*8,f=B[q+5],t=B[q+6]; if(f<minF)continue; const x=B[q],z=B[q+1],w=B[q+2],d=B[q+3],a=B[q+4],h0=hash(x*64,z*64),r=rng(h0),o={x,z,c:cos(a),s:sin(a)};
    const tall=f>=5&&t>=3; const H=tall?5+3.7*(f-1):t===2?3.8+3.4*(max(2,min(f,6))-1):t===6?min(12,max(5.5,f*4)):3.2*min(f,3); let S=L.plester,c=pick(CAT,r()); if(tall){ S=t===3?pick([L.kacaBiru,L.kacaHijau,L.kacaBiru,L.acp,L.sirip],r()):t===5?(r()<.5?L.apartemen:L.balkon):t===12||t===11?L.hotel:t===7?L.mal:pick([L.pita,L.grid,L.sirip,L.acp,L.kacaBiru,L.sirip],r()); c=S===L.kacaBiru||S===L.kacaHijau?pick(MENARA,r()):pick([0xffffff,0xf0e2c8,0xe0e4e8,0xead2b4],r()) } else if(t===2)S=L.rukoA; else if(f>1)S=L.kampungAtas;
    const rf=t===2||tall?L.dak:h0%10<4?L.genteng:h0%10<7?L.seng:L.dak; gb.box(o,0,0,w,d,0,H,S,c,1+h0%254,rf,0xffffff) }
  for(const b of Po){ if(b.f<minF)continue; const p=b.p,n=p.length/2,t=b.t; let cx=0,cz=0; for(let i=0;i<n;i++){cx+=p[i*2]/n;cz+=p[i*2+1]/n} const h0=hash(cx*20,cz*20),r=rng(h0),H=b.f*3.7,S=t===3?(r()<.6?L.kacaBiru:L.kacaHijau):t===5?L.apartemen:t===7?L.mal:t===6?L.gudang:L.pita; for(let i=0;i<n;i++){ const j=(i+1)%n; gb.wall(p[i*2],p[i*2+1],p[j*2],p[j*2+1],0,H,S,0xffffff,1+h0%254) } const tr=earcut(p); for(let i=0;i<tr.length;i+=3){ gb.need(4); const Q=[tr[i],tr[i+1],tr[i+2]],s=(p[Q[1]*2]-p[Q[0]*2])*(p[Q[2]*2+1]-p[Q[0]*2+1])-(p[Q[1]*2+1]-p[Q[0]*2+1])*(p[Q[2]*2]-p[Q[0]*2]); if(s>0)Q.reverse(); for(const k of Q)gb.v(p[k*2],H,p[k*2+1],0,1,0,p[k*2]/8,p[k*2+1]/8,0xffffff,L.dak.i,0); gb.t() } }
  return { tx,tz,far:gb.out(),base:base.out(),road:road.out() } }
