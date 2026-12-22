import { S, setState } from './state.js';
const KEY = 'hollowroot.save.', OPT = 'hollowroot.options';
const mem = {};
const get = k => { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } };
const put = (k,v) => { try { localStorage.setItem(k,v); return true; } catch { mem[k]=v; return false; } };
export const SLOTS = ['auto','1','2','3'];
export function saveTo(slot, title){ return put(KEY+slot, JSON.stringify({ title, when:Date.now(), playtime:S.playtime, S })); }
export function peek(slot){ try { const d = JSON.parse(get(KEY+slot)); return d && d.S && d.S.v===1 ? d : null; } catch { return null; } }
export function loadFrom(slot){ const d = peek(slot); if(!d) return false; setState(d.S); return true; }
export function latest(){ return SLOTS.map(s=>[s,peek(s)]).filter(x=>x[1]).sort((a,b)=>b[1].when-a[1].when)[0]?.[0] ?? null; }
export const options = Object.assign({ pixels:270, sens:1, music:.5, sfx:.7, dither:true }, (()=>{ try { return JSON.parse(get(OPT)); } catch { return {}; } })());
export const saveOptions = () => put(OPT, JSON.stringify(options));
