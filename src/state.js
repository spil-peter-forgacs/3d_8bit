// Shared, mutable game state. `S` is everything that goes into a save file.
export const G = { mode:'title', time:0, colliders:null, inter:[], npcs:[], enemies:[], syncs:[], lights:[], keys:{} };

export const freshState = () => ({
  v:1, pos:[5.2,10.5,0], yaw:Math.PI/2, pitch:-0.04,
  hp:100, maxHp:100, en:100, maxEn:100,
  weapon:0, lantern:false, playtime:0,
  inv:{ glowcap:2, scrap:0, fuse:0 },
  f:{},            // story flags
  picked:{}, killed:{}, logs:[],
});
export let S = freshState();
export function setState(s){ S = Object.assign(freshState(), s); S.inv = Object.assign(freshState().inv, s.inv); }

// deterministic random so the world looks the same on every load
export function rng(seed){ let a = seed>>>0; return () => { a = a+0x6D2B79F5|0; let t = Math.imul(a^a>>>15,1|a);
  t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export const clamp = (v,a,b) => v<a?a:v>b?b:v;
export const lerp = (a,b,t) => a+(b-a)*t;
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
