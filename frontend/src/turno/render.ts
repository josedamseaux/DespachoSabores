import { guide, itemName } from "./guide";
import Phaser from "phaser";
import type { State, Item } from "./turno";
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
    width: 1480,
    height: 960,
    parent: "board",
    banner: false,
    audio: { noAudio: true },
    scene: {
      create(this: Phaser.Scene) {
        this.game.canvas.style.width = "100%";
        layer = this.textures.createCanvas("room", 1480, 960)!;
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
  function text(value: string, x: number, y: number, color = ink, size = 19) {
    c.font = "bold " + size + "px Arial";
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
  const me = s.players.find((p) => p.id === id)!;
  if (!me) return;
  const task = guide(s, me);
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function card(x: number, y: number, w: number, h: number, bg: string) {
    rect(x + 3, y + 8, w, h, "#33201748");
    rect(x - 2, y - 2, w + 4, h + 4, ink);
    rect(x, y, w, h, bg);
    rect(x, y, w, 4, "#ffffff65");
    rect(x, y + h - 6, w, 6, "#442d2244");
  }
  const wood = "#a65c35",
    teal = "#155950",
    red = "#b4442b";
  rect(0, 0, 1000, 960, "#e1ae78");
  for (let y = 0; y < 440; y += 40)
    for (let x = 0; x < 1000; x += 40) {
      rect(x, y, 40, 40, (x + y) % 80 ? "#b8d7bf" : "#93bcab");
      rect(x, y, 40, 2, "#ffffff50");
      rect(x, y, 2, 40, "#ffffff40");
    }
  for (let y = 440; y < 960; y += 26)
    for (let x = -((y * 7) % 156); x < 1000; x += 156) {
      rect(x, y, 155, 25, (x + y) % 3 ? "#dda16a" : "#e9ad74");
      rect(x, y, 156, 2, "#ffcb8d");
      rect(x + 15, y + 9, 86, 2, "#bd79443b");
      rect(x + 62, y + 16, 72, 2, "#ab623129");
    }
  rect(0, 0, 1000, 960, "#ffffff04");
  for (const [x, y, w, h] of [
    [0, 0, 7, 960],
    [993, 0, 7, 960],
    [0, 953, 1000, 7],
  ])
    rect(x, y, w, h, wood);
  function plant(x: number, y: number) {
    dot(x, y, 20, wood);
    dot(x, y, 17, "#513722");
    for (let i = 0; i < 8; i++)
      dot(
        x + Math.sin(i * 2.4) * 12,
        y + Math.cos(i * 2.4) * 12,
        8,
        i % 2 ? "#367452" : "#94ad47",
      );
    dot(x, y, 8, "#bcce60");
  }
  plant(952, 44);
  plant(952, 146);
  plant(52, 913);
  plant(950, 592);
  const caption = (x: number, y: number, t: string, bg = ink) => {
    const w = cMeasure(t, 18) + 20;
    rect(x - w / 2, y - 13, w, 26, bg);
    text(t, x, y, cream, 18);
  };
  function cMeasure(t: string, z: number) {
    c.font = "bold " + z + "px Arial";
    return c.measureText(t).width;
  }
  function dish(x: number, y: number) {
    dot(x, y, 16, "#a3afa7");
    dot(x, y - 3, 16, "#fffdf3");
    dot(x, y - 3, 11, "#ebdfce");
  }
  s.objects.forEach((o, i) => {
    const { x, y, w, h, label: l, phase } = o,
      a = x - w / 2,
      b = y - h / 2;
    if (phase) {
      for (const dx of [-51, 51]) {
        card(x + dx - 17, b - 14, 34, 19, wood);
        card(x + dx - 17, b + h - 5, 34, 19, wood);
      }
      card(a, b, w, h, "#fbedbe");
      rect(a + 14, b, 22, h, "#d47d47");
      rect(a + w - 36, b, 22, h, "#d47d47");
      for (const dx of [-52, 52]) dish(x + dx, y);
      text(l, x, y - 9, ink, 18);
      if (phase === "closed") {
        rect(a - 4, b - 20, w + 8, h + 45, "#ba81416e");
        text("Cerrada", x, y + 15, ink, 16);
      } else {
        const tag: Record<string, string> = {
          walking:"Llegando",
          ask: "¡Comanda!",
          order: "Servir",
          dirty: "Recoger",
          eat: "Comiendo",
          free: "Lista",
        };
        caption(x, y + 15, tag[phase] || "", phase === "dirty" ? red : teal);
        if (phase==="ask" || phase==="order" || phase==="eat"){
          const title=[o.guest,o.style].filter(Boolean).join(" · ");
          const cx=Math.max(130,Math.min(870,x));
          rect(cx-125,b-58,250,25,ink);
          c.font="bold 17px Arial"; c.textAlign="center"; c.fillStyle=cream;
          c.fillText(title,cx,b-39,242);
        }
        if (["order", "ask", "eat"].includes(phase))
          person(x - 46, b - 1, colors[i % 4], false);
        if (["ask", "order"].includes(phase))
          rect(
            a,
            b + h - 5,
            (w * o.wait) / o.limit,
            7,
            o.wait / o.limit < 0.3 ? "#e34226" : o.wait/o.limit<0.6 ? gold : "#1b8861",
          );
      }
    } else if (l === "Pared") {
      rect(a, b, w, h, teal);
      rect(a, b, w, 7, wood);
      for (let j = 0; j < w; j += 30) rect(a + j, b, 2, h, "#123836");
    } else {
      card(
        a,
        b,
        w,
        h,
        ["Preparación", "Pase", "Tortas", "Bebidas", "Depósito"].includes(l)
          ? "#bd7950"
          : "#b2c4bf",
      );
      if (l === "Depósito") {
        for (let j = 0; j < 3; j++) {
          rect(a + 4, b + j * 51 + 4, w - 8, 43, "#663c29");
          for (let r = 0; r < 3; r++) {
            const u = a + 9 + r * 30,
              v = b + j * 51 + 13;
            rect(u, v, 23, 30, [cream, gold, mint][(r + j) % 3]);
            rect(u, v, 23, 5, red);
            rect(u + 4, v + 10, 15, 10, cream);
          }
        }
      }
      if (l === "Bacha") {
        for (const dx of [-66, 12]) {
          card(x + dx - 42, b + 9, 68, 46, "#417d83");
          rect(x + dx - 35, b + 22, 52, 24, "#7ec9d1");
        }
        for (let j = 0; j < 4; j++) dish(x + 86, b + 43 - j * 5);
        rect(a, b + h - 6, w * (s.broken?s.repair:s.wash), 7, "#1a77a4");
      }
      if (l === "Hornillas") {
        rect(a + 6, b + 6, w - 12, h - 12, ink);
        for (const dx of [-56, 0, 56]) {
          dot(x + dx, b + 31, 21, "#518bad");
          dot(x + dx, b + 31, 15, "#142d37");
          dot(x + dx, b + 31, 9, "#667474");
        }
      }
      if (l === "Horno" || l === "Heladera") {
        rect(
          a + 7,
          b + 8,
          w - 14,
          h - 16,
          l === "Horno" ? "#57392b" : "#819da3",
        );
        if (l === "Horno")
          for (const dx of [-56, 0, 56]) {
            dot(x + dx, b + 32, 16, gold);
            rect(x + dx - 12, b + 24, 24, 4, wood);
          }
        else
          for (let j = 1; j <= 3; j++) {
            rect(a + j * 62, b + 8, 3, h - 16, ink);
            rect(a + j * 62 + 6, b + 18, 5, 22, cream);
          }
      }
      if (l === "Preparación") {
        rect(a + 6, b + 5, w - 12, h - 15, "#f3d9b3");
        card(a + 27, b + 60, 85, 69, "#d69856");
        for (let j = 0; j < 6; j++)
          dot(x - 46 + j * 18, b + 30, 12, j % 2 ? "#578649" : "#cb4928");
        rect(x - 24, y - 12, 51, 13, cream);
        rect(x + 16, y - 12, 21, 8, ink);
      }
      if (l === "Pase")
        for (let j = 0; j < s.pass.length; j++) icon(s.pass[j], a + 21 + j * 40, y);
      if (l === "Cafetera") {
        rect(a + 8, b + 6, w - 16, 24, ink);
        for (let j = 0; j < 3; j++) {
          rect(a + 28 + j * 41, b + 15, 21, 14, cream);
          dot(a + 38 + j * 41, b + 9, 4, gold);
        }
      }
      if (l === "Tortas" || l === "Bebidas")
        for (let j = 0; j < 6; j++) {
          const u = a + 29 + j * 40;
          rect(u - 12, b + 7, 24, 22, [red, cream, gold, mint][j % 4]);
          rect(u - 12, b + 13, 24, 4, cream);
          dot(u, b + 6, 5, l === "Tortas" ? red : teal);
        }
      caption(
        x,
        l === "Pase" ? y - 30 : b + h - 15,
        l === "Bacha" ? (s.broken?"Averiada · Mantén E":l + " · " + s.sink.length) : l === "Pase" ? l + " · " + s.pass.length + "/4" : l,
      );
    }
    if (me.target === i) {
      c.strokeStyle = ink;
      c.lineWidth = 11;
      c.strokeRect(a - 3, b - 3, w + 6, h + 6);
      c.strokeStyle = "#ffec56";
      c.lineWidth = 6;
      c.strokeRect(a - 3, b - 3, w + 6, h + 6);
      const dy = b < 50 ? b + h + 33 : b - 33;
      dot(x, dy, 23, ink);
      dot(x, dy, 19, "#ffec56");
      text(me.target === i ? "E" : b < 50 ? "▲" : "▼", x, dy, ink, 23);
    }
  });
  function icon(a: Item, x: number, y: number) {
    const n = a.name || "";
    dot(x, y, 24, a.dirty ? "#a65b38" : a.ready ? "#248653" : "#d49a24");
    dot(x, y, 20, "#fff5d5");
    if (a.dirty) {
      dish(x, y + 3);
      dot(x - 4, y, 6, wood);
      dot(x + 6, y - 4, 4, wood);
    } else if (a.supply || a.lot) {
      rect(x - 15, y - 11, 30, 23, wood);
      rect(x - 16, y - 7, 32, 5, gold);
      rect(x - 16, y + 3, 32, 5, gold);
      dot(x, y - 10, 7, "#e35521");
      rect(x - 2, y - 18, 5, 6, teal);
    } else if (/Cortado|Espresso|Café con/.test(n)) {
      dot(x + 10, y, 8, wood);
      dot(x + 10, y, 4, cream);
      rect(x - 13, y - 8, 23, 18, teal);
      rect(x - 10, y - 6, 17, 5, wood);
      rect(x - 14, y + 11, 30, 3, wood);
      rect(x - 6, y - 16, 3, 6, wood);
      rect(x, y - 14, 3, 4, wood);
    } else if (/Jugo|Pomelada|Licuado/.test(n)) {
      rect(x - 9, y - 9, 18, 23, teal);
      rect(x - 6, y - 5, 12, 16, "#ff9623");
      rect(x + 3, y - 17, 4, 14, red);
    } else if (/Carrot|Bombón|Rogel|Lemon/.test(n)) {
      rect(x - 14, y - 7, 28, 18, wood);
      rect(x - 14, y, 28, 4, cream);
      rect(x - 14, y - 9, 28, 4, gold);
      dot(x, y - 11, 5, red);
    } else if (/Pan|toast|Tostado|Hamburguesa|Pollo|Tarta|Wok|Ñoquis|Moussaka|Yogurt/.test(n)) {
      const glyph = /Hamburguesa/.test(n) ? "🍔" : /Pollo/.test(n) ? "🍗" : /Tarta|Moussaka/.test(n) ? "🥧" : /Wok/.test(n) ? "🍚" : /Ñoquis/.test(n) ? "🍝" : /Yogurt/.test(n) ? "🥣" : /toast|Tostado/.test(n) ? "🥪" : "🥖";
      text(glyph,x,y,ink,28);
    } else if (!a.ready) {
      rect(x - 11, y - 8, 22, 22, wood);
      dot(x - 6, y - 7, 7, teal);
      dot(x + 6, y - 7, 7, red);
      rect(x - 10, y, 20, 4, gold);
    } else {
      dish(x, y + 3);
      dot(x - 5, y, 7, teal);
      dot(x + 5, y + 3, 7, wood);
      dot(x + 5, y - 6, 5, red);
    }
    if (!a.dirty) {
      const next = a.supply ? "Reponer" : a.lot ? (a.prepared ? "Horno" : "Preparar") : a.ready ? "Listo" : nextStep(a);
      if (next) { rect(x-28,y+15,56,15,a.ready?"#248653":"#8b531b"); text(next,x,y+22,"#fff",11); }
    }
  }
  function nextStep(a: Item) {
    const n=a.name||"";
    if (/Pan|Tarta|Moussaka/.test(n)) return "Horno";
    if (/Yogurt/.test(n)) return "Preparar";
    if (/toast|Tostado/.test(n)) return a.step===1?"Preparar":"Horno";
    if (/Pollo|Hamburguesa|Wok/.test(n)) return a.step===1?"Preparar":"Cocinar";
    if (/Ñoquis/.test(n)) return "Cocinar";
    return "Preparar";
  }
  for (const v of s.spills || []) { c.fillStyle="#65b9cc88"; c.beginPath(); c.ellipse(v.x,v.y,27,15,0,0,Math.PI*2); c.fill(); }
  // Entrada y recorrido por los pasillos libres del comedor.
  rect(0,622,14,68,wood);
  rect(0,628,10,56,teal);
  for(const [i,o] of s.objects.entries()){
    if(o.phase==="walking" && o.path && o.trip){
      let left=(o.trip-o.wait)*185;
      for(let j=1;j<o.path.length;j++){
        const [x,y]=o.path[j-1], [ex,ey]=o.path[j];
        const d=Math.hypot(ex-x,ey-y);
        if(left<=d){
          const t=left/d;
          person(x+(ex-x)*t,y+(ey-y)*t+3*Math.sin(left*.15),colors[i%4],false);
          break;
        }
        left-=d;
      }
    }
    if(o.label==="Horno" && s.fire){
      for(let j=0;j<13;j++){
        const x=o.x-90+j*15;
        const h=(33+14*Math.sin(s.time*9+j*4)+13*Math.cos(j*2))*(1-s.foam*.17);
        for(let k=0;k<8;k++)
          dot(x+Math.sin(k*.45+s.time*7+j)*k,61-h*k/7,15-k*1.7,k<4?"#f54418":"#ff8b16");
        dot(x,59,9,"#ffe776");
      }
      if(s.sprayer){
        const p=s.players.find(v=>v.id===s.sprayer);
        if(p){
          rect(p.x+12,p.y-17,13,24,"#b41f22");
          rect(p.x+12,p.y-9,13,6,cream);
          for(let j=0;j<32;j++){
            const t=(s.time*2+j/32)%1;
            dot((p.x+18)*(1-t)+(o.x+Math.sin(j*13)*68)*t,p.y-17+(65-p.y)*t,3+6*t,"#efffffda");
          }
        }
      }
    }
    if(o.label==="Horno" && !s.fire) s.oven.forEach((v,j)=>{
      const remaining=(v.grace??14)+v.wait;
      if(remaining>4)return;
      const count=v.burned?10:Math.ceil(1+(4-remaining)*2);
      for(let k=0;k<count;k++){
        const t=(s.time*.8+k*.37)%1;
        dot(o.x-56+j*56+Math.sin(k*7+t*4)*10,60-52*t,4+10*t,v.burned?"#25232bb0":"#e6e1d693");
      }
    });
  }
  for (const v of s.floor) icon(v.item,v.x,v.y);
  for (const p of [...s.players].sort(
    (a, b) => Number(a === me) - Number(b === me),
  )) {
    const { x, y } = p;
    if (p === me) {
      dot(x, y + 5, 23, ink);
      dot(x, y + 5, 20, gold);
    }
    person(x, y, colors[p.slot], p.role === "Cocina" || p.role === "Bachero");
    if (p !== me && !p.bag.length)
      caption(
        Math.min(922, Math.max(78, x)),
        Math.max(14, y - 50),
        p.name,
        ink,
      );
    if (p.bag.length) {
      const bx = Math.min(970, Math.max(30, x)),
        by = y < 132 ? y + 66 : y - 70;
      const sx = bx - (p.bag.length - 1) * 25;
      p.bag.forEach((v, i) =>
        icon(v, Math.max(25, Math.min(975, sx + i * 50)), by),
      );
      if (p === me) {
        const title = itemName(p.bag[0]),
          w = cMeasure(title, 21) + 22;
        const tx = Math.min(990 - w / 2, Math.max(10 + w / 2, x)),
          ty = by + (y < 132 ? 42 : -42);
        rect(tx - w / 2, ty - 15, w, 30, ink);
        text(title, tx, ty, gold, 21);
      }
    }
    if (p === me && p.notice && (p.noticeUntil ?? 0)>s.time) {
      const w=cMeasure(p.notice,20)+20, tx=Math.max(w/2+5,Math.min(995-w/2,x)), ty=Math.max(22,y-105);
      rect(tx-w/2,ty-15,w,30,"#a63328"); text(p.notice,tx,ty,cream,20);
    }
    const progress =
      p.progress ||
      (p === me && s.objects[p.target ?? -1]?.label === "Bacha" ? (s.broken?s.repair:s.wash) : 0);
    if (progress) {
      rect(x - 40, y + 21, 80, 14, ink);
      rect(x - 37, y + 24, 74 * progress, 8, mint);
    }
  }
  for(const f of s.flights){
    const t=(s.time-f.start)/.32;
    icon(f.item,f.x+(f.tx-f.x)*t,f.y+(f.ty-f.y)*t-65*Math.sin(Math.PI*t));
  }
  for(const o of s.objects){
    if(o.paidAt===undefined || s.time-o.paidAt>1.3) continue;
    const t=(s.time-o.paidAt)/1.3;
    c.save(); c.globalAlpha=Math.min(1,(1-t)*4);
    for(let i=-1;i<=1;i++){
      const x=o.x+i*(22+18*t),y=o.y-30-t*85+Math.abs(i)*10;
      dot(x,y,11,wood);dot(x,y,9,gold);text("€",x,y,ink,13);
    }
    caption(o.x,o.y-60-85*t,"+"+o.paid+" €",teal);
    c.restore();
  }
  rect(1000, 0, 480, 960, "#102e30");
  function line(
    t: string,
    y: number,
    color = cream,
    size = 28,
    x = 1030,
    max = 416,
  ) {
    c.textAlign = "left";
    c.fillStyle = color;
    c.font = "bold " + size + "px Arial";
    c.fillText(t, x, y, max);
  }
  line(
    Math.floor(s.time / 60) +
      ":" +
      String(Math.floor(s.time % 60)).padStart(2, "0"),
    46,
    cream,
    29,
  );
  line("VIDA " + s.rep + "/100", 46, s.rep<30?"#ff7866":mint, 24, 1140);
  rect(1030,65,420,12,"#395553");
  rect(1030,65,420*s.rep/100,12,s.rep<30?"#e34226":s.rep<60?gold:mint);
  ([ ["Platos",s.clean.plato,12], ["Tazas",s.clean.taza,6], ["Vasos",s.clean.vaso,8] ] as [string,number,number][]).forEach(([name,n,max],i)=>{
    const x=1030+i*140;
    line(name+" "+n+"/"+max,103,n===0?red:n/max<=.33?gold:mint,20,x,132);
  });
  line(s.cash + " €", 46, gold, 29, 1340);
  line("HORNO", 135, mint, 22);
  if(s.rush!=="normal") line(s.rush==="aviso"?"¡Hora punta en breve!":s.rush==="punta"?"HORA PUNTA":"Descanso", 135, gold, 18, 1160,290);
  for (let i=0;i<3;i++) {
    const v=s.oven[i];
    line(v ? v.name + " · " + (v.burned ? "Fuego en "+Math.max(0,Math.ceil(8+(v.grace??14)+v.wait))+" s" : v.wait>0 ? Math.ceil(v.wait)+" s" : "Listo · "+Math.max(0,Math.ceil((v.grace ?? 14)+v.wait))+" s") : "—", 170+i*38, v?.burned ? "#ff947d" : v && v.wait<=0 ? mint : cream, 23);
  }
  if(s.fire){
    rect(1022,150,436,115,"#992f20");
    line("¡INCENDIO EN EL HORNO!",183,"#fff4cd",28);
    line("Mantén E en el horno · Extintor",218,cream,23);
    rect(1031,235,414,15,ink);
    rect(1031,235,414*s.foam/4,15,mint);
  }
  const a = me.bag[0];
  if (a) line("LLEVAS", 302, mint, 22);
  if (a) icon(a, 1053, 351);
  line(itemName(a), 361, gold, 31, a ? 1090 : 1030, a ? 355 : 414);
  if (me.bag.length > 1) line("Q · " + me.bag.length + "/3 · " + me.bag.slice(1).map(itemName).join(" + "), 402, cream, 20);
  rect(1028, 423, 422, 2, "#32615b");
  const active = s.objects.filter(
    (o) => o.phase === "order" || o.phase === "ask",
  );
  line("PEDIDOS", 469, mint, 22);
  if (
    new Set(active.filter((o) => o.phase === "order").flatMap((o) => o.order))
      .size > 1
  )
    line("R   Cambiar", 469, cream, 22, 1324);
  let top = 514;
  if (!active.length) line("Sin pedidos pendientes", top, cream, 25);
  const sorted = active.sort(
    (a, b) =>
      Number(b.label === task.priority) - Number(a.label === task.priority),
  );
  for (const o of sorted) {
    const chosen = o.label === task.priority;
    if (chosen) rect(1020, top - 29, 440, 48, "#23514c");
    line(o.label, top + 3, chosen ? gold : cream, 24, 1030, 90);
    const names =
      o.phase === "ask"
        ? "Tomar nota"
        : [...o.order]
            .sort((a, b) => Number(b === me.choice) - Number(a === me.choice))
            .join(" + ");
    line(names, top + 3, chosen ? gold : cream, 26, 1130, 318);
    top += 53;
  }
  if (
    s.objects[me.target ?? -1]?.label === "Depósito" ||
    s.stock[me.choice] === 0
  )
    line("B   Lote · " + me.lot, 937, gold, 24);
  else if (s.pass.length) line("Pase · " + itemName(s.pass[0]), 937, mint, 24);
}
