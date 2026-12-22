// Everything you hear is synthesised: no audio files.
import { options } from './save.js';
let ac, master, music, sfxBus, noiseBuf;
export function initAudio(){
  if(ac){ ac.resume(); return; }
  const AC = window.AudioContext||window.webkitAudioContext; if(!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value=.6; master.connect(ac.destination);
  music = ac.createGain(); music.connect(master); sfxBus = ac.createGain(); sfxBus.connect(master); applyVolume();
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); let h=0; for(let i=0;i<d.length;i++){ if(i%3===0) h=Math.random()*2-1; d[i]=h; }
  // wind bed
  const w = ac.createBufferSource(); w.buffer=noiseBuf; w.loop=true; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=260;
  const g=ac.createGain(); g.gain.value=.05; const l=ac.createOscillator(), lg=ac.createGain(); l.frequency.value=.07; lg.gain.value=.025; l.connect(lg).connect(g.gain); l.start();
  w.connect(f).connect(g).connect(music); w.start();
}
export function applyVolume(){ if(!ac) return; music.gain.value=options.music; sfxBus.gain.value=options.sfx; }
function tone(freq, dur, type='square', vol=.12, to=freq, when=0, bus=sfxBus){
  if(!ac) return; const t=ac.currentTime+when, o=ac.createOscillator(), g=ac.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t+dur+.02);
}
function noise(dur, freq=900, vol=.2, type='lowpass', when=0){
  if(!ac) return; const t=ac.currentTime+when, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
  s.buffer=noiseBuf; s.loop=true; f.type=type; f.frequency.value=freq; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  s.connect(f).connect(g).connect(sfxBus); s.start(t,Math.random()*.5); s.stop(t+dur+.02);
}
export const sfx = {
  step:()=>noise(.06,500+Math.random()*300,.09), jump:()=>tone(180,.12,'square',.05,320), land:()=>noise(.12,350,.2),
  rung:()=>tone(320+Math.random()*60,.05,'triangle',.12,240), blip:()=>tone(660,.04,'square',.05), sel:()=>{tone(520,.05);tone(780,.07,'square',.08,780,.05);},
  talk:p=>tone(p*(.9+Math.random()*.25),.045,'square',.035), pick:()=>{[660,880,1320].forEach((f,i)=>tone(f,.08,'square',.07,f,i*.06));},
  deny:()=>{tone(180,.12);tone(140,.18,'square',.12,120,.12);}, swing:()=>noise(.14,1800,.12,'bandpass'), hit:()=>{noise(.1,1200,.3);tone(160,.1,'square',.12,60);},
  arc:()=>{tone(1400,.16,'sawtooth',.1,180);noise(.1,3000,.1,'highpass');}, hurt:()=>{tone(220,.22,'sawtooth',.16,70);}, die:()=>{tone(300,.5,'square',.12,40);noise(.4,700,.2);},
  growl:()=>tone(70+Math.random()*30,.4,'sawtooth',.1,45), slam:()=>{noise(.6,220,.6);tone(80,.5,'square',.2,25);}, spit:()=>tone(420,.18,'triangle',.15,140),
  power:()=>{tone(50,1.6,'sawtooth',.12,220);[0,.3,.6,.9].forEach((w,i)=>tone(220*(1+i/4),.25,'square',.06,220*(1+i/4),w+.5));},
  gate:()=>{noise(1.2,260,.35);tone(60,1.1,'square',.12,40);}, heal:()=>[392,523,659].forEach((f,i)=>tone(f,.14,'triangle',.14,f,i*.08)),
  quest:()=>[440,554,659,880].forEach((f,i)=>tone(f,.22,'square',.06,f,i*.12)), bell:()=>[523,1046,1567].forEach((f,i)=>tone(f,1.8,'sine',.12/(i+1),f*.995)),
  bird:()=>[0,.09,.2].forEach(w=>tone(1900+Math.random()*900,.06,'triangle',.06,1500,w)),
};
// Sparse, slow chip tune in D dorian. Tension swaps it for a pulse.
let next=0, beat=0; const bass=[73.4,65.4,87.3,98], lead=[293.7,349.2,392,440,523.3,587.3];
export function tickMusic(tension){
  if(!ac||ac.state!=='running') return; if(next<ac.currentTime) next=ac.currentTime+.05;
  while(next<ac.currentTime+.25){
    const w=next-ac.currentTime, b=bass[(beat>>4)%4];
    if(tension){ if(beat%2===0) tone(b*(beat%8===6?1.19:1),.16,'square',.07,b,w,music); if(beat%8===4) tone(b*4*1.06,.12,'sawtooth',.03,b*4,w,music); next+=.16; }
    else { if(beat%16===0) tone(b,3.6,'triangle',.16,b,w,music); if(beat%16===8) tone(b*1.5,2.4,'triangle',.08,b*1.5,w,music);
      if(beat%2===0&&Math.random()<.4) tone(lead[Math.random()*6|0],.7,'square',.022,undefined,w,music); next+=.3; }
    beat++;
  }
}
