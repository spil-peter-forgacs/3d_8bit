// Plays the whole story with real movement keys in a headless browser. Usage: npm test (server on :8123 is started here)
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const srv=spawn(process.execPath,[fileURLToPath(new URL('serve.mjs',import.meta.url)),'8124']); await new Promise(r=>srv.stdout.once('data',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}), pg=await b.newPage({viewport:{width:960,height:540}}); let bad=0;
pg.on('pageerror',e=>{ bad++; console.log('PAGE ERROR',e.message); });
await pg.goto('http://localhost:8124/'); await pg.waitForFunction('window.HOLLOWROOT',null,{timeout:60000});
const out=await pg.evaluate(async()=>{ const H=HOLLOWROOT,{G,P}=H,log=[]; G.manual=true; G.noPause=true; const ok=(n,c)=>log.push((c?'ok   ':'FAIL ')+n);
  const press=k=>{ dispatchEvent(new KeyboardEvent('keydown',{code:k})); dispatchEvent(new KeyboardEvent('keyup',{code:k})); };
  const run=(n,dt=1/60)=>{ for(let i=0;i<n;i++) H.step(dt); };
  // walk along waypoints with W held; god: ignore damage while testing routes
  const go=(...pts)=>{ for(const [x,z] of pts){ let t=0,sd=0; while(Math.hypot(P.x-x,P.z-z)>.35&&t++<1500){ P.yaw=Math.atan2(-(x-P.x),-(z-P.z))+(sd>0?1:0); if(sd>0) sd--; const ox=P.x,oz=P.z; G.keys.KeyW=true; G.keys.ShiftLeft=true; H.step(1/60); if(Math.hypot(P.x-ox,P.z-oz)<.01&&t>20&&sd<=0) sd=25; H.S.hp=H.S.maxHp; } G.keys={}; run(8); if(t>=1500) { log.push(`FAIL walk to ${x},${z} stuck at ${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)}`); return false; } } return true; };
  const face=p=>{ const dx=p[0]-P.x,dz=p[2]-P.z; P.yaw=Math.atan2(-dx,-dz); P.pitch=Math.atan2(p[1]-P.y-1.55,Math.hypot(dx,dz)); };
  const use=id=>{ const i=G.inter.find(i=>i.id===id); face(i.pos()); H.step(1/60); const before=document.querySelector('#prompt').textContent; press('KeyE'); run(3); return before; };
  const climb=up=>{ let t=0; while(P.lad&&t++<900){ G.keys[up?'KeyW':'KeyS']=true; H.step(1/60); } G.keys={}; run(10); };
  const talk=(...picks)=>{ for(const p of picks){ press('Enter'); if(![...document.querySelectorAll('.list button')].some((b,i)=>b.textContent.includes(p)&&(press('Digit'+(i+1)),true))) log.push('FAIL option '+p); run(2); } };
  const fight=()=>{ let t=0; while(t++<4000){ const e=G.enemies.filter(e=>e.st!=='idle'&&Math.abs(e.y-P.y)<4).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0]; if(!e) break; face([e.x,e.y+e.h*.6,e.z]); H.attack(); H.step(1/60); H.S.hp=H.S.maxHp; H.S.en=H.S.maxEn; } };
  H.newGame(); run(30);
  ok('attack is locked before Ilse',!H.S.f.metIlse);
  go([7.3,2.2]); ok('prompt: '+use('ilse'),G.mode==='dialog'); talk('Who are you','What do you need','I will go','Thank you'); ok('Ilse quest accepted',H.S.f.metIlse&&G.mode==='play');
  go([15.4,10.6-3]); go([14.6,7.9]); go([13.4,8.4]); use('ladD2'); ok('on ladder down',!!P.lad); climb(false); ok('mid ledge y='+P.y.toFixed(2),Math.abs(P.y-4.7)<.1); go([16,10.4]); use('fuseA'); ok('fuse A',H.S.inv.fuse===1);
  go([13.4,10.2]); use('ladU2'); climb(true); ok('back on top y='+P.y.toFixed(2),Math.abs(P.y-10.5)<.1); go([19,6],[24.2,2.6]); use('fuseC'); ok('fuse C',H.S.inv.fuse===2);
  go([17.6,2.5],[17,-7.4],[8,-6.6],[7,-6],[-7,-6]); ok('walked down the trunk y='+P.y.toFixed(2),P.y<.3); go([-9.5,-7.5],[-16,-12.6]); fight(); go([-22.6,-13.6]); fight(); use('fuseB'); ok('fuse B',H.S.inv.fuse===3);
  go([-15.5,-12],[-9,-8],[-9.6,.4]); H.S.inv.scrap=14; /* mend 4, glowcap 2 (talk() presses Enter first), coat 8 */ use('tock'); talk('Mend its voice'); ok('TOCK mended',H.S.f.tockDone&&H.S.maxHp===130); press('Escape'); go([-12.6,3]); use('sable'); talk('Show me what','Padded coat'); ok('shop',H.S.f.coat&&H.S.inv.scrap===0); press('Escape'); go([-9,3],[-6,-2],[-6,7.4],[-10.5,7.3]); use('ladU1'); climb(true); ok('left platform y='+P.y.toFixed(2),Math.abs(P.y-11)<.1);
  go([-11.6,1]); use('bran'); talk('Where do I find more','I will get them'); ok('Bran',H.S.f.metBran&&G.mode==='play'); go([-10.6,-1]); ok('gen prompt: '+use('gen'),H.S.f.power); go([-15.1,-.3]); use('term'); ok('terminal',H.S.f.code&&G.mode==='panel'); press('Escape'); ok('closed',G.mode==='play');
  go([-20.2,1.6]); use('pip'); talk('Where did she go','I will look'); go([-6.6,1.4]); use('lever'); ok('bridge',H.S.f.bridge); run(240); go([-3.5,0],[3,0]); ok('crossed bridge y='+P.y.toFixed(2),Math.abs(P.y-10.5)<.15);
  go([8,4],[13.4,5.2]); go([13.4,4.9]); use('ladU5'); climb(true); ok('tower ring y='+P.y.toFixed(2),Math.abs(P.y-15.8)<.1); go([14.3,.6],[14.5,-2.4]); use('moth'); ok('moth',H.S.f.moth); go([14.3,.6],[13.4,3]); use('ladD5'); climb(false);
  go([13.4,8.4]); use('ladD2'); climb(false); go([17,11.4]); use('ladD3'); ok('ladder 3',!!P.lad); climb(false); ok('ground y='+P.y.toFixed(2),P.y<.1); go([20,8]); use('door'); ok('keypad',G.mode==='panel'); for(const k of '0417') press('Digit'+k); run(2); ok('lab open',H.S.f.lab&&G.mode==='play');
  go([19.5,7.2],[19.5,4],[23.8,-2]); use('gun'); ok('arc projector',H.S.f.gun); use('note'); press('Escape'); go([23.6,2.1]); use('console'); ok('grate',H.S.f.grate);
  go([21,3.5],[19.5,4.4],[19.5,7.4],[8.5,7.4],[7.2,0]); use('ladD4'); climb(false); ok('undercroft y='+P.y.toFixed(2),P.y<-8.9);
  const c=(a,b)=>[-28+a*4,-14+b*4]; const D=(...l)=>{ for(const p of l){ go(p); fight(); } }; D([4,0],c(7,3),c(6,3),c(6,6),c(8,6),c(11,6),c(11,4),c(13,4),c(13,1),c(12,1)); use('seal'); ok('seal',H.S.f.seal); D(c(13,1),c(13,4),c(11,4),c(11,6),c(6,6),c(6,3),[-8.6,-2]); ok('gate prompt: '+use('gate'),H.S.f.gate);
  go([-12.5,-1]); fight(); let hp0=G.enemies.length; run(30); fight(); ok('warden down',H.S.f.bossDead); run(10); 
  const save=JSON.stringify(H.S); go([-18.6,.2]); use('heart'); ok('heart',H.S.f.heart); const held=JSON.stringify(H.S);
  go([-20.6,1.2]); go([-21.2,.2]); use('root'); await new Promise(r=>setTimeout(r,1300)); ok('ending root',H.S.f.ending==='root'); press('Enter'); run(5); ok('free walk after ending',G.mode==='play');
  P.x=-10.5;P.y=0;P.z=.6; run(20); use('tock'); ok('people react to the ending',document.querySelector('#dialog h3')?.textContent==='TOCK-9'&&!!H.S.f.ending); press('Escape');
  return {log,held}; }).catch(e=>({log:['FAIL '+e.message]}));
console.log(out.log.join('\n'));
if(out.held){ const r=await pg.evaluate(async held=>{ const H=HOLLOWROOT,{G,P}=H,log=[]; const S=JSON.parse(held); S.pos=[10.6,15.8,3.2]; S.yaw=Math.PI; localStorage.setItem('hollowroot.save.2',JSON.stringify({title:'t',when:Date.now()+1e6,playtime:1,S})); H.titleMenu(); dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'})); for(let i=0;i<20;i++) H.step(1/60); log.push((H.S.f.heart&&Math.abs(P.y-15.8)<.2?'ok   ':'FAIL ')+'continue restores save'); P.yaw=0; P.pitch=0; const q=G.world.beaconPos; P.yaw=Math.atan2(-(q[0]-P.x),-(q[2]-P.z)); H.step(1/60); dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'})); await new Promise(r=>setTimeout(r,1300)); log.push((H.S.f.ending==='light'?'ok   ':'FAIL ')+'ending light'); return log; },out.held); console.log(r.join('\n')); out.log.push(...r); }
await b.close(); srv.kill(); const fails=out.log.filter(l=>l.startsWith('FAIL')).length+bad; console.log(fails?`${fails} problem(s)`:'all good'); process.exit(fails?1:0);
