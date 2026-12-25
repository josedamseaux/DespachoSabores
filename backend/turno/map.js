const width = 1000,
  height = 960,
  wall = 423;
const blocks = [
  ["Telefonillo", 940, 30, 42, 42],
  ["Depósito", 58, 99, 104, 185],
  ["Basura", 950, 230, 64, 64],
  ["Bacha", 242, 53, 250, 94],
  ["Hornillas", 465, 53, 178, 94],
  ["Horno", 670, 53, 212, 94],
  ["Preparación", 448, 233, 148, 185],
  ["Heladera", 694, 357, 254, 80],
  ["Pared", 143, wall, 42, 32],
  ["Pase", 245, wall, 162, 32],
  ["Pared", 663, wall, 674, 32],
  ["Cafetera", 106, 585, 160, 52],
  ["Tortas", 416, 594, 254, 54],
  ["Bebidas", 682, 594, 278, 54],
];
function layout() {
  const objects = blocks.map(([label, x, y, w, h]) => ({ label, x, y, w, h }));
  const seats = [
    [106, 806],
    [389, 730],
    [642, 730],
    [883, 730],
    [389, 885],
    [642, 885],
    [883, 885],
  ];
  seats.forEach(([x, y], i) =>
    objects.push({
      label: "Mesa " + (i + 1),
      x,
      y,
      w: 155,
      h: 77,
      phase: "closed",
      order: [],
      dishes: [],
      wait: 0,
    }),
  );
  return objects;
}
function distance(p, o) {
  return Math.hypot(
    Math.max(0, Math.abs(p.x - o.x) - o.w / 2),
    Math.max(0, Math.abs(p.y - o.y) - o.h / 2),
  );
}
function target(p, objects) {
  let nearest,
    dist = 44;
  objects.forEach((o, i) => {
    if (
      o.label === "Pared" ||
      (o.label === "Relevo" && p.zone !== o.zone && p.zone !== o.zone + 1) ||
      o.phase === "closed" ||
      (!o.factory && o.label !== "Pase" && o.label !== "Relevo" && o.y < wall !== p.y < wall)
    )
      return;
    const d = distance(p, o);
    if (d < dist) {
      dist = d;
      nearest = i;
    }
  });
  return nearest;
}
function move(s, p, k, dt) {
  p.cool = Math.max(0, p.cool - dt);
  if (k.dash && !p.cool) p.cool = 1.6;
  const speed =
    (dt * ((s.spills || []).some(v=>Math.hypot(v.x-p.x,v.y-p.y)<38) ? .55 : 1) * (p.role === "Sala" ? 264 : 220) * (p.cool > 1.45 ? 2.3 : 1)) /
    Math.max(1, Math.hypot(k.x, k.y));
  const steps = Math.ceil(speed / 7);
  for (let i = 0; i < steps; i++)
    for (const a of ["x", "y"]) {
      const q = { ...p, [a]: p[a] + (k[a] * speed) / steps };
      if (p.cool>1.45 && k[a] && !s.objects.some(o=>distance(q,o)<16)) {
        const hit=s.players.find(o=>o!==p && Math.hypot(o.x-q.x,o.y-q.y)<32);
        if(hit){
          for(let j=0;j<6;j++){
            const dest={...hit,[a]:hit[a]+k[a]*5};
            if(dest.x<17||dest.x>width-17||dest.y<17||dest.y>height-17||
              s.objects.some(o=>distance(dest,o)<16)||
              [...s.players,...(s.floor||[])].some(o=>o!==hit&&Math.hypot(o.x-dest.x,o.y-dest.y)<32)) break;
            hit[a]=dest[a];
            if(!j) p.pushes++;
          }
          p.cool=1.44;
        }
      }
      if (
        q.x >= 17 &&
        q.x <= width - 17 &&
        q.y >= 17 &&
        q.y <= height - 17 &&
        !s.objects.some((o) => distance(q, o) < 16) &&
        !(s.floor || []).some(o => Math.hypot(o.x-q.x,o.y-q.y)<28 && Math.hypot(o.x-q.x,o.y-q.y)<Math.hypot(o.x-p.x,o.y-p.y)) &&
        !s.players.some((o) => o !== p && Math.hypot(o.x - q.x, o.y - q.y) < 32)
      )
        p[a] = q[a];
    }
}
module.exports = { layout, move, target, distance, wall };
