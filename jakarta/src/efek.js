// Efek khusus (percikan, debu, asap, cipratan, daun, kembang api) memakai Effekseer (MIT).
import * as T from '../vendor/three.module.min.js';
import { U } from './bahan.js';
const {max,min,hypot}=Math, b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const TERANG={percik:1,pukulan:1,api:1,kembangapi:1,kembangapi2:1}; // efek yang bersinar sendiri
export class Efek{ constructor(rd,D){ Object.assign(this,{rd,D,E:{},H:[],o:{x:0,z:0},siap:false}); }
  async muat(terbit){ const akar=new URL('../vendor/effekseer/',import.meta.url).href,aset=new URL('../aset/efek/',import.meta.url).href; const [,E,wasm]=await Promise.all([new Promise((r,x)=>{const s=document.createElement('script');s.src=akar+'effekseer.js';s.onload=r;s.onerror=()=>x(Error('effekseer.js'));document.head.append(s)}),fetch(aset+'efek.json').then(r=>r.json()),terbit?fetch(akar+'wasm.json').then(r=>r.json()).then(j=>b64(j.d)):fetch(akar+'effekseer.wasm').then(r=>r.arrayBuffer())]);
    const fx=window.effekseer,X=window.XMLHttpRequest; await new Promise((r,x)=>{ window.XMLHttpRequest=class{open(){}send(){this.response=wasm;setTimeout(()=>this.onload(),0)}}; fx.initRuntime('',r,x);window.XMLHttpRequest=X }); const gl=this.rd.getContext(); this.c=fx.createContext();this.c.init(gl,{instanceMaxCount:1600,squareMaxCount:2400});this.c.setRestorationOfStatesFlag(false); fx.setLogEnabled&&fx.setLogEnabled(false);
    await Promise.all(Object.keys(E).map(k=>new Promise(r=>{ this.E[k]=this.c.loadEffect(b64(E[k]),1,r,()=>r(),p=>aset+p.split('/').pop()) }))); this.rd.resetState(); this.siap=true }
  // mulai efek; kembalikan pegangan
  main(n,x,y,z,s=1,arah=0){ if(!this.siap||this.H.length>70)return null; const o=this.o; if(!this.H.length||hypot(x-o.x,z-o.z)>1500){ if(this.H.length)this.bersih();o.x=x;o.z=z } const h=this.c.play(this.E[n],x-o.x,y,z-o.z); if(!h)return null; h.setScale(s,s,s);if(arah)h.setRotation(0,arah,0); const e={h,n,x,y,z,t:0}; this.warna(e);this.H.push(e);return e }
  pindah(e,x,y,z){ e.x=x;e.y=y;e.z=z;e.h.setLocation(x-this.o.x,y,z-this.o.z) }
  berhenti(e){ e&&e.h.exists&&e.h.stopRoot() }
  warna(e){ const m=this.D.mlm||0,k=TERANG[e.n]?1:(.05+.42*(1-m))*(1-.35*(this.D.mendung||0)); e.h.setAllColor(k*255|0,k*255|0,(k*(1+.05*m))*255|0,255) }
  bersih(){ this.c&&this.c.stopAll();this.H=[] }
  perbarui(dt){ if(!this.siap)return; if(!this.H.length)return; this.c.update(min(4,dt*60)); this.tw=(this.tw||0)-dt; const w=this.tw<0;if(w)this.tw=.5; this.H=this.H.filter(e=>{e.t+=dt;if(!e.h.exists)return false;if(w)this.warna(e);return true}) }
  // digambar ke hasil gambar dunia yang sudah halus, sebelum tahap akhir (kabut, cahaya, warna film)
  gambar(cam,rt){ if(!this.H.length)return; const c=this.c,o=this.o,rd=this.rd,gl=rd.getContext(),fb=rd.properties.get(rt).__webglFramebuffer,m=this._m||(this._m=new T.Matrix4),t=this._t||(this._t=new T.Matrix4); if(!fb)return; m.copy(cam.matrixWorldInverse).multiply(t.makeTranslation(o.x,0,o.z)); gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,rt.width,rt.height);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.STENCIL_TEST);gl.colorMask(true,true,true,true); c.setProjectionMatrix(cam.projectionMatrix.elements);c.setCameraMatrix(m.elements);c.draw(); rd.resetState() } }
