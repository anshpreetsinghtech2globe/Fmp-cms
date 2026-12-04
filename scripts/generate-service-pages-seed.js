"use strict";

/**
 * Builds src/seed/service-pages-data.js from committed fmp-flooring service page.js files.
 * Run: node scripts/generate-service-pages-seed.js
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const FLOORING = path.resolve(__dirname, "../../fmp-flooring");
const EXTRACT = path.join(FLOORING, "scripts", "extract-service-page-data.mjs");
const OUT = path.resolve(__dirname, "../src/seed/service-pages-data.js");

const SLUGS = [
  "lvp",
  "hardwood",
  "laminate",
  "rubber",
  "ceramic",
  "carpet-tile",
  "broadloom-carpet",
  "vct",
];

function extract(slug) {
  const json = execFileSync(process.execPath, [EXTRACT, slug], {
    cwd: FLOORING,
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(json);
}

function compact(value) {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const arr = value.map(compact).filter((item) => item !== undefined);
    return arr.length ? arr : undefined;
  }
  if (typeof value === "object") {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      const next = compact(val);
      if (next !== undefined) out[key] = next;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (value === "") return undefined;
  return value;
}

function normalizeForSeed(entry) {
  const e = compact(entry);
  if (e.hero?.formServices) {
    e.hero.formServices = e.hero.formServices;
  }
  if (e.intro?.paragraphs && Array.isArray(e.intro.paragraphs)) {
    e.intro.paragraphs = e.intro.paragraphs.map((p) =>
      typeof p === "string" ? p : p?.value ?? p,
    );
  }
  if (e.tips?.tips) {
    e.tips.tips = e.tips.tips.map((t) => {
      if (typeof t === "string") return t;
      if (t?.title && t?.description) return `${t.title}\n${t.description}`;
      return t?.value ?? t?.description ?? String(t);
    });
  }
  if (e.applications?.items) {
    e.applications.items = e.applications.items.map((t) =>
      typeof t === "string" ? t : t?.value ?? t,
    );
  }
  if (e.install?.services) {
    e.install.services = e.install.services.map((t) =>
      typeof t === "string" ? t : t?.value ?? t,
    );
  }
  if (e.compare?.columns) {
    e.compare.columns = e.compare.columns.map((t) =>
      typeof t === "string" ? t : t?.value ?? t,
    );
  }
  if (e.compare?.rows) {
    e.compare.rows = e.compare.rows.map((row) => ({
      feature: row.feature,
      values: (row.values || []).map((val) =>
        typeof val === "boolean" || typeof val === "number" ? String(val) : val,
      ),
    }));
  }
  return e;
}

const pages = SLUGS.map((slug) => normalizeForSeed(extract(slug)));

const file = `/* Auto-generated from fmp-flooring HEAD service pages — do not edit by hand. Run: npm run generate:service-pages-seed */

module.exports = {
  servicePagesSeed: ${JSON.stringify(pages, null, 2)},
};
`;

fs.writeFileSync(OUT, file, "utf8");
console.log(`[generate] Wrote ${OUT} (${pages.length} pages)`);