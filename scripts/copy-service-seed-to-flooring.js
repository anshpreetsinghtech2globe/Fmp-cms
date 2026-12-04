"use strict";

const fs = require("fs");
const path = require("path");

const from = path.join(__dirname, "..", "src", "seed", "service-pages-data.js");
const to = path.join(__dirname, "..", "..", "fmp-flooring", "data", "service-pages-data.js");

fs.copyFileSync(from, to);
console.log(`[parity] Copied service-pages-data.js -> ${to}`);