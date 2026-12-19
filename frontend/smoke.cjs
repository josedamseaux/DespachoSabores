const { io } = require("socket.io-client"),
  assert = require("node:assert/strict");
const timer = setTimeout(() => {
  console.error("Timeout");
  process.exit(1);
}, 8000);
const clients = [];
async function run() {
  let code = "";
  for (let i = 0; i < 5; i++) {
    const c = io("http://localhost:3000");
    clients.push(c);
    const [error, key] = await new Promise((r) =>
      c.emit("join", { name: "Chef" + i, code }, (...a) => r(a)),
    );
    if (i === 4) assert.ok(error);
    else {
      assert.equal(error, null);
      code = key;
    }
  }
  const four = clients.slice(0, 4).map(
    (c) =>
      new Promise((r) =>
        c.on("state", (s) => {
          if (s.status === "play" && s.players[0].x > 321) r(s.players.length);
        }),
      ),
  );
  clients[0].emit("start");
  clients[0].emit("keys", { x: 1 });
  assert.deepEqual(await Promise.all(four), [4, 4, 4, 4]);
  console.log("4 clients synced + fifth rejected");
}
run()
  .finally(() => clearTimeout(timer))
  .finally(() => clients.forEach((c) => c.disconnect()));
