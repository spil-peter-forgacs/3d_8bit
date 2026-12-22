// People, creatures, projectiles and particles.
import * as THREE from 'three';
import { G, S, clamp, wrap, rng } from './state.js';
import { T, faceTex } from './textures.js';
import { UNDER, cell } from './world.js';
import { sfx } from './audio.js';
const unit=new THREE.BoxGeometry(1,1,1), lam=(c,map=T.cloth)=>new THREE.MeshLambertMaterial({color:c,map}), glow=c=>new THREE.MeshBasicMaterial({color:c});
const part=(p,m,w,h,d,x,y,z)=>{ const o=new THREE.Mesh(unit,m); o.scale.set(w,h,d); o.position.set(x,y,z); o.castShadow=true; p.add(o); return o; };
const pivot=(p,x,y,z)=>{ const g=new THREE.Group(); g.position.set(x,y,z); p.add(g); return g; };

export function figure(o){ // hooded / coated villager, 1.75m tall before scale
  const g=new THREE.Group(), c=lam(o.coat), c2=lam(o.trim), sk=lam(o.skin), dk=lam(0x26241e);
  g.legs=[-.14,.14].map(x=>{ const v=pivot(g,x,.62,0); part(v,dk,.2,.62,.24,0,-.31,0); return v; });
  part(g,c,.62,.35,.42,0,.62,0); part(g,c,.54,.5,.36,0,1.02,0); part(g,c2,.57,.1,.39,0,.82,0); part(g,c2,.62,.14,.42,0,1.26,0);
  g.arms=[-.35,.35].map(x=>{ const v=pivot(g,x,1.24,0); part(v,c,.16,.5,.2,0,-.24,0); part(v,sk,.14,.13,.16,0,-.54,0); return v; });
  const h=g.head=pivot(g,0,1.32,0); const face=new THREE.MeshLambertMaterial({map:faceTex(o.face)}), hm=lam(o.hairCol);
  const hd=new THREE.Mesh(unit,[sk,sk,hm,sk,face,hm]); hd.scale.set(.38,.4,.36); hd.position.y=.2; hd.castShadow=true; h.add(hd);
  if(o.hood){ part(h,c,.5,.16,.48,0,.44,-.03); part(h,c,.07,.44,.46,-.23,.2,-.03); part(h,c,.07,.44,.46,.23,.2,-.03); part(h,c,.46,.44,.08,0,.2,-.23); part(h,c,.2,.2,.24,0,.5,-.24); }
  else part(h,hm,.42,.1,.4,0,.42,0);
  if(o.pack){ const m=lam(0x70623f,T.wood); part(g,m,.5,.6,.3,0,1.05,-.33); part(g,lam(0x8a5a3a),.56,.18,.2,0,1.42,-.34); }
  if(o.apron) part(g,lam(0x8a5a3a),.4,.6,.04,0,.75,.22);
  if(o.lamp){ part(g.arms[1],glow(0xffe98a),.16,.2,.16,0,-.74,.06); part(g.arms[1],dk,.2,.05,.2,0,-.62,.06); g.arms[1].fixed=-.7; }
  g.scale.setScalar(o.scale||1); return g;
}
export function tockModel(){ const g=new THREE.Group(), m=lam(0xd0c8a0,T.metal), geo=new THREE.IcosahedronGeometry(1,1); const b=new THREE.Mesh(geo,m); b.scale.set(.95,.9,.85); b.position.y=1.15; b.castShadow=true; g.add(b); g.head=b;
  part(g,lam(0xffffff,T.moss),.9,.25,.8,-.1,1.95,-.1); part(g,lam(0x26241e),.7,.36,.1,0,1.25,.78); g.eyes=[-.17,.17].map(x=>part(g,glow(0xffe98a),.13,.16,.06,x,1.26,.84)); for(const x of [-.5,.5]) part(g,lam(0x625b3e,T.metal),.35,.5,.5,x,.25,.1); part(g,lam(0x484835,T.metal),.08,.8,.08,.4,2.3,0); part(g,glow(0xb04a48),.14,.14,.14,.4,2.7,0); g.arms=[]; g.legs=[]; return g; }

// ------------------------------------------------------------------ creatures
const KIND={
  crawler:{hp:34,r:.4,h:.6,speed:3.7,dmg:8,reach:1.35,sight:11,scrap:1,wind:.32,cool:.9},
  husk:{hp:70,r:.42,h:1.8,speed:2.1,dmg:15,reach:1.75,sight:13,scrap:2,wind:.55,cool:1.1},
  moth:{hp:26,r:.4,h:.6,speed:2.6,dmg:9,reach:10,sight:15,scrap:1,wind:.6,cool:1.9,fly:1.9},
  warden:{hp:320,r:1.3,h:3.4,speed:2.7,dmg:18,reach:3.4,sight:40,scrap:12,wind:.8,cool:1},
};
function model(t){ const g=new THREE.Group(), d=lam(0x4a4334,T.bark), rag=lam(0x6a5a40), e=glow(0xff9a4a); g.legs=[];
  if(t==='crawler'){ part(g,d,.6,.32,.8,0,.38,0); part(g,lam(0x7a3d26),.42,.2,.5,0,.58,-.1); part(g,d,.4,.3,.3,0,.36,.5); for(const x of [-.12,.12]) part(g,e,.09,.09,.05,x,.42,.66); for(let i=0;i<6;i++){ const s=i%2?1:-1,v=pivot(g,s*.3,.4,-.3+(i>>1)*.3); part(v,d,.5,.07,.07,s*.25,.1,0); part(v,d,.07,.5,.07,s*.5,-.13,0); g.legs.push(v); } }
  if(t==='husk'){ for(const x of [-.16,.16]){ const v=pivot(g,x,.75,0); part(v,d,.18,.75,.2,0,-.37,0); g.legs.push(v); } part(g,rag,.62,.5,.4,0,.85,0); part(g,rag,.7,.5,.46,0,1.25,.08); g.arms=[-.42,.42].map(x=>{ const v=pivot(g,x,1.42,.1); part(v,d,.16,.95,.16,0,-.45,0); part(v,d,.26,.2,.2,0,-.95,.05); return v; }); const h=g.head=pivot(g,0,1.5,.22); part(h,d,.36,.4,.36,0,.16,0); for(const x of [-.09,.09]) part(h,e,.08,.08,.04,x,.2,.19); for(const [x,r] of [[-.2,.5],[.2,-.5],[.08,-.2]]) part(h,d,.07,.5,.07,x,.55,-.05).rotation.z=r; }
  if(t==='moth'){ part(g,rag,.26,.3,.6,0,.3,0); part(g,d,.24,.24,.2,0,.36,.36); for(const x of [-.08,.08]) part(g,e,.08,.08,.05,x,.4,.47); g.wings=[-1,1].map(s=>{ const v=pivot(g,s*.1,.42,0); part(v,lam(0xa4966c,T.leaf),.75,.04,.6,s*.4,0,0); return v; }); }
  if(t==='warden'){ const mt=lam(0xf0e4b8,T.panel), ms=lam(0xffffff,T.moss); for(const x of [-.6,.6]){ const v=pivot(g,x,1.2,0); part(v,mt,.6,1.2,.7,0,-.6,0); part(v,d,.8,.25,.95,0,-1.08,.1); g.legs.push(v); } part(g,mt,2,1.5,1.3,0,1.95,0); part(g,ms,2.2,.35,1.5,0,2.8,0); g.core=part(g,glow(0xe8873a),.6,.6,.15,0,1.95,.65); part(g,d,.9,.12,.2,0,2.35,.68); part(g,d,.9,.12,.2,0,1.55,.68); g.arms=[-1.35,1.35].map(x=>{ const v=pivot(g,x,2.6,0); part(v,mt,.6,1.1,.6,0,-.5,0); part(v,d,.75,1,.75,0,-1.4,.15); part(v,ms,.8,.25,.8,0,.1,0); return v; }); const h=g.head=pivot(g,0,2.95,.3); part(h,d,.7,.6,.6,0,.25,0); for(const x of [-.18,.18]) part(h,e,.15,.1,.05,x,.28,.32); for(const [x,r] of [[-.4,.7],[.4,-.7],[-.15,.25],[.2,-.3]]) part(h,d,.1,1.1,.1,x,.8,-.1).rotation.z=r; }
  g.mats=[]; g.traverse(o=>o.material&&!g.mats.includes(o.material)&&g.mats.push(o.material)); return g; }

const SPAWN=[['crawler',-25,0,-11.6],['crawler',-21.5,0,-13],['crawler',-18.6,0,-13.6],['moth',12,0,-13],['husk',24,0,-11.5]];
for(const [t,c,r] of [['husk',10,3],['husk',13,2],['husk',10,6],['husk',6,2],['husk',6,4],['crawler',7,1],['crawler',12,4],['crawler',13,6],['crawler',11,5],['crawler',7,6],['moth',10,1],['moth',6,6],['moth',13,4],['warden',2.4,3.5]]){ const [x,z]=cell(c,r); SPAWN.push([t,x+.3,UNDER,z+.3]); }
export function spawnAll(scene){ for(const e of G.enemies) scene.remove(e.m); G.enemies.length=0; SPAWN.forEach(([t,x,y,z],i)=>{ const id='en'+i; if(!S.killed[id]) spawn(scene,t,x,y,z,id); }); G.shots.forEach(s=>scene.remove(s.m)); G.shots.length=0; }
export function spawn(scene,t,x,y,z,id=null){ const K=KIND[t], m=model(t); scene.add(m); const e={id,t,K,x,y:y+(K.fly||0),z,hx:x,hz:z,vy:0,r:K.r,h:K.h,hp:K.hp,ground:true,st:'idle',c:Math.random()*2,yaw:Math.random()*6,m,flash:0,ph:Math.random()*9,kx:0,kz:0}; m.position.set(e.x,e.y,e.z); G.enemies.push(e); return e; }

export function updateEnemies(dt,P,scene,hooks){
  let hunting=false;
  for(const e of [...G.enemies]){
    const K=e.K, dx=P.x-e.x, dz=P.z-e.z, dy=P.y-e.y, d=Math.hypot(dx,dz), far=d>45||Math.abs(dy)>14; e.m.visible=!far; if(far) continue;
    e.c-=dt; e.flash-=dt; e.see=(e.see||0)-dt; const boss=e.t==='warden';
    if(e.see<=0){ e.see=.25; const v=boss?(S.f.gate&&P.x<-10.6&&P.y<-3):d<K.sight&&Math.abs(dy)<(K.fly?6:2.5)&&G.colliders.sees({x:e.x,y:e.y+K.h*.8,z:e.z},{x:P.x,y:P.y+1.4,z:P.z});
      if(v&&P.hpAlive){ if(e.st==='idle'){ e.st='chase'; sfx.growl(); if(boss) hooks.boss(e); } e.lost=5; } else e.lost=(e.lost||0)-.25; if(e.st==='chase'&&e.lost<=0&&!boss) e.st='idle'; }
    if(boss&&!P.hpAlive) e.st='idle';
    if(e.st!=='idle') hunting=true;
    let vx=0,vz=0,face=Math.atan2(dx,dz);
    if(e.st==='idle'){ if(e.c<0){ e.c=1+Math.random()*3; const a=Math.random()*6.28; e.w=Math.random()<.5||boss?null:[e.hx+Math.cos(a)*2.2,e.hz+Math.sin(a)*2.2]; } if(e.w){ const wx=e.w[0]-e.x,wz=e.w[1]-e.z,l=Math.hypot(wx,wz); if(l>.3){ vx=wx/l*K.speed*.3; vz=wz/l*K.speed*.3; face=Math.atan2(wx,wz); } } else face=e.yaw; }
    else if(e.st==='chase'){ const keep=K.fly?6:K.reach*.75; if(d>keep){ vx=dx/d*K.speed; vz=dz/d*K.speed; } else if(K.fly&&d<4){ vx=-dx/d*K.speed; vz=-dz/d*K.speed; }
      if(e.side>0){ e.side-=dt; const t=vx; vx=vx*.3-vz*e.sd; vz=vz*.3+t*e.sd; }
      if(boss&&e.c<0){ const mv=d<4?'slam':Math.random()<.5?'charge':'volley'; e.mv=mv; e.st='wind'; e.c=mv==='slam'?.75:.9; sfx.growl(); }
      else if(!boss&&d<K.reach&&e.c<0&&(K.fly||Math.abs(dy)<1.6)){ e.st='wind'; e.c=K.wind; } }
    else if(e.st==='wind'){ if(e.c<0){ e.st='strike'; e.c=boss&&e.mv==='charge'?1.1:.22; e.did=false; e.dir=[dx/(d||1),dz/(d||1)]; } }
    else if(e.st==='strike'){
      if(boss){ if(e.mv==='charge'){ vx=e.dir[0]*11; vz=e.dir[1]*11; face=Math.atan2(vx,vz); if(!e.did&&d<2.1&&Math.abs(dy)<2.5){ e.did=true; hooks.hurt(K.dmg,e.dir[0]*9,e.dir[1]*9); } }
        else if(!e.did){ e.did=true; if(e.mv==='slam'){ sfx.slam(); G.shake=.5; ring(scene,e.x,e.y+.15,e.z); } else for(let i=-1;i<=1;i++) shoot(scene,e,P,i*.2,9,14); } }
      else if(!e.did){ e.did=true; if(K.fly) shoot(scene,e,P,0,9,K.dmg); else if(d<K.reach+.35&&Math.abs(dy)<1.7) hooks.hurt(K.dmg,dx/d*4,dz/d*4); }
      if(e.c<0){ e.st='chase'; e.c=boss?(e.hp<K.hp/2?.7:1.3)+Math.random()*.6:K.cool; } }
    if(boss&&e.hp<K.hp/2&&!e.called){ e.called=true; hooks.say('The Rootwarden shrieks. Something answers from the walls.'); for(const [x,z] of [[-25,-9],[-25,9]]){ const n=spawn(scene,'crawler',x,UNDER,z); n.st='chase'; n.lost=20; } }
    e.kx*=Math.exp(-7*dt); e.kz*=Math.exp(-7*dt); vx+=e.kx; vz+=e.kz;
    if(K.fly){ const nx=e.x+vx*dt,nz=e.z+vz*dt; if(!G.colliders.blocked(nx,e.y,e.z,.4,.5)) e.x=nx; else bump(e); if(!G.colliders.blocked(e.x,e.y,nz,.4,.5)) e.z=nz; else bump(e); const ty=(e.st==='idle'?G.colliders.ground(e.x,e.y,e.z,.3)+K.fly:P.y+1.5)+Math.sin(G.time*3+e.ph)*.2; e.y+=clamp(ty-e.y,-2,2)*dt; }
    else { if((vx||vz)&&e.ground){ const l=Math.hypot(vx,vz), g=G.colliders.ground(e.x+vx/l*.7,e.y,e.z+vz/l*.7,.2); if(g<e.y-1.2){ vx=vz=0; if(e.st==='idle') e.w=null; } } if(G.colliders.move(e,vx*dt,vz*dt,dt)){ bump(e); if(e.st==='idle') e.w=null; if(boss&&e.st==='strike'&&e.mv==='charge'&&e.c<.9){ e.c=-1; sfx.slam(); G.shake=.35; } } }
    e.yaw+=clamp(wrap(face-e.yaw),-7*dt,7*dt);
    // pose
    const m=e.m, sp=Math.hypot(vx,vz), k=G.time*(e.t==='crawler'?16:boss?6:7)+e.ph; m.position.set(e.x,e.y,e.z); m.rotation.y=e.yaw; m.legs.forEach((l,i)=>{ if(e.t==='crawler') l.rotation.y=Math.sin(k+i*2)*.35*Math.min(1,sp); else l.rotation.x=Math.sin(k+i*Math.PI)*.5*Math.min(1,sp); });
    m.arms?.forEach((a,i)=>{ const t=e.st==='wind'?-2.4:e.st==='strike'?-.4:e.st==='chase'?-1:-.1; a.rotation.x+=(t+Math.sin(k+i*Math.PI)*.15-a.rotation.x)*Math.min(1,dt*10); }); m.wings?.forEach((w,i)=>w.rotation.z=Math.sin(G.time*22)*.7*(i?1:-1)); if(e.t==='crawler') m.rotation.x=e.st==='wind'?-.35:0;
    for(const q of m.mats) if(q.emissive) q.emissive.setHex(e.flash>0?0xb09060:0);
  }
  // shots and shockwaves
  for(let i=G.shots.length-1;i>=0;i--){ const s=G.shots[i]; s.life-=dt; if(s.ring){ s.rad+=9*dt; s.m.scale.set(s.rad,1,s.rad); const d=Math.hypot(P.x-s.x,P.z-s.z); if(!s.did&&Math.abs(d-s.rad)<.7&&P.y<s.y+.55){ s.did=true; hooks.hurt(18,(P.x-s.x)/d*6,(P.z-s.z)/d*6); } }
    else { s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; s.m.position.set(s.x,s.y,s.z); s.m.rotation.x+=dt*9; if(Math.hypot(P.x-s.x,P.z-s.z)<.5&&s.y>P.y&&s.y<P.y+1.8){ hooks.hurt(s.dmg,s.vx*.3,s.vz*.3); s.life=0; } else if(G.colliders.solid(s.x,s.y,s.z)){ s.life=0; burst(s.x,s.y,s.z,5,[1,.5,.2]); } }
    if(s.life<=0){ scene.remove(s.m); G.shots.splice(i,1); } }
  return hunting;
}
function bump(e){ if(!(e.side>0)){ e.side=.5+Math.random()*.5; e.sd=Math.random()<.5?-1:1; } }
const shotMat=glow(0xffc266), ringGeo=new THREE.CylinderGeometry(1,1,.3,20,1,true), ringMat=new THREE.MeshBasicMaterial({color:0xe8873a,side:THREE.DoubleSide});
function shoot(scene,e,P,a,v,dmg){ sfx.spit(); const y=e.y+e.h*.6,dx=P.x-e.x,dz=P.z-e.z,dy=P.y+1.2-y,l=Math.hypot(dx,dy,dz),c=Math.cos(a),s=Math.sin(a); const m=new THREE.Mesh(unit,shotMat); m.scale.setScalar(.22); scene.add(m); G.shots.push({x:e.x+dx/l*e.r,y,z:e.z+dz/l*e.r,vx:(dx*c-dz*s)/l*v,vz:(dx*s+dz*c)/l*v,vy:dy/l*v,dmg,m,life:4}); }
function ring(scene,x,y,z){ const m=new THREE.Mesh(ringGeo,ringMat); m.position.set(x,y,z); scene.add(m); G.shots.push({ring:1,x,y,z,rad:1,m,life:1.1}); }
G.shots=[];
export function damage(scene,e,n,kx,kz,hooks){ if(e.hp<=0) return; e.hp-=n; e.flash=.12; const w=e.t==='warden'?0:1; e.kx+=kx*w; e.kz+=kz*w; sfx.hit(); burst(e.x,e.y+e.h*.6,e.z,7,[.9,.55,.25]); if(e.st==='idle'&&e.t!=='warden'){ e.st='chase'; e.lost=6; } if(w&&e.st==='wind'&&n>20){ e.st='chase'; e.c=.5; }
  if(e.hp<=0){ sfx.die(); burst(e.x,e.y+e.h*.5,e.z,e.t==='warden'?90:22,[.45,.4,.28]); scene.remove(e.m); G.enemies.splice(G.enemies.indexOf(e),1); if(e.id) S.killed[e.id]=1; hooks.killed(e); } }

// ------------------------------------------------------------------ particles
const N=520, MOTES=170, pos=new Float32Array(N*3), colr=new Float32Array(N*3), vel=[]; let pts, cur=0;
export function initParticles(scene){ const r=rng(3); for(let i=0;i<N;i++){ vel.push({x:0,y:0,z:0,l:0,p:r()*9}); pos[i*3+1]=-99; if(i<MOTES){ colr.set([.95,.85,.5],i*3); } }
  const mat=new THREE.PointsMaterial({size:.05,vertexColors:true,sizeAttenuation:true}); mat.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','gl_PointSize=clamp(gl_PointSize,1.,3.);\n#include <fog_vertex>'); };
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(colr,3)); pts=new THREE.Points(g,mat); pts.frustumCulled=false; scene.add(pts); }
export function burst(x,y,z,n,c){ for(let k=0;k<n;k++){ const i=MOTES+(cur++%(N-MOTES)),v=vel[i]; v.x=(Math.random()-.5)*6; v.y=Math.random()*5; v.z=(Math.random()-.5)*6; v.l=.5+Math.random()*.7; const s=.6+Math.random()*.6; pos.set([x,y,z],i*3); colr.set(c.map(a=>a*s),i*3); } }
export function updateParticles(dt,P){ for(let i=0;i<N;i++){ const v=vel[i],j=i*3; if(i<MOTES){ if(Math.abs(pos[j]-P.x)>14||Math.abs(pos[j+1]-P.y)>9||Math.abs(pos[j+2]-P.z)>14){ pos[j]=P.x+(Math.random()-.5)*26; pos[j+1]=P.y+(Math.random()-.4)*14; pos[j+2]=P.z+(Math.random()-.5)*26; } pos[j]+=Math.sin(G.time*.5+v.p)*.25*dt; pos[j+1]+=Math.sin(G.time*.3+v.p*3)*.2*dt; pos[j+2]+=Math.cos(G.time*.4+v.p)*.25*dt; }
    else if(v.l>0){ v.l-=dt; v.y-=12*dt; pos[j]+=v.x*dt; pos[j+1]+=v.y*dt; pos[j+2]+=v.z*dt; if(v.l<=0) pos[j+1]=-99; } } pts.geometry.attributes.position.needsUpdate=true; pts.geometry.attributes.color.needsUpdate=true; }
