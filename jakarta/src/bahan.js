// Bahan (material) bersama + seragam siang/malam
import * as T from 'three';
import { teksturKota, teksturTanah, derau, atlasPapan, teksturDaun, teksturDetail } from './tekstur.js';
import { NLAPIS, LAPIS } from './lapis.js';
export const U={ malam:{value:0}, waktu:{value:0}, basah:{value:.22}, angin:{value:1}, sunV:{value:new T.Vector3}, sunC:{value:new T.Color} };
export const M={};
const POLOS=['rukoTutup','rukoBuka','kafe','warung','pagar','kacaBiru','kacaHijau','seng','lobi','genteng','putih','kanstin','paving'].map(k=>`vL>${LAPIS[k].i}.-.5&&vL<${LAPIS[k].i}.+.5`).join('||');
export async function buatBahan(aniso,hp){
  const det=await teksturDetail(aniso);
  const kota=teksturKota(aniso), tanah=teksturTanah(aniso), dr=derau(); U.derau=dr;
  const std=(o,f,key)=>{ const m=o.fis?new T.MeshPhysicalMaterial({roughness:.6,clearcoat:1,clearcoatRoughness:.04}):new T.MeshStandardMaterial(o); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uMalam:U.malam,uWaktu:U.waktu,uBasah:U.basah,uKota:{value:kota.t},uTanah:{value:tanah},uSel:{value:kota.cells},uDr:{value:dr},uDet:{value:det},uSunV:U.sunV,uSunC:U.sunC}); f(s) }; m.customProgramCacheKey=()=>key; return m };
  // gedung
  const gedung=std({roughness:.9,metalness:0},s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec2 aUv; attribute vec4 aC; attribute vec4 aL; varying vec2 vU; varying vec4 vC; flat varying float vK; varying float vL; varying float vY; varying vec3 vPo; varying vec3 vNo;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vU=aUv; vC=aC; vK=floor(aC.a*255.+.5)/255.; vL=aL.x*255.; vY=position.y; vPo=position; vNo=normal;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray; uniform sampler2DArray uKota; uniform vec2 uSel[${NLAPIS}]; uniform float uMalam; varying vec2 vU; varying vec4 vC; flat varying float vK; varying float vL; varying float vY; varying vec3 vPo; varying vec3 vNo; uniform sampler2DArray uDet; uniform sampler2D uDr; float gMask; vec3 gEm; vec3 gNw; float gKt;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`).replace('#include <map_fragment>',`
vec4 tx=texture(uKota,vec3(vU,floor(vL+.5))); gMask=tx.a; vec3 tint=pow(vC.rgb,vec3(2.2)); tint=mix(vec3(dot(tint,vec3(.3,.6,.1))),tint,.78); diffuseColor.rgb=tx.rgb*mix(tint,vec3(1.),gMask*.85); gKt=step(.8,gMask);
vec3 nw=normalize(vNo); bool tgk=abs(nw.y)<.7; vec3 tg=tgk?normalize(vec3(-nw.z,0.,nw.x)):vec3(1.,0.,0.), bt=tgk?vec3(0.,1.,0.):vec3(0.,0.,1.); vec2 du=vec2(dot(vPo,tg),tgk?vPo.y:vPo.z); float jr=length(vViewPosition); float kd=(1.-gKt)*(1.-smoothstep(60.,160.,jr)); if(${POLOS})kd*=.12; vec3 dt=texture(uDet,vec3(du/2.6,0.)).rgb; gNw=(tg*(dt.r-.5)-bt*(dt.g-.5))*.62*kd*(tgk?1.:.8); diffuseColor.rgb*=1.+(dt.b-.5)*.5*kd;
if(tgk){ float st=texture2D(uDr,vec2(du.x/3.7,du.y/46.+.13)).b, bl=texture2D(uDr,du/23.).b; float kt=smoothstep(.45,.85,st*.6+bl*.5); diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.63,.58),kt*.75*(1.-gKt*.8)); }
diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.6,vY));
vec2 sel=floor(vU*uSel[int(vL+.5)]); float hs=h21(sel+vK*97.13+.37), nyala=step(vK<.002?2.:.52,hs); vec3 wl=mix(vec3(1.,.72,.38),vec3(.86,.93,1.),step(.86,h21(sel+vK*31.7+3.1)));
if(gKt>.5){ gNw=(tg*(h21(sel+1.7)-.5)+bt*(h21(sel+5.3)-.5))*.055; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.45,.48),.5); }
gEm=tx.rgb*wl*gMask*nyala*uMalam*(.5+hs*1.5);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.07,gKt);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gKt*.72;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uMalam*.17*smoothstep(11.,0.,vY);').replace('#include <normal_fragment_maps>','normal=normalize(normal+mat3(viewMatrix)*gNw);');
  },'gedung');
  // tanah: digambar sebagai lapisan cat
  const buatTanah=(mark)=>std({roughness:.9,metalness:0,transparent:mark,depthWrite:false},s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC; varying vec4 vC; varying vec2 vP;`).replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',`#include <begin_vertex>
vC=aC*vec4(1.,1.,255.,1.); vP=position.xz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray; uniform sampler2DArray uTanah,uDet; uniform sampler2D uDr; uniform float uMalam,uWaktu,uBasah; varying vec4 vC; varying vec2 vP; float gR; vec2 gN;`).replace('#include <map_fragment>',mark?`
float ly=floor(vC.z+.5); vec3 n1=texture2D(uDr,vP/4.).rgb; if(ly>2.5){ diffuseColor=vec4(0.,0.,0.,vC.y*.9); gR=1.; } else { float aus=smoothstep(.28,.5,n1.b+.12); diffuseColor=vec4(ly<.5?vec3(.78):ly<1.5?vec3(.82,.6,.12):vec3(.06,.36,.17),vC.y*mix(.35,1.,aus)); gR=.7; } gN=vec2(0.);`:`
float ly=floor(vC.z+.5); vec4 tx=texture(uTanah,vec3(vP/8.,ly)); vec3 n1=texture2D(uDr,vP/64.).rgb, n2=texture2D(uDr,vP/12.8).rgb; gR=tx.a; gN=vec2(0.); vec3 col=tx.rgb*vC.x*mix(.8,1.12,n1.b);
if(ly>5.5&&ly<6.5){ vec2 a=texture2D(uDr,vP/16.+uWaktu*.012).rg-.5,b=texture2D(uDr,vP/9.+vec2(-uWaktu*.02,uWaktu*.009)).rg-.5; gN=(a+b)*.32; gR=.06; }
else if(ly<4.5){ float pd=smoothstep(.62,.72,n1.b*.62+n2.b*.42+uBasah*.16-.08)*step(.01,uBasah); if(ly>1.5)pd*=.75; col*=mix(1.,.36,pd); gR=mix(gR*mix(1.,.72,uBasah),.045,pd); gN=(n2.rg-.5)*.05*pd; }
{ float jr=length(vViewPosition),kd=1.-smoothstep(25.,90.,jr); float dl=ly<1.5?1.:ly>4.5&&ly<5.5?2.:0.; vec3 d1=texture(uDet,vec3(vP/(dl==1.?1.15:dl==2.?3.1:2.3),dl)).rgb; float am=ly>5.5&&ly<6.5?0.:1.; if(am>.5){ col*=1.+(d1.b-.5)*(dl==1.?.85:.8)*kd; gN+=(d1.rg-.5)*(dl==1.?.5:.75)*kd*(1.-smoothstep(.2,.05,gR)); } if(ly<1.5){ float o1=texture2D(uDr,vP/27.).b,o2=texture2D(uDr,vP.yx/7.3).b; col*=mix(1.,.72,smoothstep(.58,.74,o1)); col*=mix(1.,.8,smoothstep(.62,.8,o2)); } }
diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize(normal+mat3(viewMatrix)*vec3(gN.x,0.,gN.y));');
  },mark?'marka':'tanah');
  // benda serbaguna: warna per titik + sifat permukaan (kasar, logam, menyala, dicat)
  const benda=(key,extraV='',extraHead='',fis)=>std(fis?{fis}:{roughness:.6,metalness:0},s=>{ s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC; attribute vec4 aS; attribute vec3 aCat; varying vec3 vC; varying vec4 vS; varying float vTg; varying vec3 vPo; varying vec3 vNo; uniform float uWaktu; ${extraHead}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 cat=aCat; vC=mix(aC.rgb,aC.rgb*cat,aS.w); vS=aS; vTg=position.y; vPo=position; vNo=normal; ${extraV}`); s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray; varying vec3 vC; varying vec4 vS; varying float vTg; varying vec3 vPo; varying vec3 vNo; uniform float uMalam; uniform sampler2DArray uDet; vec3 gNw;`).replace('#include <map_fragment>',`diffuseColor.rgb=pow(vC,vec3(2.2)); gNw=vec3(0.); vec3 an=abs(vNo); vec2 du=an.y>.7?vPo.xz:an.x>an.z?vPo.zy:vPo.xy;
if(vS.y>.01&&vS.y<.04){ vec3 d=texture(uDet,vec3(vec2(atan(vPo.x,vPo.z)*.32,vPo.y*.5),3.)).rgb; diffuseColor.rgb*=.55+d.b*.95; gNw=(normalize(vec3(-vNo.z,0.,vNo.x)+1e-4)*(d.r-.5)-vec3(0.,1.,0.)*(d.g-.5))*1.6; }
else if(vS.w<.5&&vS.z<.05&&vS.y<.2){ vec3 d=texture(uDet,vec3(du/1.4,vS.x>.82&&vS.x<.87?4.:0.)).rgb; diffuseColor.rgb*=.82+d.b*.34; }
else if(vS.w>.5){ float d=texture(uDet,vec3(du/1.9,0.)).b; float kt=smoothstep(.75,.1,vPo.y)*.45*smoothstep(.3,.75,d+.15); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.1),kt); }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=vS.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=pow(vC,vec3(2.2))*vS.z*(.25+uMalam*6.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uMalam*.17*smoothstep(11.,0.,vTg);').replace('#include <normal_fragment_maps>','normal=normalize(normal+normalMatrix*gNw);'); if(!/uniform mat3 normalMatrix/.test(s.fragmentShader))s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform mat3 normalMatrix;') },key);
  M.gedung=gedung; M.tanah=buatTanah(false); M.marka=buatTanah(true); M.benda=benda('benda'); M.mobil=hp?M.benda:benda('mobil','','',1); if(!hp){ const f0=M.mobil.onBeforeCompile; M.mobil.onBeforeCompile=s=>{ f0(s); s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat=max(vS.w*.9,step(.55,vS.y)*step(vS.y,.65));') } }
  M.papan=new T.MeshStandardMaterial({map:atlasPapan(aniso),roughness:.55,emissive:0xffffff,emissiveIntensity:0}); M.papan.emissiveMap=M.papan.map;
  const daun=teksturDaun(); M.daun=new T.MeshStandardMaterial({map:daun,alphaTest:.42,side:T.DoubleSide,roughness:1,alphaToCoverage:!hp}); M.daun.onBeforeCompile=s=>{ s.uniforms.uWaktu=U.waktu;s.uniforms.uSunV=U.sunV;s.uniforms.uSunC=U.sunC; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWaktu; attribute vec3 aC3; varying vec3 vT; varying float vHu;').replace('#include <begin_vertex>',`#include <begin_vertex>
vT=aC3; vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]); vHu=fract(sin(dot(floor(ip.xz*3.),vec2(12.9,78.2)))*43758.5); float gy=sin(uWaktu*1.3+ip.x*.3+ip.z*.2+position.y*.6)*.035*max(0.,position.y-1.5); transformed.x+=gy; transformed.z+=gy*.6;`); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT; varying float vHu; uniform vec3 uSunV,uSunC;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vT*mix(vec3(1.18,1.02,.8),vec3(.82,.95,.95),vHu)*1.12;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.012);').replace('#include <emissivemap_fragment>','{ vec3 vd=normalize(-vViewPosition); float tb=pow(max(dot(vd,uSunV),0.),4.)*.5+.09; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.05,.5)*uSunC*tb*smoothstep(.35,.95,vT.g); }').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);') };
  M.daunD=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:daun,alphaTest:.42});
  M.kabel=new T.LineBasicMaterial({color:0x14161a,transparent:true,opacity:.85});
  M.std=std; return M }

// bayangan lembut di bawah kendaraan dan orang, supaya selalu menapak di jalan walau berada di tempat teduh
export class Bayang{ constructor(scene,n=190){ const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),d=g.createImageData(64,64); for(let y=0;y<64;y++)for(let x=0;x<64;x++){ const u=Math.abs(x-31.5)/32,v=Math.abs(y-31.5)/32,r=Math.min(1,Math.pow(u**4+v**4,.25)),k=1-Math.min(1,Math.max(0,(r-.45)/.55)),q=255*(1-.72*k*k*(3-2*k)),o=(y*64+x)*4; d.data[o]=d.data[o+1]=d.data[o+2]=q;d.data[o+3]=255 } g.putImageData(d,0,0);
    this.m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),n); this.m.frustumCulled=false;this.m.renderOrder=4;this.n=n;scene.add(this.m);this.e=new T.Euler;this.q=new T.Quaternion;this.M=new T.Matrix4;this.v=new T.Vector3;this.s=new T.Vector3 }
  gambar(kend,orang,O,cam){ let i=0; const t=(x,y,z,h,w,l)=>{ if(i>=this.n||Math.abs(x-cam.x)>110||Math.abs(z-cam.z)>110)return; this.q.setFromEuler(this.e.set(0,h,0));this.M.compose(this.v.set(x-O.x,y+.035,z-O.z),this.q,this.s.set(w,1,l));this.m.setMatrixAt(i++,this.M) }; for(const a of kend)t(a.x,a.y,a.z,a.h,a.K.W*(a.K.moto?1.1:1.42),a.K.L*1.14); for(const h of orang)if(!h.sembunyi&&h.pose!=='motor')t(h.x,h.y,h.z,0,.8,.8); this.m.count=i;this.m.position.set(O.x,0,O.z);this.m.instanceMatrix.needsUpdate=true } }
