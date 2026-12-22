// Who lives here, what they say, what you are asked to do, and everything you can press.
import * as THREE from 'three';
import { G, S } from './state.js';
import { LEFT, RIGHT, MID, UNDER } from './world.js';
import { figure, tockModel } from './actors.js';
import { sfx } from './audio.js';
import { A } from './textures.js';

export const CODE='0417';
const f=()=>S.f, fuses=()=>S.inv.fuse+(f().fusesIn||0);
const FUSE={ fuseA:[16.6,MID,10.6], fuseB:[-24,0,-13.8], fuseC:[25.2,RIGHT,2.2] };
export const NAMES={ ilse:'Ilse, keeper of the lamp', bran:'Bran, mechanic', pip:'Pip', sable:'Sable, scavenger', tock:'TOCK-9' };

// ------------------------------------------------------------------ quests
export function objective(){
  const q=f();
  if(q.ending) return { t:'The swamp is yours to walk', d:q.ending==='light'?'The lamp burns again.':'The old root breathes again.', p:null };
  if(!q.metIlse) return { t:'Speak to the lamp keeper', d:'Someone waits by the round tower.', p:[8.6,RIGHT+1,2.2] };
  if(q.heart) return { t:'Decide where the Heart belongs', d:'Set it in the tower beacon, or give it back to the root in the deep.', p:P_=>P_.y<-3?G.world.rootPos:G.world.beaconPos, p2:P_=>P_.y<-3?G.world.beaconPos:G.world.rootPos };
  if(!q.metBran) return { t:'Find Bran on the far platform', d:'Down the fallen trunk behind the tower, across the ground, then up a ladder.', p:[-13,LEFT+1,-.4] };
  if(!q.power){ if(fuses()<3){ const n=Object.keys(FUSE).filter(k=>!S.picked[k]); return { t:`Find fuses for the generator (${fuses()}/3)`, d:'One on the ledge below the tower, one in a nest behind the rocks, one in a box by the fallen hut.', p:P_=>n.map(k=>FUSE[k]).sort((a,b)=>Math.hypot(a[0]-P_.x,a[2]-P_.z)-Math.hypot(b[0]-P_.x,b[2]-P_.z))[0] }; } return { t:'Restart the generator', d:'Fit the three fuses.', p:[-11,LEFT+1.3,-2.3] }; }
  if(!q.code&&!q.lab) return { t:'Read the terminal', d:'The orange screen beside the generator has woken up.', p:[-15.1,LEFT+2.3,-1.7] };
  if(!q.lab) return { t:'Open the laboratory', d:`It lies below the round tower. The code is ${CODE}.`, p:[20.7,1.6,6.2] };
  if(!q.grate) return { t:'Open the shaft', d:'The red console inside the laboratory.', p:[25.2,1.3,2.1] };
  if(!q.seal&&!q.gate) return { t:'Find the Warden\'s seal', d:'Climb down the shaft. The seal lies past the drowned corridors.', p:P_=>P_.y>-3?[5.2,0,0]:[20,UNDER+.5,-10] };
  if(!q.gate) return { t:'Open the arena gate', d:'West of the shaft.', p:G.world.gatePos };
  if(!q.bossDead) return { t:'Defeat the Rootwarden', d:'Jump over its shockwaves. Step aside when it charges.', p:[-20,UNDER+1.5,0] };
  return { t:'Take the Heart', d:'It lies where the warden fell.', p:[-20,UNDER+1,0] };
}
export function sideQuests(){ const q=f(), o=[]; if(q.pipAsked) o.push([`Pip's tin moth: ${q.pipDone?'returned':q.moth?'found, take it back to Pip':'it flew onto the lower ring of the round tower'}`,q.pipDone]);
  if(q.tockAsked) o.push([`TOCK-9 needs 4 scrap to mend its voice${q.tockDone?'':` (${Math.min(4,S.inv.scrap)}/4)`}`,q.tockDone]); return o; }

// ------------------------------------------------------------------ dialogue. Each function returns { text, opts:[{t, go, do, dim}] }
const bye=(t='Goodbye.')=>({ t });
const D={
  ilse(){ const q=f();
    if(q.ending==='light') return { text:'Look at it. I had forgotten the far trees had colour. I hear the roots creaking at night, though. We will have to be careful with what you gave us.', opts:[bye('Keep it burning.')] };
    if(q.ending==='root') return { text:'So the lamp stays dark. I was angry for about an hour. Then the moss started to glow. We leave when the water rises, and I think it will wait for us.', opts:[bye('Travel well, Ilse.')] };
    if(q.heart) return { text:'You have it. I can feel it from here, like standing by an oven. Set it in the beacon, up the ladder on the tower ring, and Hollowroot lives.', opts:[{t:'TOCK says it belongs to the swamp.',go:'ilseDoubt',if:q.tockDone},{t:'What happens to the forest without it?',go:'ilseDoubt',if:!q.tockDone},bye('I need to think.')] };
    if(!q.metIlse) return { text:'Easy. You were face down on that ledge when I found you. You came along the old cable road, I think. Nobody has done that in years.', opts:[{t:'Where am I?',go:'ilseWhere'},{t:'Who are you?',go:'ilseWho'}] };
    return { text:q.power?'The lights on the far side are on. I heard Bran whooping from here.':'Still here? Bran is across the gap. Take the fallen trunk behind the tower down to the ground, then climb the ladder.', opts:[{t:'Tell me about the lamp.',go:'ilseLamp'},{t:'What lives below?',go:'ilseBelow'},bye()] }; },
  ilseWhere(){ return { text:'Hollowroot. A town once, hung between the trees so the damp could not reach it. There are five of us now, and one of those is a machine.', opts:[{t:'And who are you?',go:'ilseWho'},{t:'You look worried.',go:'ilseAsk'}] }; },
  ilseWho(){ return { text:'Ilse. I keep the lamp. Or I kept it. It went out nine nights ago, and since then things have been climbing up out of the shaft.', opts:[{t:'What do you need?',go:'ilseAsk'}] }; },
  ilseAsk(){ return { text:'The lamp ran on the Heart, and the Heart is down in the deep. To get there we need power, and for power we need Bran. He is on the far platform. Will you go?', opts:[{t:'I will go.',do(){ f().metIlse=1; G.api.autosave(); G.api.quest('New quest: The Dying Lamp'); },go:'ilseGift'},{t:'What is in it for me?',go:'ilsePay'}] }; },
  ilsePay(){ return { text:'A dry bed, and not being eaten. I would offer coin, but the crawlers ate the mint.', opts:[{t:'Fair enough. I will go.',do(){ f().metIlse=1; G.api.autosave(); G.api.quest('New quest: The Dying Lamp'); },go:'ilseGift'}] }; },
  ilseGift(){ return { text:'Take my wrench. It fixes most things if you swing it hard enough. And pick the glowcaps, the pale ones: they close wounds. The trunk down is behind the tower.', opts:[bye('Thank you.')] }; },
  ilseLamp(){ return { text:'It kept the damp off and the creatures asleep. My mother lit it, and hers. None of us asked what it was burning.', opts:[{t:'What lives below?',go:'ilseBelow'},bye()] }; },
  ilseBelow(){ return { text:'Husks. They were workers, before the roots grew into them. And something larger that never leaves the Heart. Do not fight it in a corner.', opts:[bye('Noted.')] }; },
  ilseDoubt(){ return { text:'...I know what the roots look like when they are starved. I also know what Pip looks like when there is no light. I cannot choose this fairly. You can.', opts:[bye('I will choose.')] }; },

  bran(){ const q=f();
    if(q.ending) return { text:q.ending==='light'?'Full load, steady hum. Best sound in the world. Do not touch anything.':'No lamp, no load. I am building a raft with a motor. Do not touch anything.', opts:[bye('Would not dream of it.')] };
    if(!q.metBran) return { text:'Mind the cable. And that one. Ilse sent you? Then the generator is your problem too. Three fuses blew on the night the lamp died. All three. On the same night.', opts:[{t:'Where do I find more?',go:'branFuse'},{t:'You think somebody did it?',go:'branWho'}] };
    if(!q.power) return { text:fuses()>=3?'That is three! Go on, push them into the generator. I will stand over here. For no reason.':`We have ${fuses()} of 3 fuses. The generator is the big box right behind me.`, opts:[{t:'Where were they again?',go:'branFuse'},bye()] };
    return { text:q.bridge?'Bridge is down, power is up. I may take up smiling.':'She runs! The crane has power as well. Pull the lever by the edge and you will have a bridge to the tower.', opts:[{t:'What does the terminal do?',go:'branTerm'},{t:'Any advice for the shaft?',go:'branTip'},bye()] }; },
  branFuse(){ if(!f().metBran){ f().metBran=1; G.api.quest('Quest updated: three fuses'); } return { text:'One on the ledge halfway down under the round tower. One in my toolbox, by the hut that fell over. The last one a crawler carried off: look behind the rocks at the back, below us.', opts:[{t:'Crawlers?',go:'branCrawl'},bye('I will get them.')] }; },
  branWho(){ return { text:'I think something down there wanted the dark. Fuses do not blow in threes. Anyway, I need new ones.', opts:[{t:'Where do I find them?',go:'branFuse'}] }; },
  branCrawl(){ return { text:'Knee high, six legs, bad temper. They rear up before they bite. That is when you step back, then hit them.', opts:[bye()] }; },
  branTerm(){ return { text:'Old laboratory logs. The door code is in there somewhere. The professor wrote everything down except where she was going.', opts:[bye()] }; },
  branTip(){ return { text:'There is an arc projector in the lab. It drinks from your battery, the blue bar, but it hits from across a room. Let it recharge between shots.', opts:[bye('Good to know.')] }; },

  pip(){ const q=f();
    if(q.pipDone) return { text:q.ending?'I drew you on the wall! You are the one with the big feet.':'Moth says hello. She says it with her wings, so you have to look.', opts:[bye('Hello, moth.')] };
    if(q.moth) return { text:'You have got her! You climbed the tower ring? Nobody is allowed to climb the tower ring!', opts:[{t:'Here you go. (Give the tin moth)',do(){ f().pipDone=1; S.maxEn+=30; S.en=S.maxEn; G.api.quest('Completed: The Tin Moth. Battery +30'); },go:'pipThanks'},bye('Not yet.')] };
    if(!q.pipAsked) return { text:'Are you a ghost? Ilse said maybe you were a ghost. If you are not, can you get my moth back? She is tin. I wound her too tight and she flew all the way over there.', opts:[{t:'Where did she go?',do(){ f().pipAsked=1; G.api.quest('New quest: The Tin Moth'); },go:'pipWhere'},bye('I am busy being a ghost.')] };
    return D.pipWhere(); },
  pipWhere(){ return { text:'Onto the round tower, the lower ring! There is a ladder on the front of it. I am not allowed, but you are big.', opts:[bye('I will look.')] }; },
  pipThanks(){ return { text:'Thank you, not-a-ghost! Take this. It is a battery. I was going to make her a sister, but you need it more.', opts:[bye('Thank you, Pip.')] }; },

  sable(){ const q=f(); return { text:q.sableMet?(q.ending?'World saved, or ended, or whatever that was. Prices stay the same.':'Back again. Scrap talks, I listen.'):(q.sableMet=1,'Easy, hood. I buy scrap and sell not dying. Sit by the fire if you like. The fire is free. It is the only thing that is.'), opts:[{t:'Show me what you have.',shop:1},{t:'Seen anything odd down here?',go:'sableOdd'},bye()] }; },
  sableOdd(){ return { text:'The round machine over there. TOCK. It has been trying to tell us something for years, but its voice box is gone. Four bits of scrap would fix that. I never got round to it.', opts:[{t:'Why not?',go:'sableWhy'},{t:'Show me what you have.',shop:1},bye()] }; },
  sableWhy(){ return { text:'Because it looks at the shaft when it tries to talk. And I sleep better not knowing.', opts:[bye()] }; },

  tock(){ const q=f();
    if(q.ending==='root') return { text:'ROOT PRESSURE: NORMAL. FOREST: WAKING. UNIT TOCK-9: ... HAPPY? CHECKING. YES.', opts:[bye('Good to hear.')] };
    if(q.ending==='light') return { text:'LAMP: LIT. ROOT PRESSURE: FALLING. UNIT TOCK-9 WILL COUNT THE TREES. SOMEONE SHOULD.', opts:[bye('...')] };
    if(q.tockDone) return { text:'VOICE: ADEQUATE. THANK YOU. ASK.', opts:[{t:'What is the Heart?',go:'tockHeart'},{t:'What is the Rootwarden?',go:'tockWard'},bye()] };
    q.tockAsked=1; return { text:'KRRK. TK. TK-TK. (It taps its chest panel, where a part is missing, and then points at the shaft.)', opts:[{t:`Mend its voice box. (4 scrap, you have ${S.inv.scrap})`,dim:S.inv.scrap<4,do(){ S.inv.scrap-=4; f().tockDone=1; S.maxHp+=30; S.hp=S.maxHp; G.api.quest('Completed: A Voice for TOCK. Health +30'); },go:'tockFixed'},bye('I will be back.')] }; },
  tockFixed(){ return { text:'...TESTING. TESTING. OH. OH, THAT IS MUCH BETTER. NINETEEN YEARS. I HAD A LIST. FIRST: THANK YOU. TAKE THIS PLATING, IT IS SPARE. SECOND: THE HEART.', opts:[{t:'What about the Heart?',go:'tockHeart'}] }; },
  tockHeart(){ return { text:'IT WAS NOT BUILT. IT WAS DUG OUT. THE FOREST GREW AROUND IT FOR NINE THOUSAND YEARS. WITH IT IN A LAMP, THE FOREST STARVES SLOWLY. WITHOUT THE LAMP, THIS TOWN CANNOT STAY.', opts:[{t:'So what should I do?',go:'tockDo'},{t:'And the Rootwarden?',go:'tockWard'}] }; },
  tockDo(){ return { text:'UNIT TOCK-9 IS A MAINTENANCE UNIT. THIS IS NOT A MAINTENANCE QUESTION. BUT THE ROOT STILL STANDS IN THE DEEP, IF YOU WISH TO GIVE IT BACK.', opts:[bye('I understand.')] }; },
  tockWard(){ return { text:'A GUARD. MY COLLEAGUE, ONCE. IT BLEW THE FUSES. IT TOOK THE HEART HOME. IT WILL NOT LISTEN. I TRIED TAPPING.', opts:[{t:'What is the Heart?',go:'tockHeart'},bye()] }; },
};
export const dialogue=(id)=>{ const n=D[id](); n.opts=n.opts.filter(o=>o.if!==undefined?o.if:true); return n; };
const BARK={ ilse:['You are awake. Come here, let me look at you.','The dark is patient. We should not be.'], bran:['Do not stand on that cable.','Three fuses. On the same night.'], pip:['Bzzz. Bzzz. That is how she goes.','I can see the birds from here!'], sable:['Scrap? Scrap for scraps?','Fire is free.'], tock:['TK. TK-TK.','KRRRK.'] };

export const SHOP=[
  { t:'Glowcap', c:2, d:'Heals 35', do(){ S.inv.glowcap++; } },
  { t:'Padded coat', c:8, d:'Take a quarter less damage', once:'coat' },
  { t:'Arc capacitor', c:10, d:'Arc projector hits harder', once:'cap' },
  { t:'Heavy wrench head', c:7, d:'Wrench hits harder', once:'heavy' },
];
const LOGS={ term:['Laboratory log, last entries','Day 212. The Heart gives more light each time we ask, and the trees nearest the shaft lose their leaves a little sooner.','Day 230. Moved the unit guarding it below. It would not stop standing in the doorway.',`Day 231. Changed the laboratory code to ${CODE}, the day we lit the lamp. Somebody has to remember it.`,'Day 240. I am going down to say sorry to it. This is not a metaphor.'],
  note:['Note pinned above the bench','The arc projector is tuned for roots, not people. Hold it away from your face.','The red console opens the shaft grate. The seal for the warden\'s gate is where I left my lunch: far end, east side. I am not going back for either.'],
  deep:['Scratched into the wall','we asked it for light\nit asked us for nothing\nthat should have worried us'] };

// ------------------------------------------------------------------ building people, pickups and switches
export function buildStory(scene){
  const npc=(id,m,x,y,z,yaw,o={})=>{ m.position.set(x,y,z); m.rotation.y=yaw; scene.add(m); G.npcs.push({id,m,x,y,z,hx:x,hz:z,yaw,home:yaw,bark:4,wait:3,r:o.r||.45,h:o.h||1.7,roam:o.roam||0,pitch:o.pitch||220,vy:0,ground:true}); };
  npc('ilse',figure({coat:0x6e2a2c,trim:0xa4966c,skin:0xc89a72,hood:true,lamp:true,face:{skin:'#c89a72',shade:'#a87a55',hair:'#c4b586',fringe:2,eye:'#2a3f46'}}),8.6,RIGHT,2.2,-1.6,{pitch:330});
  npc('bran',figure({coat:0x4f7f8c,trim:0x8a5a3a,skin:0xb5845c,apron:true,hairCol:0x7a3d26,face:{skin:'#b5845c',shade:'#8a5a3a',hair:'#7a3d26',beard:true,goggles:true}}),-13,LEFT,-.4,.2,{pitch:170});
  npc('pip',figure({coat:0xe8a33a,trim:0x4d5638,skin:0xc89a72,hairCol:0x47402d,scale:.68,face:{skin:'#d6aa80',shade:'#b5845c',hair:'#47402d',fringe:3,freckles:true}}),-21.5,LEFT,1.6,1.5,{pitch:520,h:1.2,roam:2.6});
  npc('sable',figure({coat:0x4d5638,trim:0x26241e,skin:0x8a5a3a,hood:true,pack:true,face:{skin:'#8a5a3a',shade:'#6b4327',hair:'#26241e',scar:true,mask:'#5b5a3a'}}),-14.6,0,3.7,-1.2,{pitch:260});
  npc('tock',tockModel(),-11.4,0,-1.8,.4,{r:.95,h:2.1,pitch:90});
  for(const n of G.npcs) add(n.id,()=>[n.x,n.y+(n.h*.8),n.z],3,()=>`Talk to ${NAMES[n.id].split(',')[0]}`,()=>G.api.talk(n.id),n.r);

  const glow=c=>new THREE.MeshBasicMaterial({color:c}), dark=new THREE.MeshLambertMaterial({color:0x47402d});
  const pickup=(id,p,build,label,take,when=()=>true)=>{ const g=new THREE.Group(); build(g); g.position.set(...p); scene.add(g); G.syncs.push(()=>g.visible=!S.picked[id]&&when()); (G.world.spin??=[]).push(g); add(id,()=>[p[0],p[1]+.3,p[2]],2.6,()=>S.picked[id]||!when()?null:`Take ${label}`,()=>{ S.picked[id]=1; take(); sfx.pick(); G.api.sync(); }); return g; };
  const bx=(g,m,w,h,d,x,y,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); g.add(o); return o; };
  const fuse=g=>{ bx(g,glow(0xffc266),.16,.36,.16,0,.4,0); bx(g,dark,.22,.1,.22,0,.18,0); bx(g,dark,.22,.1,.22,0,.62,0); };
  for(const k in FUSE) pickup(k,FUSE[k],fuse,'fuse',()=>{ S.inv.fuse++; G.api.toast(`Fuse (${fuses()}/3)`); });
  for(const k in FUSE) G.lights.push({x:FUSE[k][0],y:FUSE[k][1]+.9,z:FUSE[k][2],color:0xffc266,i:7,d:6,on:()=>!S.picked[k]});
  pickup('moth',[13.7,RIGHT+5.3,-3.2],g=>{ bx(g,glow(0x8fc4c4),.12,.12,.4,0,.35,0); bx(g,glow(0xc4b586),.7,.03,.3,0,.4,0); },'tin moth',()=>{ f().moth=1; f().pipAsked=1; G.api.toast('Pip\'s tin moth'); });
  pickup('gun',[24.4,1.1,-3.9],g=>{ bx(g,dark,.16,.16,.7,0,.12,0); bx(g,glow(0x8fc4c4),.1,.1,.3,0,.24,.1); },'arc projector',()=>{ f().gun=1; S.weapon=1; S.en=S.maxEn; G.api.quest('Arc projector. 1 and 2 swap weapons'); });
  pickup('seal',[20,UNDER,-10],g=>{ bx(g,glow(0xe8873a),.5,.5,.1,0,.6,0); bx(g,glow(0xffe98a),.22,.22,.14,0,.6,0); },'the Warden\'s seal',()=>{ f().seal=1; G.api.quest('The Warden\'s seal. The gate is west of the shaft'); });
  G.lights.push({x:20,y:UNDER+1.4,z:-10,color:0xffb050,i:12,d:8,on:()=>!S.picked.seal});
  pickup('supply',[4,UNDER,-11],g=>{ bx(g,dark,.8,.5,.5,0,.25,0); bx(g,glow(0xb04a48),.3,.1,.1,0,.3,.26); },'field supplies',()=>{ S.inv.glowcap+=3; S.inv.scrap+=4; G.api.toast('3 glowcaps, 4 scrap'); });
  const heart=pickup('heart',[-20,UNDER,0],g=>{ const m=new THREE.Mesh(new THREE.OctahedronGeometry(.4),glow(0xffc266)); m.position.y=1; g.add(m); },'the Heart',()=>{ f().heart=1; G.api.quest('The Heart is warm in your hands. Decide where it belongs'); G.api.autosave(); },()=>!!f().bossDead);
  [[-21,LEFT,-1],[5,RIGHT,-6],[-28,0,3],[10,0,-6],[26,0,14],[17.4,.1,4.6],[-6,0,-14],[12,UNDER,10],[24,UNDER,2],[-6,UNDER,-10]].forEach((p,i)=>pickup('scr'+i,p,g=>{ bx(g,new THREE.MeshLambertMaterial({color:0xa4966c}),.34,.12,.26,0,.2,0); bx(g,new THREE.MeshLambertMaterial({color:0xb5562c}),.1,.3,.1,.1,.26,0); },'scrap',()=>{ S.inv.scrap+=2; G.api.toast('Scrap +2'); }));

  // glowcaps
  for(const c of G.world.caps) add(c.id,()=>[c.x,c.y+.4,c.z],2.5,()=>S.picked[c.id]?null:'Pick glowcap',()=>{ S.picked[c.id]=1; S.inv.glowcap++; sfx.pick(); G.api.toast('Glowcap +1'); G.api.sync(); });
  // ladders, usable from both ends
  G.world.ladders.forEach((l,i)=>{ add('ladU'+i,()=>[l.x,l.y0+1.3,l.z],2,()=>!f().grate&&l.y0===UNDER?null:'Climb up',()=>G.api.ladder(l,false)); add('ladD'+i,()=>[l.x-l.nx*.2,l.y1+.4,l.z-l.nz*.2],2.4,()=>!f().grate&&l.y0===UNDER?null:'Climb down',()=>G.api.ladder(l,true)); });
  // devices
  add('gen',()=>[-11,LEFT+1.3,-2.4],2.9,()=>f().power?'Listen to the generator':S.inv.fuse?`Fit ${S.inv.fuse} fuse${S.inv.fuse>1?'s':''}`:'Inspect generator',()=>{ const q=f(); if(q.power) return G.api.say('It hums a low, steady D. Bran is right, it is a good sound.'); if(!S.inv.fuse){ sfx.deny(); return G.api.say(`Three empty sockets${q.fusesIn?`, ${q.fusesIn} filled`:''}. It needs fuses.`); }
    q.fusesIn=(q.fusesIn||0)+S.inv.fuse; S.inv.fuse=0; sfx.sel(); if(q.fusesIn>=3){ q.power=1; q.metBran=1; sfx.power(); G.shake=.25; G.api.quest('Power restored'); G.api.autosave(); } G.api.sync(); });
  add('term',()=>[-15.1,LEFT+2.1,-1.7],3,()=>'Read terminal',()=>{ if(!f().power){ sfx.deny(); return G.api.say('A dead screen. It needs power.'); } const first=!f().code; f().code=1; log('term'); G.api.read(LOGS.term,true); if(first) G.api.quest('Laboratory code found'); });
  add('lever',()=>[-5.5,LEFT+1.4,2],2.6,()=>f().bridge?null:'Pull crane lever',()=>{ if(!f().power){ sfx.deny(); return G.api.say('The lever moves. The crane does not. No power.'); } f().bridge=1; G.world.anim={t:0}; sfx.gate(); G.api.sync(); G.api.quest('The crane lowers a bridge'); });
  add('door',()=>[20.4,1.5,6.2],2.7,()=>f().lab?null:'Use keypad',()=>{ if(!f().power){ sfx.deny(); return G.api.say('The keypad is dark. The whole wall is without power.'); } G.api.keypad(); });
  add('note',()=>[23.2,1.4,-4.4],2.6,()=>'Read note',()=>{ log('note'); G.api.read(LOGS.note); });
  add('console',()=>[25.2,1.3,2.1],2.6,()=>f().grate?null:'Press the red switch',()=>{ f().grate=1; sfx.gate(); G.shake=.4; G.api.sync(); G.api.quest('Far off, the shaft grate folds away'); G.api.autosave(); });
  add('gate',()=>[-9.7,UNDER+1.6,-2],3,()=>f().gate?null:f().seal?'Use the Warden\'s seal':'Inspect gate',()=>{ if(!f().seal){ sfx.deny(); return G.api.say('A round recess, the size of a palm. Something fits here.'); } f().gate=1; sfx.gate(); G.shake=.4; G.api.sync(); G.api.autosave(); });
  add('beacon',()=>G.world.beaconPos,2.8,()=>f().ending?null:f().heart?'Set the Heart in the beacon':'Inspect beacon',()=>f().heart?G.api.ending('light'):G.api.say('Cold glass and a socket shaped like a fist. The lamp of Hollowroot.'));
  add('root',()=>G.world.rootPos,3,()=>f().ending?null:f().heart?'Give the Heart back to the root':null,()=>G.api.ending('root'));
  for(const [i,p] of [[0,[-16.6,.6,2.4]],[1,[17.4,RIGHT+.6,5.4]]]) add('fire'+i,()=>p,2.6,()=>'Rest and save',()=>G.api.rest());
  add('bell',()=>[6.9,RIGHT+1.5,4.6],2.4,()=>'Ring the bell',()=>{ sfx.bell(); G.world.birds.forEach(b=>b.fly=1); });
  { const g=new THREE.Group(); bx(g,dark,.12,2.2,.12,-.5,1.1,0); bx(g,dark,.12,2.2,.12,.5,1.1,0); bx(g,dark,1.2,.12,.12,0,2.2,0); bx(g,new THREE.MeshLambertMaterial({color:0xc4a050}),.4,.45,.4,0,1.75,0); g.position.set(6.9,RIGHT,4.6); scene.add(g); G.world.bell=g; }
  { const m=new THREE.Mesh(new THREE.PlaneGeometry(.8,.4),new THREE.MeshBasicMaterial({map:A.glyphs,transparent:true})); m.position.set(6.01+4,UNDER+1.7,4); }
  add('deep',()=>[13.9,UNDER+1.6,10],2.2,()=>'Read the scratches',()=>{ log('deep'); G.api.read(LOGS.deep); });

  function add(id,pos,range,label,use,r=0){ G.inter.push({id,pos,range:range+r,label,use}); }
  function log(k){ if(!S.logs.includes(k)) S.logs.push(k); }
}
export const logText=k=>LOGS[k];
export function bark(n){ const b=BARK[n.id]; if(n.id==='tock'&&f().tockDone) return f().ending?'...':'HELLO. I AM PRACTISING.'; if(n.id==='ilse'&&f().metIlse) return f().ending?'Hello, friend.':b[1]; return b[Math.random()*b.length|0]; }
