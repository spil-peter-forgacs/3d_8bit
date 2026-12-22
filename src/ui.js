// HUD, menus, dialogue. Plain DOM on top of the canvas.
import { G, S, wrap } from './state.js';
import { sfx } from './audio.js';
const $=(h)=>{ const t=document.createElement('template'); t.innerHTML=h.trim(); return t.content.firstChild; };
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const root=document.getElementById('ui');
root.innerHTML=`<div id="hurt"></div><div id="hud" class="hide"><div class="bars"><canvas class="face" width="16" height="16"></canvas><div><div class="bar" id="hp"></div><div class="bar en"><i id="en"></i></div></div></div>
<div id="items"></div><div id="compass"></div><div id="quest"></div><div id="cross"></div><div id="prompt"></div><div id="say"></div><div id="boss" class="hide">The Rootwarden<div><i></i></div></div></div><div id="toasts"></div><div id="fade"></div><div id="layer"></div>`;
const q=s=>root.querySelector(s), E={hud:q('#hud'),hp:q('#hp'),en:q('#en'),items:q('#items'),comp:q('#compass'),quest:q('#quest'),cross:q('#cross'),prompt:q('#prompt'),say:q('#say'),boss:q('#boss'),toasts:q('#toasts'),hurt:q('#hurt'),fade:q('#fade'),layer:q('#layer')};
{ const x=q('.face').getContext('2d'); ['................','.....rrrrr......','....rrrrrrr.....','...rrrrrrrrr....','...rrdddddrr....','..rrdddddddrr...','..rrdyyddyydr...','..rrdyyddyydr...','..rrdddddddrr...','...rrdddddrr....','...rrrdddrrr....','..rrrrrrrrrrr...','.rrrrrrrrrrrrr..','.rrrrrrrrrrrrr..','.rrrrrrrrrrrrr..','................'].forEach((l,y)=>[...l].forEach((c,i)=>{ if(c!=='.'){ x.fillStyle={r:'#b04a48',d:'#1d1e19',y:'#ffe98a'}[c]; x.fillRect(i+1,y,1,1);} })); }
const DIR=['N','NE','E','SE','S','SW','W','NW'], dirs=DIR.map((d,i)=>{ const s=$(`<span>${d}</span>`); E.comp.append(s); return [s,-i*Math.PI/4]; }), mk=[$('<span class="mk">◆</span>'),$('<span class="mk">◇</span>')]; mk.forEach(m=>E.comp.append(m));
const cache={}; const set=(k,el,h)=>{ if(cache[k]!==h){ cache[k]=h; el.innerHTML=h; } };
export function hud(P,obj,prompt,boss){
  const n=10, full=Math.ceil(S.hp/S.maxHp*n); set('hp',E.hp,Array.from({length:n},(_,i)=>`<i class="${i<full?'':'off'}"></i>`).join('')); E.en.style.width=S.en/S.maxEn*100+'%';
  set('it',E.items,`<div><span class="key">[Q]</span> Glowcap <b>${S.inv.glowcap}</b></div><div>Scrap <b>${S.inv.scrap}</b></div>${S.inv.fuse?`<div>Fuse <b>${S.inv.fuse}</b></div>`:''}${S.f.metIlse?`<div>${S.weapon&&S.f.gun?'Arc projector':'Wrench'}</div>`:''}`);
  const place=(el,yaw)=>{ const d=wrap(P.yaw-yaw); el.style.display=Math.abs(d)<1.25?'':'none'; el.style.left=50+d/1.25*48+'%'; }; dirs.forEach(([s,a])=>place(s,a));
  [obj.p,obj.p2].forEach((p,i)=>{ if(typeof p==='function') p=p(P); if(!p){ mk[i].style.display='none'; return; } const dy=p[1]-P.y-1; mk[i].textContent=(i?'◇':'◆')+(dy>3?'▲':dy<-3?'▼':''); place(mk[i],Math.atan2(-(p[0]-P.x),-(p[2]-P.z))); });
  set('q',E.quest,`<small>${esc(obj.t)}</small>${esc(obj.d)}`); set('p',E.prompt,prompt?`<b>E</b> ${esc(prompt)}`:''); E.cross.classList.toggle('hot',!!prompt);
  E.boss.classList.toggle('hide',!boss); if(boss) E.boss.querySelector('i').style.width=Math.max(0,boss.hp/boss.K.hp*100)+'%'; E.hurt.style.opacity=Math.max(P.hurt||0,S.hp<30?.35:0);
}
export const showHud=v=>E.hud.classList.toggle('hide',!v);
let sayT; export function say(t,who){ E.say.innerHTML=(who?`<b>${esc(who)}</b> `:'')+esc(t); clearTimeout(sayT); sayT=setTimeout(()=>E.say.textContent='',1600+t.length*55); }
export function toast(t){ const d=$(`<div>${esc(t)}</div>`); E.toasts.append(d); setTimeout(()=>d.remove(),4000); while(E.toasts.children.length>5) E.toasts.firstChild.remove(); }
export const fade=(v,ms=500)=>{ E.fade.style.transitionDuration=ms+'ms'; E.fade.style.opacity=v; };

// one keyboard + mouse list used by every menu
let menu=null;
function list(el,items,onBack){ el.innerHTML=''; menu={items,sel:Math.max(0,items.findIndex(i=>!i.dim)),el,onBack}; items.forEach((it,i)=>{ const b=$(`<button class="act${it.dim?' dim':''}">${i<9&&it.num!==false?i+1+'. ':''}${esc(it.t)}</button>`); b.onmouseenter=()=>{ menu.sel=i; mark(); }; b.onclick=e=>{ e.stopPropagation(); if(menu?.items===items){ menu.sel=i; choose(); } }; el.append(b); }); mark(); }
function mark(){ [...menu.el.children].forEach((b,i)=>{ b.classList.toggle('on',i===menu.sel); if(i===menu.sel) b.scrollIntoView({block:'nearest'}); }); }
export function choose(){ const m=menu; if(!m) return; if(typing){ finishType(); return; } const it=m.items[m.sel]; if(!it) return; if(it.dim){ sfx.deny(); return; } sfx.sel(); it.fn(); }
export function menuKey(code){ if(!menu) return false; const n=menu.items.length;
  if(code==='ArrowUp'||code==='KeyW') menu.sel=(menu.sel+n-1)%n; else if(code==='ArrowDown'||code==='KeyS') menu.sel=(menu.sel+1)%n; else if(code==='Enter'||code==='KeyE'||code==='Space'){ choose(); return true; }
  else if((code==='ArrowLeft'||code==='KeyA')&&menu.items[menu.sel]?.adj) menu.items[menu.sel].adj(-1); else if((code==='ArrowRight'||code==='KeyD')&&menu.items[menu.sel]?.adj) menu.items[menu.sel].adj(1);
  else if(/^Digit[1-9]$/.test(code)&&+code[5]<=n&&menu.items[0].num!==false){ menu.sel=+code[5]-1; mark(); choose(); return true; } else if(code==='Escape'&&menu.onBack){ menu.onBack(); return true; } else return false; sfx.blip(); mark(); return true; }
export function clear(){ E.layer.innerHTML=''; menu=null; clearInterval(typer); typing=null; keypadFn=null; }
let typer,typing=null; function finishType(){ clearInterval(typer); if(typing){ typing.el.textContent=typing.text; typing=null; } }
export function dialog(name,node,pitch,pick){ clear(); const d=$(`<div id="dialog"><div><h3>${esc(name)}</h3><p></p></div><div class="list"></div></div>`); E.layer.append(d); const p=d.querySelector('p'); let i=0; typing={el:p,text:node.text}; typer=setInterval(()=>{ i+=2; p.textContent=node.text.slice(0,i); if(i%6===0) sfx.talk(pitch); if(i>=node.text.length) finishType(); },28); list(d.querySelector('.list'),node.opts.map(o=>({t:o.t,dim:o.dim,fn:()=>pick(o)})),()=>pick(null)); }
export function panel(title,body,items,back,cls=''){ clear(); const d=$(`<div class="panel ${cls}"><div><h2>${esc(title)}</h2><div class="body">${body}</div><div class="list"></div></div></div>`); E.layer.append(d); list(d.querySelector('.list'),items,back); return d; }
export function title(items){ clear(); const d=$(`<div id="title"><h1>Hollowroot</h1><p>The lamp went out nine nights ago.</p><div class="list"></div></div>`); E.layer.append(d); list(d.querySelector('.list'),items.map(i=>({...i,num:false}))); }
let keypadFn=null; export function keypad(ok,back,CODE){ let s=''; const d=panel('Laboratory door','<p class="code">____</p><p>Type four digits.</p>',[{t:'Step away',num:false,fn:back}],back,'term'); const c=d.querySelector('.code'); keypadFn=k=>{ if(k==='Backspace') s=s.slice(0,-1); else if(/^(Digit|Numpad)[0-9]$/.test(k)&&s.length<4) s+=k.at(-1); else return false; sfx.blip(); c.textContent=s.padEnd(4,'_'); if(s.length===4){ if(s===CODE) ok(); else { sfx.deny(); s=''; setTimeout(()=>{ if(keypadFn&&!s) c.textContent='____'; },500); } } return true; }; }
export const keypadKey=k=>keypadFn?.(k)||false;
export { esc };
