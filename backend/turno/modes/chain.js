const { menu } = require("../menu");
const { layout } = require("../map");

const dishes = Object.keys(menu).filter((name) => menu[name].path.length === 3);
const positions = [
  [151, 245],
  [458, 245],
  [795, 245],
  [804, 519],
];
const stations = ["Heladera", "Preparación", "Cocción", "Sala"];
const warn = (s, p, text) => {
  p.notice = text;
  p.noticeUntil = s.time + 1.6;
};

function assign(p, zone, bag) {
  p.zone = zone;
  p.station = stations[zone];
  [p.x, p.y] = positions[zone];
  p.dx = zone < 2 ? 1 : 0;
  p.dy = zone < 2 ? 0 : 1;
  p.bag = bag;
  p.cool = p.progress = 0;
  p.target = undefined;
}

function start(s) {
  s.endsAt = 360;
  s.breakAt = Infinity;
  s.chain = { goal: 8, rotation: 90 };
  s.players.forEach((p, i) => assign(p, i, []));
  const dining = layout().filter((o) => o.phase);
  s.objects = [];
  function block(label, x, y, w, h, zone) {
    s.objects.push({ label, x, y, w, h, zone });
  }
  block("Heladera", 152, 69, 250, 86, 0);
  block("Preparación", 457, 88, 148, 136, 1);
  block("Horno", 726, 54, 190, 94, 2);
  block("Hornillas", 906, 54, 146, 94, 2);
  function port(zone, x, y, w, h) {
    s.objects.push({ label: "Relevo", zone, x, y, w, h, tray: [] });
  }
  for (const [i, x] of [304, 610].entries()) {
    block("Pared", x, 77, 26, 154);
    port(i, x, 237, 32, 166);
    block("Pared", x, 364, 26, 88);
  }
  block("Pared", 355, 423, 710, 32);
  port(2, 805, 423, 190, 32);
  block("Pared", 950, 423, 100, 32);
  s.objects.push(...dining);
}

function canSend(p, a) {
  return !!a && (p.zone === 2 ? a.ready : p.zone < 2 && !a.ready && a.step === p.zone + 1);
}

// Un pase solo acepta el producto de su etapa. Nunca se duplica al recogerlo.
function transfer(s, p, o, room) {
  if (p.zone === o.zone) {
    const i = p.bag.findIndex((a) => canSend(p, a));
    if (i < 0) return warn(s, p, "Completa tu paso");
    if (o.tray.length >= 3) return warn(s, p, "Pase lleno");
    o.tray.push(p.bag.splice(i, 1)[0]);
  } else if (p.zone === o.zone + 1) {
    if (!room) return warn(s, p, "Bandeja llena");
    if (!o.tray.length) return warn(s, p, "Pase vacío");
    p.bag.unshift(o.tray.shift());
  }
}

module.exports = {
  min: 4,
  start,
  transfer,
  canSend,
  rules(time, n, s) {
    if (time >= s.chain.rotation) {
      // Los objetos se quedan en su puesto, las personas cambian de zona.
      const trays = s.players.map((_, i) => s.players.find((p) => p.zone === i).bag);
      for (const p of s.players) {
        const next = (p.zone + 1) % 4;
        assign(p, next, trays[next]);
      }
      s.chain.rotation += 90;
    }
    for (const name of dishes) s.stock[name] = 8;
    return {
      wave: 1 + Math.floor(time / 90),
      count: time < 90 ? 2 : 3,
      patience: 95,
      menu: dishes,
      double: 0,
    };
  },
  finished: (s) => s.rep <= 0 || s.served >= s.chain.goal || s.time >= s.endsAt,
  result: (s) => (s.rep > 0 && s.served >= s.chain.goal ? "¡Cadena completa!" : "Se rompió la cadena"),
};
