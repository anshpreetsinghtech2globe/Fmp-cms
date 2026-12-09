#!/usr/bin/env node
"use strict";
/**
 * FS-13 technical SEO content (idempotent). Applies the SEO doc's image ALT texts and the
 * One-Day Shower meta title/description, then publishes the touched documents.
 *
 *   node scripts/seo-fs13.js --target-db=<DATABASE_NAME> [--dry-run]
 *
 * - JSON content (homepage/about/service-pages pageContent, bathroom pages content,
 *   site-setting layoutContent): sets only the listed ALT keys at exact paths; parents must exist.
 * - projects: sets the new imageAlt field on the 46 commercial listing rows.
 * - one-day-shower-remodel-page: seoTitle / seoDescription.
 * A document whose draft already differs from its published version is skipped (never
 * publishes someone else's pending edits). Nothing is created, unpublished or deleted.
 */
const fs = require("fs");
const path = require("path");
const { isDeepStrictEqual } = require("util");

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.length ? v.join("=") : true];
  }),
);
const DRY = Boolean(args["dry-run"]);
const desired = JSON.parse(fs.readFileSync(path.join(__dirname, "seo-fs13", "desired.json"), "utf8"));

const UID = {
  homepage: "api::homepage.homepage",
  about: "api::about.about",
  "site-setting": "api::site-setting.site-setting",
  "custom-bathroom-remodel-page": "api::custom-bathroom-remodel-page.custom-bathroom-remodel-page",
  "one-day-shower-remodel-page": "api::one-day-shower-remodel-page.one-day-shower-remodel-page",
  "bathroom-gallery-page": "api::bathroom-gallery-page.bathroom-gallery-page",
  "service-pages": "api::service-page.service-page",
};
const PROJECT = "api::project.project";
const SKIP = new Set(["id", "documentId", "createdAt", "updatedAt", "publishedAt", "locale", "createdBy", "updatedBy", "localizations"]);
const stats = { docsUpdated: 0, docsUnchanged: 0, docsSkippedPendingDraft: 0, keysChanged: 0, keysUnchanged: 0, pathMissing: 0, projectsUpdated: 0, projectsUnchanged: 0, projectsMissing: 0 };
const log = [];

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) if (!SKIP.has(k)) out[k] = clean(v);
    return out;
  }
  return value;
}

async function loadPair(strapi, uid, slug, populate) {
  const q = slug ? { filters: { slug } } : {};
  const pub = await strapi.documents(uid).findFirst({ ...q, status: "published", populate });
  const draft = await strapi.documents(uid).findFirst({ ...q, status: "draft", populate });
  return { pub, draft };
}

async function applyJsonDocs(strapi) {
  const groups = new Map();
  for (const e of desired.edits) {
    const key = `${e.entry}|${e.slug || ""}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  const seo = desired.seo;
  if (!groups.has(`${seo.entry}|`)) groups.set(`${seo.entry}|`, []);

  for (const [key, edits] of groups) {
    const [entry, slug] = key.split("|");
    const uid = UID[entry];
    const label = slug ? `${entry}/${slug}` : entry;
    const { pub, draft } = await loadPair(strapi, uid, slug || null, undefined);
    if (!pub || !draft) throw new Error(`${label}: published or draft version not found`);
    if (!isDeepStrictEqual(clean(pub), clean(draft))) {
      stats.docsSkippedPendingDraft++;
      log.push(`SKIP ${label}: draft has unpublished changes; not touched`);
      continue;
    }
    const data = {};
    let changed = 0;
    for (const e of edits) {
      const field = e.path[0];
      if (!data[field]) data[field] = structuredClone(pub[field]);
      let obj = data[field];
      const parents = e.path.slice(1, -1);
      let ok = true;
      for (const p of parents) {
        if (obj == null || typeof obj !== "object" || !(p in obj)) { ok = false; break; }
        obj = obj[p];
      }
      if (!ok || obj == null || typeof obj !== "object" || Array.isArray(obj)) {
        stats.pathMissing++;
        log.push(`MISSING ${label}: ${e.path.join(".")}`);
        continue;
      }
      const k = e.path[e.path.length - 1];
      if (obj[k] === e.value) { stats.keysUnchanged++; continue; }
      log.push(`${DRY ? "[dry-run] " : ""}${label}: ${e.path.join(".")}: ${JSON.stringify(obj[k] ?? null)} -> ${JSON.stringify(e.value)}`);
      obj[k] = e.value;
      stats.keysChanged++;
      changed++;
    }
    if (entry === seo.entry) {
      for (const f of ["seoTitle", "seoDescription"]) {
        if (pub[f] === seo[f]) { stats.keysUnchanged++; continue; }
        log.push(`${DRY ? "[dry-run] " : ""}${label}: ${f}: ${JSON.stringify(pub[f])} -> ${JSON.stringify(seo[f])}`);
        data[f] = seo[f];
        stats.keysChanged++;
        changed++;
      }
    }
    if (!changed) { stats.docsUnchanged++; continue; }
    stats.docsUpdated++;
    if (DRY) continue;
    await strapi.documents(uid).update({ documentId: pub.documentId, data });
    await strapi.documents(uid).publish({ documentId: pub.documentId });
  }
}

async function applyProjects(strapi) {
  if (!strapi.contentType(PROJECT).attributes.imageAlt) {
    throw new Error("project content type has no imageAlt attribute (deploy the schema change first)");
  }
  const populate = { details: true, galleryPaths: true, cover: true, cardImage: true, gallery: true };
  for (const p of desired.projects) {
    const pub = await strapi.documents(PROJECT).findOne({ documentId: p.documentId, status: "published", populate });
    const draft = await strapi.documents(PROJECT).findOne({ documentId: p.documentId, status: "draft", populate });
    if (!pub || !draft || pub.slug !== p.slug) { stats.projectsMissing++; log.push(`MISSING project ${p.slug}`); continue; }
    if (pub.imageAlt === p.imageAlt) { stats.projectsUnchanged++; continue; }
    if (!isDeepStrictEqual(clean(pub), clean(draft))) {
      stats.docsSkippedPendingDraft++;
      log.push(`SKIP project ${p.slug}: draft has unpublished changes; not touched`);
      continue;
    }
    log.push(`${DRY ? "[dry-run] " : ""}project ${p.slug}: imageAlt ${JSON.stringify(pub.imageAlt ?? null)} -> ${JSON.stringify(p.imageAlt)}`);
    stats.projectsUpdated++;
    if (DRY) continue;
    await strapi.documents(PROJECT).update({ documentId: p.documentId, data: { imageAlt: p.imageAlt } });
    await strapi.documents(PROJECT).publish({ documentId: p.documentId });
  }
}

async function main() {
  const { createStrapi, compileStrapi } = require("@strapi/strapi");
  const strapi = await createStrapi(await compileStrapi()).load();
  strapi.log.level = "warn";
  try {
    const dbName = strapi.config.get("database.connection.connection.database");
    if (!args["target-db"] || args["target-db"] !== dbName) {
      throw new Error("Refusing to run: pass --target-db=<configured database name> (configured database does not match).");
    }
    console.log(`seo-fs13: database ${dbName}${DRY ? " (dry run, no writes)" : ""}`);
    await applyJsonDocs(strapi);
    await applyProjects(strapi);
    for (const line of log) console.log(line);
    console.log("SUMMARY " + JSON.stringify(stats));
  } finally {
    await strapi.destroy();
  }
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});
