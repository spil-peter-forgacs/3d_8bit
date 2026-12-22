// The place in the picture, rebuilt in three dimensions. +x is right in the picture, +z is towards the viewer.
import * as THREE from 'three';
import { G, S, rng } from './state.js';
import { Builder, M } from './builder.js';
import { A, T } from './textures.js';
import { Colliders } from './physics.js';

export const UNDER=-9, LEFT=11, RIGHT=10.5, MID=4.7;
export const MAP=['###############','#BBBB#..c#..s.#','#BBBB#.##..#..#','#BBBBD...#.##.#','#BBBB#...#....#','#BBBB#.####.#.#','#BBBB#..h...#h#','###############'];
export const cell=(c,r)=>[-30+c*4+2,-16+r*4+2];
const basic=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
const lam=(map,c=0xffffff)=>new THREE.MeshLambertMaterial({map,color:c});
function mesh(scene,geo,mat,x,y,z,shadow=true){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; scene.add(m); return m; }
const BG=(w,h,d)=>new THREE.BoxGeometry(w,h,d);

export function buildWorld(scene){
  const C=G.colliders=new Colliders(), b=new Builder(C), r=rng(5), R=(a,c)=>a+r()*(c-a);
  const W=G.world={ladders:[],dyn:{}}, light=(x,y,z,color,i,d,on)=>G.lights.push({x,y,z,color,i,d,on:on||(()=>true)});
  const powered=()=>!!S.f.power;
  const caps=[];

  // ---- limits of the playable space
  for(const w of [{x0:-34,x1:-29.6,z0:-20,z1:20},{x0:29.6,x1:34,z0:-20,z1:20},{x0:-34,x1:34,z0:-20,z1:-15.6},{x0:-34,x1:34,z0:15.6,z1:20}]) C.add({...w,y0:-1.5,y1:60});

  // ---- lower floor (with the shaft hole at x1..6 z-3..3)
  b.slab(-30,1,-16,16,0,1.4,{edges:'ens',grass:.42}); b.slab(6,30,-16,16,0,1.4,{edges:'wns',grass:.3}); b.slab(1,6,-16,-3,0,1.4,{edges:'sn'}); b.slab(1,6,3,16,0,1.4,{edges:'ns'});
  for(const [x0,x1,z0,z1] of [[.6,1,-3,3],[6,6.4,-3,3]]) b.box('metal',x0,x1,-1.4,.12,z0,z1,{solid:false});

  // ---- left upper platform on its trestle
  b.slab(-27.5,-2.5,-6,6,LEFT,1.3,{grass:.5,drip:2.4});
  for(const x of [-26,-20,-14,-9,-3.4]) for(const z of [-5,5]){ b.box('metal',x-.35,x+.35,0,LEFT-1.3,z-.35,z+.35); if(x>-26) b.beam('metal',[x,LEFT-1.5,z],[x-3,LEFT-5,z],.22); if(x<-3.4) b.beam('metal',[x,LEFT-1.5,z],[x+3,LEFT-5,z],.22); }
  for(const z of [-5,5]) b.box('metal',-10,-3,LEFT-1.75,LEFT-1.3,z-.2,z+.2,{solid:false});
  b.box('metal',-11.5,-2.6,LEFT-.02,LEFT+.05,-1.2,1.2,{solid:false,tint:.8});
  for(let i=0;i<7;i++) b.cable([-26+i*3.4,LEFT-1.4,5.2],[-22.4+i*3.4,LEFT-1.4,5.2+R(-.2,.3)],R(1,2.6),.07);
  for(let i=0;i<5;i++) b.cable([-25+i*4,LEFT-1.4,R(-4,4)],[-20+i*4,LEFT-1.4,R(-4,4)],R(1,2.4),.06);
  // two machine houses
  house(-19.5,-3.2,3.2,3.4,3); house(-15,-3.2,3.8,3.8,3);
  function house(x,z,w,h,d){ b.box('panel',x-w/2,x+w/2,LEFT,LEFT+h,z-d/2,z+d/2); b.box('stone',x-w/2-.2,x+w/2+.2,LEFT+h,LEFT+h+.35,z-d/2-.2,z+d/2+.2); b.box('moss',x-w/2-.1,x+w/2-.4,LEFT+h+.3,LEFT+h+.55,z-d/2,z+d/2,{solid:false}); b.box('metal',x-.5,x+.3,LEFT+h+.3,LEFT+h+1.1,z-.5,z+.4,{solid:false}); b.drips(x-w/2,z+d/2+.22,x+w/2,z+d/2+.22,LEFT+h+.2,.9); }
  b.rock(-19.8,LEFT+4.3,-3.4,.8,1.2,.8,{solid:false}); b.rock(-18.8,LEFT+3.9,-3.4,.7,.6,.7,{solid:false,mat:'leaf'});
  b.add('dark',new THREE.CylinderGeometry(.55,.55,.2,12),{p:[-15.1,LEFT+1,-1.65],rot:[Math.PI/2,0,0]}); b.add('metal',new THREE.TorusGeometry(.55,.12,4,12),{p:[-15.1,LEFT+1,-1.6]});
  // terminal screen
  W.screen=mesh(scene,new THREE.PlaneGeometry(1.25,1.25),basic(0xffffff,{map:A.screen}),-15.1,LEFT+2.45,-1.68,false);
  light(-15.1,LEFT+2.4,-.6,0xff8a3a,14,9,powered);
  // generator + machinery
  b.box('panel',-12.4,-9.4,LEFT,LEFT+2,-4.6,-2.4); b.box('metal',-12,-10.6,LEFT+2,LEFT+3.1,-4.2,-2.8); b.box('dark',-9.4,-8,LEFT,LEFT+1.3,-4.4,-2.6); b.cable([-9.2,LEFT+2,-3.5],[-13.1,LEFT+3,-3],.8,.09); b.cable([-9,LEFT+1.2,-3],[-6,LEFT+.2,-1.8],.4,.08);
  for(let i=0;i<3;i++) b.box('dark',-11.9+i*.8,-11.4+i*.8,LEFT+.9,LEFT+1.6,-2.42,-2.36,{solid:false,tint:.5});
  W.fuses=[0,1,2].map(i=>mesh(scene,BG(.22,.5,.14),basic(0xffc266),-11.65+i*.8,LEFT+1.25,-2.32,false));
  light(-11,LEFT+1.6,-1.6,0xffc266,10,8,powered);
  // crane
  b.box('metal',-8.6,-6.8,LEFT,LEFT+2.4,-4.8,-3.2); b.box('panel',-8.4,-7,LEFT+2.4,LEFT+3.6,-4.6,-3.4,{solid:false});
  const jib0=[-7.6,LEFT+3.2,-3.6], jib1=[-.2,LEFT+6,-1]; b.beam('metal',jib0,jib1,.28); b.beam('metal',[-7.6,LEFT+2.1,-3.6],jib1,.22); for(let i=1;i<7;i++){ const t=i/7,p=k=>jib0[k]+(jib1[k]-jib0[k])*t; b.beam('metal',[p(0),p(1),p(2)],[p(0)-.5,p(1)-1.05*(1-t),p(2)-.1],.12); }
  b.cable([-7.6,LEFT+3.6,-3.6],[-1.5,LEFT+5.6,-1.4],1.2,.05);
  W.bridge=new THREE.Group(); const br=mesh(W.bridge,BG(5,.3,2),lam(T.metal),0,-.15,0); for(const z of [-.95,.95]) mesh(W.bridge,BG(5,.35,.12),lam(T.metal,0xbbaa88),0,.05,z); scene.add(W.bridge); W.bridge.position.set(-.2,LEFT+4.6,0);
  W.bridgeCol=C.add({x0:-2.7,x1:2.3,y0:LEFT-.45,y1:LEFT-.1,z0:-1,z1:1,on:false});
  W.cable=mesh(scene,BG(.06,1,.06),basic(0x1d1e19),-.2,LEFT+5,0,false);
  b.box('metal',-5.7,-5.3,LEFT,LEFT+1,1.8,2.2); W.lever=new THREE.Group(); mesh(W.lever,BG(.08,.8,.08),lam(T.metal),0,.4,0); mesh(W.lever,BG(.2,.2,.2),basic(0xb04a48),0,.85,0); W.lever.position.set(-5.5,LEFT+1,2); W.lever.rotation.z=.6; scene.add(W.lever);
  W.birds=[]; for(const [t,o] of [[.55,0],[.72,.1],[.9,0]]){ const g=new THREE.Group(), m=basic(0x0f100d); mesh(g,BG(.16,.2,.36),m,0,.16,0,false); mesh(g,BG(.12,.12,.12),m,0,.32,.16,false); g.wing=mesh(g,BG(.6,.04,.2),m,0,.2,0,false); g.position.set(jib0[0]+(jib1[0]-jib0[0])*t,jib0[1]+(jib1[1]-jib0[1])*t+.14,jib0[2]+(jib1[2]-jib0[2])*t); g.home=g.position.clone(); g.fly=0; scene.add(g); W.birds.push(g); }

  // ---- right upper platform
  b.slab(6.5,30,-9,9,RIGHT,1.5,{grass:.5,drip:2.4});
  b.add('metal',(()=>{ const s=new THREE.Shape(); s.moveTo(2,0); s.lineTo(6.6,0); s.lineTo(6.6,-1.6); s.lineTo(2,-.2); return new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:false}); })(),{p:[0,RIGHT,-1.5],tint:.75}); C.add({x0:2,x1:6.6,y0:RIGHT-.4,y1:RIGHT,z0:-1.5,z1:1.5}); b.drips(2,1.52,6.5,1.52,RIGHT-.1,.7);
  for(const [x,z] of [[7.5,-8],[7.5,8],[13,-8],[28.6,8],[28.6,-8],[16,-8]]){ b.box('stone',x-.6,x+.6,0,RIGHT-1.5,z-.6,z+.6); b.box('moss',x-.8,x+.8,0,.5,z-.8,z+.8,{solid:false}); }
  b.box('brick',9.5,16.6,0,RIGHT-1.5,-3,-2.2); for(let i=0;i<6;i++) b.cable([7.5+i*1.6,RIGHT-1.5,8],[9.6+i*1.6,RIGHT-1.5,R(5,8)],R(1,2.4),.07);
  b.slab(10,18,8.8,13,MID,.8,{grass:.7}); b.box('brick',10.3,17.6,0,MID-.8,9.4,10.2); b.box('metal',10.4,10.9,0,MID-.8,12,12.5); b.box('metal',17,17.5,0,MID-.8,12,12.5);
  // ---- the round tower
  const tx=10.6,tz=-2.4; b.cyl('concrete',tx,tz,2.3,RIGHT,RIGHT+4.4,{n:12}); b.cyl('concrete',tx,tz,1.7,RIGHT+4.4,RIGHT+13,{n:10,tint:.85});
  disc(6.6,RIGHT+4.3,1); disc(4.9,RIGHT+7.9,.7);
  function disc(rad,y,th){ b.cyl('concrete',tx,tz,rad,y,y+th-.15,{n:20,tint:.8,solid:false}); b.cyl('moss',tx,tz,rad+.1,y+th-.15,y+th,{n:20,solid:false}); C.add({cx:tx,cz:tz,r:rad,y0:y,y1:y+th}); for(let i=0;i<20;i++){ const a=i/20*6.283,c=(i+1)/20*6.283; b.drips(tx+Math.cos(a)*(rad+.12),tz+Math.sin(a)*(rad+.12),tx+Math.cos(c)*(rad+.12),tz+Math.sin(c)*(rad+.12),y+.4,1.1); if(r()<.62&&!(i>2&&i<8)) b.rock(tx+Math.cos(a)*(rad-.5),y+th+.2,tz+Math.sin(a)*(rad-.5),R(.5,1),R(.4,.9),R(.5,1),{mat:'leaf',solid:false}); } }
  b.box('stone',tx-8,tx+7,RIGHT+12.9,RIGHT+13.9,tz-4,tz+4,{solid:false}); b.box('moss',tx-8.2,tx+7.2,RIGHT+13.7,RIGHT+14.1,tz-4.2,tz+4.2,{solid:false}); for(const z of [tz-4.2,tz+4.2]) b.drips(tx-8.2,z,tx+7.2,z,RIGHT+13.7,3); for(const x of [tx-8.2,tx+7.2]) b.drips(x,tz-4.2,x,tz+4.2,RIGHT+13.7,3);
  for(let i=0;i<5;i++) b.cable([tx-7+i*2.4,RIGHT+12.9,tz+4],[tx-4.6+i*2.4,RIGHT+12.9,tz+4],R(1,2.4),.09);
  b.rock(tx+4.6,RIGHT+10.6,tz,2,2.2,2,{mat:'leaf',solid:false}); b.rock(tx-3.7,RIGHT+10.2,tz+.6,1,1.8,1,{mat:'leaf',solid:false}); b.cable([tx+3.3,RIGHT+12.9,tz+3],[tx+3.3,RIGHT+5.3,tz+3.4],0,.08);
  for(const [a] of [[.7],[2.4],[4.72],[5.6]]){ const x=tx+Math.cos(a)*5.2,z=tz+Math.sin(a)*5.2; b.beam('metal',[x,RIGHT,z],[x,RIGHT+4.4,z],.35); C.add({x0:x-.2,x1:x+.2,y0:RIGHT,y1:RIGHT+4.4,z0:z-.2,z1:z+.2}); b.beam('metal',[x,RIGHT+3.2,z],[tx+Math.cos(a)*3.4,RIGHT+4.4,tz+Math.sin(a)*3.4],.18); }
  b.box('dark',tx-.7,tx+.7,RIGHT,RIGHT+2.5,tz+2.1,tz+2.36,{solid:false,tint:.6}); b.box('metal',tx-.9,tx-.7,RIGHT,RIGHT+2.7,tz+2,tz+2.45,{solid:false}); b.box('metal',tx+.7,tx+.9,RIGHT,RIGHT+2.7,tz+2,tz+2.45,{solid:false}); b.box('metal',tx-.9,tx+.9,RIGHT+2.5,RIGHT+2.7,tz+2,tz+2.45,{solid:false});
  // turbine
  W.fan=new THREE.Group(); for(let i=0;i<8;i++){ const g=new THREE.Group(); mesh(g,BG(.5,1.7,.06),lam(T.metal),0,1.05,0); g.children[0].rotation.y=.5; g.rotation.z=i*Math.PI/4; W.fan.add(g); } W.fan.position.set(tx-1.2,RIGHT+10.6,tz+1.9); scene.add(W.fan);
  // beacon
  const by=RIGHT+5.3,bz=tz+4.2; b.cyl('panel',tx,bz,.6,by,by+1,{n:8}); for(const [dx,dz] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]) b.beam('metal',[tx+dx,by+1,bz+dz],[tx+dx*.7,by+2.3,bz+dz*.7],.09); b.box('metal',tx-.5,tx+.5,by+2.3,by+2.45,bz-.5,bz+.5,{solid:false});
  W.beacon=mesh(scene,new THREE.OctahedronGeometry(.42),basic(0x47402d),tx,by+1.6,bz,false); W.beam=new THREE.Group(); W.beam.position.set(tx,by+1.6,bz); scene.add(W.beam); for(const s of [1,-1]){ const m=mesh(W.beam,new THREE.CylinderGeometry(2.6,.2,46,8,1,true),basic(0xffe9a0,{transparent:true,opacity:.22,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}),s*23,0,0,false); m.rotation.z=-s*Math.PI/2; m.receiveShadow=false; }
  light(tx,by+1.8,bz,0xffe9a0,60,26,()=>S.f.ending==='light'); W.beaconPos=[tx,by+1.3,bz];
  // orange holograms
  W.holo=[[2.4,RIGHT+9.5,-3,3,3,A.sigil],[-3,RIGHT+7.8,-5,3.4,1.7,A.glyphs]].map(([x,y,z,w,h,m])=>mesh(scene,new THREE.PlaneGeometry(w,h),basic(0xffffff,{map:m,transparent:true,opacity:.75,side:THREE.DoubleSide,fog:false,depthWrite:false}),x,y,z,false));
  light(2.4,RIGHT+9.5,-2.4,0xff8a3a,10,9);
  // ---- collapsed hut and boulders on the far right
  for(let i=0;i<9;i++) b.rock(R(20.5,28),RIGHT+.6,R(-7,-1.8)+(i%3),R(.9,1.6),R(.7,1.2),R(.9,1.5)); for(let i=0;i<4;i++) b.add('metal',new THREE.BoxGeometry(6.5,.16,1.3),{p:[23.2,RIGHT+3.2+i*.12,-6.2+i*1.15],rot:[0,0,.32],tint:i%2?1.5:.9});
  b.box('stone',26.4,28.4,RIGHT,RIGHT+5.6,-6.6,-4.6); b.rock(26.6,RIGHT+5.8,-5.4,2.4,.8,1.6,{mat:'moss',solid:false}); b.rock(24,RIGHT+5.2,-5.4,1.8,.6,1.3,{mat:'leaf',solid:false});
  // ---- lab under the right platform
  { const y=4.6; b.box('brick',17,28,0,y,-5.4,-5,{tint:1.5}); b.box('brick',16.6,17,0,y,-5.4,6.2,{tint:1.3}); b.box('brick',28,28.4,0,y,-5.4,6.2,{tint:1.3}); b.box('stone',16.6,28.4,y,y+.7,-5.4,6.6); b.box('moss',16.6,28.4,y+.7,y+.85,-5.4,6.8,{solid:false}); b.drips(16.6,6.7,28.4,6.7,y+.6,1.5); b.box('metal',17,28,.0,.06,-5,6,{solid:false,tint:.8});
    b.box('panel',17,18.6,0,y,5.8,6.2); b.box('panel',18.6,20.4,2.7,y,5.8,6.2); b.box('panel',20.4,28,0,1,5.8,6.2); b.box('panel',20.4,28,3.4,y,5.8,6.2); for(const x of [20.5,22.3,24.2,26.1,27.9]) b.box('metal',x-.1,x+.1,1,3.4,5.9,6.1); C.add({x0:20.4,x1:28,y0:1,y1:3.4,z0:5.9,z1:6.1});
    b.box('wood',22.5,26.5,.95,1.1,-4.6,-3.2); for(const x of [22.7,26.2]) b.box('metal',x-.1,x+.1,0,.95,-4.4,-3.4); b.box('panel',26.6,27.9,0,2.4,-2,1); b.box('panel',17.1,18,0,3,-4.6,-1); b.box('metal',17.1,17.8,0,1,1.2,3.4);
    for(let i=0;i<6;i++) b.cable([18+i*1.6,y,R(-4,5)],[20.4+i*1.2,y,R(-4,5)],R(.5,1.4),.05); b.beam('dark',[22,y,1],[22,3.3,1],.04);
    W.bulb=mesh(scene,BG(.24,.3,.24),basic(0xffc266),22,3.2,1,false); light(22,3,1,0xffb050,26,13); 
    b.box('metal',24.6,25.8,0,1,1.6,2.6); W.console=mesh(scene,BG(.7,.4,.5),basic(0xb04a48),25.2,1.25,2.1,false); light(25.2,1.6,2.1,0xe04a48,7,5);
    W.labDoor=mesh(scene,BG(1.8,2.7,.2),lam(T.metal),19.5,1.35,6); W.labCol=C.add({x0:18.6,x1:20.4,y0:0,y1:2.7,z0:5.9,z1:6.1});
    b.box('metal',20.55,20.95,1.2,1.75,6.2,6.32,{solid:false,tint:1.4}); W.pad=mesh(scene,BG(.24,.12,.04),basic(0xb04a48),20.75,1.62,6.33,false); }
  // ---- the fallen trunk: a walkable ramp
  { const a=[-7.4,-.6,-6],c=[7.4,RIGHT-.1,-6]; const g=new THREE.CylinderGeometry(1,1.45,1,9,6); const A3=new THREE.Vector3(...a),B3=new THREE.Vector3(...c),d=B3.clone().sub(A3),l=d.length(); const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); const off=new THREE.Vector3(.75,-1.05,0);
    b.add('bark',g,{m:new THREE.Matrix4().compose(A3.clone().add(B3).multiplyScalar(.5).add(off),q,new THREE.Vector3(1,l,1.25)),tint:1.15});
    b.beam('moss',[a[0]+.4,a[1]+.05,-6],[c[0],c[1]-.1,-6],.3,{w2:1.5}); C.ramp({x0:a[0],z0:-6,x1:c[0],z1:-6,y0:a[1]+.15,y1:c[1]+.1,w:1.05,th:2.2});
    for(let i=0;i<16;i++){ const t=r(); b.sprite('grass',a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t+.1,-6+R(-.7,.7),.6,.5); } for(let i=0;i<5;i++) b.beam('bark',[-7,.4,-6],[-8.5-r(),R(-.3,1.4),-6+R(-2,2)],.35); }

  // ---- lower-level dressing
  for(const [x,y,z,rx,ry,rz,m] of [[-23.5,1.5,-3,3,2.6,3,'leaf'],[-26.5,2.4,1.5,2.6,3,3,'moss'],[-20.6,.7,-5,2,1.6,2,'leaf'],[-27,1.6,-9,3,2.4,3],[-17.6,.6,-9.5,1.6,1.3,1.6],[-27.5,1.2,8,2.4,2,2.6,'leaf'],[13,.4,-12,1.8,1.2,1.5],[27.6,.8,-12,2.2,1.8,2.2,'leaf'],[24,.5,12,1.6,1.1,1.3],[-2.5,.4,12,1.4,.9,1.3,'leaf'],[8,.3,13.6,1.2,.8,1.1]]) b.rock(x,y,z,rx,ry,rz,{mat:m});
  for(let i=0;i<70;i++){ const x=R(-29,29),z=R(-15,15); if(x>0&&x<7&&z>-4&&z<4||x>16&&x<29&&z>-6&&z<7) continue; b.sprite('fern',x,-.05,z,1.8,.9); }
  b.box('brick',-19,-16.4,0,2.2,7.2,7.6); b.box('brick',-13,-10,0,1.4,10,10.5); b.box('brick',-8,-7.4,0,1.8,9,13);
  // Sable's camp
  b.add('cloth',new THREE.ConeGeometry(2,2.6,4),{p:[-19.6,1.3,2.6],rot:[0,.78,0],tint:[.45,.33,.2]}); C.add({x0:-20.8,x1:-18.4,y0:0,y1:2.2,z0:1.4,z1:3.8}); b.box('wood',-15.4,-13.8,0,.8,4.6,5.6); for(let i=0;i<6;i++){ const a=i*1.05; b.rock(-16.6+Math.cos(a)*.65,.08,2.4+Math.sin(a)*.65,.2,.18,.2,{solid:false}); }
  fire(-16.6,.1,2.4); fire(17.4,RIGHT,5.4); for(let i=0;i<6;i++){ const a=i*1.05; b.rock(17.4+Math.cos(a)*.65,RIGHT+.05,5.4+Math.sin(a)*.65,.2,.18,.2,{solid:false}); } b.beam('bark',[15.4,RIGHT+.25,6.6],[16.4,RIGHT+.25,7.6],.4);
  function fire(x,y,z){ const g=new THREE.Group(); for(let i=0;i<4;i++){ const m=mesh(g,BG(.24,.5,.24),basic([0xe8873a,0xffc266,0xb5562c,0xffe98a][i]),Math.cos(i*1.6)*.16,.25,Math.sin(i*1.6)*.16,false); m.ph=i*2; } g.position.set(x,y,z); scene.add(g); (W.fires??=[]).push(g); light(x,y+.9,z,0xff9a4a,16,10); }
  // crates for hitting
  W.crates=[]; [[-24.5,0,11],[-23.2,0,11.6],[-5,0,8],[-4.2,0,13],[9,0,6],[11,0,4],[22,RIGHT,6.6],[27,RIGHT,3],[-25.5,LEFT,-4],[-24.6,LEFT,-4.6],[15.6,MID,12],[14,0,-11],[-10,0,-12]].forEach(([x,y,z],i)=>crate('cr'+i,x,y,z)); 
  function crate(id,x,y,z){ const m=mesh(scene,BG(.8,.8,.8),lam(T.wood),x,y+.4,z); m.rotation.y=r()*.6-.3; const c=C.add({x0:x-.42,x1:x+.42,y0:y,y1:y+.8,z0:z-.42,z1:z+.42}); W.crates.push({id,m,c,x,y:y+.4,z}); }
  G.syncs.push(()=>W.crates.forEach(k=>{ k.m.visible=k.c.on=!S.picked[k.id]; }));

  // ---- cliffs left and right, low rocks front and back
  b.box('dark',-34,-29.4,-3,LEFT+3,-17,17,{solid:false}); b.box('dark',29.4,34,-3,RIGHT+3,-17,17,{solid:false}); for(let i=0;i<34;i++){ const s=i%2?1:-1; b.rock(s*R(29.6,32),R(-1,16),R(-17,17),R(1.4,3),R(1.6,3.4),R(1.6,3.4),{solid:false,mat:r()<.3?'moss':'dark'}); }
  for(let i=0;i<26;i++){ const s=i%2?1:-1; b.rock(R(-30,30),R(-.8,.3),s*R(16,17.6),R(1,2.6),R(.5,1.4),R(.8,1.8),{solid:false,mat:r()<.5?'moss':'stone'}); }
  b.box('panel',-29.6,-28.2,LEFT-.5,LEFT+4.5,-2,2); W.leftLamps=[0,1,2].map(i=>mesh(scene,BG(.1,.8,.4),basic(0xe8703a),-28.14,LEFT+1+i*1.2,.4,false)); light(-27.4,LEFT+2,.4,0xff7a3a,8,7); b.box('stone',-30,-27.4,LEFT-1.3,LEFT,-6,6);

  // ---- the wider swamp: giant trunks fading into the haze
  for(let i=0;i<46;i++){ const a=r()*6.283,d=R(44,105),x=Math.cos(a)*d,z=Math.sin(a)*d; if(z>22&&Math.abs(x)<34||z<0&&x>-15&&x<9) continue; const w=R(1.6,5.5); b.add('trunk',new THREE.CylinderGeometry(w*.75,w*1.3,90,8,1),{p:[x,25,z],rot:[R(-.06,.06),0,R(-.09,.09)]}); if(r()<.6) b.beam('trunk',[x,R(10,30),z],[x+R(-24,24),R(24,48),z+R(-8,8)],w*.4); }
  for(const [x,z,w,t] of [[-20,-26,4,.1],[-12,-34,3.2,.16],[24,-30,5,-.05],[7,-62,3,.03],[-9,-70,3.4,.05],[-38,-20,5,.02],[38,-22,5,-.04],[-44,14,5,0],[44,12,5,.05]]) b.add('trunk',new THREE.CylinderGeometry(w*.7,w*1.25,80,9,1),{p:[x,24,z],rot:[0,0,-t]});
  b.add('dark',new THREE.CylinderGeometry(150,150,1,24),{p:[0,-10.8,0],tint:1.5}); 
  for(let i=0;i<30;i++){ const x=R(-55,55),z=-R(20,60),y=R(-3,9); b.rock(x,y-6,z,R(4,11),R(5,9),R(3,6),{solid:false,mat:'moss',tint:.7}); }
  // canopy and hanging vines
  for(let i=0;i<60;i++){ const a=r()*6.283,d=R(17,48),x=Math.cos(a)*d*1.15,z=Math.sin(a)*d; if(z>26&&Math.abs(x)<30) continue; b.rock(x,R(31,37),z,R(4,9),R(1.6,4),R(4,8),{solid:false,mat:'dark',tint:.75}); if(r()<.8) b.sprite('vine',x+R(-3,3),R(18,24),z+R(-3,3),3,R(9,14),{tint:.8}); }
  for(let i=0;i<9;i++) b.cable([R(-34,-20),R(22,29),R(-16,10)],[R(-6,14),R(24,30),R(-16,6)],R(3,7),.12);
  for(const [x,y,z] of [[-3,LEFT-1.3,4],[7,RIGHT-1.5,-4],[18,RIGHT-1.5,9.2],[-14,LEFT-1.3,-6.2],[-22,LEFT-1.3,6.2],[28,RIGHT-1.5,9.2],[12,MID-.8,13.2]]) b.sprite('vine',x,y-5,z,1.6,5,{tint:.9});

  // ---- undercroft
  const top=-1.3; b.box('stone',-30.5,30.5,UNDER-1,UNDER,-16.5,16.5,{tint:.6});
  const open=(c,q)=>MAP[q]?.[c]&&MAP[q][c]!=='#';
  for(let q=0;q<8;q++) for(let c=0;c<15;c++){ const [x,z]=cell(c,q);
    if(!open(c,q)){ let n=false; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) n||=open(c+i,q+j); if(n){ b.box('brick',x-2,x+2,UNDER,top,z-2,z+2,{tint:.8+r()*.25}); } continue; }
    const boss=MAP[q][c]==='B', shaft=c===8&&(q===3||q===4)||c===7&&(q===3||q===4);
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) if(!open(c+i,q+j)){ const nx=x+i*2,nz=z+j*2; if(r()<.6) b.box('dark',nx-(i?.25:R(.3,1.4)),nx+(i?.25:R(.3,1.4)),UNDER,UNDER+R(.2,.8),nz-(j?.25:R(.3,1.4)),nz+(j?.25:R(.3,1.4)),{solid:false}); if(r()<.6) b.drips(nx-(i*.05)-(j?2:0),nz-(j*.05)-(i?2:0),nx-(i*.05)+(j?2:0),nz-(j*.05)+(i?2:0),top,R(1,4)); if(r()<.35) b.beam('metal',[nx-i*.15-(j?2:0),UNDER+3,nz-j*.15-(i?2:0)],[nx-i*.15+(j?2:0),UNDER+3,nz-j*.15+(i?2:0)],.22); }
    if(!boss&&!shaft){ b.box('metal',x-2,x+2,UNDER+4.4,UNDER+4.8,z-2,z+2,{tint:.7}); if(r()<.5) b.cable([x-2,UNDER+4.4,z+R(-1,1)],[x+2,UNDER+4.4,z+R(-1,1)],R(.4,1.1),.06); }
    if(r()<.7) b.sprite('fern',x+R(-1.5,1.5),UNDER-.05,z+R(-1.5,1.5),1.4,.7,{tint:.7});
    if((c+q)%3===0&&!boss) { caps.push([x+R(-1.3,1.3),UNDER,z+R(-1.3,1.3)]); light(x,UNDER+3.2,z,(c*q)%2?0xffb050:0xc05040,12,9); b.box('glow',x-.12,x+.12,UNDER+4.1,UNDER+4.4,z-.12,z+.12,{solid:false,tint:(c*q)%2?[1,.55,.2]:[.6,.12,.1]}); } }
  // arena pillars + roots
  for(const [x,z] of [[-22,-6],[-22,6],[-14,-6],[-14,6]]) b.cyl('concrete',x,z,.9,UNDER,top,{n:8,tint:.8});
  for(let i=0;i<14;i++){ const a=i/14*6.283; b.cable([-24+Math.cos(a)*1,UNDER+R(3,6),Math.sin(a)*1.4],[-24+Math.cos(a)*R(3,7),UNDER+.1,Math.sin(a)*R(4,9)],-.8,.28,'bark',.8); }
  b.cyl('bark',-24.6,0,1.3,UNDER,top,{top:2.6,n:9}); W.rootHeart=mesh(scene,new THREE.OctahedronGeometry(.5),basic(0x93a860),-23.1,UNDER+1.6,0,false); W.rootPos=[-23.1,UNDER+1.4,0];
  light(-22,UNDER+3,0,0xe8873a,30,18,()=>!S.f.ending); light(-22,UNDER+3,0,0x93e860,60,24,()=>S.f.ending==='root');
  for(const z of [-10,10]) light(-18,UNDER+4,z,0xb05030,16,12);
  light(-14,UNDER+4.5,0,0xffb878,40,20,()=>!S.f.ending); light(-28,UNDER+4,-8,0xe8873a,18,12); light(-28,UNDER+4,8,0xe8873a,18,12);
  W.gate=mesh(scene,BG(.4,7.6,4),lam(T.metal),-10,UNDER+3.8,-2); W.gateCol=C.add({x0:-10.2,x1:-9.8,y0:UNDER,y1:top,z0:-4,z1:0}); W.gateEye=mesh(scene,BG(.5,.4,.4),basic(0xb04a48),-10,UNDER+1.9,-2,false); W.gatePos=[-9.7,UNDER+1.5,-2];
  // grate over the shaft
  W.grate=new THREE.Group(); for(let i=0;i<9;i++) mesh(W.grate,BG(.14,.14,6),lam(T.metal),1.3+i*.55,-.15,0); for(let i=0;i<5;i++) mesh(W.grate,BG(5,.14,.14),lam(T.metal),3.5,-.2,-2.6+i*1.3); scene.add(W.grate); W.grateCol=C.add({x0:1,x1:6,y0:-.3,y1:-.08,z0:-3,z1:3});

  // ---- ladders: n = direction the climber hangs on
  const ladder=(x,z,y0,y1,nx,nz)=>{ const w=.45; for(const s of [-w,w]) b.box('metal',x+nz*s-.06,x+nz*s+.06,y0,y1+.9,z+nx*s-.06,z+nx*s+.06,{solid:false,tint:1.3}); for(let y=y0+.3;y<y1+.8;y+=.4) b.box('metal',x-Math.abs(nz)*w-.03,x+Math.abs(nz)*w+.03,y-.04,y+.04,z-Math.abs(nx)*w-.03,z+Math.abs(nx)*w+.03,{solid:false,tint:1.5}); W.ladders.push({x,z,y0,y1,nx,nz}); };
  ladder(-23.5,6.35,0,LEFT,0,1); ladder(-10.5,6.35,0,LEFT,0,1); ladder(13.4,9.35,MID,RIGHT,0,1); ladder(18.35,11,0,MID,1,0); ladder(5.7,0,UNDER,0,-1,0); ladder(tx+2.8,tz+6.35,RIGHT,RIGHT+5.3,0,1);

  // ---- glowcaps (pickable)
  caps.push([-24,LEFT,1],[-6,LEFT,-4.8],[13.5,RIGHT,5],[14.3,RIGHT,6.2],[21,RIGHT,3],[25,RIGHT,1.4],[8,RIGHT,-7.6],[-22,0,7.6],[-21,0,-8],[-11,0,3.4],[-8.6,0,-9],[-1,0,4.5],[9,0,10],[14,0,1],[12,MID,10.6],[-28,0,13],[26,0,9.4],[20,0,-9],[8,RIGHT+5.3,-6],[-14,UNDER,-12],[-26,UNDER,11]);
  W.caps=caps.map(([x,y,z],i)=>{ const g=new THREE.Group(); for(const k of [0,Math.PI/2]){ const m=mesh(g,new THREE.PlaneGeometry(.9,.9),W.capMat??=new THREE.MeshBasicMaterial({map:A.cap,alphaTest:.5,side:THREE.DoubleSide}),0,.45,0,false); m.rotation.y=k+.4; } g.position.set(x,y,z); scene.add(g); return {id:'cap'+i,g,x,y,z}; });
  G.syncs.push(()=>W.caps.forEach(c=>c.g.visible=!S.picked[c.id]));

  // light shafts
  W.shafts=[]; const sm=new THREE.MeshBasicMaterial({map:A.shaft,transparent:true,opacity:.17,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}); for(const [x,z,w,h] of [[-4,-8,7,36],[1,-14,9,40],[-14,-13,5,36],[19,-13,6,36],[4,6,5,34],[-22,9,4,34],[24,4,4,32]]){ const m=mesh(scene,new THREE.PlaneGeometry(w,h),sm,x,h/2-2,z,false); m.receiveShadow=false; m.renderOrder=5; W.shafts.push(m); }
  b.finish(scene);

  // reflect story flags in the scenery
  G.syncs.push(()=>{ const f=S.f; W.fuses.forEach((m,i)=>m.visible=(f.fusesIn||0)>i); W.screen.material.color.set(f.power?0xffffff:0x3a2a20); W.bridgeCol.on=!!f.bridge; W.lever.rotation.z=f.bridge?-.6:.6; if(!W.anim) W.bridge.position.y=f.bridge?LEFT-.1:LEFT+4.6;
    W.labDoor.visible=W.labCol.on=!f.lab; W.pad.material.color.set(f.lab?0x93a860:f.power?0xe8873a:0x3a1a1c); W.grate.visible=W.grateCol.on=!f.grate; W.console.material.color.set(f.grate?0x6b7a48:0xe04a48); W.gate.visible=W.gateCol.on=!f.gate; W.gateEye.visible=!f.gate;
    W.beam.visible=f.ending==='light'; W.beacon.material.color.set(f.ending==='light'?0xfff0b0:0x47402d); W.rootHeart.visible=f.ending==='root'; const g=f.ending==='root'; M.leaf.color.set(g?0xa8ffa0:0xffffff); M.moss.color.set(g?0xb8f0a0:0xffffff); M.grass.color.set(g?0xa0ff90:0xffffff); M.drip.color.set(g?0xb0f0a0:0xffffff); M.fern.color.set(g?0x90ff90:0xffffff); });
}
