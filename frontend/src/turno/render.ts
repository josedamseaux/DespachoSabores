import Phaser from "phaser";
import type { State } from "./turno";
const ink = "#263337",
  cream = "#fff0cc",
  gold = "#ffd46d",
  mint = "#84e1bc";
const colors = ["#ec6642", "#32aeb4", "#9471c9", "#fac653"];
export function mount(read: () => State | null, id: () => string | undefined) {
  let layer: Phaser.Textures.CanvasTexture;
  let last: State | null = null;
  return new Phaser.Game({
    type: Phaser.CANVAS,
    width: 1024,
    height: 720,
    parent: "board",
    banner: false,
    audio: { noAudio: true },
    scene: {
      create(this: Phaser.Scene) {
        this.game.canvas.style.width = "100%";
        layer = this.textures.createCanvas("room", 1024, 720)!;
        this.add.image(0, 0, "room").setOrigin(0);
      },
      update() {
        const s = read();
        if (!s || s === last || s.status !== "play") return;
        last = s;
        draw(layer.context, s, id());
        layer.refresh();
      },
    },
  });
}
function draw(c: CanvasRenderingContext2D, s: State, id?: string) {
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function text(value: string, x: number, y: number, color = ink, size = 16) {
    c.font = "bold " + size + "px monospace";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(value, x, y + size * 0.33);
  }
  function person(x: number, y: number, col: string, cook: boolean) {
    rect(x - 17, y + 14, 34, 7, "#70483377");
    for (const a of [-12, 4]) rect(x + a, y + 10, 8, 9, ink);
    rect(x - 16, y - 4, 32, 18, ink);
    rect(x - 14, y - 3, 28, 15, col);
    rect(x - 6, y, 12, 11, cream);
    rect(x - 13, y - 25, 26, 24, ink);
    rect(x - 11, y - 20, 22, 17, "#ffb77a");
    rect(x - 7, y - 14, 3, 5, ink);
    rect(x + 4, y - 14, 3, 5, ink);
    rect(x - 15, y - 25, 30, 7, cook ? cream : col);
    if (cook) {
      rect(x - 10, y - 34, 20, 10, cream);
      rect(x - 16, y - 30, 32, 6, cream);
    }
  }
  for (let y = 0; y < 720; y += 32)
    for (let x = 0; x < 1024; x += 32) {
      const even = (x + y) % 64 === 0;
      rect(
        x,
        y,
        32,
        32,
        y < 288 ? (even ? "#b9d1c5" : "#d7e3ce") : even ? "#dfa66d" : "#edb87d",
      );
      rect(x, y, 32, 1, "#754a3822");
    }
  rect(0, 0, 1024, 49, ink);
  text("RONDA " + s.wave, 75, 24, gold, 19);
  text(
    Math.floor(s.time / 60) +
      ":" +
      String(Math.floor(s.time % 60)).padStart(2, "0"),
    190,
    24,
    cream,
    20,
  );
  text("♥ " + s.rep, 318, 24, s.rep < 35 ? "#ff846b" : mint, 21);
  text("Vajilla " + s.plates, 470, 24, cream);
  text("Mesas " + s.served, 635, 24, cream);
  text("Propina ×" + s.combo, 790, 24, mint);
  text(s.cash + " €", 945, 24, gold, 24);
  const me = s.players.find((p) => p.id === id);
  s.objects.forEach((o, i) => {
    const { x, y, w, h, phase } = o,
      l = x - w / 2,
      t = y - h / 2;
    if (phase === "closed") {
      rect(l, t, w, h, "#794b3922");
      text("Cerrada", x, y, "#90603e");
      return;
    }
    if (phase) {
      for (const a of [-1, 1]) {
        rect(x + a * 95 - 17, y - 18, 34, 41, "#804232");
        rect(x + a * 95 - 15, y - 17, 30, 32, "#b95738");
      }
      if (["ask", "order", "eat"].includes(phase))
        person(x - 95, y, colors[i % 4], false);
    }
    rect(l, t + 8, w, h, "#824935");
    rect(l - 2, t - 2, w + 4, h + 4, ink);
    rect(l, t, w, h, phase ? "#fff1c8" : "#fff4d9");
    if (me?.target === i) {
      c.strokeStyle = "#fffc5a";
      c.lineWidth = 5;
      c.strokeRect(l - 4, t - 4, w + 8, h + 8);
    }
    if (phase) {
      rect(l, t, w, 23, phase === "dirty" ? "#9c4a36" : "#24665c");
      text(o.label, x, t + 11, cream, 14);
      text(
        (
          {
            ask: "¡Comanda!",
            order: o.order.join(" + "),
            free: "Lista",
            dirty: "Limpiar " + (o.dishes || ""),
            eat: "Comiendo",
          } as Record<string, string>
        )[phase],
        x,
        y + 6,
        ink,
        o.order.join(" + ").length > 14 ? 11 : 15,
      );
      if (["ask", "order"].includes(phase))
        rect(
          l + 6,
          y + 23,
          ((w - 12) * o.wait) / o.limit,
          7,
          o.wait / o.limit < 0.3 ? "#d0442c" : "#349b75",
        );
    } else {
      rect(l, t, w, 21, "#39565a");
      text(o.label, x, t + 11, cream, 15);
      text(
        o.item ||
          [
            "Espresso",
            "+ Latte",
            "Pan",
            "Tostada",
            "Hojas",
            "Ensalada",
            "Vajilla",
            "·",
            "·",
            "·",
            "·",
            "Tirar",
          ][i],
        x,
        y + 10,
        ink,
        15,
      );
    }
  });
  for (const p of s.players) {
    const { x, y } = p;
    if (p.id === id) rect(x - 20, y + 19, 40, 5, "#fff952");
    person(x, y, colors[p.slot], p.role === "Cocina");
    const name = p.name + (p.bag.length ? " · " + p.bag.join("/") : "");
    const width = name.length * 8.6 + 10,
      cx = Phaser.Math.Clamp(x, width / 2, 1024 - width / 2);
    rect(cx - width / 2, y - 56, width, 19, ink);
    text(name, cx, y - 47, p.id === id ? gold : cream, 14);
    if (p.progress) rect(x - 22, y + 25, 44 * p.progress, 6, mint);
  }
}
