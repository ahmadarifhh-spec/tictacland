// Pekerja latar: jala navigasi Recast di sekitar pemain dan pencarian rute (recast-navigation-js, MIT).
import Impl from '../vendor/recast/wasm.js';
import { init, NavMeshQuery } from '../vendor/recast/core.js';
import { generateSoloNavMesh } from '../vendor/recast/generators.js';
const siap=init(Impl); let jala=null,q=null,x0=0,z0=0;
onmessage=async e=>{ const m=e.data; try{ await siap;
  if(m.bangun){ const {R,cx,cz,kotak,poli,air}=m,P=[],I=[]; const t0=performance.now();
    const quad=(a,b,c,d)=>{const n=P.length/3;P.push(...a,...b,...c,...d);I.push(n,n+2,n+1,n,n+3,n+2)};
    const A=new Set(air),n=R/2; for(let i=-n;i<n;i++)for(let j=-n;j<n;j++){ if(A.has(i*1000+j))continue; const x=i*4,z=j*4; quad([x,0,z],[x+4,0,z],[x+4,0,z+4],[x,0,z+4]) }
    const T=1.3, dinding=(ax,az,bx,bz)=>quad([ax,0,az],[bx,0,bz],[bx,T,bz],[ax,T,az]);
    for(let i=0;i<kotak.length;i+=5){ const [x,z,w,d,a]=kotak.subarray(i,i+5),c=Math.cos(a),s=Math.sin(a),V=(u,v)=>[x+u*c-v*s,z+u*s+v*c],k=[V(-w,-d),V(w,-d),V(w,d),V(-w,d)]; quad(...k.map(p=>[p[0],T,p[1]])); k.forEach((p,i)=>{const r=k[(i+1)%4];dinding(p[0],p[1],r[0],r[1])}) }
    for(const p of poli)for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;dinding(p[i],p[i+1],p[j],p[j+1])}
    const cs=.35,r=generateSoloNavMesh(new Float32Array(P),new Uint32Array(I),{cs,ch:.2,walkableHeight:9,walkableRadius:1,walkableClimb:1,walkableSlopeAngle:40,minRegionArea:20,mergeRegionArea:30,maxEdgeLen:40,bounds:[[-R*2,-.5,-R*2],[R*2,T+.5,R*2]]});
    if(r.success){ q&&q.destroy();jala&&jala.destroy();jala=r.navMesh;q=new NavMeshQuery(jala);x0=cx;z0=cz } postMessage({jadi:r.success,cx,cz,R,ms:performance.now()-t0,galat:r.error}) }
  else if(m.cari&&q){ const [ax,az,bx,bz]=m.cari,h={x:2.5,y:.5,z:2.5},r=q.computePath({x:ax-x0,y:0,z:az-z0},{x:bx-x0,y:0,z:bz-z0},{halfExtents:h}); postMessage({id:m.id,rute:r.success&&r.path.length>1?r.path.map(p=>[p.x+x0,p.z+z0]):null}) } else postMessage({id:m.id,rute:null})
 }catch(g){ postMessage({id:m.id,rute:null,galat:String(g&&g.message||g)}) } };
