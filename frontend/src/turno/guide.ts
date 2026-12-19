import type { Item, Player, State } from "./turno";

export function itemName(a?: Item) {
  if (!a) return "Manos libres";
  if (a.dirty)
    return (
      {
        plato: "Plato sucio",
        vaso: "Vaso sucio",
        taza: "Taza sucia",
      } as Record<string, string>
    )[a.dirty];
  return a.lot ? "Lote de " + a.lot.toLowerCase() : a.name || "";
}
export function guide(s: State, p: Player) {
  const here = s.objects[p.target ?? -1]?.label;
  const a = p.bag[0];
  const orders = s.objects.filter((o) => o.phase === "order");
  const ask = s.objects.find((o) => o.phase === "ask");
  const clear = s.objects.find((o) => o.phase === "dirty");
  const forFood = (name?: string) =>
    orders.find((o) => o.order.includes(name || ""));
  const selected = forFood(p.choice);
  const priority = selected?.label || "";
  const go = (dest: string, action: string, subject = "", hint = "") => ({
    dest,
    subject,
    hint,
    priority,
    title:
      here === dest
        ? action
        : dest.startsWith("Mesa")
          ? "Ve a la " + dest.toLowerCase()
          : "Ve a " + dest,
    explain: here === dest ? hint : action,
  });
  const notice = (title: string, explain: string, subject = "") => ({
    dest: "",
    title,
    explain,
    subject,
    priority,
    hint: "",
  });
  if (a?.dirty)
    return go(
      "Bacha",
      "Pulsa E para dejarlo",
      "Vajilla sucia",
      "Mantén E para lavar",
    );
  if (a?.ready) {
    const table = forFood(a.name);
    if (table)
      return go(table.label, "Pulsa E para servir", a.name, table.label);
    return notice("Sin pedido para esto", "X para descartar", a.name);
  }
  if (a?.lot) {
    if (
      p.choice &&
      a.lot !== p.choice &&
      ["Cafetera", "Tortas", "Bebidas", "Heladera"].includes(here || "")
    )
      return notice("Manos ocupadas", "X para descartar el lote", p.choice);
    if (a.prepared && s.oven)
      return s.oven.wait > 0
        ? notice("Horno ocupado", "Espera " + Math.ceil(s.oven.wait) + " s")
        : go("Horno", "Pulsa E para retirar");
    return a.prepared
      ? go("Horno", "Pulsa E para hornear", a.lot, "Tardará 15 segundos")
      : go(
          "Preparación",
          "Mantén E para preparar",
          a.lot,
          "X para descartar el lote",
        );
  }
  if (s.oven && s.oven.wait <= 0)
    return go(
      "Horno",
      "Pulsa E para retirar",
      s.oven.name,
      "Guarda el lote a tiempo",
    );
  if (!a && here === "Bacha" && s.sink.length)
    return go(
      "Bacha",
      "Mantén E para lavar",
      "Vajilla sucia",
      "Suelta E para parar",
    );
  if (!a && s.pass.length && p.y > 423 && forFood(s.pass[0].name))
    return go(
      "Pase",
      "Pulsa E para recoger",
      s.pass[0].name,
      "Después, sirve en mesa",
    );
  if (a?.name && !forFood(a.name))
    return notice("Pedido caducado", "X para descartar", a.name);
  if (!a && p.choice && s.stock[p.choice] === 0) {
    if (s.oven?.name === p.choice)
      return notice(
        "Horneando…",
        "Faltan " + Math.ceil(s.oven.wait) + " s",
        p.choice,
      );
    return p.lot === p.choice
      ? go(
          "Depósito",
          "Pulsa E para reponer",
          p.choice,
          "Después, ve a Preparación",
        )
      : notice("Sin existencias", "B hasta elegir este lote", p.choice);
  }
  if (p.route.length) {
    const dest = p.route[0];
    if (dest === "Horno" && s.oven)
      return notice("Horno ocupado", "Espera " + Math.ceil(s.oven.wait) + " s");
    const dish =
      dest === "Cafetera" ? "taza" : dest === "Bebidas" ? "vaso" : "plato";
    if (p.route.length === 1 && !s.clean[dish]) {
      if (a) return notice("Falta vajilla", "Pide ayuda o descarta con X");
      if (s.sink.length)
        return go("Bacha", "Mantén E para lavar", "Falta vajilla");
      if (clear)
        return go(clear.label, "Pulsa E para recoger", "Falta vajilla");
      return notice("Falta vajilla", "Espera una mesa libre");
    }
    return go(
      dest,
      dest === "Heladera" ? "Pulsa E para recoger" : "Mantén E para preparar",
      a?.name || p.choice,
      dest === "Heladera" ? "Recoge los ingredientes" : "Hasta llenar la barra",
    );
  }
  if (ask)
    return go(
      ask.label,
      "Pulsa E para tomar nota",
      "Nuevo cliente",
      "Averigua qué quiere",
    );
  if (clear)
    return go(
      clear.label,
      "Pulsa E para recoger",
      "Mesa sucia",
      "Lleva la vajilla a la bacha",
    );
  if (s.sink.length) return go("Bacha", "Mantén E para lavar", "Vajilla sucia");
  return notice("Todo al día", "Espera al siguiente cliente");
}
