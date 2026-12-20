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
  g.step(4);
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
test("25 productos, todos se pueden completar por sus estaciones", () => {
  assert.equal(Object.keys(menu).length, 25);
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
      for (let i = 0; i < 220 && !p.bag[0]?.ready; i++)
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

test("entrada, llegada y cobro final",()=>{
 const g=new Engine();g.add("a","Ana","Sala");g.s.status="play";g.step(.05);
 const t=g.s.objects.find(o=>o.phase==="walking");
 assert.ok(t.trip>0);g.step(t.trip+.01);assert.equal(t.phase,"ask");
 const p=g.s.players[0];t.order=["Espresso","Espresso"];
 for(let i=0;i<2;i++)p.bag.push({name:"Espresso",ready:true});
 const tap=()=>service.act(g.s,p,t,{press:true},.05);
 tap();tap();assert.equal(g.s.cash,0);tap();assert.equal(t.paid,g.s.cash);
 assert.ok(t.paid>=6);
});
test("avería y reparación conservan vajilla y progreso",()=>{
 const g=run(),s=g.s,p=s.players[0];s.sink=["taza"];s.wash=.3;
 s.breakAt=0;p.x=220;p.y=124;g.input("a",{use:true});g.step(.05);
 assert.ok(s.broken);assert.equal(s.wash,.3);
 for(let i=0;i<60;i++)g.step(.05);
 assert.ok(!s.broken);assert.deepEqual(s.sink,["taza"]);
});
function duo(){
 const g=new Engine();g.add("a","Ana","Sala");g.add("b","Bea","Sala");
 g.s.status="play";return g;
}
test("F entrega una sola vez y respeta capacidad y paredes",()=>{
 const g=duo(),[a,b]=g.s.players;
 a.dx=1;a.dy=0;a.bag=[{dirty:"vaso"},{dirty:"taza"}];
 const toss=()=>{g.input("a",{toss:true});g.step(.05)};
 toss();g.step(.05);assert.equal(b.bag.length,1);
 b.bag.push({},{},{});toss();assert.equal(a.bag.length,1);
 b.bag=[];a.x=b.x=600;b.y=370;a.dy=-1;a.dx=0;toss();
 assert.equal(b.bag.length,0);assert.equal(a.bag.length,1);
});
test("empujón solo al acelerar y título al cerrar",()=>{
 const g=duo(),[a,b]=g.s.players;b.x=a.x+33;
 const start=b.x;g.input("a",{x:1});g.step(.05);assert.equal(b.x,start);
 g.input("a",{x:1,dash:true});g.step(.05);assert.ok(b.x>start);
 g.s.rep=0;g.step(.05);assert.ok(g.s.players.some(p=>p.title==="El manguangua"));
});

test("retirar el quemado antes de ocho segundos evita el fuego",()=>{
 const g=run(),s=g.s;
 s.oven.push({name:"Pan de cada día",wait:0,grace:5});
 g.step(12);assert.ok(s.oven[0].burned && !s.fire);
 service.act(s,s.players[0],{label:"Horno"},{press:true},.05);
 g.step(3);assert.ok(!s.fire && !s.oven.length);
});
test("incendio compartido, daño y extintor sin duplicar la velocidad",()=>{
 const g=duo(),s=g.s;
 s.oven.push({name:"Pan de cada día",wait:0,grace:5});
 g.step(13);assert.ok(s.fire);
 for(const [i,p] of s.players.entries()){
   p.x=640+i*55;p.y=124;g.input(p.id,{use:true});
 }
 for(let i=0;i<61;i++)g.step(.05);
 assert.ok(s.fire);assert.equal(s.rep,95);
 for(let i=0;i<19;i++)g.step(.05);
 assert.ok(!s.fire);assert.equal(s.oven.length,0);
 g.step(5);assert.equal(s.rep,95);
});

test('estadísticas y penalizaciones sobreviven al final del turno',()=>{
 const g=new Engine(); g.add('a','A','Bachero'); g.s.status='play';
 const s=g.s; s.fire=true; s.damage=3; g.step(.05);
 assert.equal(s.penalties.Incendios,2); assert.equal(s.losses[0].amount,2);
 s.stats.a.washed=4; s.rep=0; g.step(.05);
 assert.ok(s.awards.some(a=>a.title==='Bacha boy confirmed'&&a.value===4));
 g.restart(); assert.equal(g.s.stats.a.washed,0);
});

test("Sala transporta cuatro piezas, otros roles tres",()=>{
 const s=run().s,p=s.players[0];
 service.act(s,p,{phase:"dirty",dishes:["plato","plato","plato","plato","plato"]},{press:true},0);
 assert.equal(p.bag.length,4);
 for(const role of ["Cocina","Bachero","Barra"]) assert.equal(service.capacity({role}),3);
});
