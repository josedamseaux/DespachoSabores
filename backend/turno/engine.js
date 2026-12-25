const flor = require("./flor");
const alejo = require("./alejo");
const { layout, move, target } = require("./map");
const { menu, inventory, batches } = require("./menu");
const { customers, select, act, discard, capacity } = require("./service");
const modes = require("./modes");
const { canSend } = require("./modes/chain");
class Engine {
  constructor(mode = "survival") {
    this.modeName = typeof mode === "string" ? mode : "custom";
    this.mode = typeof mode === "string" ? modes.get(mode) : mode;
    if (!this.mode) throw new Error("Modo desconocido");
    this.reset();
  }
  reset() {
    this.s = {
      mode: this.modeName, minPlayers: this.mode.min || 1,
      time: 0,
      rep: 100,
      cash: 0,
      combo: 0,
      served: 0,
      players: [],
      objects: layout(),
      status: "lobby",
      wave: 1,
      clean: { plato: 12, taza: 6, vaso: 8 },
      sink: [],
      pass: [],
      wash: 0,
      stock: inventory(),
      oven: [],
      fire:false, foam:0, damage:0,
      floor: [],
      broken:false, repair:0, breakAt:90+Math.random()*90, flights:[],
      spills: [], penalties: {}, losses: [], lost: 0, stats: {}, awards: [],
      rush: "normal", flor:null, florCalls:0, florSpent:0, alejo:null, alejoNext:0, alejoCalls:0, alejoSpent:0, alejoAvailable:false,
    };
    this.inputs = new Map();
  }
  add(id, name, role) {
    const ps = this.s.players;
    if (ps.length >= 4 || this.s.status !== "lobby") return false;
    const slot = [0, 1, 2, 3].find((i) => !ps.some((p) => p.slot === i));
    const kitchen = ["Cocina", "Bachero"].includes(role);
    const stats = {id,name,role,cooked:0,drinks:0,delivered:0,washed:0,tables:0,spills:0,fires:0,burned:0,earned:0,orders:0,throws:0,pushes:0};
    if (this.modeName === "manager" && !ps.length) this.s.bossId = id;
    if (this.modeName === "tips") stats.tips = 0;
    this.s.stats[id]=stats;
    ps.push({
      id,
      name,
      role,
      slot, served:0, throws:0, pushes:0, dx:0, dy:1,
      x: [310, 387, 475, 540][slot],
      y: kitchen ? 362 : 507,
      bag: [],
      cool: 0,
      inputSeq: 0, inputX: 0, inputY: 0,
      progress: 0,
      choice: "", route: [],
      lot: Object.keys(batches)[0],
    });
    return true;
  }
  remove(id) {
    const p = this.s.players.find((p) => p.id === id);
    if (!p) return;
    for (const a of p.bag)
      if (a.ready || a.dirty) this.s.sink.push(a.dirty || menu[a.name].dish);
    this.inputs.delete(id);
    const s = this.s;
    s.players = s.players.filter((a) => a !== p);
    if (s.status === "lobby") delete s.stats[id];
    if (s.bossId === id && s.status === "lobby") s.bossId = s.players[0]?.id;
    if (s.status === "play" && s.players.length && s.players.length < s.minPlayers) {
      this.restart();
      this.s.message = p.name + " se desconectó. Falta gente para jugar.";
    }
  }
  restart() {
    const {players, bossId} = this.s;
    this.reset();
    for (const p of players) this.add(p.id, p.name, p.role);
    if (this.modeName === "manager" && players.some(p => p.id === bossId)) this.s.bossId = bossId;
  }
  configure(id, mode, bossId) {
    const s = this.s;
    if (s.status === "play" || s.players[0]?.id !== id || !modes.has(mode)) return false;
    this.modeName = mode;
    this.mode = modes.get(mode);
    this.restart();
    if (mode === "manager" && s.players.some(p => p.id === bossId)) this.s.bossId = bossId;
    return true;
  }
  backToLobby(id) {
    if (this.s.players[0]?.id !== id || this.s.status !== "play") return false;
    this.restart();
    return true;
  }
  start(id) {
    const s = this.s;
    if (s.status === "play" || s.players[0]?.id !== id || s.players.length < s.minPlayers) return false;
    if (s.status === "over") this.restart();
    this.s.status = "play";
    delete this.s.message;
    this.mode.start?.(this.s);
    return true;
  }
  power(id,index) {
    return this.mode.power?.(this.s,id,index) || false;
  }
  input(id, k) {
    if (!k || this.s.status !== "play" || id === this.s.bossId) return;
    const old = this.inputs.get(id) || {},
      axis = (v) => (Number.isFinite(v) ? Math.sign(v) : 0);
    const keys = {
      x: axis(k.x),
      y: axis(k.y),
      use: !!k.use,
      seq: Number.isSafeInteger(k.seq) && k.seq >= 0 ? k.seq : (old.seq ?? 0),
      press: old.press || (!old.use && !!k.use),
    };
    for (const key of ["toss", "dash", "swap", "next", "batch", "discard"])
      keys[key] = old[key] || !!k[key];
    this.inputs.set(id, keys);
  }
  step(dt) {
    const s = this.s;
    if (s.status !== "play") return;
    s.time += dt;
    s.losses=s.losses.filter(e=>s.time-e.time<2);
    s.washer = null;
    s.sprayer = null;
    if(s.time>=s.breakAt) s.broken=true;
    s.flights=s.flights.filter(f=>s.time-f.start<.32);
    const r = this.mode.rules(s.time, s.players.length, s, dt);
    s.wave = r.wave;
    s.rush = r.rush || "normal";
    customers(s, r, dt);
    for (const p of s.players) {
      if (this.mode.finished(s)) break;
      if (p.manager) continue;
      const k = this.inputs.get(p.id) || { x: 0, y: 0 };
      if(k.x||k.y){p.dx=k.x;p.dy=k.y;}
      move(s, p, k, dt);
      // Acknowledge the input actually simulated, never client positions.
      p.inputSeq = k.seq ?? 0;
      p.inputX = k.x;
      p.inputY = k.y;
      if(k.toss && p.bag.length){
        const d=Math.hypot(p.dx,p.dy);
        const candidates=s.players.filter(q=>{
          const x=q.x-p.x,y=q.y-p.y,r=Math.hypot(x,y);
          if (q.manager || (s.chain && (q.zone !== p.zone + 1 || !canSend(p,p.bag[0])))) return false;
          return q!==p && r<=260 && x*p.dx+y*p.dy>r*d*.7;
        }).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
        const q=candidates[0];
        const blocked=q && Array.from({length:51},(_,j)=>j/50).some(t=>s.objects.some(o=>
          o.label==="Pared" && Math.abs(p.x+t*(q.x-p.x)-o.x)<=o.w/2 && Math.abs(p.y+t*(q.y-p.y)-o.y)<=o.h/2));
        if(!q||blocked||q.bag.length>=capacity(q)){
          p.notice=!q?"Apunta a un compañero":blocked?"Hay una pared":"Compañero lleno";
          p.noticeUntil=s.time+1.5;
        }else{
          const item=p.bag.shift();
          q.bag.push(item);
          p.progress=0;
          p.throws++; s.stats[p.id].throws++;
          s.flights.push({x:p.x,y:p.y,to:q.id,tx:q.x,ty:q.y,item,start:s.time});
        }
      }
      const i = target(p, s.objects);
      if (k.swap) p.bag.reverse();
      if (k.discard) discard(s, p);
      select(s, p, k);
      if (i !== p.target || !k.use || k.swap || k.next || k.discard)
        p.progress = 0;
      p.target = i;
      const ground = s.floor.map((v,j)=>({j,d:Math.hypot(v.x-p.x,v.y-p.y)})).filter(v=>v.d<48).sort((a,b)=>a.d-b.d)[0];
      const spill = s.spills.find(v=>Math.hypot(v.x-p.x,v.y-p.y)<42);
      if (s.fire && s.objects[i]?.label==="Horno" && k.use)
        act(s,p,s.objects[i],k,dt);
      else if (spill && k.use && !ground) {
        spill.work = (spill.work || 0) + dt * (p.role === "Bachero" ? 1.5 : 1);
        if (spill.work >= 1.5) { s.spills.splice(s.spills.indexOf(spill),1); s.stats[p.id].spills++; }
      } else if (k.press && ground && p.bag.length < capacity(p)) p.bag.push(s.floor.splice(ground.j,1)[0].item);
      else if (s.objects[i]?.label === "Telefonillo") { if(k.press) alejo.call(s,p); if(k.batch) flor.call(s,p); }
      else if (i != null && (k.use || k.press)) {
        const station = s.objects[i];
        if (!this.mode.interact?.(s,p,station,k,dt)) act(s,p,station,k,dt);
      }
      const item = p.bag[0];
      p.route = item?.supply ? [menu[item.supply].path[0]] : item?.dirty
        ? ["Bacha"]
        : item?.lot
          ? item.prepared
            ? ["Horno"]
            : ["Preparación", "Horno"]
          : item?.ready
            ? ["Servir"]
            : menu[item?.name || p.choice]?.path.slice(item?.step || 0) || [];
      for (const key of ["toss", "dash", "swap", "next", "batch", "discard", "press"])
        k[key] = false;
    }
    if (!this.mode.finished(s)) this.mode.update?.(s);
    if (!this.mode.finished(s)) { alejo.tick(s,dt); flor.tick(s,dt); }
    s.alejoAvailable=alejo.available(s);
    if (this.mode.finished(s)) {
      s.status="over";
      s.result = this.mode.result?.(s);
      for(const p of s.players) s.stats[p.id].pushes=p.pushes;
      s.awards=[["Modo Eber","cooked"],["El camarero menos trancado","delivered"],["La máquina de café humana","drinks"],["Bacha boy confirmed","washed"]].flatMap(([title,key])=>{const rows=Object.values(s.stats).filter(p=>p.id!=="alejo" && p.id!=="flor" && p[key]>0); const max=Math.max(0,...rows.map(p=>p[key])); return rows.filter(p=>p[key]===max).map(p=>({title,key,name:p.name,value:max,id:p.id}));});
      const ranked=s.players.filter(p => !p.manager).sort((a,b)=>a.served-b.served||a.throws-b.throws);
      const awards=["El manguangua","El lanzaplatos","El parachoques","El terror de las comandas"];
      for(const player of ranked){
        const preferred=player.pushes>player.throws?2:player.throws?1:3;
        const pick=player===ranked[0] && (ranked.length>1 || !player.served)?0:preferred;
        player.title=awards[pick] || awards.find(Boolean);
        awards[awards.indexOf(player.title)]="";
      }
    }
  }
}
module.exports = Engine;
