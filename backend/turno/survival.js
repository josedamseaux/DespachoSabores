const { menu } = require("./menu");
module.exports = {
  rules(time, n) {
    const wave = Math.min(8, 1 + Math.floor(time / 180));
    const cycle = time % 120;
    const rush = time < 50 ? "normal" : cycle >= 100 ? "descanso" : cycle >= 60 ? "punta" : cycle >= 50 ? "aviso" : "normal";
    return {
      rush,
      wave,
      count: Math.max(
        1,
        [2, 3, 4, 4, 5, 6, 7, 7][wave - 1] - Math.floor((4 - n) / 2),
      ),
      patience:
        Math.max(48, 100 - 6 * wave - Math.max(0, time - 1260) / 25) +
        16 * (4 - n),
      menu: Object.keys(menu).filter((name) => menu[name].wave <= wave),
      double: wave < 3 ? 0 : Math.min(0.85, 0.15 + (time - 360) / 1600),
    };
  },
  finished: (s) => s.rep <= 0,
};
