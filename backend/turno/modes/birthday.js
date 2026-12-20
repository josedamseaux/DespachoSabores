const { arrive } = require("../service");
const { menu } = require("../menu");
const names = ["Montaje", "Recepción", "Banquete", "La torta", "Las velas", "Limpieza"];
const limits = [45, 50, 150, 110, 35, 100];
const banquet = ["Pan de cada día", "Cortado", "Papas al horno", "Torta de frutos rojos"];
const tables = (s) => s.objects.filter((o) => o.party);
const cake = "Torta de cumpleaños";

function phase(s, n) {
  const b = s.party;
  b.index = n;
  b.name = names[n];
  s.endsAt = s.time + limits[n];
  for (const p of s.players) p.progress = 0;
  if (n === 1) {
    for (const t of tables(s)) arrive(s, t);
  } else if (n === 2) {
    for (const t of tables(s)) t.wait = t.limit = limits[n];
  } else if (n === 3) {
    // Devolvemos sobrantes una sola vez. La mesa de honor conserva su vajilla.
    const clear = (items) => {
      for (const item of items) {
        if (item.ready) s.sink.push(menu[item.name].dish);
        if (item.dirty) s.sink.push(item.dirty);
      }
    };
    for (const p of s.players) {
      clear(p.bag);
      p.bag = [];
    }
    clear(s.pass);
    clear(s.floor.map((f) => f.item));
    s.pass = [];
    s.floor = [];
    s.oven = [];
    b.cake = "mix";
    for (const t of tables(s)) t.phase = "party";
  } else if (n === 4) {
    b.beatAt = s.time;
    b.candles = 0;
    b.beat = 0;
  } else if (n === 5) {
    for (const t of tables(s)) t.phase = "dirty";
  }
}

function start(s) {
  s.breakAt = Infinity;
  const count = Math.min(4, s.players.length + 1);
  s.party = { count };
  s.objects
    .filter((o) => o.phase)
    .slice(0, count)
    .forEach((t, i) => {
      t.phase = "decorate";
      t.party = true;
      t.order = [banquet[i]];
      if (s.players.length >= 3 && i < s.players.length) {
        // Los grupos grandes pueden repartir cocina y barra desde el inicio.
        t.order.push(["Espresso", "Ñoquis", "Jugo exprimido", "Pollo crocante"][i]);
      }
    });
  phase(s, 0);
  update(s);
}

function update(s) {
  const b = s.party;
  const list = tables(s);
  switch (b.index) {
    case 0:
      b.hint = "Decora las mesas · Mantén E";
      b.done = list.filter((t) => t.phase === "reserved").length;
      if (b.done === b.count) phase(s, 1);
      break;
    case 1:
      b.hint = "Toma las comandas · E";
      b.done = list.filter((t) => t.phase === "order").length;
      if (b.done === b.count) phase(s, 2);
      break;
    case 2:
      b.hint = "Sirve a todos los invitados";
      b.done = s.served;
      if (s.served === b.count) phase(s, 3);
      break;
    case 3: {
      const dropped = s.floor.some((f) => f.item.cake);
      const carrier = s.players.find((p) => p.bag.some((a) => a.cake));
      const slot = s.oven[0];
      if (!dropped && !carrier && !slot && !s.pass.length) b.cake = "mix";
      b.hint = s.fire
        ? "Apaga el horno · Mantén E"
        : dropped
          ? "Recoge la torta del suelo · E"
          : s.pass.length
            ? "Recoge la torta en el pase · E"
            : slot
              ? slot.burned
                ? "Retira la torta quemada · E"
                : slot.wait > 0
                  ? "En el horno · " + Math.ceil(slot.wait) + " s"
                  : "¡Saca la torta del horno! · E"
              : {
                  mix: "Mezcla en preparación · Mantén E",
                  dough: "Lleva la masa al horno · E",
                  base: "Decora en tortas · Mantén E",
                  ready: "Lleva la torta a la mesa 1 · E",
                }[b.cake];
      b.carrier = carrier?.name;
      break;
    }
    case 4:
      b.hint = "Mesa 1 · E en la zona verde";
      b.beat = ((s.time - b.beatAt) % 2) / 2;
      if (b.candles === 3) phase(s, 5);
      break;
    case 5: {
      const count = list.filter((t) => t.phase === "dirty").length;
      b.done = b.count - count;
      b.hint = count
        ? "Recoge las mesas · E"
        : s.spills.length
          ? "Limpia los charcos · Mantén E"
          : "Lava todo en la bacha · Mantén E";
      b.won =
        !count &&
        !s.spills.length &&
        !s.sink.length &&
        !s.pass.length &&
        !s.floor.length &&
        !s.players.some((p) => p.bag.length) &&
        !s.alejo?.bag.length;
      break;
    }
  }
}

function work(p, k, dt, seconds) {
  if (!k.use) return false;
  p.progress += dt / seconds;
  if (p.progress < 1) return false;
  p.progress = 0;
  return true;
}

// Devuelve false solo para delegar la acción en el servicio normal.
function interact(s, p, o, k, dt) {
  const b = s.party;
  if (b.index === 0 && o.phase === "decorate" && work(p, k, dt, 1.3)) o.phase = "reserved";
  if (b.index === 1 && o.phase === "ask") return false;
  if (b.index === 2) return o.phase === "eat" || (o.label === "Depósito" && s.stock[p.choice] !== 0);
  if (b.index === 3) {
    const a = p.bag[0];
    if (o.label === "Preparación" && b.cake === "mix" && work(p, k, dt, 2.4)) {
      p.bag.push({ cake: "dough", name: cake });
      b.cake = "dough";
    } else if (o.label === "Horno" && k.press && !s.fire) {
      const slot = s.oven[0];
      if (slot?.burned) {
        s.oven.shift();
        b.cake = "mix";
      } else if (slot?.wait <= 0) {
        s.oven.shift();
        p.bag.push({ cake: "base", name: cake });
        b.cake = "base";
        s.stats[slot.owner].cooked++;
      } else if (a?.cake === "dough" && !slot) {
        s.oven.push({ name: cake, item: p.bag.shift(), wait: 8, duration: 8, grace: 12, owner: p.id });
        b.cake = "baking";
      }
    } else if (o.label === "Pase" && k.press) {
      if (a?.cake) s.pass.push(p.bag.shift());
      else if (s.pass.length) p.bag.push(s.pass.shift());
    } else if (o.label === "Tortas" && a?.cake === "base" && work(p, k, dt, 2.5)) {
      a.cake = b.cake = "ready";
    } else if (o.label === "Mesa 1" && a?.cake === "ready" && k.press) {
      p.bag.shift();
      phase(s, 4);
    }
  }
  if (b.index === 4 && o.label === "Mesa 1" && k.press && b.beat >= 0.32 && b.beat <= 0.68) {
    b.candles++;
    b.beatAt = s.time;
    b.beat = 0;
  }
  if (b.index === 5 && (o.phase === "dirty" || ["Bacha", "Pase", "Basura"].includes(o.label)))
    return false;
  return true;
}

module.exports = {
  min: 1,
  start,
  interact,
  update,
  rules(time, n, s) {
    return { party: true, count: 0, wave: s.party.index + 1, patience: limits[1] };
  },
  finished: (s) => s.rep <= 0 || s.time >= s.endsAt || s.party.won,
  result: (s) => (s.party.won ? "¡Feliz cumpleaños!" : "Fiesta incompleta · " + s.party.name),
};
