import type { Player, State } from "./turno";

export type Point = { x: number; y: number };
type Direction = Point & { dash?: boolean };
type Command = Direction & { seq: number; at: number };
type Snapshot = { state: State; at: number };
type Actor = Player;
type Predicted = Point & { cool: number };
const LEAD_MS = 220;
const BUFFER = .1;
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const position = (p: Point): Point => ({ x: p.x, y: p.y });
const dist = (a: Point, b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
const actors = (s: State): Actor[] => [...s.players, ...(s.alejo ? [s.alejo] : []), ...(s.flor ? [s.flor] : [])];

// Visual movement only. The server alone resolves pushes, interactions, and
// score. Keep the same boundaries, collision radii, and role speeds as map.js.
export function simulate(s: State, player: Player, start: Predicted, input: Direction, ms: number): Predicted {
  const p = { ...start };
  if (input.dash && p.cool <= 0) p.cool = 1.6;
  let left = clamp(ms, 0, LEAD_MS) / 1000;
  while (left > .00001) {
    const dt = Math.min(left, .016);
    left -= dt;
    p.cool = Math.max(0, p.cool - dt);
    const slow = s.spills.some(v => dist(v,p)<38) ? .55 : 1;
    const speed = dt * slow * (player.role === "Sala" ? 264 : 220) * (p.cool > 1.45 ? 2.3 : 1) / Math.max(1,Math.hypot(input.x,input.y));
    const steps = Math.max(1,Math.ceil(speed/7));
    for (let i=0;i<steps;i++) for (const axis of ["x","y"] as const) {
      const q = { ...p, [axis]: p[axis] + input[axis]*speed/steps };
      if (q.x < 17 || q.x > 983 || q.y < 17 || q.y > 943) continue;
      if (s.objects.some(o => Math.hypot(Math.max(0,Math.abs(q.x-o.x)-o.w/2),Math.max(0,Math.abs(q.y-o.y)-o.h/2))<16)) continue;
      if (s.floor.some(o => dist(o,q)<28 && dist(o,q)<dist(o,p))) continue;
      if (s.players.some(o => o.id!==player.id && dist(o,q)<32)) continue;
      p[axis]=q[axis];
    }
  }
  return p;
}

export class Motion {
  private sequence = 0;
  private commands: Command[] = [];
  private snapshots: Snapshot[] = [];
  private self?: string;
  private latest?: Snapshot;
  private anchor = 0;
  private offset: Point = {x:0,y:0};
  private remoteTime = 0;
  private lastFrame = 0;

  reset() {
    this.sequence = 0;
    this.commands = [];
    this.snapshots = [];
    this.latest = undefined;
    this.self = undefined;
    this.offset = {x:0,y:0};
    this.remoteTime = 0;
    this.lastFrame = 0;
  }

  input(direction: Direction, at: number): number {
    const seq = ++this.sequence;
    this.commands.push({...direction,seq,at});
    if (this.commands.length > 128) this.commands.shift();
    return seq;
  }

  private predict(now: number): Point | undefined {
    const s = this.latest?.state;
    const p = s?.players.find(v=>v.id===this.self);
    if (!s || !p || p.manager) return undefined;
    // A previous backend without acknowledgements remains compatible.
    if (p.inputSeq === undefined) return position(p);
    let at = this.anchor;
    const end = clamp(now,at,at+LEAD_MS);
    let result: Predicted = {x:p.x,y:p.y,cool:p.cool};
    let axis: Direction = {x:p.inputX ?? 0,y:p.inputY ?? 0};
    for (const command of this.commands) {
      if (command.seq<=p.inputSeq || command.at>end) continue;
      const next = clamp(command.at,at,end);
      result=simulate(s,p,result,axis,next-at);
      at=next;
      axis={x:command.x,y:command.y};
      if (command.dash && result.cool<=0) result.cool=1.6;
    }
    return simulate(s,p,result,axis,end-at);
  }

  receive(state: State, self: string | undefined, at: number, ping: number | null) {
    if (state.status !== "play") return;
    if (this.latest && state.time < this.latest.state.time) this.reset();
    const old = this.latest;
    const before = this.predict(at);
    const oldPlayer = old?.state.players.find(p=>p.id===self);
    this.self=self;
    this.latest={state,at};
    this.anchor=at-clamp((ping??100)/2,0,100);
    const p=state.players.find(v=>v.id===self);
    if (p?.inputSeq !== undefined) this.commands=this.commands.filter(c=>c.seq>p.inputSeq!);
    const after=this.predict(at);
    if (before && after && oldPlayer?.zone===p?.zone && dist(before,after)<64 && old && at-old.at<300) {
      this.offset={x:clamp(this.offset.x+before.x-after.x,-45,45),y:clamp(this.offset.y+before.y-after.y,-45,45)};
    } else this.offset={x:0,y:0};
    if (!old || state.time<old.state.time || at-old.at>500) {
      this.snapshots=[];
      this.remoteTime=state.time-BUFFER;
      this.lastFrame=at;
    }
    this.snapshots.push(this.latest);
    if (this.snapshots.length>16) this.snapshots.shift();
  }

  frame(now: number): Map<string,Point> {
    const output = new Map<string,Point>();
    if (!this.latest) return output;
    const dt=clamp((now-this.lastFrame)/1000,0,.1);
    this.lastFrame=now;
    const newest=this.latest.state.time;
    const target=newest-BUFFER;
    // Keep a short interpolation buffer; never rewind when a packet is late.
    const rate=this.remoteTime < target-.05 ? 1.2 : this.remoteTime > target+.025 ? .7 : 1;
    this.remoteTime=Math.min(newest,Math.max(this.snapshots[0].state.time-BUFFER,this.remoteTime+dt*rate));
    let a=this.snapshots[0],b=this.snapshots[this.snapshots.length-1];
    for (let i=1;i<this.snapshots.length;i++) {
      if (this.snapshots[i].state.time>=this.remoteTime) {a=this.snapshots[i-1];b=this.snapshots[i];break;}
    }
    const span=b.state.time-a.state.time;
    const t=span>0?clamp((this.remoteTime-a.state.time)/span,0,1):1;
    const oldActors=actors(a.state),newActors=actors(b.state);
    for(const p of actors(this.latest.state)) {
      const from=oldActors.find(v=>v.id===p.id),to=newActors.find(v=>v.id===p.id);
      if(!from||!to) {output.set(p.id,position(p));continue;}
      if(from.zone!==to.zone||dist(from,to)>90) {output.set(p.id,position(t<1?from:to));continue;}
      output.set(p.id,{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
    }
    const local=this.predict(now);
    if(local && this.self) {
      const decay=Math.exp(-dt/.065);
      this.offset.x*=decay;this.offset.y*=decay;
      output.set(this.self,{x:clamp(local.x+this.offset.x,17,983),y:clamp(local.y+this.offset.y,17,943)});
    }
    return output;
  }
}
