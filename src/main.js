import * as THREE from 'three';
import { G, S, freshState, setState, clamp, lerp, wrap } from './state.js';
import { PAL, hex } from './palette.js';
import { buildWorld, LEFT, RIGHT, UNDER } from './world.js';
import { spawnAll, updateEnemies, damage, initParticles, updateParticles, burst } from './actors.js';
import { buildStory, objective, sideQuests, dialogue, NAMES, SHOP, CODE, bark, logText } from './story.js';
import * as ui from './ui.js';
import { initAudio, applyVolume, sfx, tickMusic } from './audio.js';
import { SLOTS, saveTo, peek, loadFrom, latest, options, saveOptions } from './save.js';
import { T, A } from './textures.js';

// ------------------------------------------------------------------ renderer: draw small, snap to the palette, scale up
const canvas=document.getElementById('view'), renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.BasicShadowMap; renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(72,16/9,.05,220); cam.rotation.order='YXZ'; scene.add(cam);
const HAZE=new THREE.Color('#bdb081'), MURK=new THREE.Color('#17160f'), GREEN=new THREE.Color('#9fae78'), WARM=new THREE.Color('#cdb880'); scene.fog=new THREE.FogExp2(HAZE.clone(),.017);
const hemi=new THREE.HemisphereLight(0xe8dcb0,0x8a7c58,2.2), sun=new THREE.DirectionalLight(0xffeec0,2.6); const fill=new THREE.DirectionalLight(0xd8c890,1.15); fill.position.set(-14,14,40); scene.add(hemi,sun,sun.target,fill); sun.position.set(14,60,-16); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-40,right:40,top:34,bottom:-34,near:5,far:110}); sun.shadow.bias=-.002; sun.shadow.normalBias=.05;
const sky=new THREE.Mesh(new THREE.SphereGeometry(180,24,12),new THREE.MeshBasicMaterial({map:A.sky,side:THREE.BackSide,fog:false,depthWrite:false})); sky.renderOrder=-10; scene.add(sky);
const lamps=Array.from({length:6},()=>{ const l=new THREE.PointLight(0xffffff,0,10,1.6); scene.add(l); return l; }), hand=new THREE.PointLight(0xffe2a0,0,16,1.4); cam.add(hand); hand.position.set(.3,-.1,-.2);
let rt; const post=new THREE.ShaderMaterial({ uniforms:{t:{value:null},res:{value:new THREE.Vector2()},pal:{value:PAL.map(h=>new THREE.Vector3(...hex(h).map(v=>v/255)))},dith:{value:1}}, depthTest:false,
  vertexShader:'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader:`varying vec2 u; uniform sampler2D t; uniform vec2 res; uniform vec3 pal[${PAL.length}]; uniform float dith;
  float bayer(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return float(m[i.x+i.y*4])/16.-.47; }
  void main(){ vec2 p=floor(u*res); vec3 c=texture2D(t,(p+.5)/res).rgb; c=c/(1.+max(vec3(0.),c-.75)); c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
    vec2 v=u-.5; c*=1.-dot(v,v)*.45; c+=bayer(p)*.085*dith; vec3 b=pal[0]; float bd=99.; for(int i=0;i<${PAL.length};i++){ vec3 d=(c-pal[i])*vec3(.9,1.2,.8); float k=dot(d,d); if(k<bd){ bd=k; b=pal[i]; } } gl_FragColor=vec4(b,1.); }` });
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),post), qs=new THREE.Scene(), qc=new THREE.Camera(); quad.frustumCulled=false; qs.add(quad);
function resize(){ const w=innerWidth,h=innerHeight,rh=options.pixels,rw=Math.round(rh*w/h); renderer.setPixelRatio(1); renderer.setSize(w,h,false); rt?.dispose(); rt=new THREE.WebGLRenderTarget(rw,rh,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}); post.uniforms.t.value=rt.texture; post.uniforms.res.value.set(rw,rh); post.uniforms.dith.value=options.dither?1:0; cam.aspect=w/h; cam.updateProjectionMatrix(); }
addEventListener('resize',resize); resize();
function render(){ renderer.setRenderTarget(rt); renderer.render(scene,cam); renderer.setRenderTarget(null); renderer.render(qs,qc); }

// ------------------------------------------------------------------ player
const P={x:0,y:0,z:0,vy:0,r:.34,h:1.7,ground:true,yaw:0,pitch:0,bob:0,swing:0,cool:0,hurt:0,kx:0,kz:0,lad:null,hpAlive:true,inv:0,safe:0};
G.shake=0; let bossRef=null, prompt=null, target=null, tension=false, autoT=0, talkNpc=null;
buildWorld(scene); buildStory(scene); initParticles(scene);
const W=G.world;
// what you hold
const held=new THREE.Group(); cam.add(held); const lm=(c,m=T.metal)=>{ const k=new THREE.MeshLambertMaterial({color:c,map:m,emissive:0x3a3424,emissiveMap:m}); k.color.multiplyScalar(1.7); return k; }, hb=(g,m,w,h,d,x,y,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); g.add(o); return o; };
const wrench=new THREE.Group(), gun=new THREE.Group(); held.add(wrench,gun); hb(wrench,lm(0xffffff),.045,.5,.045,0,.12,0); hb(wrench,lm(0xc8b890),.15,.08,.06,0,.38,0); hb(wrench,lm(0xc8b890),.05,.12,.06,-.055,.45,0); hb(wrench,lm(0xc8b890),.05,.09,.06,.055,.44,0); hb(wrench,lm(0x3a3a34,T.cloth),.12,.12,.14,0,-.08,0); hb(wrench,lm(0x3a3a34,T.cloth),.13,.13,.4,.02,-.12,.22);
hb(gun,lm(0xffffff),.1,.12,.5,0,0,-.1); const coil=hb(gun,new THREE.MeshBasicMaterial({color:0x8fc4c4}),.07,.07,.26,0,.09,-.14); hb(gun,lm(0xb5562c),.14,.04,.1,0,0,-.34); hb(gun,lm(0x3a3a34,T.cloth),.13,.13,.4,.02,-.09,.2);
const bolt=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,1),new THREE.MeshBasicMaterial({color:0xbfe8e8,fog:false})); bolt.visible=false; scene.add(bolt);

const sync=()=>{ G.syncs.forEach(s=>s()); renderer.shadowMap.needsUpdate=true; };
const capture=()=>{ S.pos=[P.x,P.y,P.z]; S.yaw=P.yaw; S.pitch=P.pitch; };
function enter(){ P.x=S.pos[0]; P.y=S.pos[1]; P.z=S.pos[2]; P.yaw=S.yaw; P.pitch=S.pitch; Object.assign(P,{vy:0,ground:true,lad:null,hpAlive:true,hurt:0,kx:0,kz:0,inv:1,cool:0,swing:0}); bossRef=null; talkNpc=null; W.anim=null; G.shake=0; spawnAll(scene); sync(); ui.clear(); ui.showHud(true); G.mode='play'; ui.fade(0); lock(); }
function autosave(){ if(!P.hpAlive||P.lad||!P.ground||bossRef) return false; capture(); saveTo('auto',objective().t); ui.toast('Autosaved'); return true; }

// ------------------------------------------------------------------ the api story.js calls into
G.api={ toast:ui.toast, say:ui.say, sync, autosave,
  quest(t){ ui.toast(t); sfx.quest(); },
  talk(id){ const n=G.npcs.find(n=>n.id===id); talkNpc=n; n.bark=40; ui.say(''); G.mode='dialog'; showNode(n,id); },
  read(L,term){ G.mode='panel'; ui.panel(L[0],L.slice(1).map(t=>`<p>${ui.esc(t).replace(/\n/g,'<br>')}</p>`).join(''),[{t:'Close',num:false,fn:close}],close,term?'term':''); },
  keypad(){ G.mode='panel'; ui.keypad(()=>{ S.f.lab=1; S.f.code=1; sync(); sfx.gate(); close(); G.api.quest('The laboratory opens'); autosave(); },close,CODE); },
  ladder(l,top){ P.lad=l; P.vy=0; P.x=l.x+l.nx*.42; P.z=l.z+l.nz*.42; P.y=top?l.y1-.9:l.y0+.1; if(top){ P.yaw=Math.atan2(l.nx,l.nz); P.pitch=-.5; } sfx.rung(); },
  rest(){ S.hp=S.maxHp; S.en=S.maxEn; sfx.heal(); capture(); saveTo('auto',objective().t); ui.toast('Rested. Game saved'); },
  ending(k){ if(G.mode!=='play') return; G.mode='cut'; ui.fade(1,900); sfx.power(); setTimeout(()=>{ S.f.ending=k; S.f.heart=0; sync(); G.shake=.4; ui.fade(0,900); G.mode='panel'; const body=k==='light'?['The Heart settles into the glass and the lamp opens like an eye. For the first time in nine nights, Hollowroot has a shadow again.','Below, something in the roots goes quiet. Not dead, only tired. It has been tired before.']:['The root closes around the Heart, gently, the way a hand closes around a hand. Green runs up through the bark and out into the moss.','Above, the last lamp of Hollowroot stays dark. By morning people will be packing. By spring the platforms will be flowers.'];
      ui.panel(k==='light'?'The lamp is lit':'The root remembers',body.map(b=>`<p>${b}</p>`).join('')+'<p class="hint">You have finished the story. The world stays open: go and talk to people.</p>',[{t:'Keep walking',num:false,fn(){ close(); autosave(); }}],()=>{ close(); autosave(); }); },1000); } };
function showNode(n,id){ const node=dialogue(id); ui.dialog(NAMES[n.id],node,n.pitch,o=>{ if(!o){ close(); return; } o.do?.(); if(o.shop) shop(n); else if(o.go) showNode(n,o.go); else close(); }); }
function shop(n){ ui.panel('Sable\'s blanket',`<p>You have ${S.inv.scrap} scrap.</p>`,[...SHOP.map(i=>{ const own=i.once&&S.f[i.once]; return { t:`${i.t}: ${own?'owned':i.c+' scrap'}. ${i.d}`, dim:own||S.inv.scrap<i.c, fn(){ S.inv.scrap-=i.c; i.once?S.f[i.once]=1:i.do(); sfx.pick(); shop(n); } }; }),{t:'Done',fn:()=>showNode(n,n.id)}],close); }
function close(){ ui.clear(); talkNpc=null; G.mode='play'; G.keys={}; lock(); }

// ------------------------------------------------------------------ menus
const when=d=>new Date(d.when).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}), dur=s=>`${s/3600|0}h ${s/60%60|0}m`;
const slotName=s=>s==='auto'?'Autosave':`Slot ${s}`;
function titleMenu(){ G.mode='title'; talkNpc=null; ui.showHud(false); ui.fade(0); document.exitPointerLock?.(); const l=latest(); ui.title([...(l?[{t:'Continue',fn(){ loadFrom(l); enter(); }}]:[]),{t:'New game',fn:newGame},...(l?[{t:'Load game',fn:()=>slots(false,titleMenu)}]:[]),{t:'Settings',fn:()=>settings(titleMenu)},{t:'Controls',fn:()=>controls(titleMenu)}]); }
function newGame(){ setState(freshState()); enter(); ui.say('You wake on cold metal. Somebody is calling from beside the tower.'); }
function slots(saving,back){ ui.panel(saving?'Save game':'Load game','',[...SLOTS.filter(s=>!saving||s!=='auto').map(s=>{ const d=peek(s); return { t:`${slotName(s)}: ${d?`${d.title}, ${dur(d.playtime)}, ${when(d)}`:'empty'}`, dim:!saving&&!d, fn(){ if(saving){ capture(); saveTo(s,objective().t); ui.toast('Saved to '+slotName(s)); slots(true,back); } else { loadFrom(s); enter(); } } }; }),{t:'Back',fn:back}],back); }
function settings(back,sel=0){ const it=(t,k,vals,fmt=v=>v)=>{ const go=d=>{ const i=vals.indexOf(options[k]); options[k]=vals[(i+d+vals.length)%vals.length]; saveOptions(); applyVolume(); resize(); render(); settings(back,rows.indexOf(o)); }; const o={t:`${t}: ${fmt(options[k])}`,fn:()=>go(1),adj:go}; return o; }, pc=v=>Math.round(v*100)+'%', V=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1];
  const rows=[it('Pixel size','pixels',[180,216,270,360],v=>({180:'huge',216:'large',270:'medium',360:'fine'}[v])),it('Dithering','dither',[true,false],v=>v?'on':'off'),it('Mouse speed','sens',[.4,.6,.8,1,1.3,1.6,2],pc),it('Music and wind','music',V,pc),it('Sound effects','sfx',V,pc),{t:'Back',fn:back}]; ui.panel('Settings','',rows,back); for(let i=0;i<sel;i++) ui.menuKey('ArrowDown'); }
function controls(back){ ui.panel('Controls',[['W A S D','walk'],['Mouse','look (or drag, if the browser refuses mouse capture)'],['E','talk, use, climb'],['Left click','attack'],['1, 2 or wheel','wrench, arc projector'],['Q','eat a glowcap'],['Shift','run'],['Space','jump, or let go of a ladder'],['F','hand lamp'],['J','journal'],['F5, F9','quick save, quick load'],['Esc','pause, save, load']].map(([k,t])=>`<p><span class="key">${k}</span> ${t}</p>`).join(''),[{t:'Back',num:false,fn:back}],back); }
function pause(){ G.mode='pause'; document.exitPointerLock?.(); ui.panel('Paused',`<p>${ui.esc(objective().t)}</p>`,[{t:'Resume',fn:close},{t:bossRef?'Save game (not during this fight)':P.lad||!P.ground?'Save game (stand still first)':'Save game',dim:!!bossRef||!!P.lad||!P.ground,fn:()=>slots(true,pause)},{t:'Load game',fn:()=>slots(false,pause)},{t:'Settings',fn:()=>settings(pause)},{t:'Controls',fn:()=>controls(pause)},{t:'Quit to title',fn:titleMenu}],close); }
function journal(){ G.mode='panel'; const o=objective(), sq=sideQuests(); ui.panel('Journal',`<p><span class="key">${ui.esc(o.t)}</span><br>${ui.esc(o.d)}</p>${sq.map(([t,d])=>`<p class="${d?'done':''}">${ui.esc(t)}</p>`).join('')}<p>Carrying: ${S.inv.glowcap} glowcaps, ${S.inv.scrap} scrap${S.inv.fuse?`, ${S.inv.fuse} fuses`:''}${S.f.metIlse?', wrench':''}${S.f.gun?', arc projector':''}${S.f.coat?', padded coat':''}${S.f.seal&&!S.f.gate?', the Warden\'s seal':''}${S.f.heart?', the Heart':''}</p>`,[...S.logs.map(k=>({t:'Read: '+logText(k)[0],fn(){ ui.panel(logText(k)[0],logText(k).slice(1).map(t=>`<p>${ui.esc(t).replace(/\n/g,'<br>')}</p>`).join(''),[{t:'Back',num:false,fn:journal}],journal); }})),{t:'Close',fn:close}],close); }
function die(){ P.hpAlive=false; G.mode='dead'; bossRef=null; sfx.die(); document.exitPointerLock?.(); const l=latest(); ui.panel('You fall in the damp','<p>The moss is softer than it looks.</p>',[...(l?[{t:'Wake at the last save',fn(){ loadFrom(l); S.hp=Math.max(S.hp,60); enter(); }}]:[{t:'Start again',fn:newGame}]),{t:'Quit to title',fn:titleMenu}]); }

// ------------------------------------------------------------------ input
let dragging=false; const locked=()=>document.pointerLockElement===canvas;
function lock(){ try { canvas.requestPointerLock?.()?.catch?.(()=>{}); } catch {} }
document.addEventListener('pointerlockchange',()=>{ if(!locked()&&['play','dialog'].includes(G.mode)&&document.hasFocus()&&!G.noPause){ if(G.mode==='dialog') close(); pause(); } });
document.addEventListener('pointerlockerror',()=>{ if(G.mode==='play') ui.say('Click the picture to look around with the mouse.'); });
addEventListener('blur',()=>{ G.keys={}; if(G.mode==='play'&&!G.noPause) pause(); });
addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return; const k=e.code; if(['Space','ArrowUp','ArrowDown','Tab','F5','F9','Backspace'].includes(k)) e.preventDefault(); initAudio(); const m=G.mode;
  if(m==='play'){ if(e.repeat) return; G.keys[k]=true; if(k==='KeyE') target?.use(); else if(k==='KeyQ') heal(); else if(k==='KeyF'){ S.lantern=!S.lantern; sfx.blip(); } else if(k==='KeyJ'||k==='Tab') journal(); else if(k==='Digit1') swap(0); else if(k==='Digit2') swap(1); else if(k==='F5'){ if(P.ground&&!bossRef&&!P.lad){ capture(); saveTo('1',objective().t); ui.toast('Quick saved to slot 1'); } else ui.toast('Cannot save right now'); } else if(k==='F9'){ if(loadFrom('1')) enter(); else ui.toast('Slot 1 is empty'); } else if(k==='Escape'||k==='KeyP') pause(); }
  else if(ui.keypadKey(k)) return; else if(m==='panel'&&(k==='KeyJ'||k==='Tab')) close(); else ui.menuKey(k); });
addEventListener('keyup',e=>G.keys[e.code]=false);
addEventListener('mousedown',e=>{ initAudio(); if(G.mode==='play'){ if(!locked()){ lock(); if(e.target===canvas) dragging=true; } if(e.button===0) attack(); } else if(locked()&&e.button===0) ui.choose(); });
addEventListener('mouseup',()=>dragging=false); addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{ if(G.mode==='play'&&(locked()||dragging)&&Math.abs(e.movementX)<400){ const s=.0022*options.sens; P.yaw=wrap(P.yaw-e.movementX*s); P.pitch=clamp(P.pitch-e.movementY*s,-1.5,1.5); } });
addEventListener('wheel',e=>{ if(G.mode==='play') swap(S.weapon?0:1); else ui.menuKey(e.deltaY>0?'ArrowDown':'ArrowUp'); },{passive:true});
function swap(i){ if(i&&!S.f.gun||i===S.weapon) return; S.weapon=i; P.cool=.25; sfx.blip(); }
function heal(){ if(!S.inv.glowcap||S.hp>=S.maxHp){ sfx.deny(); return; } S.inv.glowcap--; S.hp=Math.min(S.maxHp,S.hp+35); sfx.heal(); }

// ------------------------------------------------------------------ fighting
const hooks={ say:ui.say,
  hurt(n,kx=0,kz=0){ if(P.inv>0||!P.hpAlive||G.mode!=='play') return; if(S.f.coat) n*=.75; S.hp-=n; P.hurt=.8; P.inv=.45; P.kx=kx; P.kz=kz; G.shake=Math.max(G.shake,.2); sfx.hurt(); if(S.hp<=0){ S.hp=0; die(); } },
  boss(e){ bossRef=e; ui.say('The thing on the root turns its head.'); },
  killed(e){ S.inv.scrap+=e.K.scrap; ui.toast(`Scrap +${e.K.scrap}`); if(Math.random()<.3){ S.inv.glowcap++; ui.toast('Glowcap +1'); } if(e.t==='warden'){ S.f.bossDead=1; bossRef=null; sync(); G.api.quest('The Rootwarden falls'); G.shake=.8; setTimeout(autosave,1500); } } };
function attack(){ if(P.cool>0||!S.f.metIlse||P.lad) return; const fx=-Math.sin(P.yaw)*Math.cos(P.pitch),fy=Math.sin(P.pitch),fz=-Math.cos(P.yaw)*Math.cos(P.pitch), ey=P.y+1.55;
  if(S.weapon&&S.f.gun){ if(S.en<10){ sfx.deny(); P.cool=.2; return; } S.en-=10; P.cool=.34; P.swing=1; sfx.arc(); let d=.3,hit=null; for(;d<42&&!hit;d+=.12){ const x=P.x+fx*d,y=ey+fy*d,z=P.z+fz*d; hit=G.enemies.find(e=>Math.hypot(x-e.x,z-e.z)<e.r+.18&&y>e.y-.1&&y<e.y+e.h+.25); if(!hit&&G.colliders.solid(x,y,z)) break; }
    const c=Math.cos(P.yaw),s=Math.sin(P.yaw), a=new THREE.Vector3(P.x+c*.22+fx*.5,ey-.2+fy*.5,P.z-s*.22+fz*.5), b=new THREE.Vector3(P.x+fx*d,ey+fy*d,P.z+fz*d); bolt.position.copy(a).add(b).multiplyScalar(.5); bolt.lookAt(b); bolt.scale.set(1,1,a.distanceTo(b)); bolt.visible=true; P.bolt=.07; burst(b.x-fx*.1,b.y,b.z-fz*.1,6,[.6,.85,.85]); if(hit) damage(scene,hit,S.f.cap?34:24,fx*2,fz*2,hooks); else crateAt(b.x,b.y,b.z,.5); return; }
  P.cool=.42; P.swing=1; sfx.swing(); for(const e of [...G.enemies]){ const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz); if(d<2+e.r&&Math.abs(e.y+e.h/2-P.y-1)<2.2&&(dx*fx+dz*fz)/(d||1)>.55*Math.cos(P.pitch)) damage(scene,e,S.f.heavy?30:20,dx/d*6,dz/d*6,hooks); } crateAt(P.x+fx*1.2,P.y+.6,P.z+fz*1.2,1); }
function crateAt(x,y,z,r){ for(const k of W.crates) if(k.c.on&&Math.hypot(k.x-x,k.z-z)<r+.35&&Math.abs(k.y-y)<1.1){ S.picked[k.id]=1; sfx.hit(); burst(k.x,k.y,k.z,18,[.5,.4,.25]); const n=1+(Math.random()*2|0); if(Math.random()<.3){ S.inv.glowcap++; ui.toast('Glowcap +1'); } else { S.inv.scrap+=n; ui.toast(`Scrap +${n}`); } sync(); return; } }

// ------------------------------------------------------------------ one tick
function walk(dt){ const k=G.keys, f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0), s=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0);
  if(P.lad){ const l=P.lad; if(k.Space){ P.lad=null; k.Space=false; P.kx=l.nx*3; P.kz=l.nz*3; P.ground=false; return; } const v=f*(k.ShiftLeft?4.4:3); P.y+=v*dt; P.bob+=Math.abs(v)*dt; if(P.bob>.55){ P.bob=0; sfx.rung(); }
    if(P.y>=l.y1-.1){ P.x=l.x-l.nx*1; P.z=l.z-l.nz*1; P.y=l.y1+.02; P.lad=null; P.ground=true; P.vy=0; P.bob=0; } else if(P.y<=l.y0&&v<0){ P.y=l.y0; P.lad=null; P.ground=true; } return; }
  const run=k.ShiftLeft||k.ShiftRight, sp=run?6.6:4, n=Math.hypot(f,s)||1, sy=Math.sin(P.yaw),cy=Math.cos(P.yaw); let vx=(-sy*f+cy*s)/n*sp, vz=(-cy*f-sy*s)/n*sp; const a=P.ground?14:5; P.vx=lerp(P.vx||0,vx,Math.min(1,a*dt)); P.vz=lerp(P.vz||0,vz,Math.min(1,a*dt)); P.kx*=Math.exp(-6*dt); P.kz*=Math.exp(-6*dt);
  if(k.Space&&P.ground){ P.vy=7.3; P.ground=false; P.y+=.02; sfx.jump(); k.Space=false; }
  const y0=P.y; G.colliders.move(P,(P.vx+P.kx)*dt,(P.vz+P.kz)*dt,dt); for(const o of G.npcs){ const dx=P.x-o.x,dz=P.z-o.z,d=Math.hypot(dx,dz),m=o.r+P.r; if(d<m&&d>.01&&Math.abs(P.y-o.y)<1.8){ const nx=o.x+dx/d*m,nz=o.z+dz/d*m; if(!G.colliders.blocked(nx,P.y,nz,P.r,P.h)){ P.x=nx; P.z=nz; } } }
  if(P.landed>5){ sfx.land(); if(P.landed>14) hooks.hurt((P.landed-13)*6); } const moved=Math.hypot(P.vx,P.vz); if(P.ground&&moved>.5){ P.bob+=moved*dt; if(P.bob>2.1){ P.bob-=2.1; sfx.step(); } }
  if(!(P.y>=UNDER-12)){ P.x=8; P.y=RIGHT; P.z=3; P.vy=P.vx=P.vz=P.kx=P.kz=0; } }
function look(){ const fx=-Math.sin(P.yaw)*Math.cos(P.pitch),fy=Math.sin(P.pitch),fz=-Math.cos(P.yaw)*Math.cos(P.pitch); let best=null,bs=.72; prompt=null; if(P.lad){ target=null; return; } for(const i of G.inter){ const p=i.pos(),dx=p[0]-P.x,dy=p[1]-P.y-1.55,dz=p[2]-P.z,d=Math.hypot(dx,dy,dz); if(d>i.range) continue; const s=(dx*fx+dy*fy+dz*fz)/(d||1)-d*.03; if(s>bs){ const l=i.label(); if(l){ best=i; bs=s; prompt=l; } } } target=best; }
function npcs(dt){ for(const n of G.npcs){ const dx=P.x-n.x,dz=P.z-n.z,d=Math.hypot(dx,dz),near=d<7&&Math.abs(P.y-n.y)<3; n.bark-=dt; let want=n.home, sp=0; if(near||talkNpc===n) want=Math.atan2(dx,dz); else if(n.roam){ n.wait-=dt; if(n.wait<0&&!n.go){ const a=Math.random()*6.28; n.go=[n.hx+Math.cos(a)*n.roam,n.hz+Math.sin(a)*n.roam]; } if(n.go){ const gx=n.go[0]-n.x,gz=n.go[1]-n.z,l=Math.hypot(gx,gz); if(l<.2){ n.go=null; n.wait=1+Math.random()*4; n.home=n.yaw; } else { want=Math.atan2(gx,gz); sp=1.1; if(G.colliders.move(n,gx/l*sp*dt,gz/l*sp*dt,dt)) n.go=null; } } }
    n.yaw+=clamp(wrap(want-n.yaw),-4*dt,4*dt); const m=n.m,t=G.time+n.hx; m.rotation.y=n.yaw; m.position.set(n.x,n.y+(n.id==='tock'?0:Math.sin(t*1.8)*.012),n.z); m.arms.forEach((a,i)=>a.rotation.x=a.fixed??(sp?Math.sin(t*8+i*3.14)*.5:talkNpc===n?-.3+Math.sin(t*4+i)*.25:Math.sin(t*1.8+i)*.05)); m.legs.forEach((a,i)=>a.rotation.x=sp?Math.sin(t*8+i*3.14)*.5:0); m.head.rotation.x=n.id==='tock'?0:near?clamp((n.y+1.45-P.y-1.5)*.4,-.4,.4)+Math.sin(t*3)*.02:Math.sin(t*.7)*.06;
    if(m.eyes) m.eyes.forEach(e=>e.scale.y=(t%4<.12)?.02:.16);
    if(near&&d<6&&n.bark<0&&G.mode==='play'){ n.bark=35+Math.random()*30; ui.say(bark(n),n.id==='tock'?'TOCK-9:':NAMES[n.id].split(',')[0]+':'); } } }
let under=0,lampT=0;
function step(dt){ G.time+=dt; const m=G.mode, live=m==='play';
  if(live){ S.playtime+=dt; walk(dt); P.cool-=dt; P.inv-=dt; S.en=Math.min(S.maxEn,S.en+(P.cool>0?3:9)*dt); tension=updateEnemies(dt,P,scene,hooks); if(G.mode==='play') look(); autoT+=dt; if(autoT>120&&!tension){ if(autosave()) autoT=0; } }
  npcs(dt); updateParticles(dt,m==='title'?{x:0,y:8,z:14}:P); P.hurt=Math.max(0,P.hurt-dt*1.6); P.swing=Math.max(0,P.swing-dt*4); G.shake=Math.max(0,G.shake-dt); if(P.bolt>0){ P.bolt-=dt; if(P.bolt<=0) bolt.visible=false; }
  // scenery that moves
  if(W.anim){ W.anim.t+=dt/3; const t=Math.min(1,W.anim.t); W.bridge.position.y=lerp(LEFT+4.6,LEFT-.1,t*t*(3-2*t)); W.bridge.rotation.y=(1-t)*Math.sin(t*9)*.12; if(t>=1){ W.anim=null; sfx.slam(); G.shake=.3; renderer.shadowMap.needsUpdate=true; } }
  { const top=LEFT+5.9,bot=W.bridge.position.y; W.cable.scale.y=top-bot; W.cable.position.y=(top+bot)/2; } W.fan.rotation.z+=dt*(S.f.power?1.8:.12); W.holo.forEach((h,i)=>{ h.material.opacity=(m==='title'||S.f.power?.8:.42)+Math.sin(G.time*(3+i))*.1; if(!i) h.rotation.z=G.time*.1; }); W.fires.forEach(f=>f.children.forEach(c=>{ const s=.7+.5*Math.abs(Math.sin(G.time*7+c.ph)); c.scale.y=s; c.position.y=.25*s; })); W.spin.forEach(s=>s.rotation.y=G.time*.8); W.beam.rotation.y+=dt*.35; W.rootHeart.rotation.y+=dt; W.shafts.forEach((s,i)=>s.rotation.y=Math.atan2(cam.position.x-s.position.x,cam.position.z-s.position.z)); W.shafts[0].material.opacity=.13+Math.sin(G.time*.4)*.035; W.bulb.rotation.y+=dt;
  for(const b of W.birds){ if(!b.fly&&live&&Math.hypot(b.home.x-P.x,b.home.z-P.z)<5.5&&P.y>8){ b.fly=1; sfx.bird(); } if(b.fly){ b.fly+=dt; const t=b.fly-1; b.position.set(b.home.x+Math.sin(t*.8)*t*2.2,b.home.y+t*2.4-t*t*.08,b.home.z-Math.cos(t*.8)*t*2.2+t); b.wing.rotation.z=Math.sin(G.time*24)*.8; b.rotation.y=t; if(t>24){ b.fly=0; b.position.copy(b.home); b.rotation.y=0; b.wing.rotation.z=0; } } }
  // camera
  if(m==='title'){ cam.fov=45; cam.position.set(Math.sin(G.time*.12)*2.2+1,8.6+Math.sin(G.time*.17)*.5,45); cam.rotation.set(-.03,Math.sin(G.time*.12)*.045,0); held.visible=false; }
  else { cam.fov=m==='dialog'?lerp(cam.fov,54,Math.min(1,dt*5)):lerp(cam.fov,72,Math.min(1,dt*8)); const sh=G.shake*.12,b=Math.sin(P.bob/2.1*Math.PI)*.045; if(talkNpc){ const n=talkNpc,ty=Math.atan2(-(n.x-P.x),-(n.z-P.z)),d=Math.hypot(n.x-P.x,n.z-P.z); P.yaw+=wrap(ty-P.yaw)*Math.min(1,dt*6); P.pitch+=(Math.atan2(n.y+(n.id==='tock'?.75:n.h*.78)-P.y-1.55,d)-.06-P.pitch)*Math.min(1,dt*6); }
    P.camY=!(Math.abs(P.camY-P.y)<=1.2)?P.y:lerp(P.camY,P.y,Math.min(1,dt*18)); cam.position.set(P.x+(Math.random()-.5)*sh,P.camY+1.55+b+(Math.random()-.5)*sh,P.z+(Math.random()-.5)*sh); if(m==='dead') cam.position.y=P.y+.35; cam.rotation.set(P.pitch,P.yaw,m==='dead'?.6:0);
    held.visible=!!S.f.metIlse&&!P.lad&&(live||m==='panel'||m==='pause'); const w=S.weapon&&S.f.gun; wrench.visible=!w; gun.visible=!!w; held.scale.setScalar(w?.85:.8); const q=P.swing; held.position.set(.3+Math.cos(P.bob/2.1*Math.PI)*.012,-.3+b*.4,-.55); held.rotation.set(0,0,0); if(w){ held.position.z+=q*.09; held.rotation.x=q*.15; coil.scale.x=coil.scale.y=.25+S.en/S.maxEn*.45; } else { const t=1-q; const a=q>0?Math.sin(Math.min(1,t*1.6)*Math.PI):0; held.rotation.set(-.25-a*1.35,a*.35,.22+a*.5); held.position.x-=a*.2; held.position.z-=a*.22; } }
  cam.updateProjectionMatrix(); sky.position.copy(cam.position);
  // light and air change with depth and with how the story ended
  under=m==='title'?0:lerp(under,P.y<-2.5?1:0,Math.min(1,dt*2.5)); const e=S.f.ending, air=e==='root'?GREEN:e==='light'?WARM:HAZE; scene.fog.color.copy(air).lerp(MURK,under); scene.fog.density=m==='title'?.0085:lerp(.0165,.038,under); hemi.intensity=lerp(e==='light'?2.7:2.2,1.35,under); sun.intensity=2.6*(1-under); fill.intensity=1.15*(1-under)+.3*under; hand.intensity=S.lantern&&m!=='title'?14:0;
  lampT-=dt; const cx=m==='title'?0:P.x,cy=m==='title'?8:P.y,cz=m==='title'?6:P.z; if(lampT<=0){ lampT=.15; G.near=G.lights.filter(l=>l.on()).map(l=>[l,Math.hypot(l.x-cx,(l.y-cy)*1.5,l.z-cz)]).sort((a,b)=>a[1]-b[1]).slice(0,6); } lamps.forEach((L,i)=>{ const n=G.near[i]?.[0]; if(!n){ L.intensity=0; return; } L.position.set(n.x,n.y,n.z); L.color.setHex(n.color); L.distance=n.d; L.intensity=n.i*(.92+Math.sin(G.time*9+i*2)*.08)*clamp((m==='title'?60:34)-G.near[i][1],0,8)/8; });
  if(m!=='title') ui.hud(P,objective(),live?prompt:null,bossRef); tickMusic(live&&(tension||!!bossRef)); }

let last=0; function frame(t){ if(!G.manual){ const dt=Math.min(.05,(t-last)/1000||.016); step(dt); render(); } last=t; requestAnimationFrame(frame); }
sync(); titleMenu(); requestAnimationFrame(frame);
window.HOLLOWROOT={ G,P,step,render,enter,newGame,attack,titleMenu,cam,scene,get S(){return S;} };
