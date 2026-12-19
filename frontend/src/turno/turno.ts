import { Component, signal, HostListener, OnDestroy } from "@angular/core";
import { io } from "socket.io-client";
import type { Game } from "phaser";
export interface Item {
  name?: string;
  supply?: string;
  dirty?: string;
  lot?: string;
  ready?: boolean;
  prepared?: boolean;
  step?: number;
}
export interface Player {
  id: string;
  slot: number;
  name: string;
  role: string;
  x: number;
  y: number;
  progress: number;
  bag: Item[];
  choice: string;
  lot: string;
  route: string[];
  cool: number;
  target?: number;
  title?: string;
  notice?: string;
  noticeUntil?: number;
}
export interface Station {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  phase?: string;
  style?:string; guest?:string; paid?:number; paidAt?:number;
  path?:number[][]; trip?:number;
  order: string[];
  item?: string;
  wait: number;
  limit: number;
  dishes: string[];
}
export interface State {
  players: Player[];
  objects: Station[];
  cash: number;
  time: number;
  wave: number;
  combo: number;
  rep: number;
  clean: { plato: number; taza: number; vaso: number };
  sink: string[];
  wash: number;
  pass: Item[];
  stock: Record<string, number>;
  oven: { name: string; wait: number; duration: number; grace?: number; burned?: boolean }[];
  floor: { x: number; y: number; item: Item }[];
  spills: {x:number;y:number;work:number}[];
  rush: string;
  fire:boolean; foam:number; sprayer?:string|null;
  broken:boolean; repair:number;
  flights:{x:number;y:number;tx:number;ty:number;to:string;item:Item;start:number}[];
  served: number;
  status: string;
}
@Component({
  selector: "app-root",
  templateUrl: "./turno.html",
  styleUrl: "./turno.scss",
})
export class Turno implements OnDestroy {
  socket = io(
    location.port === "4200" ? "http://localhost:3000" : location.origin,
    { autoConnect: false },
  );
  state = signal<State | null>(null);
  error = signal("");
  busy = signal(false);
  code = signal("");
  role = "Cocina";
  keys = new Set<string>();
  game?: Game;
  music = signal(false);
  effects = signal(false);
  private fx?: AudioContext;
  toggleEffects() {
    if (this.effects()) { void this.fx?.close(); this.fx=undefined; this.effects.set(false); return; }
    this.fx=new AudioContext(); void this.fx.resume(); this.effects.set(true); this.sound([660,880]);
  }
  private sound(notes: number[]) {
    const ctx=this.fx; if (!ctx || !this.effects()) return;
    notes.forEach((f,i)=>{const t=ctx.currentTime+i*.12, o=ctx.createOscillator(), g=ctx.createGain();
      o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.07,t); g.gain.exponentialRampToValueAtTime(.001,t+.18);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.2);});
  }
  private events(s: State) {
    const old=this.state(); if (!old || old.status!=="play" || s.status!=="play") return;
    if(s.objects.some((o,i)=>o.phase==="ask" && old.objects[i]?.phase!=="ask")) this.sound([784,1047]);
    if(s.rush==="aviso" && old.rush!=="aviso") this.sound([440,550,660]);
    if(s.fire && !old.fire) this.sound([880,440,880,440,880,440]);
    if(!s.fire && old.fire) this.sound([523,659,784]);
    if(s.cash>old.cash) this.sound([880,1175,1568]);
    if(s.rep<old.rep) this.sound([330,220]);
    if(s.oven.filter(o=>o.burned).length>old.oven.filter(o=>o.burned).length) this.sound([220,440,220]);
    if(s.oven.filter(o=>o.wait<=0&&!o.burned).length>old.oven.filter(o=>o.wait<=0&&!o.burned).length) this.sound([1047,1319]);
    if(s.sink.length>old.sink.length || s.pass.length>old.pass.length) this.sound([1300,950]);
    if(Object.keys(s.clean).some(k=>s.clean[k as keyof State["clean"]]>old.clean[k as keyof State["clean"]])) this.sound([520,610]);
  }
  private audio?: AudioContext;
  private timer?: ReturnType<typeof setInterval>;
  private beat = 0;
  volume = signal(25);
  toggleMusic() {
    if (this.music()) { this.stopMusic(); return; }
    this.audio = new AudioContext();
    void this.audio.resume();
    this.music.set(true);
    const chords = [[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65],[64,67,71,74],[57,60,64,71],[53,57,60,64],[55,59,65,69],[60,64,67,74],[52,55,59,62],[53,57,60,67],[54,57,60,64],[55,59,62,69],[57,60,64,67],[62,65,69,72],[55,59,65,71]];
    this.beat=0;
    const tick = () => {
      const ctx=this.audio;
      if (!ctx) return;
      const chord=chords[Math.floor(this.beat/8)%chords.length];
      const notes=this.beat%8===0 ? [chord[0]-12,chord[1],chord[2]] : this.beat%8===4 ? [chord[2]-12] : Math.random()<.48 ? [chord[1+Math.floor(Math.random()*3)]+12] : [];
      for (const n of notes) {
        if (!this.volume()) continue;
        const osc=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime;
        osc.type="sine"; osc.frequency.value=440*2**((n-69)/12);
        gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(Math.max(.001,.055*this.volume()/100),t+.045);gain.gain.exponentialRampToValueAtTime(.0001,t+1.1);
        osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+1.2);
      }
      this.beat++;
    };
    tick(); this.timer=setInterval(tick,430);
  }
  stopMusic() {
    clearInterval(this.timer); void this.audio?.close(); this.audio=undefined; this.music.set(false);
  }
  constructor() {
    this.socket.on("state", (s: State) => { this.events(s); this.state.set(s); });
    this.socket.on("connect_error", () =>
      this.fail("No hay conexión con el servidor"),
    );
    this.socket.on("disconnect", () =>
      this.fail("Conexión cerrada. Vuelve a entrar."),
    );
  }
  fail(message: string) {
    this.state.set(null);
    this.code.set("");
    this.busy.set(false);
    this.error.set(message);
    this.socket.disconnect();
    this.keys.clear();
  }
  async join(name: string, code: string) {
    if (!name.trim()) {
      this.error.set("Escribe tu nombre");
      return;
    }
    this.error.set("");
    this.busy.set(true);
    try {
      if (!this.game)
        this.game = (await import("./render")).mount(
          () => this.state(),
          () => this.socket.id,
        );
      this.socket.connect();
      this.socket
        .timeout(9000)
        .emit(
          "join",
          { name, role: this.role, code },
          (err: unknown, msg: string, key: string) => {
            this.busy.set(false);
            if (err || msg) {
              this.fail(msg || "Tiempo de espera agotado");
              return;
            }
            this.code.set(key);
          },
        );
    } catch {
      this.fail("Error al cargar el juego");
    }
  }
  @HostListener("window:keydown", ["$event"])
  @HostListener("window:keyup", ["$event"])
  keyboard(e: KeyboardEvent) {
    if (e.repeat || this.state()?.status !== "play") return;
    const down = e.type === "keydown";
    if (e.code === "Space") e.preventDefault();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    this.send(down ? e.code : "");
  }
  @HostListener("window:blur")
  clear() {
    this.keys.clear();
    this.send("");
  }
  send(key: string) {
    const k = (c: string) => +this.keys.has(c);
    if (this.socket.connected)
      this.socket.emit("keys", {
        x: k("KeyD") - k("KeyA"),
        y: k("KeyS") - k("KeyW"),
        use: k("KeyE") || k("Space"),
        dash: key.startsWith("Shift"),
        toss: key === "KeyF",
        swap: key === "KeyQ",
        next: key === "KeyR",
        batch: key === "KeyB",
        discard: key === "KeyX",
      });
  }
  leave() {
    location.reload();
  }
  ngOnDestroy() {
    this.stopMusic();
    void this.fx?.close();
    this.socket.disconnect();
    this.game?.destroy(true);
  }
}
