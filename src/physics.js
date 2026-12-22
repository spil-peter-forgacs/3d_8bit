// Tiny collision world: axis-aligned boxes, upright cylinders and sloped ramps.
import { clamp } from './state.js';
const CELL=4, STEP=.55;
export class Colliders {
  constructor(){ this.grid=new Map(); this.stamp=0; this.ramps=[]; this.all=[]; }
  add(c){ // c: {x0,x1,y0,y1,z0,z1} or cylinder {cx,cz,r,y0,y1}
    if(c.r){ c.x0=c.cx-c.r; c.x1=c.cx+c.r; c.z0=c.cz-c.r; c.z1=c.cz+c.r; }
    c.on=c.on??true; c.s=0; this.all.push(c);
    for(let i=Math.floor(c.x0/CELL);i<=Math.floor(c.x1/CELL);i++) for(let j=Math.floor(c.z0/CELL);j<=Math.floor(c.z1/CELL);j++){ const k=i*1000+j; let a=this.grid.get(k); if(!a) this.grid.set(k,a=[]); a.push(c); }
    return c;
  }
  ramp(r){ r.dx=r.x1-r.x0; r.dz=r.z1-r.z0; r.l2=r.dx*r.dx+r.dz*r.dz; this.ramps.push(r); return r; }
  near(x,z,r){ const out=[], s=++this.stamp; for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){ const a=this.grid.get(i*1000+j); if(a) for(const c of a) if(c.on&&c.s!==s){ c.s=s; out.push(c); } } return out; }
  hit(c,x,z,r){ if(c.r){ const dx=x-c.cx,dz=z-c.cz; return dx*dx+dz*dz<(c.r+r)*(c.r+r); } return x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1; }
  rampY(R,x,z){ const t=((x-R.x0)*R.dx+(z-R.z0)*R.dz)/R.l2; if(t<0||t>1) return null; const px=R.x0+R.dx*t-x,pz=R.z0+R.dz*t-z; if(px*px+pz*pz>R.w*R.w) return null; return R.y0+(R.y1-R.y0)*t; }
  blocked(x,y,z,r,h){ for(const c of this.near(x,z,r)) if(c.y1>y+STEP&&c.y0<y+h&&this.hit(c,x,z,r)) return c;
    for(const R of this.ramps){ const s=this.rampY(R,x,z); if(s!==null&&s>y+STEP+.15&&s-R.th<y+h) return R; } return null; }
  ground(x,y,z,r){ let g=-Infinity; for(const c of this.near(x,z,r)) if(c.y1<=y+STEP&&c.y1>g&&this.hit(c,x,z,r)) g=c.y1;
    for(const R of this.ramps){ const s=this.rampY(R,x,z); if(s!==null&&s<=y+STEP+.15&&s>g) g=s; } return g; }
  // e: {x,y,z,vy,r,h,ground}
  move(e,dx,dz,dt){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)); let bumped=false; dx/=n; dz/=n;
    for(let i=0;i<n;i++){ if(!this.blocked(e.x+dx,e.y,e.z,e.r,e.h)) e.x+=dx; else bumped=true; if(!this.blocked(e.x,e.y,e.z+dz,e.r,e.h)) e.z+=dz; else bumped=true;
      if(e.ground){ const g=this.ground(e.x,e.y,e.z,e.r*.7); if(g>e.y-.5) e.y=g; } }
    const was=e.ground; e.vy-=20*dt; let ny=e.y+e.vy*dt; const g=this.ground(e.x,e.y,e.z,e.r*.7); e.landed=0;
    if(e.vy<=0&&(ny<=g||(was&&e.y-g<.5))){ if(!was) e.landed=-e.vy; ny=g; e.vy=0; e.ground=true; } else e.ground=false;
    if(e.vy>0) for(const c of this.near(e.x,e.z,e.r)) if(c.y0>=e.y+e.h-.05&&c.y0<ny+e.h&&this.hit(c,e.x,e.z,e.r)){ e.vy=0; ny=e.y; break; }
    e.y=ny; return bumped;
  }
  solid(x,y,z){ for(const c of this.near(x,z,.01)) if(y>c.y0&&y<c.y1&&this.hit(c,x,z,0)) return true;
    for(const R of this.ramps){ const s=this.rampY(R,x,z); if(s!==null&&y<s&&y>s-R.th) return true; } return false; }
  sees(a,b){ const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dy,dz)/.35); for(let i=1;i<n;i++) if(this.solid(a.x+dx*i/n,a.y+dy*i/n,a.z+dz*i/n)) return false; return true; }
}
