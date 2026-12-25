// Rute jalan kaki yang benar-benar melewati celah bangunan, dihitung di pekerja latar dengan Recast.
import { PROP } from './lapis.js';
const {hypot,floor}=Math;
export class Navi{ constructor(D){ this.D=D;this.tunggu=new Map;this.id=0;this.siap=false;this.R=48; try{ this.w=new Worker(new URL('./navi-kerja.js',import.meta.url),{type:'module'});this.w.onmessage=e=>this.terima(e.data);this.w.onerror=e=>{this.mati=e.message||'gagal';this.siap=false} }catch(e){this.mati=e.message} }
  terima(m){ if(m.jadi!==undefined){ this.sibuk=false;this.siap=m.jadi;this.cx=m.cx;this.cz=m.cz;this.ms=m.ms;if(m.galat)this.galat=m.galat;return } if(m.galat)this.galat=m.galat; const f=this.tunggu.get(m.id);this.tunggu.delete(m.id);f&&f(m.rute) }
  // bangun ulang bila pemain sudah jauh dari pusat jala
  perbarui(x,z){ if(this.mati||this.sibuk||hypot(x-(this.cx??1e9),z-(this.cz??1e9))<26||!this.D.siap(x,z))return; this.sibuk=true;const D=this.D,cx=floor(x/4)*4,cz=floor(z/4)*4,J=this.R*2+4,kotak=[],poli=[],air=[];
    for(const e of D.near.values()){ if(!e.r)continue; const ox=e.x-cx,oz=e.z-cz; if(ox>J||oz>J||ox+512<-J||oz+512<-J)continue; const B=e.bg.B; for(let i=0;i<B.length;i+=8){const X=B[i]+ox,Z=B[i+1]+oz;if(Math.abs(X)<J+B[i+2]&&Math.abs(Z)<J+B[i+3])kotak.push(X,Z,B[i+2]/2,B[i+3]/2,B[i+4])}
      for(const p of e.bg.Po){let a=1e9,b=1e9,c=-1e9,d=-1e9;const q=new Float32Array(p.p.length);for(let i=0;i<q.length;i+=2){q[i]=p.p[i]+ox;q[i+1]=p.p[i+1]+oz;a=Math.min(a,q[i]);c=Math.max(c,q[i]);b=Math.min(b,q[i+1]);d=Math.max(d,q[i+1])}if(a<J&&b<J&&c>-J&&d>-J)poli.push(q)}
      if(e.pd===undefined)D.padat(e); for(const L of e.pd.values())for(const o of L){const X=o[0]+ox,Z=o[1]+oz;if(o[2]>.25&&Math.abs(X)<J&&Math.abs(Z)<J)kotak.push(X,Z,o[2],o[2],0)} }
    const n=this.R/2;for(let i=-n;i<n;i++)for(let j=-n;j<n;j++)if(D.air(cx+i*4+2,cz+j*4+2))air.push(i*1000+j);
    this.w.postMessage({bangun:1,R:this.R,cx,cz,kotak:new Float32Array(kotak),poli,air}) }
  dalam(x,z){ return this.siap&&Math.abs(x-this.cx)<this.R*2-3&&Math.abs(z-this.cz)<this.R*2-3 }
  cari(ax,az,bx,bz){ if(!this.dalam(ax,az)||!this.dalam(bx,bz))return Promise.resolve(null); const id=++this.id;return new Promise(r=>{this.tunggu.set(id,r);this.w.postMessage({id,cari:[ax,az,bx,bz]})}) } }
