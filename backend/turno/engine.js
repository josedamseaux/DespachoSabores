const { layout, move, target } = require("./map");
const { menu, inventory, batches } = require("./menu");
const { customers, select, act, discard, capacity } = require("./service");
const survival = require("./survival");
class Engine {
  constructor(mode = survival) {
    this.mode = mode;
    this.reset();
  }
  reset() {
    this.s = {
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
      floor: [],
      spills: [],
      rush: "normal",
    };
    this.inputs = new Map();
  }
  add(id, name, role) {
    const ps = this.s.players;
    if (ps.length >= 4 || this.s.status !== "lobby") return false;
    const slot = [0, 1, 2, 3].find((i) => !ps.some((p) => p.slot === i));
    const kitchen = ["Cocina", "Bachero"].includes(role);
    ps.push({
      id,
      name,
      role,
      slot,
      x: [310, 387, 475, 540][slot],
      y: kitchen ? 362 : 507,
      bag: [],
      cool: 0,
      progress: 0,
      choice: "",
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
    this.s.players = this.s.players.filter((a) => a !== p);
  }
  restart() {
    const ps = this.s.players;
    this.reset();
    for (const p of ps) this.add(p.id, p.name, p.role);
  }
  input(id, k) {
    if (!k || this.s.status !== "play") return;
    const old = this.inputs.get(id) || {},
      axis = (v) => (Number.isFinite(v) ? Math.sign(v) : 0);
    const keys = {
      x: axis(k.x),
      y: axis(k.y),
      use: !!k.use,
      press: old.press || (!old.use && !!k.use),
    };
    for (const key of ["dash", "swap", "next", "batch", "discard"])
      keys[key] = old[key] || !!k[key];
    this.inputs.set(id, keys);
  }
  step(dt) {
    const s = this.s;
    if (s.status !== "play") return;
    s.time += dt;
    s.washer = null;
    const r = this.mode.rules(s.time, s.players.length);
    s.wave = r.wave;
    s.rush = r.rush || "normal";
    customers(s, r, dt);
    for (const p of s.players) {
      if (this.mode.finished(s)) break;
      const k = this.inputs.get(p.id) || { x: 0, y: 0 };
      move(s, p, k, dt);
      const i = target(p, s.objects);
      if (k.swap) p.bag.reverse();
      if (k.discard) discard(s, p);
      select(s, p, k);
      if (i !== p.target || !k.use || k.swap || k.next || k.discard)
        p.progress = 0;
      p.target = i;
      const ground = s.floor.map((v,j)=>({j,d:Math.hypot(v.x-p.x,v.y-p.y)})).filter(v=>v.d<48).sort((a,b)=>a.d-b.d)[0];
      const spill = s.spills.find(v=>Math.hypot(v.x-p.x,v.y-p.y)<42);
      if (spill && k.use && !ground) {
        spill.work = (spill.work || 0) + dt * (p.role === "Bachero" ? 1.5 : 1);
        if (spill.work >= 1.5) s.spills.splice(s.spills.indexOf(spill),1);
      } else if (k.press && ground && p.bag.length < capacity(p)) p.bag.push(s.floor.splice(ground.j,1)[0].item);
      else if (i != null && (k.use || k.press)) act(s, p, s.objects[i], k, dt);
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
      for (const key of ["dash", "swap", "next", "batch", "discard", "press"])
        k[key] = false;
    }
    if (this.mode.finished(s)) s.status = "over";
  }
}
module.exports = Engine;
