// Bahan (material) bersama + seragam siang/malam
import * as T from 'three';
import { teksturKota, teksturTanah, derau, atlasPapan, teksturDaun, teksturWajah } from './tekstur.js';
import { NLAPIS } from './lapis.js';
export const U={ malam:{value:0}, waktu:{value:0}, basah:{value:.55}, angin:{value:1} };
export const M={};
export function buatBahan(aniso){
  const kota=teksturKota(aniso), tanah=teksturTanah(aniso), dr=derau();
  const std=(o,f,key)=>{ const m=new T.MeshStandardMaterial(o); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uMalam:U.malam,uWaktu:U.waktu,uBasah:U.basah,uKota:{value:kota.t},uTanah:{value:tanah},uSel:{value:kota.cells},uDr:{value:dr}}); f(s) }; m.customProgramCacheKey=()=>key; return m };
  // gedung
  const gedung=std({roughness:.9,metalness:0},s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec2 aUv; attribute vec4 aC; attribute vec4 aL; varying vec2 vU; varying vec4 vC; flat varying float vK; varying float vL; varying float vY;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vU=aUv; vC=aC; vK=floor(aC.a*255.+.5)/255.; vL=aL.x*255.; vY=position.y;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray; uniform sampler2DArray uKota; uniform vec2 uSel[${NLAPIS}]; uniform float uMalam; varying vec2 vU; varying vec4 vC; flat varying float vK; varying float vL; varying float vY; float gMask; vec3 gEm;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`).replace('#include <map_fragment>',`
vec4 tx=texture(uKota,vec3(vU,floor(vL+.5))); gMask=tx.a; vec3 tint=pow(vC.rgb,vec3(2.2)); diffuseColor.rgb=tx.rgb*mix(tint,vec3(1.),gMask*.85);
diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.6,vY));
vec2 sel=floor(vU*uSel[int(vL+.5)]); float hs=h21(sel+vK*97.13+.37), nyala=step(vK<.002?2.:.52,hs); vec3 wl=mix(vec3(1.,.72,.38),vec3(.86,.93,1.),step(.86,h21(sel+vK*31.7+3.1)));
gEm=tx.rgb*wl*gMask*nyala*uMalam*(.5+hs*1.5);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.13,step(.8,gMask));').replace('#include <metalnessmap_fragment>','float metalnessFactor=step(.8,gMask)*.55;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uMalam*.17*smoothstep(11.,0.,vY);');
  },'gedung');
  // tanah: digambar sebagai lapisan cat
  const buatTanah=(mark)=>std({roughness:.9,metalness:0,transparent:mark,depthWrite:false},s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC; varying vec4 vC; varying vec2 vP;`).replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',`#include <begin_vertex>
vC=aC*vec4(1.,1.,255.,1.); vP=position.xz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray; uniform sampler2DArray uTanah; uniform sampler2D uDr; uniform float uMalam,uWaktu,uBasah; varying vec4 vC; varying vec2 vP; float gR; vec2 gN;`).replace('#include <map_fragment>',mark?`
float ly=floor(vC.z+.5); vec3 n1=texture2D(uDr,vP/4.).rgb; if(ly>2.5){ diffuseColor=vec4(0.,0.,0.,vC.y*.9); gR=1.; } else { float aus=smoothstep(.28,.5,n1.b+.12); diffuseColor=vec4(ly<.5?vec3(.78):ly<1.5?vec3(.82,.6,.12):vec3(.06,.36,.17),vC.y*mix(.35,1.,aus)); gR=.7; } gN=vec2(0.);`:`
float ly=floor(vC.z+.5); vec4 tx=texture(uTanah,vec3(vP/8.,ly)); vec3 n1=texture2D(uDr,vP/64.).rgb, n2=texture2D(uDr,vP/12.8).rgb; gR=tx.a; gN=vec2(0.); vec3 col=tx.rgb*vC.x*mix(.8,1.12,n1.b);
if(ly>5.5&&ly<6.5){ vec2 a=texture2D(uDr,vP/16.+uWaktu*.012).rg-.5,b=texture2D(uDr,vP/9.+vec2(-uWaktu*.02,uWaktu*.009)).rg-.5; gN=(a+b)*.32; gR=.06; }
else if(ly<4.5){ float pd=smoothstep(.62,.72,n1.b*.62+n2.b*.42+uBasah*.16-.08)*step(.01,uBasah); if(ly>1.5)pd*=.75; col*=mix(1.,.36,pd); gR=mix(gR*mix(1.,.72,uBasah),.045,pd); gN=(n2.rg-.5)*.05*pd; }
diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize(normal+mat3(viewMatrix)*vec3(gN.x,0.,gN.y));');
  },mark?'marka':'tanah');
  // benda serbaguna: warna per titik + sifat permukaan (kasar, logam, menyala, dicat)
  const benda=(key,extraV='',extraHead='')=>std({roughness:.6,metalness:0},s=>{ s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC; attribute vec4 aS; attribute vec3 aCat; varying vec3 vC; varying vec4 vS; varying float vTg; uniform float uWaktu; ${extraHead}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 cat=aCat; vC=mix(aC.rgb,aC.rgb*cat,aS.w); vS=aS; vTg=position.y; ${extraV}`); s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vC; varying vec4 vS; varying float vTg; uniform float uMalam;`).replace('#include <map_fragment>','diffuseColor.rgb=pow(vC,vec3(2.2));').replace('#include <roughnessmap_fragment>','float roughnessFactor=vS.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=pow(vC,vec3(2.2))*vS.z*(.25+uMalam*6.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uMalam*.17*smoothstep(11.,0.,vTg);') },key);
  M.gedung=gedung; M.tanah=buatTanah(false); M.marka=buatTanah(true); M.benda=benda('benda');
  M.papan=new T.MeshStandardMaterial({map:atlasPapan(aniso),roughness:.55,emissive:0xffffff,emissiveIntensity:0}); M.papan.emissiveMap=M.papan.map;
  const daun=teksturDaun(); M.daun=new T.MeshStandardMaterial({map:daun,alphaTest:.42,side:T.DoubleSide,roughness:.85}); M.daun.onBeforeCompile=s=>{ s.uniforms.uWaktu=U.waktu; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWaktu; attribute vec3 aC3; varying vec3 vT;').replace('#include <begin_vertex>',`#include <begin_vertex>
vT=aC3; vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]); float gy=sin(uWaktu*1.3+ip.x*.3+ip.z*.2+position.y*.6)*.035*max(0.,position.y-1.5); transformed.x+=gy; transformed.z+=gy*.6;`); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vT;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);') };
  M.daunD=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:daun,alphaTest:.42});
  M.kabel=new T.LineBasicMaterial({color:0x14161a,transparent:true,opacity:.85});
  M.wajah=teksturWajah(); M.std=std; return M }
