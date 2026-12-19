const { menu, batches, cooking } = require("./menu");
const capacity = p => 3;
const warn = (s,p,message) => { p.notice=message; p.noticeUntil=s.time+2; };
const fail = (s, cost) => {
  s.rep = Math.max(0, s.rep - cost);
  s.combo = 0;
};
const guests = ["Tony Dente","La Fisulena","Agustin","El marido de Pampita","Alberto Fernandez","Milei","Crisitna fernandez","Damian","Paloma","Mica","Franquito"];
const styles = ["Paciente","Con prisa","Generoso","Exigente"];
function arrive(s,o) {
  const available = guests.filter(n => !s.objects.some(t => t.guest === n));
  o.guest = Math.random()<.28 ? available[Math.floor(Math.random()*available.length)] : "";
  o.style = styles[Math.floor(Math.random()*styles.length)];
  const lane = o.x<500 ? 262 : o.x<800 ? 515 : 763;
  o.path = [[0,656],[lane,656],[lane,o.y-52],[o.x-46,o.y-52]];
  o.phase="walking";
  o.wait=o.trip=o.path.slice(1).reduce((d,[x,y],i)=>d+Math.abs(x-o.path[i][0])+Math.abs(y-o.path[i][1]),0)/185;
}
function customers(s, r, dt) {
  s.objects
    .filter((o) => o.phase)
    .forEach((o, i) => {
      if (o.phase === "closed" && i < r.count) {
        o.phase = "free";
        o.wait = i * 3;
      }
      o.wait -= dt;
      if (o.wait > 0) return;
      switch (o.phase) {
        case "free":
          if (r.rush === "descanso") { o.wait = 5; break; }
          arrive(s,o);
          break;
        case "walking":
          o.phase = "ask";
          o.limit = o.wait = r.patience * (o.style==="Paciente"?1.4:o.style==="Con prisa"?.75:1);
          o.order = Array.from(
            { length: Math.random() < r.double ? 2 : 1 },
            () => r.menu[Math.floor(Math.random() * r.menu.length)],
          );
          break;
        case "ask":
        case "order":
        case "eat":
          if (o.phase !== "eat") fail(s, o.style==="Exigente"?20:15);
          o.phase = "dirty"; o.guest="";
          o.order = []; o.bill = 0;
          o.wait = 30;
          break;
        case "dirty":
          fail(s, 5);
          o.wait = 30;
      }
    });
  if(s.fire){
    s.damage+=dt;
    while(s.damage>=3){
      fail(s,2);
      s.damage-=3;
    }
  }
  for (const slot of s.oven) {
    slot.wait -= dt;
    if(slot.wait <= -(slot.grace ?? 14)-8) s.fire=true;
    if (slot.wait <= -(slot.grace ?? 14) && !slot.burned) {
      slot.burned = true;
      fail(s, 3);
    }
  }
}
function table(s, p, o, room) {
  if (o.phase === "ask") {
    o.phase = "order";
    p.choice = o.order[0];
    return;
  }
  if (o.phase === "dirty") {
    while (o.dishes.length && p.bag.length < capacity(p)) p.bag.push({ dirty: o.dishes.shift() });
    if (!o.dishes.length) {
      o.phase = "free";
      o.wait = s.rush === "punta" ? 1 : s.rush === "descanso" ? 15 : 4;
    }
    return;
  }
  if (o.phase !== "order") return;
  const i = p.bag.findIndex((a) => a.ready && o.order.includes(a.name));
  if (i < 0) {
    if (p.bag.some((a) => a.ready)) fail(s, 5);
    return;
  }
  const { name } = p.bag.splice(i, 1)[0],
    food = menu[name];
  o.order.splice(o.order.indexOf(name), 1);
  o.dishes.push(food.dish);
  o.bill = (o.bill || 0) + food.price;
  if (!o.order.length) {
    const before=s.cash;
    s.cash += o.bill + (o.style==="Generoso"?4:o.style==="Con prisa"?2:0); o.bill = 0;
    const fast = o.wait > o.limit * 0.55;
    s.combo = Math.min(4, s.combo + 1);
    s.cash += (fast ? 2 : 1) * s.combo;
    s.rep = Math.min(100, s.rep + (fast ? 5 : 2));
    o.paid=s.cash-before;
    o.paidAt=s.time;
    p.served++;
    s.served++;
    o.phase = "eat";
    o.wait = 5;
  }
}
function choices(s) {
  return [
    ...new Set(
      s.objects.filter((o) => o.phase === "order").flatMap((o) => o.order),
    ),
  ];
}
function select(s, p, k) {
  const list = choices(s);
  if (k.next || !list.includes(p.choice))
    p.choice = list[(list.indexOf(p.choice) + 1) % list.length] || "";
  const lots = Object.keys(batches);
  if (k.batch) p.lot = lots[(lots.indexOf(p.lot) + 1) % lots.length];
}
function wash(s, p, k, dt) {
  const i = p.bag.findIndex((a) => a.dirty);
  if (k.press && i >= 0) {
    for (let j = p.bag.length - 1; j >= 0; j--) if (p.bag[j].dirty) s.sink.push(p.bag.splice(j, 1)[0].dirty);
  }
  if (!k.use || !s.sink.length || s.washer) return;
  s.washer = p.id;
  s.wash +=
    (dt * (p.role === "Bachero" ? 1.4 : 1)) /
    { plato: 2, taza: 1.5, vaso: 1 }[s.sink[0]];
  if (s.wash >= 1) {
    s.clean[s.sink.shift()]++;
    s.wash = 0;
  }
}
function act(s, p, o, k, dt) {
  const bag = p.bag,
    room = bag.length < capacity(p);
  if (o.phase) {
    if (k.press) table(s, p, o, room);
    return;
  }
  if (o.label === "Basura") {
    if (k.press && bag.length) {
      const item=bag.shift();
      if(item.dirty || item.ready) s.sink.push(item.dirty || menu[item.name].dish);
    }
    return;
  }
  if (o.label === "Bacha") {
    if(s.broken){
      if(k.use && !s.washer){
        s.washer=p.id;
        s.repair=Math.min(1,s.repair+dt/3);
        if(s.repair>=1){
          s.broken=false;
          s.repair=0;
          s.breakAt=s.time+110+Math.random()*90;
        }
      }
      return;
    }
    wash(s, p, k, dt);
    return;
  }
  if (o.label === "Pase") {
    if (!k.press) return;
    const kitchen = p.y < o.y;
    const deposit = a => kitchen ? a.ready : a.dirty;
    if (bag.some(deposit)) {
      if(s.pass.length>=4) warn(s,p,"Pase lleno");
      while (s.pass.length < 4 && bag.some(deposit)) s.pass.push(bag.splice(bag.findIndex(deposit), 1)[0]);
    } else {
      const take = a => kitchen ? a.dirty : a.ready;
      while (bag.length < capacity(p) && s.pass.some(take)) bag.push(s.pass.splice(s.pass.findIndex(take), 1)[0]);
    }
    return;
  }
  if (o.label === "Depósito") {
    if (room && k.press) {
      if (p.choice && !batches[p.choice] && !s.stock[p.choice]) bag.unshift({ supply: p.choice });
      else bag.unshift({ lot: p.lot });
    }
    return;
  }
  const a = bag[0];
  if (a?.supply) {
    if (k.press && menu[a.supply]?.path[0] === o.label) { s.stock[a.supply] += 8; bag.shift(); }
    else if(k.press) warn(s,p,"Reponer en " + menu[a.supply]?.path[0]);
    return;
  }
  if (o.label === "Horno") {
    if(s.fire){
      if(k.use && !s.sprayer){
        s.sprayer=p.id;
        s.foam+=dt;
        if(s.foam>=3.999999){
          s.oven=s.oven.filter(v=>!v.burned);
          s.fire=false;
          s.foam=s.damage=0;
        }
      }
      return;
    }
    if (!k.press) return;
    const burnt=s.oven.findIndex(v=>v.burned);
    if(burnt>=0){s.oven.splice(burnt,1);return;}
    if (a && (a.prepared && a.lot || !a.ready && menu[a.name]?.path[a.step] === "Horno")) {
      if (s.oven.length < 3) {
        const [duration,grace]=a.lot?[15,14]:(cooking[a.name]||[8,5]);
        s.oven.push({ name: a.lot || a.name, item: bag.shift(), wait: duration, duration, grace });
      } else warn(s,p,"Horno lleno");
      return;
    }
    const i = s.oven.findIndex(v => v.burned || v.wait <= 0);
    if (i < 0) { warn(s,p,"Horno: aún no está listo"); return; }
    const v = s.oven[i];
    if (v.item.lot) s.stock[v.name] += batches[v.name][1];
    else {
      const dish = menu[v.name].dish;
      if (!room || !s.clean[dish]) { warn(s,p,!room?"Inventario lleno (3/3)":"Sin platos limpios"); return; }
      s.clean[dish]--;
      bag.unshift({ ...v.item, ready: true, step: v.item.step + 1 });
    }
    s.oven.splice(i, 1);
    return;
  }
  if (a?.lot) {
    if (o.label === "Preparación" && k.use && !a.prepared) {
      a.work = (a.work || 0) + dt / 3;
      p.progress = a.work;
      if (a.work >= 1) {
        a.prepared = true;
        p.progress = 0;
      }
    }
    return;
  }
  const pending = a?.name && !a.ready;
  const name = pending ? a.name : p.choice,
    recipe = menu[name],
    step = pending ? a.step : 0;
  if (!recipe || recipe.path[step] !== o.label) return;
  if (!pending && !room) { warn(s,p,"Inventario lleno (3/3)"); return; }
  const last = step === recipe.path.length - 1;
  if (last && !s.clean[recipe.dish]) { warn(s,p,({taza:"Sin tazas limpias",plato:"Sin platos limpios",vaso:"Sin vasos limpios"})[recipe.dish]); return; }
  if (!pending && s.stock[name] === 0) { warn(s,p,"Sin ingredientes"); return; }
  const duration = {
    Heladera: 0,
    Preparación: 2,
    Horno: 4,
    Hornillas: /Wok/.test(name) ? 8 : name === "Ñoquis" ? 5 : 7,
    Cafetera: 1.8,
    Tortas: 1,
    Bebidas: 2.5,
  }[o.label];
  if (duration) {
    if (!k.use) return;
    const bonus = ["Tortas", "Cafetera", "Bebidas"].includes(o.label)
      ? p.role === "Barra"
        ? 1.3
        : 1
      : p.role === "Cocina"
        ? 1.3
        : p.role === "Bachero"
          ? 1.15
          : 1;
    if (p.job !== name) {
      p.job = name;
      p.progress = 0;
    }
    p.progress += (dt * bonus) / duration;
    if (p.progress < 1) return;
  } else if (!k.press) return;
  p.progress = 0;
  if (!pending) {
    if (name in s.stock) s.stock[name]--;
    bag.unshift({ name });
  }
  bag[0].step = step + 1;
  if (last) {
    bag[0].ready = true;
    s.clean[recipe.dish]--;
  }
}
function discard(s, p) {
  if (!p.bag.length) return;
  const { distance } = require("./map");
  for (const r of [35, 48, 62]) for (let i = 0; i < 8; i++) {
    const x = p.x + Math.cos(i * Math.PI / 4) * r, y = p.y + Math.sin(i * Math.PI / 4) * r;
    if (x < 15 || x > 985 || y < 15 || y > 945 || s.objects.some(o => distance({x,y},o)<13) || s.players.some(o => Math.hypot(o.x-x,o.y-y)<30) || s.floor.some(o => Math.hypot(o.x-x,o.y-y)<28)) continue;
    const item=p.bag.shift();
    if (item.ready && ["taza","vaso"].includes(menu[item.name]?.dish)) {
      s.spills.push({x,y,work:0});
      s.floor.push({x,y,item:{dirty:menu[item.name].dish}});
    } else s.floor.push({x,y,item});
    return;
  }
}
module.exports = { capacity, customers, select, act, discard };
