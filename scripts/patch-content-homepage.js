"use strict";
const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "../src/seed/content.js");
let t = fs.readFileSync(p, "utf8");
const s = t.indexOf("const homepageSeed = {");
const e = t.indexOf("const aboutSeed = {");
if (s < 0 || e < 0) throw new Error("markers not found");
t =
  t.slice(0, s) +
  'const { homepageSeed } = require("./homepage-data");\n\n' +
  t.slice(e);
fs.writeFileSync(p, t);
console.log("Patched content.js");