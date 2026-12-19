const test = require("node:test"),
  assert = require("node:assert/strict");
const { layout, move, target, wall, distance } = require("./map");
test("la única salida es la puerta izquierda, incluso con impulso", () => {
  const objects = layout(),
    p = { x: 246, y: 375, cool: 0 },
    s = { objects, players: [p] };
  for (let i = 0; i < 12; i++) move(s, p, { x: 0, y: 1, dash: true }, 0.05);
  assert.ok(p.y < wall);
  assert.equal(objects[target(p, objects)].label, "Pase");
  p.x = 60;
  for (let i = 0; i < 12; i++) move(s, p, { x: 0, y: 1 }, 0.05);
  assert.ok(p.y > wall);
});
test("todas las estaciones son alcanzables caminando desde la sala", () => {
  const os = layout();
  os.forEach((o) => {
    if (o.phase) o.phase = "ask";
  });
  const queue = [[60, 500]],
    seen = new Set(),
    reachable = new Set();
  for (const [x, y] of queue) {
    if (x < 17 || y < 17 || x > 983 || y > 943 || seen.has(x + "," + y))
      continue;
    seen.add(x + "," + y);
    if (os.some((o) => distance({ x, y }, o) < 16)) continue;
    reachable.add(target({ x, y }, os));
    queue.push([x + 10, y], [x - 10, y], [x, y + 10], [x, y - 10]);
  }
  os.forEach((o, i) => {
    if (o.label !== "Pared") assert.ok(reachable.has(i), o.label);
  });
  assert.equal(os.filter((o) => o.phase).length, 7);
});
