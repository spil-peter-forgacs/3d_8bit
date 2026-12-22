// Every texture is painted in code, 32x32, nearest filtered.
import * as THREE from 'three';
import { rng } from './state.js';
function canvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
export function tex(w,h,draw,{mip=true,repeat=true}={}){
  const c=canvas(w,h), x=c.getContext('2d');
  draw((px,py,col,pw=1,ph=1)=>{ x.fillStyle=col; x.fillRect(px,py,pw,ph); }, x);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.NearestFilter;
  t.minFilter=mip?THREE.NearestMipmapNearestFilter:THREE.NearestFilter; t.generateMipmaps=mip;
  if(repeat) t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
}
const pick=(r,a)=>a[r()*a.length|0];
function speck(seed,cols,extra){ return tex(32,32,(p)=>{ const r=rng(seed); for(let y=0;y<32;y++) for(let x=0;x<32;x++) p(x,y,pick(r,cols)); extra&&extra(p,r); }); }
const blobs=(p,r,n,cols,mx=7,my=3)=>{ for(let i=0;i<n;i++) p(r()*32|0,r()*32|0,pick(r,cols),2+r()*mx|0,1+r()*my|0); };

export const T = {
  stone: speck(1,['#5a4e34','#554a31','#5f5338'],(p,r)=>{ blobs(p,r,34,['#47402d','#6b5e3f','#70623f','#4f472f']); blobs(p,r,14,['#3a3426'],9,1); }),
  moss: speck(2,['#8f7b49','#958a65','#857a4c','#9c8d58'],(p,r)=>{ blobs(p,r,40,['#a4966c','#757050','#b3a56f','#6b6440'],4,2); blobs(p,r,14,['#c4b586'],2,1); }),
  brick: tex(32,32,(p)=>{ const r=rng(3); p(0,0,'#1f1d18',32,32); for(let y=0;y<4;y++) for(let x=-1;x<3;x++){ const X=x*16+(y%2)*8+1; p(X,y*8+1,pick(r,['#3a3528','#342f25','#403a2b']),14,6); p(X,y*8+1,'#4b4431',14,1); } blobs(p,r,10,['#2b271f','#47402d'],3,1); }),
  metal: tex(32,32,(p)=>{ const r=rng(4); p(0,0,'#484835',32,32); blobs(p,r,26,['#4f4e3a','#3f3f2f','#56492f'],8,2); p(0,0,'#625b3e',32,1); p(0,15,'#2a2a20',32,1); p(0,16,'#5a573f',32,1); p(0,0,'#2f2f24',1,32); p(16,16,'#2f2f24',1,16);
    for(const [x,y] of [[3,3],[28,3],[3,12],[28,12],[4,19],[13,19],[19,19],[28,28],[4,28]]) p(x,y,'#757050'); blobs(p,r,8,['#5f4a2e','#6b5230'],2,3); }),
  dark: speck(5,['#302d24','#2b2921','#353228'],(p,r)=>blobs(p,r,24,['#26241e','#3e3829'],6,2)),
  wood: tex(32,32,(p)=>{ const r=rng(6); for(let i=0;i<4;i++){ p(0,i*8,pick(r,['#5b4a2f','#665334','#51432c']),32,8); p(0,i*8+7,'#2a251b',32,1); p(r()*28|0,i*8,'#2a251b',1,7); } blobs(p,r,24,['#70623f','#47392a'],9,0); }),
  bark: tex(32,32,(p)=>{ const r=rng(7); for(let x=0;x<32;x++) p(x,0,pick(r,['#625b3e','#56492f','#70623f','#4f472f']),1,32); for(let i=0;i<30;i++) p(r()*32|0,r()*32|0,pick(r,['#3e3829','#817d5b','#757050']),1,3+r()*8|0); }),
  panel: tex(32,32,(p)=>{ const r=rng(8); p(0,0,'#625b3e',32,32); blobs(p,r,16,['#56503a','#70694a']); for(const [x,y,w,h] of [[2,2,12,9],[17,2,12,14],[2,14,12,15],[17,19,12,10]]){ p(x,y,'#373529',w,h); p(x+1,y+1,'#757050',w-2,h-2); p(x+1,y+h-2,'#56492f',w-2,1); }
    p(19,5,'#2b2921',8,1);p(19,8,'#2b2921',8,1);p(19,11,'#2b2921',8,1);p(4,17,'#1d1e19',8,6);p(4,25,'#8f7b49',2,2);p(8,25,'#a4966c',2,2);p(20,22,'#1d1e19',6,5); }),
  leaf: speck(9,['#757050','#817d5b','#6a6742'],(p,r)=>{ blobs(p,r,60,['#958a65','#5b5a3a','#a4966c','#484835'],3,2); blobs(p,r,10,['#93a860','#6b7a48'],2,1); }),
  concrete: speck(10,['#625f48','#5b5843','#69654c'],(p,r)=>{ blobs(p,r,22,['#4f4e3a','#757050'],8,2); p(0,31,'#373529',32,1); p(9,4,'#373529',1,9); p(10,12,'#373529',6,1); }),
  cloth: speck(11,['#ffffff','#e8e8e8','#dcdcdc'],(p,r)=>blobs(p,r,20,['#c8c8c8'],1,6)),
  trunk: tex(32,64,(p)=>{ const r=rng(12); for(let x=0;x<32;x++) p(x,0,pick(r,['#4f4e3a','#484835','#56533c','#433f2e']),1,64); for(let i=0;i<40;i++) p(r()*32|0,r()*64|0,pick(r,['#373529','#625b3e']),1+r()*2|0,6+r()*18|0); }),
};
// cut-outs
export const A = {
  grass: tex(16,16,(p)=>{ const r=rng(20); for(let i=0;i<11;i++){ let x=1+r()*14|0,h=5+r()*10|0; for(let y=0;y<h;y++){ p(x,15-y,y>h*.6?'#b3a56f':y>h*.3?'#8f7b49':'#625b3e'); if(r()<.18) x+=r()<.5?-1:1; } } },{mip:false,repeat:false}),
  fern: tex(32,16,(p)=>{ const r=rng(21); for(let i=0;i<7;i++){ const d=(i-3)*.75; for(let t=0;t<14;t++){ const x=16+d*t*1.4, y=15-t*1.1+Math.abs(d)*t*t*.05; p(x|0,y|0,t%2?'#6b6a42':'#4f4e3a',2,1); if(t>3) p(x|0,(y|0)+1,'#817d5b',1,2); } } },{mip:false,repeat:false}),
  drip: tex(64,32,(p)=>{ const r=rng(22); for(let x=0;x<64;x++){ const h=2+Math.pow(r(),2.4)*29|0; p(x,0,pick(r,['#757050','#625b3e','#817d5b','#4f472f']),1,h); if(h>12) p(x,h-4,'#47402d',1,4); } },{mip:false}),
  vine: tex(16,64,(p)=>{ const r=rng(23); for(const x0 of [3,8,12]){ let x=x0,h=30+r()*34|0; for(let y=0;y<h;y++){ p(x,y,'#26241e'); if(r()<.2) p(x+(r()<.5?-1:1),y,'#3a3b2a',1,2); if(r()<.06) x+=r()<.5?-1:1; } } },{mip:false,repeat:false}),
  cap: tex(16,16,(p)=>{ const st='#a4966c'; for(const [x,h] of [[4,6],[8,11],[12,7]]){ p(x,16-h,st,1,h); p(x-1,14-h,'#ffe98a',3,2); p(x,13-h,'#f3ebc4'); p(x-2,16-h,'#c4b586',1,1); p(x+2,16-h,'#c4b586',1,1);} },{mip:false,repeat:false}),
  sigil: tex(32,32,(p)=>{ for(let y=0;y<32;y++) for(let x=0;x<32;x++){ const d=Math.hypot(x-15.5,y-15.5); if((d>13&&d<15)||(d>8&&d<9.3)||d<3||(d<13&&d>9&&(Math.abs(x-y)<1))) p(x,y,'#ff9a4a'); } },{mip:false,repeat:false}),
  glyphs: tex(32,16,(p)=>{ const r=rng(25); for(let y=0;y<4;y++) for(let x=0;x<7;x++) if(r()<.8){ p(x*4+1,y*4,'#ff9a4a',r()*3+1|0,1); p(x*4+1+(r()*3|0),y*4,'#ff9a4a',1,3); } },{mip:false,repeat:false}),
  screen: tex(32,32,(p)=>{ const r=rng(26); p(0,0,'#b5562c',32,32); p(1,1,'#8a3c22',30,30); for(let y=3;y<28;y+=4){ let x=3; while(x<26){ const w=1+r()*5|0; p(x,y,'#ffc266',w,2); x+=w+2; } } },{mip:false,repeat:false}),
  shaft: tex(16,32,(p,x)=>{ for(let i=0;i<16;i++){ const a=Math.sin((i+.5)/16*Math.PI); for(let y=0;y<32;y++){ x.fillStyle=`rgba(255,240,190,${a*(1-y/32)*.9})`; x.fillRect(i,y,1,1);} } },{mip:false,repeat:false}),
  sky: tex(128,64,(p)=>{ const cols=['#efe4b8','#e2d6a6','#d2c594','#c0b283','#aca074','#989067']; for(let y=0;y<64;y++) for(let x=0;x<128;x++){ const a=Math.abs(((x/128+.25)%1)-.5)*2; let v=(1-a)*2.6+Math.abs(y-26)/64*3+ (Math.sin(x*.9)+Math.sin(x*2.3))*.22; p(x,y,cols[Math.max(0,Math.min(5,v|0))]); } },{mip:false}),
  web: tex(16,16,(p)=>{ for(let i=0;i<16;i+=3){ p(i,0,'#26241e',1,16); p(0,i,'#26241e',16,1);} },{mip:false}),
};
export function faceTex(o){ return tex(12,12,(p)=>{ p(0,0,o.skin,12,12); p(0,0,o.hair,12,o.fringe??2); p(0,0,o.hair,1,7); p(11,0,o.hair,1,7);
  p(2,5,'#f3ebc4',3,2); p(7,5,'#f3ebc4',3,2); p(o.look?2:3,5,o.eye||'#26241e',1,2); p(o.look?7:8,5,o.eye||'#26241e',1,2); p(2,4,o.brow||o.hair,3,1); p(7,4,o.brow||o.hair,3,1); p(5,6,o.shade,2,2);
  p(4,9,'#5a2f26',4,1); if(o.beard){ p(1,8,o.hair,10,4); p(4,9,'#5a2f26',4,1);} if(o.goggles){ p(1,3,'#26241e',10,4); p(2,4,'#e8873a',3,2); p(7,4,'#e8873a',3,2);} if(o.scar) p(8,3,'#b04a48',1,5); if(o.mask) p(0,7,o.mask,12,5); if(o.freckles){p(2,8,o.shade);p(9,8,o.shade);p(3,7,o.shade);} },{mip:false,repeat:false}); }
