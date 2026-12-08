#!/usr/bin/env node
"use strict";
/**
 * Idempotent sync of in-stock specials to the WordPress VISIBLE specials page
 * (https://fmpflooring.com/flooring/specials/), keeping the IP card design.
 *
 *   node scripts/sync-wp-specials.js --target-db=<DATABASE_NAME> [--dry-run] [--only=products,hide,remove]
 *
 * - products: existing rows only get sortOrder, priceLines, (if different) collections and, only when the row is flagged updateImage, legacyImageUrl; new rows
 *   (10 products) are created with full data. Names/specs/images/tags/badges/blurbs of existing rows are untouched.
 * - hide:     unpublishes the Luxe Elite collection (reversible: publish it again). No products touched.
 * - remove:   unpublishes + unlinks Elkton Pine. Nothing is ever deleted.
 * Never touches blog, authors, leads, users, tokens, admin settings or collection titles/descriptions.
 */
const fs = require("fs");
const path = require("path");
const { isDeepStrictEqual } = require("util");

const GROUPS = ["products", "hide", "remove"];
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.length ? v.join("=") : true];
  }),
);
const DRY = Boolean(args["dry-run"]);
const ONLY = args.only ? String(args.only).split(",").map((s) => s.trim()) : GROUPS;
for (const g of ONLY) if (!GROUPS.includes(g)) throw new Error("Unknown --only group: " + g);

const desired = JSON.parse(fs.readFileSync(path.join(__dirname, "sync-wp-specials", "desired.json"), "utf8"));
const HIDDEN = new Set(desired.hideCollections.map((c) => c.slug));
const PRODUCT = "api::closeout-product.closeout-product";
const COLLECTION = "api::closeout-collection.closeout-collection";
const stats = {};
const log = [];
const count = (g, k) => {
  stats[g] = stats[g] || { updated: 0, created: 0, unchanged: 0, missing: 0 };
  stats[g][k] = (stats[g][k] || 0) + 1;
};
const lines = (list) =>
  (list || []).map((l) => ({ collection: l.collection ?? null, label: l.label ?? null, value: l.value ?? null }));
const visibleSlugs = (slugs) => [...slugs].filter((s) => !HIDDEN.has(s)).sort();

async function main() {
  const { createStrapi, compileStrapi } = require("@strapi/strapi");
  const strapi = await createStrapi(await compileStrapi()).load();
  strapi.log.level = "warn";
  try {
    const dbName = strapi.config.get("database.connection.connection.database");
    if (!args["target-db"] || args["target-db"] !== dbName) {
      throw new Error("Refusing to run: pass --target-db=<configured database name> (configured database does not match).");
    }
    console.log(`sync-wp-specials: database ${dbName}; groups ${ONLY.join(",")}${DRY ? " (dry run, no writes)" : ""}`);
    if (ONLY.includes("products")) await syncProducts(strapi);
    if (ONLY.includes("hide")) await hideCollections(strapi);
    if (ONLY.includes("remove")) await removeProducts(strapi);
    for (const line of log) console.log(line);
    console.log("SUMMARY " + JSON.stringify(stats));
  } finally {
    await strapi.destroy();
  }
}

async function syncProducts(strapi) {
  const colRows = await strapi.documents(COLLECTION).findMany({ status: "draft", limit: 100 });
  const colId = Object.fromEntries(colRows.map((c) => [c.slug, c.documentId]));
  for (const p of desired.products) for (const s of p.collections) if (!colId[s]) throw new Error(`Unknown collection ${s} for ${p.slug}`);

  const populate = { collections: true, priceLines: true };
  const pub = await strapi.documents(PRODUCT).findMany({ status: "published", limit: 500, populate });
  const drafts = await strapi.documents(PRODUCT).findMany({ status: "draft", limit: 500, populate });

  for (const src of desired.products) {
    const doc = pub.find((r) => r.slug === src.slug);
    const draftOnly = !doc && drafts.find((r) => r.slug === src.slug);
    if (draftOnly) { count("products", "missing"); log.push(`products: ${src.slug} exists only as an unpublished draft (skipped)`); continue; }

    const wantLines = lines(src.priceLines);
    if (!doc) {
      log.push(`${DRY ? "[dry-run] " : ""}products: ${src.slug} -> (new) ${src.collections.join(",")} sort ${src.sortOrder} prices ${wantLines.length}`);
      count("products", "created");
      if (DRY) continue;
      const created = await strapi.documents(PRODUCT).create({
        data: {
          name: src.name, slug: src.slug, specs: src.specs, legacyImageUrl: src.legacyImageUrl, stockName: src.stockName,
          detailHref: src.detailHref, sortOrder: src.sortOrder, clearance: Boolean(src.clearance), isNew: Boolean(src.isNew),
          tags: src.tags.map((value) => ({ value })), detailContent: src.detailContent || null,
          priceLines: wantLines, collections: { set: src.collections.map((s) => colId[s]) },
        },
      });
      await strapi.documents(PRODUCT).publish({ documentId: created.documentId });
      continue;
    }

    const data = {};
    const diff = [];
    if ((doc.sortOrder ?? null) !== src.sortOrder) { data.sortOrder = src.sortOrder; diff.push("sortOrder"); }
    if (!isDeepStrictEqual(lines(doc.priceLines), wantLines)) { data.priceLines = wantLines; diff.push("priceLines"); }
    if (src.updateImage && src.legacyImageUrl && doc.legacyImageUrl !== src.legacyImageUrl) { data.legacyImageUrl = src.legacyImageUrl; diff.push("legacyImageUrl"); }
    const haveCols = visibleSlugs((doc.collections || []).map((c) => c.slug));
    if (!isDeepStrictEqual(haveCols, visibleSlugs(src.collections))) {
      data.collections = { set: src.collections.map((s) => colId[s]) }; diff.push("collections");
    }
    if (!diff.length) { count("products", "unchanged"); continue; }
    log.push(`${DRY ? "[dry-run] " : ""}products: ${src.slug} -> ${diff.join(", ")}`);
    count("products", "updated");
    if (DRY) continue;
    await strapi.documents(PRODUCT).update({ documentId: doc.documentId, data });
    await strapi.documents(PRODUCT).publish({ documentId: doc.documentId });
  }
}

async function hideCollections(strapi) {
  const pub = await strapi.documents(COLLECTION).findMany({ status: "published", limit: 100 });
  for (const h of desired.hideCollections) {
    const doc = pub.find((c) => c.slug === h.slug);
    if (!doc) { count("hide", "unchanged"); continue; }
    log.push(`${DRY ? "[dry-run] " : ""}hide: collection ${h.slug} unpublish (${h.reason})`);
    count("hide", "updated");
    if (!DRY) await strapi.documents(COLLECTION).unpublish({ documentId: doc.documentId });
  }
}

async function removeProducts(strapi) {
  const pub = await strapi.documents(PRODUCT).findMany({ status: "published", limit: 500, populate: { collections: true } });
  for (const r of desired.remove) {
    const doc = pub.find((p) => p.slug === r.slug);
    if (!doc) { count("remove", "unchanged"); continue; }
    log.push(`${DRY ? "[dry-run] " : ""}remove: ${r.slug} unlink + unpublish (${r.reason})`);
    count("remove", "updated");
    if (DRY) continue;
    await strapi.documents(PRODUCT).update({ documentId: doc.documentId, data: { collections: { set: [] } } });
    await strapi.documents(PRODUCT).unpublish({ documentId: doc.documentId });
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error("sync-wp-specials failed: " + e.message); process.exit(1); });
