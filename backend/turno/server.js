const express = require("express"),
  http = require("node:http"),
  path = require("node:path");
const { Server } = require("socket.io"),
  { randomInt } = require("node:crypto");
const Engine = require("./engine");
const modes = require("./modes");
const { menu } = require("./menu");
const app = express(),
  server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ["http://localhost:4200", "http://127.0.0.1:4200"] },
  maxHttpBufferSize: 2048,
});
app.use(
  express.static(
    path.resolve(__dirname, "../../frontend/dist/frontend/browser"),
  ),
);
app.get("/api/recipes", (_req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.json(Object.entries(menu).map(([name, {path}]) => ({name, path})));
});
const rooms = new Map();
function emit(code, g) {
  io.to(code).emit("state", g.s);
}
io.on("connection", (socket) => {
  let code, g;
  socket.on("join", (data, ack) => {
    if (g || typeof ack !== "function" || !data) return;
    const name = String(data.name || "")
      .trim()
      .slice(0, 12);
    if (!name) return ack("Escribe tu nombre");
    code = String(data.code || "")
      .trim()
      .toUpperCase();
    if (!code) {
      do {
        code = randomInt(100000, 1000000).toString();
      } while (rooms.has(code));
      const mode = data.mode ?? "survival";
      if (!modes.has(mode)) return ack("Modo desconocido");
      rooms.set(code, new Engine(mode));
    }
    const game = rooms.get(code);
    if (
      !game ||
      !game.add(
        socket.id,
        name,
        ["Sala", "Barra", "Bachero"].includes(data.role) ? data.role : "Cocina",
      )
    )
      return ack("Sala inexistente, llena o en juego");
    g = game;
    socket.join(code);
    ack(null, code);
    emit(code, g);
  });
  socket.on("start", () => {
    if (g?.start(socket.id)) emit(code,g);
  });
  socket.on("lobby", () => {
    if (g?.backToLobby(socket.id)) emit(code,g);
  });
  socket.on("configure", data => {
    if (g?.configure(socket.id,data?.mode,data?.bossId)) emit(code,g);
  });
  socket.on("power", (index, ack) => {
    const ok = g?.power(socket.id,index);
    if (typeof ack === "function") ack(!!ok);
  });
  socket.on("keys", (k) => g?.input(socket.id, k));
  socket.on("latency", (ack) => { if (typeof ack === "function") ack(); });
  socket.on("disconnect", () => {
    if (!g) return;
    g.remove(socket.id);
    if (!g.s.players.length) rooms.delete(code);
    else emit(code, g);
  });
});
setInterval(() => {
  for (const [code, g] of rooms)
    if (g.s.status === "play") {
      g.step(0.05);
      emit(code, g);
    }
}, 50).unref();
server.listen(process.env.PORT || 3000);
module.exports = server;
