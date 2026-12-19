const test = require("node:test"),
  assert = require("node:assert/strict");
const Engine = require("./engine"),
  { menu } = require("./menu"),
  service = require("./service");
function run() {
  const g = new Engine();
  g.add("a", "Ana", "Sala");
  g.s.status = "play";
  g.step(0.05);
  return g;
}
test("tomar comanda, preparar café, servir y lavar manualmente", () => {
  const g = run(),
    s = g.s,
    p = s.players[0],
    table = s.objects.find((o) => o.phase === "ask");
  table.order = ["Espresso"];
  function use(label, n = 1) {
    const o = s.objects.find((a) => a.label === label);
    p.x = o.x;
    p.y = o.y + o.h / 2 + 24;
    g.input("a", { use: true });
    for (let i = 0; i < n; i++) g.step(0.05);
    g.input("a", {});
    g.step(0.05);
  }
  use(table.label);
  assert.equal(table.phase, "order");
  use("Cafetera", 37);
  assert.equal(p.bag[0].name, "Espresso");
  use(table.label);
  assert.equal(s.served, 1);
  assert.equal(s.clean.taza, 5);
  for (let i = 0; i < 105; i++) g.step(0.05);
  use(table.label);
  assert.equal(p.bag[0].dirty, "taza");
  use("Pase");
  assert.equal(s.pass.length, 1);
  assert.equal(p.bag.length, 0);
  p.bag.push(s.pass.shift());
  use("Bacha", 12);
  const saved = s.wash;
  for (let i = 0; i < 50; i++) g.step(0.05);
  assert.ok(saved > 0 && saved === s.wash);
  use("Bacha", 19);
  assert.equal(s.clean.taza, 6);
});
test("un plato pasa una sola vez de cocina a sala", () => {
  const g = run(),
    s = g.s;
  s.status = "lobby";
  g.add("b", "Bea", "Cocina");
  s.status = "play";
  const [a, b] = s.players;
  a.x = b.x = 240;
  a.y = 477;
  b.y = 370;
  b.bag = [{ name: "Ñoquis", ready: true }];
  for (const p of [b, a]) {
    g.input(p.id, { use: true });
    g.step(0.05);
  }
  assert.equal(a.bag.length, 1);
  assert.equal(b.bag.length + s.pass.length, 0);
});
test("23 productos, todos se pueden completar por sus estaciones", () => {
  assert.equal(Object.keys(menu).length, 23);
  for (const [name, r] of Object.entries(menu)) {
    const s = run().s,
      p = s.players[0];
    p.choice = name;
    for (const label of r.path) {
      const o = s.objects.find((x) => x.label === label);
      if (label === "Horno") {
        service.act(s,p,o,{press:true},0.05);
        assert.equal(p.bag.length,0);
        s.oven[0].wait=0;
        service.act(s,p,o,{press:true},0.05);
        continue;
      }
      for (let i = 0; i < 100 && !p.bag[0]?.ready; i++)
        service.act(s, p, o, { press: i === 0, use: true }, 0.05);
    }
    assert.ok(p.bag[0].ready, name);
    assert.equal(p.bag[0].name, name);
  }
});
test("reposición y lote olvidado", () => {
  const g = run(),
    s = g.s,
    p = s.players[0],
    n = p.lot;
  function use(label, t = 1) {
    for (let i = 0; i < t; i++)
      service.act(s, p, { label }, { press: i === 0, use: true }, 0.05);
  }
  function batch() {
    use("Depósito");
    use("Preparación", 62);
    use("Horno");
  }
  batch();
  g.step(16);
  use("Horno");
  assert.equal(s.stock[n], 10);
  batch();
  g.step(30);
  assert.equal(s.rep, 97);
  assert.equal(s.oven[0].burned, true);
});
test("derrota y revancha", () => {
  const g = run();
  for (let i = 0; i < 500; i++) g.step(1);
  assert.equal(g.s.status, "over");
  g.restart();
  assert.equal(g.s.rep, 100);
  assert.equal(g.s.players.length, 1);
});
test("reglas de campaña sustituibles", () => {
  const g = new Engine({
    rules: () => ({ count: 0, wave: 9 }),
    finished: (s) => s.time >= 1,
  });
  g.s.status = "play";
  g.step(1);
  assert.equal(g.s.status, "over");
  assert.equal(g.s.wave, 9);
});
test("recorrido sin teletransporte desde la mesa hasta la bacha por la puerta", () => {
  const g = run(),
    s = g.s,
    p = s.players[0];
  const walk = (x, y, n) => {
    g.input("a", { x, y });
    for (let i = 0; i < n; i++) g.step(0.05);
  };
  function tap(label) {
    assert.equal(s.objects[p.target]?.label, label);
    g.input("a", { use: true });
    g.step(0.05);
    g.input("a", {});
    g.step(0.05);
  }
  const table = s.objects.find((o) => o.phase === "ask");
  table.order = ["Espresso"];
  walk(-1, 0, 6);
  walk(0, 1, 23);
  walk(-1, 0, 9);
  tap("Mesa 1");
  walk(0, -1, 17);
  tap("Cafetera");
  g.input("a", { use: true });
  for (let i = 0; i < 37; i++) g.step(0.05);
  walk(0, 1, 17);
  tap("Mesa 1");
  assert.equal(s.served, 1);
  walk(0, 0, 110);
  tap("Mesa 1");
  walk(1, 0, 2);
  walk(0, -1, 23);
  walk(-1, 0, 13);
  walk(0, -1, 19);
  assert.ok(p.y < 400 && p.bag[0].dirty);
  walk(1, 0, 14);
  walk(0, -1, 11);
  tap("Bacha");
  assert.equal(s.sink.length, 1);
  assert.equal(p.bag.length, 0);
});

test("horno paralelo y objetos recuperables",()=>{
 const g=run(),s=g.s,p=s.players[0],o={label:"Horno"};
 for(let i=0;i<3;i++){p.bag=[{name:"Pan de cada día",step:1}];service.act(s,p,o,{press:true},0.05);}
 assert.equal(s.oven.length,3); assert.equal(p.bag.length,0);
 p.bag=[{dirty:"taza"}];p.x=300;p.y=300;service.discard(s,p);
 assert.equal(p.bag.length,0);assert.equal(s.floor[0].item.dirty,"taza");
 g.input(p.id,{use:true});g.step(.05);assert.equal(p.bag[0].dirty,"taza");
});

test("tres platos se conservan y pasan de sala a cocina",()=>{
 const s=run().s,p=s.players[0],o={label:"Pase",y:423};
 for(let i=0;i<3;i++) service.act(s,p,{phase:"dirty",dishes:["plato"]},{press:true},0);
 assert.equal(p.bag.length,3);
 p.y=480;service.act(s,p,o,{press:true},0);assert.equal(s.pass.length,3);assert.equal(p.bag.length,0);
 p.y=370;service.act(s,p,o,{press:true},0);assert.equal(p.bag.length,3);assert.equal(s.pass.length,0);
 service.act(s,p,{label:"Bacha"},{press:true},0);assert.equal(s.sink.length,3);assert.equal(p.bag.length,0);
});
