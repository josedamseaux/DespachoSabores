const modes = new Map([
  ["survival", require("../survival")],
  ["tips", require("./tips")],
  ["manager", require("./manager")],
  ["chain", require("./chain")],
  ["birthday", require("./birthday")],
]);
module.exports = modes;
