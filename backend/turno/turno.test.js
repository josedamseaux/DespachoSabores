const test = require("node:test"),
  assert = require("node:assert/strict");
const Engine = require("./engine");
function playing() {
  const g = new Engine();
  g.add("a", "Ana", "Sala");
  g.s.status = "play";
  g.step(0.05);
  return g;
}
test("tomar comanda, preparar café, servir y lavar", () => {
  const g = playing(),
    s = g.s,
    p = s.players[0],
    table = s.objects.find((o) => o.phase === "ask");
  table.order = ["Café"];
  function use(label, n = 1) {
    const o = s.objects.find((a) => a.label === label);
    p.x = o.x;
    p.y = o.y + 58;
    g.input("a", { use: true });
    for (let i = 0; i < n; i++) g.step(0.05);
    g.input("a", {});
    g.step(0.05);
  }
  use(table.label);
  assert.equal(table.phase, "order");
  use("Café", 26);
  assert.deepEqual(p.bag, ["Café"]);
  use(table.label);
  assert.equal(s.served, 1);
  assert.equal(s.plates, 9);
  for (let i = 0; i < 105; i++) g.step(0.05);
  use(table.label);
  assert.deepEqual(p.bag, ["Sucio"]);
  use("Lavar", 32);
  assert.equal(s.plates, 10);
});
test("un objeto del pase solo puede tener un dueño", () => {
  const g = playing(),
    s = g.s;
  s.status = "lobby";
  g.add("b", "Bea", "Cocina");
  s.status = "play";
  s.objects.find((o) => o.label === "Pase").item = "Pan";
  for (const p of s.players) {
    p.x = 177 + p.slot * 50;
    p.y = 225;
    g.input(p.id, { use: true });
  }
  g.step(0.05);
  assert.deepEqual(
    s.players.flatMap((p) => p.bag),
    ["Pan"],
  );
});
test("sin servicio acaba el turno y se puede reiniciar", () => {
  const g = playing();
  for (let i = 0; i < 25000; i++) g.step(0.05);
  assert.equal(g.s.status, "over");
  g.restart();
  assert.equal(g.s.rep, 100);
  assert.equal(g.s.players.length, 1);
});
test("otro modo determina objetivos sin tocar el motor", () => {
  const g = new Engine({
    rules: () => ({ count: 0, wave: 9 }),
    finished: (s) => s.time >= 1,
  });
  g.s.status = "play";
  g.step(1);
  assert.equal(g.s.status, "over");
  assert.equal(g.s.wave, 9);
});
