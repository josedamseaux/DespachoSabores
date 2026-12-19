// Cada modo decide la presión y el final. El motor solo procesa el turno.
const waves = [
  // segundos, mesas, paciencia, carta
  [0, 2, 95, ["Café", "Tostada"]],
  [90, 3, 85, ["Café", "Tostada", "Latte"]],
  [180, 4, 80, ["Café", "Tostada", "Latte", "Ensalada"]],
  [270, 5, 75, ["Latte", "Ensalada", "Tostada", "Café"]],
  [360, 6, 70, ["Latte", "Ensalada", "Tostada", "Café"]],
];
module.exports = {
  rules(t, n) {
    const i = waves.findLastIndex((w) => t >= w[0]);
    const [, count, seconds, menu] = waves[i];
    return {
      wave: i + 1,
      count: Math.max(1, count - Math.floor((4 - n) / 2)),
      patience:
        Math.max(42, seconds - Math.max(0, t - 360) / 20) + 12 * (4 - n),
      menu,
      double: t >= 180 ? Math.min(0.85, 0.25 + (t - 180) / 750) : 0,
    };
  },
  finished: (s) => s.rep <= 0,
};
