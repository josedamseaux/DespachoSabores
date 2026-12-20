const survival = require("../survival");

function start(s) {
  const boss = s.players.find((p) => p.id === s.bossId);
  boss.manager = true;
  boss.x = boss.y = -1000;
  s.stats[boss.id].role = "Encargado";
  s.endsAt = 600;
  s.breakAt = Infinity;
  s.director = {
    energy: 60,
    next: 0,
    rushUntil: 0,
    last: "",
    showUntil: 0,
    uses: 0,
    powers: [
      ["Charcos", 18, 12],
      ["Bacha averiada", 28, 35],
      ["Avalancha", 38, 55],
      ["Incendio", 50, 45],
      ["Bloquear a Alejo", 24, 60],
      ["Pedido doble", 25, 16],
    ].map(([label, cost, cooldown]) => ({ label, cost, cooldown, readyAt: 0 })),
  };
}

function power(s, id, index) {
  const d = s.director;
  if (!d || s.status !== "play" || s.bossId !== id || !Number.isInteger(index)) return false;
  const item = d.powers[index];
  if (!item || d.next > s.time || item.readyAt > s.time || d.energy < item.cost) return false;
  let message = item.label;
  switch (index) {
    case 0: {
      const spots = [
        [245, 499],
        [568, 232],
        [238, 334],
        [63, 426],
        [512, 665],
        [370, 141],
      ];
      const free = spots.filter(([x, y]) => s.spills.every((v) => Math.hypot(x - v.x, y - v.y) >= 55));
      if (!free.length) return false;
      for (const [x, y] of free.slice(0, 2)) s.spills.push({ x, y, work: 0 });
      break;
    }
    case 1:
      if (s.broken) return false;
      s.broken = true;
      s.repair = 0;
      break;
    case 2:
      d.rushUntil = s.time + 30;
      break;
    case 3:
      if (s.fire) return false;
      s.fire = true;
      break;
    case 4:
      if (s.alejo || s.alejoNext > s.time) return false;
      s.alejoNext = s.time + 45;
      break;
    case 5: {
      const table = s.objects.find(
        (o) => o.phase === "order" && o.order.length === 1 && !o.dishes.length && o.wait >= 15,
      );
      if (!table) return false;
      table.order.push(table.order[0]);
      message += " · " + table.label;
      break;
    }
    default:
      return false;
  }
  d.energy -= item.cost;
  d.uses++;
  d.next = s.time + 5;
  item.readyAt = s.time + item.cooldown;
  d.last = message;
  d.showUntil = s.time + 4;
  return true;
}

module.exports = {
  min: 4,
  start,
  power,
  rules(time, n, s, dt) {
    const d = s.director;
    d.energy = Math.min(100, d.energy + dt * 1.5);
    const rush = d.rushUntil > time;
    const r = survival.rules(time * 2, n - 1);
    const count = rush ? 7 : Math.min(5, r.count + 1);
    // Las mesas extra terminan sus comandas antes de cerrar.
    s.objects
      .filter((o) => o.phase)
      .slice(count)
      .forEach((o) => {
        if (o.phase === "free") o.phase = "closed";
      });
    return { ...r, count, patience: 70, rush: rush ? "punta" : r.rush };
  },
  finished: (s) => s.rep <= 0 || s.time >= s.endsAt,
  result: (s) => (s.rep <= 0 ? "Gana el encargado" : "¡Gana el equipo de sala y cocina!"),
};
