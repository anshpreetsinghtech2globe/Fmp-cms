#!/usr/bin/env node
"use strict";
/**
 * Seed the fmp-flooring 30782f9 design content into Strapi (idempotent).
 *
 *   node scripts/seed-30782f9.js --target-db=<DATABASE_NAME> [--dry-run] [--only=singles,services,projects,closeout,collections,legal]
 *
 * - Refuses to run unless --target-db matches the database Strapi is configured for.
 * - Only touches the fields listed in scripts/seed-30782f9/mapping.json; never blog, authors,
 *   leads, users, roles, tokens or admin settings. Nothing is deleted.
 * - Each document is compared with its published version first; unchanged documents are skipped,
 *   changed ones are updated and published.
 */
const fs = require("fs");
const path = require("path");
const { isDeepStrictEqual } = require("util");

const GROUPS = ["singles", "services", "projects", "closeout", "collections", "legal"];
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.length ? v.join("=") : true];
  }),
);
const DRY = Boolean(args["dry-run"]);
const ONLY = args.only ? String(args.only).split(",").map((s) => s.trim()) : GROUPS;
for (const g of ONLY) if (!GROUPS.includes(g)) throw new Error(`Unknown group in --only: ${g}`);

const dir = path.join(__dirname, "seed-30782f9");
const mapping = JSON.parse(fs.readFileSync(path.join(dir, "mapping.json"), "utf8"));
const content = JSON.parse(fs.readFileSync(path.join(dir, "content.json"), "utf8"));
const PROTECTED = new Set(mapping.protectedUids);

const stats = {};
const log = [];
function count(group, key) {
  stats[group] = stats[group] || { updated: 0, created: 0, unchanged: 0, missing: 0 };
  stats[group][key] += 1;
}

/** Strip ids/documentIds/timestamps so components and JSON compare by content. */
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (["id", "documentId", "__component", "createdAt", "updatedAt", "publishedAt", "locale"].includes(k)) continue;
      out[k] = clean(v);
    }
    return out;
  }
  return value === undefined ? null : value;
}

function changedFields(current, desired) {
  return Object.keys(desired).filter((k) => !isDeepStrictEqual(clean(current?.[k] ?? null), clean(desired[k] ?? null)));
}

async function apply(strapi, group, uid, doc, desired, label, populate) {
  if (PROTECTED.has(uid)) throw new Error(`Refusing to write protected type ${uid}`);
  const diff = changedFields(doc, desired);
  if (!diff.length) return count(group, "unchanged");
  log.push(`${DRY ? "[dry-run] " : ""}${group}: ${label} -> ${diff.join(", ")}`);
  count(group, doc ? "updated" : "created");
  if (DRY) return;
  const docs = strapi.documents(uid);
  let documentId = doc?.documentId;
  if (documentId) {
    await docs.update({ documentId, data: desired, populate });
  } else {
    documentId = (await docs.create({ data: desired })).documentId;
  }
  await docs.publish({ documentId });
}

const findPublished = (strapi, uid, opts = {}) => strapi.documents(uid).findMany({ status: "published", limit: 1000, ...opts });

async function seedSingles(strapi) {
  for (const [uid, fields] of Object.entries(mapping.groups.singles.fields)) {
    const src = content.singles[uid];
    if (!src) throw new Error(`content.json has no singles entry for ${uid}`);
    const desired = Object.fromEntries(fields.map((f) => [f, src[f] ?? null]));
    const doc = await strapi.documents(uid).findFirst({ status: "published" });
    await apply(strapi, "singles", uid, doc, desired, uid);
  }
}

async function seedServices(strapi) {
  const { uid, fields } = mapping.groups.services;
  const rows = await findPublished(strapi, uid);
  for (const [slug, src] of Object.entries(content.servicePages)) {
    const doc = rows.find((r) => r.slug === slug);
    if (!doc) { count("services", "missing"); log.push(`services: no CMS service page for slug ${slug} (skipped)`); continue; }
    const desired = Object.fromEntries(fields.map((f) => [f, src[f] ?? null]));
    await apply(strapi, "services", uid, doc, desired, `service-page ${slug}`);
  }
}

const norm = (s) => String(s || "").trim().toLowerCase();

async function seedProjects(strapi) {
  const { uid } = mapping.groups.projects;
  const rows = await findPublished(strapi, uid, { populate: { details: true, galleryPaths: true } });
  for (const type of ["commercial", "residential"]) {
    const typed = rows.filter((r) => r.type === type);
    const used = new Set();
    for (const src of content.projects[type]) {
      const doc =
        (src.slug && typed.find((r) => r.slug === src.slug)) ||
        typed.find((r) => !used.has(r.documentId) && norm(r.listTitle || r.title) === norm(src.cardTitle));
      if (!doc) { count("projects", "missing"); log.push(`projects: no CMS ${type} row for ${src.slug || src.cardTitle} (skipped)`); continue; }
      used.add(doc.documentId);
      const desired = {
        sortOrder: src.sortOrder ?? null,
        showInListing: src.showInListing,
        hasDetailPage: src.hasDetailPage,
      };
      if (src.cardTitle !== undefined) Object.assign(desired, { listTitle: src.cardTitle, listImage: src.listImage ?? null, badge: src.badge ?? null });
      if (src.galleryPaths) {
        const labels = new Set(src.details.map((d) => d.label));
        const extra = (doc.details || [])
          .filter((d) => d.label && d.value && !labels.has(d.label))
          .map((d) => ({ label: d.label, value: d.value }));
        Object.assign(desired, {
          title: src.title,
          description: src.description,
          image: src.image ?? null,
          details: [...src.details, ...extra],
          galleryPaths: src.galleryPaths,
        });
        if (src.cardTitle === undefined) desired.listTitle = src.listTitle;
      }
      await apply(strapi, "projects", uid, doc, desired, `${type}/${doc.slug}`, { details: true, galleryPaths: true });
    }
    // Rows outside the 30782f9 listing (e.g. project_test) are only hidden. They are updated in place on
    // both draft and published rows (no re-publish), so incomplete rows without a cover are not blocked
    // by the project publish validation and no unrelated draft edits get published.
    for (const doc of typed.filter((r) => !used.has(r.documentId))) {
      if (doc.showInListing === false) { count("projects", "unchanged"); continue; }
      log.push(`${DRY ? "[dry-run] " : ""}projects: ${type}/${doc.slug} (not in 30782f9 listing) -> showInListing (in place)`);
      count("projects", "updated");
      if (!DRY) await strapi.db.query(uid).updateMany({ where: { documentId: doc.documentId }, data: { showInListing: false } });
    }
  }
}

async function seedCloseout(strapi) {
  const { uid, fields } = mapping.groups.closeout;
  const rows = await findPublished(strapi, uid);
  for (const [slug, src] of Object.entries(content.closeout)) {
    const doc = rows.find((r) => r.slug === slug);
    if (!doc) { count("closeout", "missing"); log.push(`closeout: no CMS product ${slug} (skipped)`); continue; }
    const desired = Object.fromEntries(fields.map((f) => [f, src[f] ?? null]));
    await apply(strapi, "closeout", uid, doc, desired, `closeout-product ${slug}`);
  }
}

async function seedCollections(strapi) {
  const { uid, fields } = mapping.groups.collections;
  const rows = await findPublished(strapi, uid);
  for (const [slug, src] of Object.entries(content.collections)) {
    const doc = rows.find((r) => r.slug === slug);
    if (!doc) { count("collections", "missing"); log.push(`collections: no CMS collection ${slug} (skipped)`); continue; }
    const desired = Object.fromEntries(fields.map((f) => [f, src[f] ?? null]));
    await apply(strapi, "collections", uid, doc, desired, `closeout-collection ${slug}`);
  }
}

async function seedLegal(strapi) {
  const { uid } = mapping.groups.legal;
  const populate = { blocks: { populate: { paragraphs: true, bullets: true, closingParagraphs: true } } };
  const doc = await strapi.documents(uid).findFirst({ status: "published", populate });
  if (!doc) { count("legal", "missing"); return; }
  const items = (list) => (list || []).map((t) => ({ value: t.value }));
  const blocks = [];
  for (const b of doc.blocks || []) {
    const prev = blocks[blocks.length - 1];
    const loose = !b.heading && !(b.bullets || []).length && !(b.closingParagraphs || []).length;
    if (loose && prev && prev.bullets.length) {
      prev.closingParagraphs.push(...items(b.paragraphs));
      continue;
    }
    blocks.push({ heading: b.heading ?? null, paragraphs: items(b.paragraphs), bullets: items(b.bullets), closingParagraphs: items(b.closingParagraphs) });
  }
  await apply(strapi, "legal", uid, doc, { blocks }, "privacy-policy blocks", populate);
}

async function main() {
  const { createStrapi, compileStrapi } = require("@strapi/strapi");
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = "warn";
  try {
    const dbName = strapi.config.get("database.connection.connection.database");
    if (!args["target-db"] || args["target-db"] !== dbName) {
      throw new Error(`Refusing to run: pass --target-db=<configured database name> (configured database does not match).`);
    }
    console.log(`seed-30782f9: database ${dbName}; groups ${ONLY.join(",")}${DRY ? " (dry run, no writes)" : ""}`);
    const runners = { singles: seedSingles, services: seedServices, projects: seedProjects, closeout: seedCloseout, collections: seedCollections, legal: seedLegal };
    for (const g of ONLY) await runners[g](strapi);
    for (const line of log) console.log(line);
    console.log("SUMMARY " + JSON.stringify(stats));
  } finally {
    await strapi.destroy();
  }
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(`seed-30782f9 failed: ${error.message}`);
  process.exit(1);
});
