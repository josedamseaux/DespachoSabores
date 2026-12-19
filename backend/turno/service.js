const { menu, batches } = require("./menu");
const fail = (s, cost) => {
  s.rep = Math.max(0, s.rep - cost);
  s.combo = 0;
};
function customers(s, r, dt) {
  s.objects
    .filter((o) => o.phase)
    .forEach((o, i) => {
      if (o.phase === "closed" && i < r.count) {
        o.phase = "free";
        o.wait = i * 3;
      }
      o.wait -= dt;
      if (o.wait > 0) return;
      switch (o.phase) {
        case "free":
          o.phase = "ask";
          o.limit = o.wait = r.patience;
          o.order = Array.from(
            { length: Math.random() < r.double ? 2 : 1 },
            () => r.menu[Math.floor(Math.random() * r.menu.length)],
          );
          break;
        case "ask":
        case "order":
        case "eat":
          if (o.phase !== "eat") fail(s, 15);
          o.phase = "dirty";
          o.order = [];
          o.wait = 30;
          break;
        case "dirty":
          fail(s, 5);
          o.wait = 30;
      }
    });
  if (s.oven) {
    s.oven.wait -= dt;
    if (s.oven.wait <= -14) {
      s.oven = null;
      fail(s, 3);
    }
  }
}
function table(s, p, o, room) {
  if (o.phase === "ask") {
    o.phase = "order";
    p.choice = o.order[0];
    return;
  }
  if (o.phase === "dirty") {
    if (o.dishes.length && room) p.bag.push({ dirty: o.dishes.shift() });
    if (!o.dishes.length) {
      o.phase = "free";
      o.wait = 4;
    }
    return;
  }
  if (o.phase !== "order") return;
  const i = p.bag.findIndex((a) => a.ready && o.order.includes(a.name));
  if (i < 0) {
    if (p.bag.some((a) => a.ready)) fail(s, 5);
    return;
  }
  const { name } = p.bag.splice(i, 1)[0],
    food = menu[name];
  o.order.splice(o.order.indexOf(name), 1);
  o.dishes.push(food.dish);
  s.cash += food.price;
  if (!o.order.length) {
    const fast = o.wait > o.limit * 0.55;
    s.combo = Math.min(4, s.combo + 1);
    s.cash += (fast ? 2 : 1) * s.combo;
    s.rep = Math.min(100, s.rep + (fast ? 5 : 2));
    s.served++;
    o.phase = "eat";
    o.wait = 5;
  }
}
function choices(s) {
  return [
    ...new Set(
      s.objects.filter((o) => o.phase === "order").flatMap((o) => o.order),
    ),
  ];
}
function select(s, p, k) {
  const list = choices(s);
  if (k.next || !list.includes(p.choice))
    p.choice = list[(list.indexOf(p.choice) + 1) % list.length] || "";
  const lots = Object.keys(batches);
  if (k.batch) p.lot = lots[(lots.indexOf(p.lot) + 1) % lots.length];
}
function wash(s, p, k, dt) {
  const i = p.bag.findIndex((a) => a.dirty);
  if (k.press && i >= 0) s.sink.push(p.bag.splice(i, 1)[0].dirty);
  if (!k.use || !s.sink.length || s.washer) return;
  s.washer = p.id;
  s.wash +=
    (dt * (p.role === "Bachero" ? 1.4 : 1)) /
    { plato: 2, taza: 1.5, vaso: 1 }[s.sink[0]];
  if (s.wash >= 1) {
    s.clean[s.sink.shift()]++;
    s.wash = 0;
  }
}
function act(s, p, o, k, dt) {
  const bag = p.bag,
    room = bag.length < (["Sala", "Barra"].includes(p.role) ? 2 : 1);
  if (o.phase) {
    if (k.press) table(s, p, o, room);
    return;
  }
  if (o.label === "Bacha") {
    wash(s, p, k, dt);
    return;
  }
  if (o.label === "Pase") {
    if (!k.press) return;
    if (p.y < o.y && bag[0]?.ready && s.pass.length < 3)
      s.pass.push(bag.shift());
    else if (p.y > o.y && room && s.pass.length) bag.push(s.pass.shift());
    return;
  }
  if (o.label === "Depósito") {
    if (room && k.press && !s.oven) bag.unshift({ lot: p.lot });
    return;
  }
  if (o.label === "Horno" && s.oven) {
    if (s.oven.wait <= 0 && k.press) {
      const n = s.oven.name;
      s.stock[n] += batches[n][1];
      s.oven = null;
    }
    return;
  }
  const a = bag[0];
  if (a?.lot) {
    if (o.label === "Preparación" && k.use && !a.prepared) {
      a.work = (a.work || 0) + dt / 3;
      p.progress = a.work;
      if (a.work >= 1) {
        a.prepared = true;
        p.progress = 0;
      }
    }
    if (o.label === "Horno" && k.press && a.prepared) {
      s.oven = { name: a.lot, wait: 15 };
      bag.shift();
    }
    return;
  }
  const pending = a?.name && !a.ready;
  const name = pending ? a.name : p.choice,
    recipe = menu[name],
    step = pending ? a.step : 0;
  if (!recipe || recipe.path[step] !== o.label || (!pending && !room)) return;
  const last = step === recipe.path.length - 1;
  if (last && !s.clean[recipe.dish]) return;
  if (!pending && s.stock[name] === 0) return;
  const duration = {
    Heladera: 0,
    Preparación: 2,
    Horno: 4,
    Hornillas: 4,
    Cafetera: 1.8,
    Tortas: 1,
    Bebidas: 2.5,
  }[o.label];
  if (duration) {
    if (!k.use) return;
    const bonus = ["Tortas", "Cafetera", "Bebidas"].includes(o.label)
      ? p.role === "Barra"
        ? 1.3
        : 1
      : p.role === "Cocina"
        ? 1.3
        : p.role === "Bachero"
          ? 1.15
          : 1;
    if (p.job !== name) {
      p.job = name;
      p.progress = 0;
    }
    p.progress += (dt * bonus) / duration;
    if (p.progress < 1) return;
  } else if (!k.press) return;
  p.progress = 0;
  if (!pending) {
    if (name in s.stock) s.stock[name]--;
    bag.unshift({ name });
  }
  bag[0].step = step + 1;
  if (last) {
    bag[0].ready = true;
    s.clean[recipe.dish]--;
  }
}
function discard(s, p) {
  const a = p.bag[0];
  if (!a || a.dirty) return;
  if (a.ready) p.bag[0] = { dirty: menu[a.name].dish };
  else p.bag.shift();
}
module.exports = { customers, select, act, discard };
