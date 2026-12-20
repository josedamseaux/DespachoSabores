// Nombre, precio, ronda, vajilla, secuencia de estaciones. Toda la carta es sin gluten.
const steps = {
  F: "Heladera",
  P: "Preparación",
  H: "Horno",
  S: "Hornillas",
  C: "Cafetera",
  B: "Bebidas",
  T: "Tortas",
};
const rows = [
  ["Pan de cada día", 5, 1, "plato", "FH"],
  ["Yogurt con granola", 6, 1, "plato", "FP"],
  ["Avocado toast", 9, 3, "plato", "FPH"],
  ["Tostado jamón y queso", 8, 3, "plato", "FPH"],
  ["Pollo crocante", 15, 2, "plato", "FPS"],
  ["Hamburguesa", 14, 4, "plato", "FPS"],
  ["Tarta de calabaza", 11, 5, "plato", "FH"],
  ["Tarta de vegetales", 11, 5, "plato", "FH"],
  ["Wok de arroz yamaní", 13, 6, "plato", "FPS"],
  ["Wok de ternera", 16, 6, "plato", "FPS"],
  ["Wok de pollo", 15, 6, "plato", "FPS"],
  ["Ñoquis", 14, 2, "plato", "FS"],
  ["Papas al horno", 8, 2, "plato", "FPH"],
  ["Moussaka", 18, 3, "plato", "FH"],
  ["Bombón de café", 7, 2, "plato", "T"],
  ["Carrot cake", 6, 2, "plato", "T"],
  ["Lemon pie", 6, 2, "plato", "T"],
  ["Torta de frutos rojos", 6, 1, "plato", "T"],
  ["Rogel", 7, 2, "plato", "T"],
  ["Espresso", 3, 1, "taza", "C"],
  ["Café con leche", 5, 2, "taza", "C"],
  ["Cortado", 4, 2, "taza", "C"],
  ["Pomelada, jengibre y menta", 6, 5, "vaso", "B"],
  ["Licuado natural", 6, 5, "vaso", "B"],
  ["Jugo exprimido", 5, 3, "vaso", "B"],
];
const menu = Object.fromEntries(
  rows.map(([name, price, wave, dish, path]) => [
    name,
    { price, wave, dish, path: [...path].map((x) => steps[x]) },
  ]),
);
const batches = {
  "Tarta de calabaza": [4, 6],
  "Tarta de vegetales": [4, 6],
  Moussaka: [2, 4],
};
function inventory() {
  return Object.fromEntries(
    Object.keys(menu).map(name => [name, batches[name]?.[0] ?? 8]),
  );
}
const cooking = {"Pan de cada día":[6,5],"Avocado toast":[9,5],"Tostado jamón y queso":[8,4],"Tarta de calabaza":[12,6],"Tarta de vegetales":[11,6],Moussaka:[15,7],"Papas al horno":[10,5]};
module.exports = { menu, batches, inventory, cooking };
