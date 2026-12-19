const stations = [
  ["Café", 125],
  ["Leche", 255],
  ["Pan", 385],
  ["Tostar", 515],
  ["Verde", 645],
  ["Cortar", 775],
  ["Lavar", 905],
].map(([label, x]) => ({ label, x, y: 103, w: 112, h: 66 }));
for (const x of [202, 373, 633, 804])
  stations.push({ label: "Pase", x, y: 280, w: 144, h: 58 });
stations.push({ label: "Basura", x: 959, y: 280, w: 96, h: 58 });
function layout() {
  return [
    ...stations.map((o) => ({ ...o })),
    ...Array.from({ length: 6 }, (_, i) => ({
      label: "Mesa " + (i + 1),
      x: 200 + (i % 3) * 312,
      y: i < 3 ? 430 : 604,
      w: 146,
      h: 72,
      phase: "closed",
      order: [],
    })),
  ];
}
function distance(p, o) {
  return Math.hypot(
    Math.max(0, Math.abs(p.x - o.x) - o.w / 2),
    Math.max(0, Math.abs(p.y - o.y) - o.h / 2),
  );
}
module.exports = { layout, distance };
