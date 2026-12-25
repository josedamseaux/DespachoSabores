const survival = require("../survival");

// La propina se liquida al cobrar la mesa. No se descuenta de la caja común.
function settle(s, table, fast) {
  function tip(id, amount) {
    if (s.stats[id] && id !== "alejo" && id !== "flor") s.stats[id].tips += amount;
  }
  tip(table.takenBy, 1);
  for (const item of table.credits) {
    for (const id of new Set(item.cooks)) tip(id, 2);
    tip(item.deliveredBy, 3 + (fast ? 2 : 0) + (table.style === "Generoso" ? 2 : 0));
    // Reservar una propina por pieza pagada evita premiar descartes ilimitados.
    s.washTips[item.dish]++;
  }
}

module.exports = {
  settle,
  min: 2,
  start(s) {
    s.endsAt = 300;
    s.washTips = { plato: 0, taza: 0, vaso: 0 };
  },
  rules(time, n) {
    const rules = survival.rules(time * 2, n);
    return { ...rules, count: Math.min(6, rules.count + 1), patience: 66 + (4 - n) * 8 };
  },
  finished: (s) => s.rep <= 0 || s.time >= s.endsAt,
  result(s) {
    if (!s.rep) return "Sin reputación · Todos pierden";
    const best = Math.max(...s.players.map((p) => s.stats[p.id].tips));
    if (!best) return "Sin propinas · Nadie gana";
    const names = s.players.filter((p) => s.stats[p.id].tips === best).map((p) => p.name);
    return (names.length > 1 ? "Empate · " : "Gana ") + names.join(" y ") + " · " + best + " €";
  },
};
