// Manusia: satu geometri lentur, sendi dihitung per orang dan ditekuk di shader.
import * as T from 'three';
import { M } from './bahan.js';
const {sin,cos,PI,max,min,abs,hypot}=Math,TAU=PI*2;
// rantai: 0 badan 1 kepala 2 kakiKi 3 kakiKa 4 lenganKi 5 lenganKa ; bagian warna: 0 kulit 1 baju 2 celana 3 rambut 4 sepatu 5 wajah 6 helm 7 hijab 8 tas 9 topi 10 garis
function bentuk(){ const P=[],N=[],J=[],Uv=[],I=[]; const n=14;
  const loft=(R,ch,part,wf,uwf)=>{ let pr=-1; const base=P.length/3; R.forEach((r,ri)=>{ for(let i=0;i<=n;i++){ const a=i/n*TAU,sq=r.sq||0,cx=cos(a),sz=sin(a),k=1+sq*(abs(cx*sz)); let x=r.x+cx*r.rx*k,z=r.z+sz*r.rz*k; if(r.f)[x,z]=r.f(x,z,a); P.push(x,r.y,z);N.push(0,0,0); J.push(ch,wf?wf(r.y):0,uwf?uwf(r.y):1,typeof part==='function'?part(ri,a):part); Uv.push((x-r.x)/.2+.5,(r.y-1.5)/.27) } }); const m=n+1; for(let j=0;j+1<R.length;j++)for(let i=0;i<n;i++){const a=base+j*m+i,b=a+1,c=a+m,d=c+1;I.push(a,c,b,b,c,d)} };
  const r=(y,rx,rz,x=0,z=0,o)=>({y,rx,rz,x,z,...o});
  // badan
  loft([r(.86,.02,.02),r(.87,.14,.1),r(.95,.165,.115),r(1.02,.16,.11)],0,2);
  loft([r(.98,.17,.122),r(1.0,.175,.125),r(1.1,.162,.115),r(1.2,.17,.12,0,.005),r(1.32,.192,.125,0,.005),r(1.41,.195,.115),r(1.46,.15,.09,0,-.005),r(1.495,.07,.062,0,-.01)],0,(i,a)=>1);
  loft([r(1.45,.06,.058,0,-.01),r(1.53,.052,.055,0,-.005),r(1.57,.05,.055)],1,0);
  // kepala
  loft([r(1.525,.03,.03,0,.03),r(1.535,.05,.058,0,.028),r(1.56,.062,.078,0,.018),r(1.6,.071,.09,0,.008),r(1.65,.076,.097),r(1.69,.076,.098,0,-.003),r(1.74,.068,.088,0,-.006),r(1.775,.04,.055,0,-.008),r(1.785,.004,.004,0,-.008)],1,(i,a)=>sin(a)>.05?5:0);
  { const b=P.length/3; const q=[[-.012,1.655,.094],[.012,1.655,.094],[.017,1.618,.096],[-.017,1.618,.096],[0,1.622,.119]]; q.forEach(p=>{P.push(...p);N.push(0,0,0);J.push(1,0,1,0);Uv.push(.5,.5)}); for(const t of[[0,4,1],[1,4,2],[2,4,3],[3,4,0]])I.push(b+t[0],b+t[2],b+t[1]) } // hidung
  // telinga
  for(const s of[-1,1])loft([r(1.62,.004,.004,s*.078,-.002),r(1.63,.01,.017,s*.08,-.004),r(1.66,.011,.02,s*.081,-.006),r(1.68,.004,.006,s*.079,-.006)],1,0);
  // rambut
  const mundur=(k)=>(x,z,a)=>sin(a)>.1?[x*.99,z*k]:[x,z];
  loft([r(1.6,.079,.09,0,-.018,{f:(x,z,a)=>[x,min(z,-.01)]}),r(1.66,.084,.104,0,-.006,{f:(x,z,a)=>[x,min(z,.02)]}),r(1.7,.085,.108,0,-.004,{f:(x,z,a)=>[x,min(z,.075)]}),r(1.735,.082,.107,0,-.002),r(1.775,.07,.092,0,-.002),r(1.8,.04,.056,0,-.004),r(1.808,.003,.003,0,-.006)],1,3);
  // helm
  loft([r(1.585,.1,.115,0,-.012,{f:(x,z,a)=>[x,min(z,.03)]}),r(1.62,.122,.138,0,-.008,{f:(x,z,a)=>[x,min(z,.055)]}),r(1.69,.13,.15,0,-.004,{f:(x,z,a)=>[x,min(z,.09)]}),r(1.715,.129,.152),r(1.77,.116,.14),r(1.82,.08,.1),r(1.842,.003,.003)],1,6);
  // hijab
  loft([r(1.3,.2,.14,0,.01),r(1.38,.19,.135,0,.01),r(1.46,.12,.1,0,.0),r(1.52,.085,.09,0,-.006),r(1.545,.088,.096,0,-.008,{f:(x,z)=>[x,min(z,.066)]}),r(1.6,.093,.106,0,-.01,{f:(x,z)=>[x,min(z,.05)]}),r(1.68,.095,.112,0,-.008,{f:(x,z)=>[x,min(z,.062)]}),r(1.725,.09,.112,0,-.004),r(1.775,.075,.095),r(1.808,.035,.045),r(1.814,.002,.002)],1,7);
  // topi
  loft([r(1.715,.09,.115),r(1.735,.092,.118),r(1.78,.08,.1),r(1.808,.04,.05),r(1.814,.002,.002)],1,9); loft([r(1.717,.085,.2,0,.04,{f:(x,z,a)=>[x,max(z,.02)]}),r(1.728,.085,.2,0,.04,{f:(x,z,a)=>[x,max(z,.02)]})],1,9);
  // tas punggung
  loft([r(1.03,.02,.02,0,-.17),r(1.04,.12,.06,0,-.175,{sq:.4}),r(1.12,.135,.075,0,-.185,{sq:.4}),r(1.32,.13,.07,0,-.18,{sq:.4}),r(1.42,.09,.045,0,-.165,{sq:.3}),r(1.43,.01,.01,0,-.16)],0,8);
  // kaki: panggul y .92, lutut .49
  const lut=y=>y>.55?0:y<.43?1:(.55-y)/.12, pg=y=>y>.95?.0:y>.86?(.95-y)/.09:1;
  for(const s of[-1,1]){ const c=s<0?2:3,x=s*.088; loft([r(.955,.082,.1,x*.9),r(.86,.088,.102,x),r(.72,.079,.09,x),r(.58,.064,.072,x),r(.5,.059,.068,x,.004),r(.42,.058,.066,x,-.004),r(.28,.054,.06,x,-.01),r(.12,.05,.056,x,-.008),r(.085,.05,.058,x,-.004)],c,2,lut,pg); loft([r(.0,.03,.05,x,.03),r(.002,.044,.125,x,.045),r(.035,.047,.128,x,.045),r(.07,.043,.09,x,.02),r(.11,.036,.045,x,-.008)],c,4,lut,()=>1) }
  // lengan: bahu 1.4, siku 1.13
  const sk=y=>y>1.17?0:y<1.07?1:(1.17-y)/.1, bh=y=>y>1.42?.25:y>1.36?.25+(1.42-y)/.06*.75:1;
  for(const s of[-1,1]){ const c=s<0?4:5,x=s*.225; loft([r(1.445,.02,.02,x*.86),r(1.43,.05,.055,x*.9),r(1.38,.054,.06,x),r(1.28,.05,.054,x),r(1.17,.045,.05,x)],c,1,sk,bh); loft([r(1.19,.043,.048,x),r(1.1,.042,.046,x,.004),r(1.0,.037,.042,x,.006),r(.9,.029,.034,x,.008)],c,10,sk,()=>1); loft([r(.91,.026,.03,x,.008),r(.86,.026,.042,x,.012),r(.8,.022,.044,x,.016),r(.74,.016,.03,x,.02),r(.725,.003,.004,x,.022)],c,0,sk,()=>1) }
  const g=new T.BufferGeometry; g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); // rapikan sambungan u=0/1
  const nn=g.attributes.normal,p=g.attributes.position,mp={}; for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*4000)).join()+J[i*4+3];(mp[k]=mp[k]||[]).push(i)} for(const k in mp){const L=mp[k];if(L.length>1){let x=0,y=0,z=0;for(const i of L){x+=nn.getX(i);y+=nn.getY(i);z+=nn.getZ(i)}const l=hypot(x,y,z)||1;for(const i of L)nn.setXYZ(i,x/l,y/l,z/l)}}
  g.setAttribute('aJ',new T.Float32BufferAttribute(J,4));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2)); return g }
const HEAD=`
attribute vec4 aJ; attribute vec4 aKaki; attribute vec4 aLengan; attribute vec4 aLain; attribute vec4 aWarna; attribute float aOpsi; varying vec3 vW; varying float vPart; varying vec2 vF;
vec3 bk(float c){ return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.; }
void rx(inout vec3 p,inout vec3 n,float py,float pz,float a){ float c=cos(a),s=sin(a); p.yz-=vec2(py,pz); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); p.yz+=vec2(py,pz); }
void rz(inout vec3 p,inout vec3 n,float px,float py,float a){ float c=cos(a),s=sin(a); p.xy-=vec2(px,py); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c); p.xy+=vec2(px,py); }
void ry(inout vec3 p,inout vec3 n,float a){ float c=cos(a),s=sin(a); p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); }
void tekuk(inout vec3 p,inout vec3 n){ float c=aJ.x,wl=aJ.y,wu=aJ.z; bool op=aJ.w>5.5&&aJ.w<9.5; if(op||aJ.w==3.){ float b=aJ.w==3.?1.:aJ.w==6.?2.:aJ.w==7.?4.:aJ.w==8.?8.:16.; if(mod(floor(aOpsi/b),2.)<.5){ p=vec3(0.,1.6,0.); if(aJ.w==8.)p.y=1.2; } }
 if(c==1.){ ry(p,n,aLain.y); }
 if(c==2.){ rx(p,n,.49,-.01,aKaki.z*wl); rx(p,n,.92,0.,aKaki.x*wu); }
 if(c==3.){ rx(p,n,.49,-.01,aKaki.w*wl); rx(p,n,.92,0.,aKaki.y*wu); }
 if(c==4.){ rx(p,n,1.13,0.,aLengan.z*wl); rz(p,n,-.2,1.4,-aLain.z*wu); rx(p,n,1.4,0.,aLengan.x*wu); }
 if(c==5.){ rx(p,n,1.13,0.,aLengan.w*wl); rz(p,n,.2,1.4,aLain.w*wu); rx(p,n,1.4,0.,aLengan.y*wu); }
 if(c<1.5||c>3.5){ float t=smoothstep(.94,1.15,p.y); rx(p,n,.96,0.,aLain.x*t); } }`;
export function bahanOrang(){ const f=s=>{ s.uniforms.uWajah={value:M.wajah}; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+HEAD).replace('#include <beginnormal_vertex>',`vec3 objectNormal=normal; vec3 pT=position; tekuk(pT,objectNormal); float pr=aJ.w; vec3 kul=bk(aWarna.x),baj=bk(aWarna.y),cel=bk(aWarna.z),ram=bk(aWarna.w); vPart=pr; vF=uv;
vW=pr==0.||pr==5.?kul:pr==1.?baj:pr==2.?cel:pr==3.?vec3(.07,.055,.05):pr==4.?vec3(.09):pr==10.?(mod(floor(aOpsi/32.),2.)>.5?baj:kul):pr==8.?vec3(.62,.32,.16):ram;`).replace('#include <begin_vertex>','vec3 transformed=pT;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW; varying float vPart; varying vec2 vF; uniform sampler2D uWajah;').replace('#include <map_fragment>','vec3 w=pow(vW,vec3(2.2)); if(vPart>4.6&&vPart<5.4){ vec4 t=texture2D(uWajah,vec2(clamp(vF.x,0.,1.),clamp(vF.y,0.,1.))); w*=t.rgb; } diffuseColor.rgb=w;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vPart>5.6&&vPart<6.4?.25:(vPart<.4||vPart>4.6&&vPart<5.4)?.58:.88;') };
  const m=new T.MeshStandardMaterial({roughness:.85});m.onBeforeCompile=f;m.customProgramCacheKey=()=>'orang'; const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}); d.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+HEAD).replace('#include <begin_vertex>','vec3 transformed=position; vec3 nx=vec3(0.,1.,0.); tekuk(transformed,nx); vW=nx; vPart=0.; vF=vec2(0.);') }; return [m,d] }
export const OP={rambut:1,helm:2,hijab:4,tas:8,topi:16,panjang:32};
const KULIT=[0x9a6a4a,0xa87852,0x8a5c3e,0xb58560,0x7a4e34,0xc09068], BAJU=[0xf0f0ec,0x22252a,0x2a5a9a,0xa8322a,0x3a7a5a,0xd8a83a,0x6a4a8a,0xc87a9a,0x5a8a9a,0xb8b0a0,0x8a3a4a,0xe8743a], CEL=[0x23283a,0x2e2c2a,0x4a4238,0x3a4a66,0x1a1c20,0x6a5a48], HIJ=[0xe8d8c8,0x2a2c34,0xb87a8a,0x5a7a8a,0xd8c0a0,0x4a6a52,0xf0f0ea];
const pk=a=>a[Math.random()*a.length|0];
export function gaya(j){ const w=j==='w'||(!j&&Math.random()<.46),h=w&&Math.random()<.68; if(j==='ojol')return{w:[pk(KULIT),0x1a9a4a,0x1a1c20,0x1a9a4a],o:OP.helm|OP.panjang}; if(j==='polisi')return{w:[pk(KULIT),0xc8d838,0x5a4a34,0xf4f4f0],o:OP.topi|OP.rambut}; if(j==='motor')return{w:[pk(KULIT),pk(BAJU),pk(CEL),pk([0x15171a,0xc42a22,0xf0f0ee,0x2a5aa8])],o:OP.helm|(Math.random()<.6?OP.panjang:0)};
  return {w:[pk(KULIT),pk(BAJU),pk(CEL),pk(HIJ)],o:(h?OP.hijab|OP.panjang:OP.rambut|(Math.random()<.22?OP.panjang:0)|(!w&&Math.random()<.16?OP.topi:0))|(Math.random()<.2?OP.tas:0),s:w?.93+Math.random()*.05:.97+Math.random()*.07} }
export const PEMAIN={w:[0xa87852,0x1d2230,0x23262e,0x111111],o:OP.rambut|OP.tas|OP.panjang,s:1.02};
// pose -> sudut
export function pose(h,dt){ const K=h.K||(h.K=new Float32Array(12)),q=h.fase||0,v=h.laju||0,g=[0,0,0,0,0,0,0,0,0,0,.08,.08]; const p=h.pose||'jalan';
  if(p==='jalan'){ const a=min(1,v/1.4)*.5+max(0,min(1,(v-2)/4))*.5,run=max(0,min(1,(v-2.4)/2.6)),s=sin(q),c=cos(q); g[0]=-s*a*1.05;g[1]=s*a*1.05; g[2]=(max(0,c)*(.9+run*.9)*a*1.5+.06+run*.35*a); g[3]=(max(0,-c)*(.9+run*.9)*a*1.5+.06+run*.35*a); g[4]=s*a*(.75+run*.4);g[5]=-s*a*(.75+run*.4); g[6]=g[7]=-(.16+run*1.35); g[8]=run*.2; if(v<.1){g[8]=sin(q*.3)*.01;g[4]=.04;g[5]=.04} }
  else if(p==='motor'){ g[0]=g[1]=-1.35;g[2]=g[3]=1.45;g[4]=g[5]=-1.02;g[6]=g[7]=-.42;g[8]=.12;g[10]=g[11]=.1 } else if(p==='bonceng'){ g[0]=g[1]=-1.3;g[2]=g[3]=1.5;g[4]=g[5]=-.7;g[6]=g[7]=-.9;g[8]=.02 } else if(p==='duduk'){ g[0]=g[1]=-1.5;g[2]=g[3]=1.5;g[4]=-.55+sin(q*.5)*.1;g[5]=-.6;g[6]=g[7]=-.8;g[8]=.1 }
  else if(p==='pukul'){ const t=min(1,h.t/.34),k=sin(t*PI); g[5]=-1.55*k;g[7]=-1.5*(1-k)-.1;g[4]=-.7;g[6]=-1.8;g[8]=.18*k;g[0]=-.3;g[1]=.3;g[2]=.2;g[3]=.3 } else if(p==='angkat'){ g[4]=g[5]=-2.7;g[6]=g[7]=-.5;g[10]=g[11]=.35 } else if(p==='borgol'){ g[4]=g[5]=.62;g[6]=g[7]=-.6;g[8]=.22;g[10]=g[11]=-.12 } else if(p==='tangkap'){ g[4]=g[5]=-.85;g[6]=g[7]=-.5;g[8]=.1 } else if(p==='jatuh'){ g[0]=-.4;g[1]=-.1;g[2]=.7;g[3]=.3;g[4]=-1.8;g[5]=-.6;g[10]=.9;g[11]=.7 } else if(p==='foto'){ g[4]=g[5]=-1.45;g[6]=g[7]=-.75;g[10]=g[11]=-.1 } else if(p==='ngobrol'){ g[4]=-.35+sin(q*1.7)*.3;g[6]=-1.2+sin(q*2.3)*.25;g[5]=.02;g[7]=-.2;g[9]=sin(q*.6)*.25 } else if(p==='hp'){ g[5]=-.75;g[7]=-1.5;g[4]=.05;g[6]=-.15;g[8]=.06 }
  if(h.lihat)g[9]+=h.lihat; const t=dt===undefined?1:min(1,dt*(p==='jalan'?16:11)); for(let i=0;i<12;i++)K[i]+=(g[i]-K[i])*t; return K }
export class Kerumunan{ constructor(maks,scene){ const g=bentuk(),[m,d]=bahanOrang(); const A=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(maks*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a}; this.kaki=A('aKaki',4);this.leng=A('aLengan',4);this.lain=A('aLain',4);this.war=A('aWarna',4);this.op=A('aOpsi',1); this.m=new T.InstancedMesh(g,m,maks);this.m.customDepthMaterial=d;this.m.frustumCulled=false;this.m.castShadow=true;this.m.receiveShadow=true;this.maks=maks;scene.add(this.m);this.q=new T.Matrix4;this.e=new T.Euler;this.qq=new T.Quaternion;this.v=new T.Vector3;this.s=new T.Vector3 }
  gambar(L,dt,O){ let i=0; for(const h of L){ if(i>=this.maks)break; if(h.sembunyi)continue; const k=pose(h,dt),b=i*4; this.kaki.array.set(k.subarray(0,4),b);this.leng.array.set(k.subarray(4,8),b);this.lain.array.set(k.subarray(8,12),b);const w=h.g.w;for(let q=0;q<4;q++)this.war.array[b+q]=w[q];this.op.array[i]=h.g.o; const s=h.g.s||1; this.e.set(h.rx||0,h.r,h.rz||0,'YXZ');this.qq.setFromEuler(this.e);const lari=h.pose==='jalan'||!h.pose?abs(cos(h.fase||0))*min(1,(h.laju||0)/5)*.05:0;this.v.set(h.x-O.x,h.y+lari-(h.turun||0),h.z-O.z);this.s.set(s,s,s);this.q.compose(this.v,this.qq,this.s);this.m.setMatrixAt(i,this.q);i++ } this.m.count=i; this.m.instanceMatrix.needsUpdate=true; for(const a of[this.kaki,this.leng,this.lain,this.war,this.op])a.needsUpdate=true; this.m.position.set(O.x,0,O.z) } }
