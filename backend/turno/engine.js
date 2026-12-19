const { layout, distance } = require("./map");
const survival = require("./survival");
const recipes = {
  Café: ["", "Café", 1.6],
  Leche: ["Café", "Latte", 1.4],
  Pan: ["", "Pan", 0],
  Tostar: ["Pan", "Tostada", 2.4],
  Verde: ["", "Hojas", 0],
  Cortar: ["Hojas", "Ensalada", 2],
  Lavar: ["Sucio", "", 1.8],
};
const prices = { Café: 4, Latte: 7, Tostada: 6, Ensalada: 9 };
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
      plates: 10,
    };
    this.inputs = new Map();
  }
  add(id, name, role) {
    const ps = this.s.players;
    if (ps.length >= 4 || this.s.status !== "lobby") return false;
    const slot = [0, 1, 2, 3].find((i) => !ps.some((p) => p.slot === i));
    ps.push({
      id,
      name,
      role,
      slot,
      x: 290 + slot * 145,
      y: 200,
      bag: [],
      cool: 0,
      progress: 0,
    });
    return true;
  }
  remove(id) {
    const p = this.s.players.find((p) => p.id === id);
    if (!p) return;
    this.s.plates += p.bag.filter((v) => prices[v] || v === "Sucio").length;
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
    const old = this.inputs.get(id) || {};
    this.inputs.set(id, {
      x: Number.isFinite(k.x) ? Math.sign(k.x) : 0,
      y: Number.isFinite(k.y) ? Math.sign(k.y) : 0,
      use: !!k.use,
      press: old.press || (!old.use && !!k.use),
      dash: old.dash || !!k.dash,
      swap: old.swap || !!k.swap,
    });
  }
  step(dt) {
    const s = this.s;
    if (s.status !== "play") return;
    s.time += dt;
    const r = this.mode.rules(s.time, s.players.length);
    s.wave = r.wave;
    s.objects
      .filter((o) => o.phase)
      .forEach((o, i) => {
        if (o.phase === "closed" && i < r.count) {
          o.phase = "free";
          o.wait = i * 3;
        }
        o.wait -= dt;
        if (o.phase === "free" && o.wait <= 0) {
          o.phase = "ask";
          o.limit = o.wait = r.patience;
          o.order = Array.from(
            { length: Math.random() < r.double ? 2 : 1 },
            () => r.menu[Math.floor(Math.random() * r.menu.length)],
          );
          o.dishes = 0;
        } else if (o.wait <= 0 && ["ask", "eat", "order"].includes(o.phase)) {
          if (o.phase !== "eat") {
            s.rep = Math.max(0, s.rep - 15);
            s.combo = 0;
          }
          o.phase = "dirty";
          o.order = [];
          o.wait = 30;
        } else if (o.phase === "dirty" && o.wait <= 0) {
          s.rep = Math.max(0, s.rep - 5);
          o.wait = 30;
        }
      });
    if (this.mode.finished(s)) {
      s.status = "over";
      return;
    }
    for (const p of s.players) {
      const k = this.inputs.get(p.id) || {};
      p.cool = Math.max(0, p.cool - dt);
      if (k.dash && !p.cool) p.cool = 1.6;
      if (k.swap && p.bag.length > 1) p.bag.reverse();
      const speed =
        (dt * (p.role === "Sala" ? 212 : 185) * (p.cool > 1.45 ? 2.45 : 1)) /
        Math.max(1, Math.hypot(k.x || 0, k.y || 0));
      for (const axis of ["x", "y"]) {
        const q = { ...p, [axis]: p[axis] + (k[axis] || 0) * speed };
        if (
          q.x > 22 &&
          q.x < 1002 &&
          q.y > 68 &&
          q.y < 696 &&
          !s.objects.some((o) => distance(q, o) < 19) &&
          !s.players.some(
            (a) => a !== p && Math.hypot(a.x - q.x, a.y - q.y) < 37,
          )
        )
          p[axis] = q[axis];
      }
      const target = s.objects
        .map((o, i) => [i, distance(p, o)])
        .filter((a) => a[1] <= 51)
        .sort((a, b) => a[1] - b[1])[0]?.[0];
      if (target !== p.target || !k.use || k.swap) p.progress = 0;
      p.target = target;
      if (target != null && (k.use || k.press))
        this.act(p, s.objects[target], k, dt);
      k.press = k.swap = k.dash = false;
    }
  }
  act(p, o, k, dt) {
    const s = this.s,
      b = p.bag,
      sala = p.role === "Sala",
      room = b.length < (sala ? 2 : 1);
    if (o.phase) {
      if (o.phase === "ask" && k.press) o.phase = "order";
      else if (o.phase === "order" && k.press) {
        const j = b.findIndex((v) => o.order.includes(v));
        if (j < 0) {
          if (b.some((v) => prices[v])) {
            s.rep = Math.max(0, s.rep - 5);
            s.combo = 0;
          }
          return;
        }
        const v = b.splice(j, 1)[0];
        o.order.splice(o.order.indexOf(v), 1);
        o.dishes++;
        s.cash += prices[v];
        if (!o.order.length) {
          const fast = o.wait > o.limit * 0.55;
          s.combo = Math.min(4, s.combo + 1);
          s.cash += (fast ? 2 : 1) * s.combo;
          s.rep = Math.min(100, s.rep + (fast ? 5 : 2));
          s.served++;
          o.phase = "eat";
          o.wait = 5;
        }
      } else if (o.phase === "dirty" && k.press) {
        if (o.dishes && room) {
          b.push("Sucio");
          o.dishes--;
        }
        if (!o.dishes) {
          o.phase = "free";
          o.wait = 3;
        }
      }
      return;
    }
    if (o.label === "Pase") {
      if (k.press) {
        if (!o.item && b.length) o.item = b.shift();
        else if (o.item && room) {
          b.push(o.item);
          o.item = null;
        }
      }
      return;
    }
    if (o.label === "Basura") {
      if (k.press && b.length && b[0] !== "Sucio") {
        if (prices[b[0]]) b[0] = "Sucio";
        else b.shift();
      }
      return;
    }
    const [from, to, time] = recipes[o.label],
      i = b.indexOf(from);
    if ((from ? i < 0 : !room) || (prices[to] && !prices[from] && !s.plates))
      return;
    if (time) {
      const specialist = ["Café", "Leche", "Lavar"].includes(o.label) === sala;
      p.progress += (dt * (specialist ? 1.3 : 1)) / time;
      if (p.progress < 1) return;
    } else if (!k.press) return;
    p.progress = 0;
    if (from) b.splice(i, 1);
    if (to) b.push(to);
    if (prices[to] && !prices[from]) s.plates--;
    if (!to) s.plates++;
  }
}
module.exports = Engine;
