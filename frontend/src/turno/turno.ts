import { Motion } from "./motion";
import { itemName } from "./guide";
import { Entrance } from "./entrance";
import { DirectorPanel } from "./director";
import { ModeIcon } from "./mode-icon";
import { description, multiplayer, serverUrl, type Director, type Party } from "./modes";
import { Component, computed, signal, HostListener, OnDestroy } from "@angular/core";
import { io } from "socket.io-client";
import type { Game } from "phaser";
export interface Item {
  cake?:string;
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
  manager?:boolean; zone?:number; station?:string;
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
  inputSeq?: number; inputX?: number; inputY?: number;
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
  zone?:number; tray?:Item[]; party?:boolean;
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
export interface Stats { tips?:number; id:string; name:string; role:string; cooked:number; drinks:number; delivered:number; washed:number; tables:number; spills:number; fires:number; burned:number; earned:number; orders:number; throws:number; pushes:number; }
export interface State {
  mode:string; minPlayers:number; bossId?:string; message?:string; result?:string;
  endsAt?:number; director?:Director; chain?:{rotation:number;goal:number}; party?:Party;
  stats:Record<string,Stats>; awards:{title:string;key:string;name:string;value:number;id:string}[]; lost:number; penalties:Record<string,number>; losses:{time:number;amount:number;x:number;y:number;reason:string}[];
  players: Player[];
  flor: (Player & {until:number}) | null; florCalls:number; florSpent:number;
  alejo: (Player & {until:number}) | null; alejoNext:number; alejoAvailable:boolean; alejoSpent:number; alejoCalls:number;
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
  imports: [Entrance, DirectorPanel, ModeIcon],
  templateUrl: "./turno.html",
  styleUrls: ["./turno.scss", "./mobile-layout.scss"],
})
export class Turno implements OnDestroy {
  socket = io(
    serverUrl,
    { autoConnect: false },
  );
  state = signal<State | null>(null);
  settingsOpen = signal(false);
  toggleSettings() { this.settingsOpen.update(v => !v); }
  fps = signal(0);
  ping = signal<number | null>(null);
  me = computed(() => this.state()?.players.find(p => p.id === this.socket.id));
  orderCount = computed(() => this.state()?.objects.filter(o => o.phase === "order").length ?? 0);
  ordersExpanded = signal(false);
  toggleOrders() { this.ordersExpanded.update(v => !v); }
  itemName = itemName;
  ceil = Math.ceil;
  clock(s:State) {
    const n = Math.max(0, s.endsAt == null ? Math.floor(s.time) : Math.ceil(s.endsAt-s.time));
    return Math.floor(n/60) + ":" + String(n%60).padStart(2,"0");
  }
  atStation(label:string) {
    return this.state()?.objects[this.me()?.target ?? -1]?.label === label;
  }
  private measurement?: ReturnType<typeof setInterval>;
  private startDiagnostics() {
    this.stopDiagnostics();
    const tick = () => {
      if (!this.socket.connected || this.state()?.status !== "play") return;
      this.fps.set(Math.round(this.game?.loop.actualFps ?? 0));
      const start = performance.now();
      this.socket.timeout(2500).emit("latency", (err:unknown) => {
        if (this.state()?.status === "play") this.ping.set(err ? null : Math.round(performance.now()-start));
      });
    };
    this.measurement = setInterval(tick, 2000);
  }
  private stopDiagnostics() {
    clearInterval(this.measurement);
    this.measurement = undefined;
    this.ping.set(null);
    this.fps.set(0);
  }
  error = signal("");
  busy = signal(false);
  code = signal("");
  description = description;
  modes = multiplayer;
  configure(mode:string,bossId?:string) {
    this.socket.emit("configure",{mode,bossId});
  }
  toLobby() {
    if (window.confirm("Se cerrará la partida de todo el equipo. ¿Volver a la sala con el mismo código?")) {
      this.socket.emit("lobby");
    }
  }
  power(i:number) {
    this.socket.emit("power",i,(ok:boolean) => this.sound(ok ? [330,523] : [196,165]));
  }
  keys = new Set<string>();
  game?: Game;
  private motion = new Motion();
  music = signal(false);
  effects = signal(false);
  effectsVolume=signal(60);
  private fx?: AudioContext;
  toggleEffects() {
    if (this.effects()) { void this.fx?.close(); this.fx=undefined; this.effects.set(false); return; }
    this.fx=new AudioContext(); void this.fx.resume(); this.effects.set(true); this.sound([660,880]);
  }
  private sound(notes: number[]) {
    const ctx=this.fx; if (!ctx || !this.effects() || !this.effectsVolume()) return;
    notes.forEach((f,i)=>{const t=ctx.currentTime+i*.12, o=ctx.createOscillator(), g=ctx.createGain();
      o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(Math.max(.001,.07*this.effectsVolume()/100),t); g.gain.exponentialRampToValueAtTime(.001,t+.18);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.2);});
  }
  rows(s:State){return Object.values(s.stats);}
  penalties(s:State){return Object.entries(s.penalties);}
  awardUnit(key:string){return ({cooked:"platos cocinados",delivered:"productos servidos",drinks:"bebidas",washed:"piezas lavadas"} as Record<string,string>)[key];}
  private events(s: State) {
    const old=this.state(); if (!old || old.status!=="play" || s.status!=="play") return;
    if(s.party && (s.party.index!==old.party?.index || s.party.candles!==old.party?.candles)) this.sound([523,659,784]);
    if(s.chain && s.chain.rotation!==old.chain?.rotation) this.sound([784,659,784]);
    if(s.director && s.director.uses!==old.director?.uses) this.sound([440,294]);
    if(s.objects.some((o,i)=>o.phase==="ask" && old.objects[i]?.phase!=="ask")) this.sound([784,1047]);
    if(s.rush==="aviso" && old.rush!=="aviso") this.sound([440,550,660]);
    if(s.fire && !old.fire) this.sound([880,440,880,440,880,440]);
    if(!s.fire && old.fire) this.sound([523,659,784]);
    if(s.cash>old.cash) this.sound([880,1175,1568]);
    if(s.losses.some(e=>!old.losses.some(v=>v.time===e.time&&v.x===e.x&&v.y===e.y&&v.reason===e.reason))) this.sound([330,220]);
    if(s.oven.filter(o=>o.burned).length>old.oven.filter(o=>o.burned).length) this.sound([220,440,220]);
    if(s.oven.filter(o=>o.wait<=0&&!o.burned).length>old.oven.filter(o=>o.wait<=0&&!o.burned).length) this.sound([1047,1319]);
    if(s.sink.length>old.sink.length || s.pass.length>old.pass.length) this.sound([1300,950]);
    if(Object.keys(s.clean).some(k=>s.clean[k as keyof State["clean"]]>old.clean[k as keyof State["clean"]])) this.sound([520,610]);
  }
  private audio?: AudioContext;
  private timer?: ReturnType<typeof setInterval>;

  volume = signal(25);
  toggleMusic() {
    if (this.music()) { this.stopMusic(); return; }
    this.audio = new AudioContext();
    void this.audio.resume();
    this.music.set(true);
    // Original arrangements: distinct meter, harmony, melody and timbre.
    const songs: {bpm:number; meter:number; chords:number[][]; melody:number[]; rhythm:number[]; voice:OscillatorType; swing:number}[] = [
      {bpm:112,meter:8,chords:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]],melody:[76,79,81,0,79,76,74,0,72,76,79,81,0,79,74,71],rhythm:[0,3,6],voice:'triangle',swing:.16},
      {bpm:138,meter:8,chords:[[65,69,72,76],[67,70,74,77],[60,64,67,71],[62,65,69,72]],melody:[81,0,79,77,0,76,74,0,79,77,0,74,72,0,76,0],rhythm:[0,3,5,7],voice:'sine',swing:0},
      {bpm:104,meter:8,chords:[[57,60,64,67],[57,60,64,67],[62,66,69,72],[64,67,71,74]],melody:[69,0,72,74,0,72,67,69,0,76,74,0,72,69,67,0],rhythm:[1,3,4,7],voice:'square',swing:0},
      {bpm:156,meter:8,chords:[[60,64,67,69],[64,67,71,74],[57,60,64,67],[55,59,62,65]],melody:[72,76,79,81,84,81,79,76,74,77,81,79,77,74,71,0],rhythm:[2,6],voice:'triangle',swing:.24},
      {bpm:124,meter:8,chords:[[62,65,69,72],[55,59,62,65],[60,64,67,71],[57,60,64,67]],melody:[77,0,81,79,77,0,74,76,79,0,76,72,74,76,0,72],rhythm:[0,2,5],voice:'sine',swing:0},
      {bpm:168,meter:6,chords:[[57,60,64,69],[53,57,60,65],[62,65,69,74],[64,68,71,76]],melody:[81,84,81,76,79,76,77,81,77,72,76,72,74,77,81,84,81,77,76,80,83,80,76,0],rhythm:[0,2,4],voice:'triangle',swing:0}
    ];
    let song=Math.floor(Math.random()*5), beat=0, next=0, phrase=0;
    const tick=()=>{
      const ctx=this.audio; if(!ctx)return;
      if(ctx.currentTime<next)return;
      const state=this.state(), tense=(state?.rep??100)<25 || state?.rush==='punta';
      if(beat && beat%(songs[song].meter*16)===0){
        if(tense && song!==5){song=5;beat=0;phrase=0;}
        else if(!tense && (song===5 || phrase>=2)){song=(song+1+Math.floor(Math.random()*4))%5;beat=0;phrase=0;}
        else phrase++;
      }
      const track=songs[song], pos=beat%track.meter, bar=Math.floor(beat/track.meter);
      const step=30/track.bpm; next=ctx.currentTime+step*(1+(pos%2?-track.swing:track.swing));
      const chord=track.chords[bar%track.chords.length];
      const note=(n:number, type:OscillatorType, level:number, duration:number)=>{
        if(!n||!this.volume())return;
        const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
        o.type=type;o.frequency.value=440*2**((n-69)/12);
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0002,level*this.volume()/100),t+.012);
        g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+duration+.01);
      };
      if(pos%2===0) note(chord[(song===3?pos/2:pos===0?0:2)%4]-12,'triangle',.11,step*1.7);
      if(track.rhythm.includes(pos)) for(const n of chord.slice(1))note(n,'sine',.045,step*(song===1?1.1:1.8));
      const lead=track.melody[(beat+Math.floor(bar/8)*track.meter)%track.melody.length];
      note(lead,track.voice,song===2?.018:.065,step*1.45);
      if(pos%2===0)note(pos===0?36:48,'sine',.045,.07);
      beat++;
    }; tick(); this.timer=setInterval(tick,40);
  }
  fullscreen(){if(document.fullscreenElement) void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>{});}

  stopMusic() {
    clearInterval(this.timer); void this.audio?.close(); this.audio=undefined; this.music.set(false);
  }
  constructor() {
    this.socket.on("state", (s: State) => { if (s.status!==this.state()?.status) {
        this.keys.clear();
        this.motion.reset();
        this.lastInput = "";
        this.settingsOpen.set(false);
        this.ordersExpanded.set(false);
        if (s.status === "play") this.startDiagnostics(); else this.stopDiagnostics();
        this.stickId = null;
        this.stickOrigin.set(null);
        this.stickTransform.set("translate(-50%, -50%)");
        document.querySelector("app-root")?.scrollTo(0,0);
      }
      this.events(s);
      this.motion.receive(s,this.socket.id,performance.now(),this.ping());
      this.state.set(s); });
    this.socket.on("connect_error", () =>
      this.fail("No hay conexión con el servidor"),
    );
    this.socket.on("disconnect", (reason) => {
      if(reason !== "io client disconnect") this.fail("Conexión cerrada. Vuelve a entrar.");
    });
  }
  fail(message: string) {
    this.stopMusic();
    this.stopDiagnostics();
    this.motion.reset();
    this.state.set(null);
    this.code.set("");
    this.busy.set(false);
    this.error.set(message);
    this.socket.disconnect();
    this.keys.clear();
  }
  async join({name,code,mode,role}: {name:string;code:string;mode:string;role:string}) {
    if (this.busy()) return;
    if (mode==="join" && !/^\d{6}$/.test(code.trim())) {
      this.error.set("Escribe las seis cifras de la sala");
      return;
    }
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
          this.motion,
        );
      this.socket.connect();
      this.socket
        .timeout(9000)
        .emit(
          "join",
          { name, role, code, mode },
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
    if (this.state()?.bossId === this.socket.id) {
      if (down && /^(Digit|Numpad)[1-6]$/.test(e.code)) this.power(Number(e.code.slice(-1))-1);
      return;
    }
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    this.send(down ? e.code : "");
  }
  @HostListener("window:blur")
  clear() {
    this.keys.clear();
    this.stickId = null;
    this.stickOrigin.set(null);
    this.stickTransform.set("translate(-50%, -50%)");
    this.lastInput = "";
    this.send("");
  }
  private lastInput = "";
  send(key: string) {
    const k = (c: string) => +this.keys.has(c);
    if (!this.socket.connected) return;
    const input = {
        x: (k("KeyD") || k("ArrowRight")) - (k("KeyA") || k("ArrowLeft")), 
        y: (k("KeyS") || k("ArrowDown")) - (k("KeyW") || k("ArrowUp")), 
        use: k("KeyE") || k("Space"),
        dash: key.startsWith("Shift"),
        toss: key === "KeyF",
        swap: key === "KeyQ",
        next: key === "KeyR",
        batch: key === "KeyB",
        discard: key === "KeyX",
    };
    // A joystick produces dozens of pointermove events per second; send only
    // when the direction/use changes, while preserving every discrete action.
    const signature = [input.x,input.y,input.use].join(",");
    const action = input.dash || input.toss || input.swap || input.next || input.batch || input.discard;
    if (signature === this.lastInput && !action) return;
    this.lastInput = signature;
    const seq = this.motion.input(input, performance.now());
    this.socket.emit("keys", {...input,seq});
  }
  stickOrigin = signal<{x:number;y:number}|null>(null);
  stickTransform = signal('translate(-50%, -50%)');
  private stickId: number|null = null;
  stick(e:PointerEvent, phase:string) {
    e.preventDefault();
    const el=e.currentTarget as HTMLElement, r=el.getBoundingClientRect();
    if(phase==='start'){
      if(this.stickId!==null)return;
      this.stickId=e.pointerId;el.setPointerCapture(e.pointerId);
      this.stickOrigin.set({x:r.width*.48,y:r.height*.5});
    }
    if(this.stickId!==e.pointerId)return;
    for(const k of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])this.keys.delete(k);
    if(phase==='end'){this.stickId=null;this.stickOrigin.set(null);this.stickTransform.set('translate(-50%, -50%)');}
    else {
      const o=this.stickOrigin()!;const x=e.clientX-r.left-o.x,y=e.clientY-r.top-o.y;
      const d=Math.hypot(x,y), scale=Math.min(1,30/Math.max(1,d));
      this.stickTransform.set(`translate(calc(-50% + ${x*scale}px), calc(-50% + ${y*scale}px))`);
      if(d>9){if(Math.abs(x)>d*.38)this.keys.add(x>0?'ArrowRight':'ArrowLeft');if(Math.abs(y)>d*.38)this.keys.add(y>0?'ArrowDown':'ArrowUp');}
    }
    this.send('');
  }
  touch(e:PointerEvent, key:string, down:boolean) {
    e.preventDefault();
    if(down){ (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); this.keys.add(key); } else this.keys.delete(key);
    this.send(down ? key : "");
  }
  leave() {
    location.reload();
  }
  ngOnDestroy() {
    this.stopDiagnostics();
    this.stopMusic();
    void this.fx?.close();
    this.socket.disconnect();
    this.game?.destroy(true);
  }
}
