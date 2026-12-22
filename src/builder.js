// Collects static geometry per material and merges it into a few draw calls.
import * as THREE from 'three';
import { T, A } from './textures.js';
import { rng } from './state.js';
const V=THREE.Vector3, up=new V(0,1,0);
export const M={};
for(const k in T) M[k]=new THREE.MeshLambertMaterial({map:T[k],vertexColors:true});
for(const k of ['grass','fern','drip','vine','cap','web']) M[k]=new THREE.MeshLambertMaterial({map:A[k],vertexColors:true,alphaTest:.5,side:THREE.DoubleSide});
for(const k of ['grass','fern','drip','vine','web']) M[k].onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; // foliage is lit from above on both sides
M.cap.emissive=new THREE.Color(1,1,1); M.cap.emissiveMap=A.cap; M.cap.emissiveIntensity=.7;
M.glow=new THREE.MeshBasicMaterial({vertexColors:true});
const box=new THREE.BoxGeometry(1,1,1).toNonIndexed(), plane=new THREE.PlaneGeometry(1,1).toNonIndexed();
const TX={trunk:[4,8]};
export class Builder{
  constructor(G,seed=99){ this.col=G; this.r=rng(seed); this.b={}; }
  add(mat,geo,{p=[0,0,0],rot=[0,0,0],s=[1,1,1],tint=1,uv='world',upN=false,m}={}){
    const g=geo.index?geo.toNonIndexed():geo.clone();
    m=m||new THREE.Matrix4().compose(new V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new V(...s));
    g.applyMatrix4(m); g.computeVertexNormals(); const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv.array;
    const B=this.b[mat]??={p:[],n:[],u:[],c:[]}, c=Array.isArray(tint)?tint:[tint,tint,tint], [tw,th]=TX[mat]||[2,2];
    for(let i=0;i<P.length/3;i+=3){ const nx=Math.abs(N[i*3]),ny=Math.abs(N[i*3+1]),nz=Math.abs(N[i*3+2]);
      for(let j=i;j<i+3;j++){ const x=P[j*3],y=P[j*3+1],z=P[j*3+2]; B.p.push(x,y,z); upN?B.n.push(0,1,0):B.n.push(N[j*3],N[j*3+1],N[j*3+2]); B.c.push(...c);
        if(uv==='keep') B.u.push(U[j*2],U[j*2+1]); else if(ny>=nx&&ny>=nz) B.u.push(x/tw,z/th); else if(nx>=nz) B.u.push(z/tw,y/th); else B.u.push(x/tw,y/th); } }
  }
  box(mat,x0,x1,y0,y1,z0,z1,o={}){ this.add(mat,box,{p:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],s:[x1-x0,y1-y0,z1-z0],rot:o.rot,tint:o.tint??(.88+this.r()*.2)}); if(o.solid!==false) return this.col.add({x0,x1,y0,y1,z0,z1}); }
  cyl(mat,cx,cz,r,y0,y1,o={}){ this.add(mat,new THREE.CylinderGeometry(o.top??r,r,y1-y0,o.n??10),{p:[cx,(y0+y1)/2,cz],tint:o.tint??1}); if(o.solid!==false) return this.col.add({cx,cz,r,y0,y1}); }
  beam(mat,a,b,w,o={}){ const A=new V(...a),B=new V(...b),d=B.clone().sub(A),l=d.length(); const q=new THREE.Quaternion().setFromUnitVectors(up,d.normalize());
    this.add(mat,box,{m:new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),q,new V(w,l,o.w2??w)),tint:o.tint??1}); }
  rock(x,y,z,rx,ry,rz,o={}){ const g=new THREE.IcosahedronGeometry(1,1),P=g.attributes.position,s=this.r()*99; for(let i=0;i<P.count;i++){ const a=P.getX(i),b=P.getY(i),c=P.getZ(i),k=1+.22*Math.sin(a*5+s)*Math.cos(b*4+s*2)+.12*Math.sin(c*9+s); P.setXYZ(i,a*k,b*k,c*k); }
    this.add(o.mat||'stone',g,{p:[x,y,z],s:[rx,ry,rz],rot:[0,this.r()*6,0],tint:o.tint??(.8+this.r()*.3)}); if(o.solid!==false) this.col.add({x0:x-rx*.75,x1:x+rx*.75,y0:y-ry*.8,y1:y+ry*.8,z0:z-rz*.75,z1:z+rz*.75}); }
  cable(a,b,sag,w=.05,mat='dark',tint=.6){ const pts=[]; for(let i=0;i<=9;i++){ const t=i/9; pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t]); } for(let i=0;i<9;i++) this.beam(mat,pts[i],pts[i+1],w,{tint}); return pts; }
  sprite(mat,x,y,z,w,h,o={}){ const a=o.a??this.r()*3; for(const k of o.single?[0]:[0,Math.PI/2]) this.add(mat,plane,{p:[x,y+h/2,z],s:[w,h,1],rot:[0,a+k,0],uv:'keep',upN:true,tint:o.tint??(.75+this.r()*.45)}); }
  drips(x0,z0,x1,z1,y,h){ // hanging moss fringe between two points
    const l=Math.hypot(x1-x0,z1-z0), n=Math.max(1,Math.round(l/4)), a=Math.atan2(-(z1-z0),x1-x0);
    for(let i=0;i<n;i++){ const t=(i+.5)/n, hh=h*(.7+this.r()*.7); this.add('drip',plane,{p:[x0+(x1-x0)*t,y-hh/2,z0+(z1-z0)*t],s:[l/n,hh,1],rot:[0,a,0],uv:'keep',upN:true,tint:.7+this.r()*.4}); } }
  // The signature look: stone deck, crusty moss lip, fringe hanging off the edges
  slab(x0,x1,z0,z1,y,th,{edges='nsew',grass=.5,mat='stone',drip=1.6}={}){
    this.box(mat,x0,x1,y-th,y-.22,z0,z1,{solid:false,tint:.8}); this.box('moss',x0,x1,y-.22,y,z0,z1,{solid:false,tint:1}); this.col.add({x0,x1,y0:y-th,y1:y,z0,z1});
    const E={n:[x0,z0,x1,z0,0,-1],s:[x0,z1,x1,z1,0,1],w:[x0,z0,x0,z1,-1,0],e:[x1,z0,x1,z1,1,0]};
    for(const k of edges){ const [a,b,c,d,nx,nz]=E[k], l=Math.hypot(c-a,d-b); this.drips(a+nx*.24,b+nz*.24,c+nx*.24,d+nz*.24,y-.15,drip);
      for(let s=0;s<l;){ const w=.5+this.r()*1.1, t=(s+w/2)/l, px=a+(c-a)*t, pz=b+(d-b)*t, h=.25+this.r()*.4, o=.12+this.r()*.2, i=.15+this.r()*.5; s+=w;
        const hx=nx?(o+i)/2:w/2, hz=nz?(o+i)/2:w/2, ox=nx*(o-i)/2, oz=nz*(o-i)/2; this.box('moss',px+ox-hx,px+ox+hx,y-h,y+.03+this.r()*.09,pz+oz-hz,pz+oz+hz,{solid:false}); } }
    const n=(x1-x0)*(z1-z0)*grass|0; for(let i=0;i<n;i++){ const s=.3+this.r()*.5; this.sprite('grass',x0+this.r()*(x1-x0),y-.03,z0+this.r()*(z1-z0),s*1.2,s); } }
  finish(scene){ for(const k in this.b){ const B=this.b[k],g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));
      const m=new THREE.Mesh(g,M[k]); m.castShadow=!['glow','grass','fern','vine','drip','cap','trunk','web'].includes(k); m.receiveShadow=k!=='glow'; m.name=k; scene.add(m); } }
}
