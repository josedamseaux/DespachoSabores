const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("./engine");
const { distance, target } = require("./map");
const { menu } = require("./menu");
const { act } = require("./service");
const alejo = require("./alejo");

function room(mode, count) {
  const g = new Engine(mode);
  for (let i = 0; i < count; i++) g.add("p" + i, "Chef " + i, "Cocina");
  return g;
}
function play(mode, n = 4) {
  const g = room(mode, n);
  assert.ok(g.start("p0"));
  return g;
}

function advance(g, seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) g.step(0.05);
}

function press(g, p, seconds = 0.05, key = "use") {
  g.input(p.id, { [key]: true });
  advance(g, seconds);
  g.input(p.id, {});
  g.step(0.05);
}

// Encuentra el camino con las colisiones del mapa. Cada tramo se recorre con
// entradas del jugador, incluso al atravesar la puerta con la torta.
function walk(g, p, label, zone) {
  const s = g.s;
  const matches = (o) => o.label === label && (zone === undefined || o.zone === zone);
  const queue = [{ x: p.x, y: p.y, previous: null }],
    seen = new Set();
  for (const cell of queue) {
    const key = Math.round(cell.x) + "," + Math.round(cell.y);
    if (seen.has(key)) continue;
    seen.add(key);
    if (cell.x < 17 || cell.x > 983 || cell.y < 17 || cell.y > 943) continue;
    if (
      s.objects.some((o) => distance(cell, o) < 17) ||
      s.players.some((q) => q !== p && Math.hypot(cell.x - q.x, cell.y - q.y) < 33)
    )
      continue;
    const i = target({ ...cell, zone: p.zone }, s.objects);
    if (i !== undefined && matches(s.objects[i])) {
      const path = [];
      for (let node = cell; node.previous; node = node.previous) path.push(node.keys);
      for (const keys of path.reverse()) {
        g.input(p.id, keys);
        g.step(10 / 220);
      }
      g.input(p.id, {});
      g.step(0.05);
      assert.equal(p.target, i, label + " · " + s.time);
      return;
    }
    for (const [x, y] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ])
      queue.push({ x: cell.x + x * 10, y: cell.y + y * 10, previous: cell, keys: { x, y } });
  }
  assert.fail("Sin acceso a " + label + " desde " + p.x + "," + p.y);
}
function visit(g, p, label, seconds = 0.05, zone) {
  walk(g, p, label, zone);
  press(g, p, seconds);
}

test("solo el anfitrión elige modo e inicia con el mínimo de jugadores", () => {
  assert.throws(() => new Engine("ninguno"));
  for (const [mode, min] of [
    ["survival", 1],
    ["birthday", 1],
    ["chain", 4],
    ["manager", 4],
    ["tips", 2],
  ]) {
    const g = room(mode, min - 1);
    assert.ok(!g.start("p0"));
    g.add("p" + (min - 1), "Último", "Cocina");
    assert.equal(g.s.minPlayers, min);
    assert.ok(!g.start("otro"));
    assert.ok(!g.configure("otro", "tips"));
    assert.ok(!g.configure("p0", "inventado"));
    assert.ok(g.start("p0"));
    assert.ok(!g.configure("p0", "manager"));
    assert.ok(!g.start("p0"));
    assert.ok(!g.add("extra", "Tarde", "Cocina"));
    assert.ok(!g.backToLobby("otro"));
    assert.ok(g.backToLobby("p0"));
    assert.equal(g.s.status, "lobby");
    assert.equal(g.s.mode, mode);
  }
});

test("salir por debajo del mínimo conserva la sala y los demás pueden reiniciar", () => {
  for (const [mode, count] of [
    ["manager", 4],
    ["chain", 4],
    ["tips", 2],
  ]) {
    const g = play(mode, count);
    g.remove("p0");
    assert.equal(g.s.status, "lobby");
    assert.ok(g.s.message);
    assert.equal(g.s.players[0].id, "p1");
    assert.ok(!g.start("p1"));
    assert.ok(g.add("otro", "Otro", "Sala"));
    assert.ok(g.start("p1"));
    if (mode === "manager") assert.ok(g.s.players[0].manager);
    assert.equal(g.s.time, 0);
    assert.equal(g.s.players.length, count);
  }
  const g = play("tips", 3);
  g.remove("p1");
  assert.equal(g.s.status, "play");
});

test("encargado elegido, energía, coste, esperas, incidentes y victoria de los tres", () => {
  const g = room("manager", 4);
  assert.ok(g.configure("p0", "manager", "p2"));
  assert.ok(g.start("p0"));
  const s = g.s;
  assert.equal(s.players.filter((p) => p.manager).length, 1);
  assert.equal(s.bossId, "p2");
  assert.ok(!g.power("p0", 3));
  assert.ok(!g.power("p2", -1));
  assert.ok(!g.power("p2", 5));
  assert.equal(s.director.energy, 60);
  assert.ok(g.power("p2", 3));
  assert.ok(s.fire);
  assert.equal(s.director.energy, 10);
  g.input("p2", { x: 1, use: true });
  assert.equal(g.inputs.has("p2"), false);
  assert.ok(!g.power("p2", 1));
  advance(g, 5.1);
  assert.ok(!g.power("p2", 1));
  advance(g, 7.1);
  assert.ok(g.power("p2", 1));
  assert.ok(s.broken);
  assert.ok(!g.power("p2", 3));
  for (const index of [0, 2, 4, 5]) {
    s.director.energy = 100;
    advance(g, 5.1);
    if (index === 5) {
      const t = s.objects.find((o) => o.phase === "ask");
      act(s, s.players[1], t, { press: true }, 0.05);
    }
    assert.ok(g.power("p2", index));
  }
  assert.equal(s.spills.length, 2);
  assert.equal(s.director.uses, 6);
  assert.ok(s.director.rushUntil > s.time);
  assert.ok(s.objects.some((o) => o.phase === "order" && o.order.length === 2));
  s.cash = 100;
  alejo.call(s, s.players[1], () => 0.9);
  assert.ok(!s.alejo);
  assert.equal(s.cash, 100);
  s.time = 599.98;
  g.step(0.05);
  assert.equal(s.status, "over");
  assert.match(s.result, /equipo/);
  assert.ok(!g.power("p2", 0));
  g.start("p0");
  assert.equal(g.s.director.energy, 60);
  assert.equal(g.s.bossId, "p2");
  g.s.rep = 0;
  g.step(0.05);
  assert.match(g.s.result, /Gana el encargado/);
});

test("propinas solo al cobrar la mesa, una por trabajo, sin inflar la caja", () => {
  const g = play("tips");
  const s = g.s,
    [a, b, c, d] = s.players;
  advance(g, 4);
  const table = s.objects.find((o) => o.phase === "ask");
  table.order = ["Espresso", "Espresso"];
  table.style = "Generoso";
  const tap = (p) => act(s, p, table, { press: true }, 0.05);
  tap(a);
  b.bag.push({ name: "Espresso", ready: true, workers: [c.id, c.id], washer: d.id });
  tap(b);
  assert.equal(s.cash, 0);
  assert.deepEqual(
    Object.values(s.stats).map((p) => p.tips),
    [0, 0, 0, 0],
  );
  b.bag.push({ name: "Espresso", ready: true, workers: [c.id] });
  tap(b);
  tap(b);
  assert.deepEqual(
    Object.values(s.stats).map((p) => p.tips),
    [1, 14, 4, 0],
  );
  advance(g, 5.1);
  tap(d);
  assert.equal(d.bag.length, 2);
  s.sink.push("taza");
  for (let i = 0; i < 100; i++) {
    s.washer = null;
    act(s, d, { label: "Bacha" }, { press: i === 0, use: true }, 0.05);
  }
  assert.equal(s.stats[d.id].washed, 3);
  assert.equal(s.stats[d.id].tips, 2);
  assert.equal(s.cash, 12);
  assert.equal(
    Object.values(s.stats).reduce((n, p) => n + p.earned, 0),
    1200,
  );
  s.time = 299.99;
  g.step(0.05);
  assert.match(s.result, /Chef 1 · 14 €/);
  g.start(a.id);
  assert.equal(g.s.stats[b.id].tips, 0);
  g.s.stats[b.id].tips = g.s.stats[c.id].tips = 4;
  g.s.time = 300;
  g.step(0.05);
  assert.match(g.s.result, /Empate/);
  g.start(a.id);
  g.s.rep = 0;
  g.step(0.05);
  assert.match(g.s.result, /Todos pierden/);
});

test("cadena sin atajos por paredes, lanzamiento solo de la etapa correcta y relevo con bandeja", () => {
  const g = play("chain");
  const s = g.s,
    [a, b, c, d] = s.players;
  g.input(a.id, { x: 1, dash: true });
  advance(g, 1.3);
  g.input(a.id, {});
  assert.ok(a.x < 280);
  g.input(d.id, { y: -1, dash: true });
  advance(g, 1.3);
  g.input(d.id, {});
  assert.ok(d.y > 450);
  const item = { name: "Papas al horno", step: 1 };
  a.bag = [item];
  press(g, a, 0.05, "toss");
  assert.equal(b.bag[0], item);
  press(g, b, 0.05, "toss");
  assert.ok(!c.bag.length);
  assert.equal(b.bag[0], item);
  s.time = 89.99;
  g.step(0.05);
  assert.equal(a.zone, 1);
  assert.equal(a.bag[0], item);
  assert.equal(b.bag.length, 0);
  assert.equal(d.zone, 0);
  s.time = 359.99;
  g.step(0.05);
  assert.match(s.result, /rompió/);
});

test("cadena completa, dos tipos de cocción y ocho mesas con las cuatro zonas", (t) => {
  t.mock.method(Math, "random", () => 0.12); // Mismo perfil de paciencia en las ocho mesas.
  const g = play("chain");
  const s = g.s;
  advance(g, 4);
  for (let i = 0; i < 8; i++) {
    if (s.chain.rotation - s.time < 30) advance(g, s.chain.rotation - s.time + 0.1);
    const [a, b, c, d] = [...s.players].sort((a, b) => a.zone - b.zone);
    const table = s.objects.filter((t) => t.phase === "ask").sort((x, y) => x.wait - y.wait)[0];
    assert.ok(table);
    const name = i % 2 ? "Papas al horno" : "Hamburguesa";
    table.order = [name];
    visit(g, d, table.label);
    visit(g, a, "Heladera");
    visit(g, a, "Relevo", 0.05, 0);
    visit(g, b, "Relevo", 0.05, 0);
    visit(g, b, "Preparación", 1.6);
    visit(g, b, "Relevo", 0.05, 1);
    visit(g, c, "Relevo", 0.05, 1);
    if (menu[name].path.at(-1) === "Horno") {
      visit(g, c, "Horno");
      advance(g, 10);
      press(g, c);
    } else visit(g, c, "Hornillas", 5.45);
    assert.ok(c.bag[0]?.ready);
    visit(g, c, "Relevo", 0.05, 2);
    visit(g, d, "Relevo", 0.05, 2);
    visit(g, d, table.label);
    assert.equal(s.served, i + 1);
    if (i < 7) {
      advance(g, 5.1);
      press(g, d);
      assert.equal(s.clean.plato, 12);
      advance(g, 4.1);
    }
  }
  assert.equal(s.status, "over");
  assert.match(s.result, /completa/);
  assert.ok(s.chain.rotation > 180);
  assert.ok(Object.values(s.stats).every((row) => row.earned > 0));
});

function banquet(g) {
  const s = g.s,
    p = s.players[0];
  visit(g, p, "Mesa 1", 1.5);
  visit(g, p, "Mesa 2", 1.5);
  assert.equal(s.party.index, 1);
  advance(g, 6);
  visit(g, p, "Mesa 2");
  visit(g, p, "Mesa 1");
  assert.equal(s.party.index, 2);
  visit(g, p, "Heladera");
  visit(g, p, "Horno");
  advance(g, 6);
  press(g, p);
  visit(g, p, "Mesa 1");
  visit(g, p, "Cafetera", 1.85);
  visit(g, p, "Mesa 2");
  assert.equal(s.party.index, 3);
}

test("cumpleaños de principio a fin caminando, velas al ritmo y lavado real", () => {
  const g = play("birthday", 1);
  const s = g.s,
    p = s.players[0];
  banquet(g);
  visit(g, p, "Preparación", 2.5);
  visit(g, p, "Horno");
  assert.equal(s.oven[0].wait < 8, true);
  advance(g, 8);
  press(g, p);
  visit(g, p, "Tortas", 2.6);
  visit(g, p, "Mesa 1");
  assert.equal(s.party.index, 4);
  press(g, p);
  assert.equal(s.party.candles, 0);
  for (let i = 0; i < 3; i++) {
    advance(g, 0.9);
    press(g, p);
  }
  assert.equal(s.party.index, 5);
  visit(g, p, "Mesa 1");
  visit(g, p, "Mesa 2");
  assert.equal(p.bag.length, 2);
  assert.equal(s.status, "play");
  visit(g, p, "Bacha", 4);
  assert.deepEqual(s.clean, { plato: 12, taza: 6, vaso: 8 });
  assert.equal(s.status, "over");
  assert.match(s.result, /Feliz/);
  assert.equal(s.stats[p.id].washed, 2);
  assert.ok(g.start("p0"));
  assert.equal(g.s.party.index, 0);
  assert.equal(g.s.cash, 0);
  advance(g, 46);
  assert.match(g.s.result, /incompleta/);
});

test("torta recuperable al quemarse y al soltarla en el suelo", () => {
  const g = play("birthday", 1);
  const s = g.s,
    p = s.players[0];
  banquet(g);
  visit(g, p, "Preparación", 2.5);
  visit(g, p, "Horno");
  advance(g, 29);
  assert.ok(s.fire);
  press(g, p, 4.1);
  assert.equal(s.fire, false);
  assert.equal(s.party.cake, "mix");
  visit(g, p, "Preparación", 2.5);
  press(g, p, 0.05, "discard");
  assert.equal(s.floor[0].item.cake, "dough");
  press(g, p);
  assert.equal(p.bag[0].cake, "dough");
  assert.equal(s.floor.length, 0);
});

test("cada modo mantiene su sala independiente, sin arrastrar reglas al cambiar", () => {
  const a = play("birthday", 4),
    b = play("manager"),
    c = play("survival");
  assert.equal(a.s.party.count, 4);
  b.power("p0", 3);
  for (const g of [a, b, c]) advance(g, 3);
  assert.ok(!a.s.fire && !c.s.fire);
  assert.ok(b.s.fire);
  assert.equal(c.s.endsAt, undefined);
  a.s.rep = 0;
  a.step(0.05);
  assert.ok(a.configure("p0", "chain"));
  assert.equal(a.s.party, undefined);
  assert.ok(a.start("p0"));
  assert.ok(a.s.chain);
  assert.equal(a.s.players.length, 4);
});
