"use strict";

const { custom, oneDay, gallery } = require("./bathroom-pages-data");
const { upsertSingleType } = require("./upsert");

function toSeedPayload(page) {
  const { seoTitle, seoDescription, ...content } = page;
  return { seoTitle, seoDescription, content };
}

async function seedSingleTypeIfEmpty(strapi, uid, data, label) {
  const existing = await strapi.documents(uid).findFirst({});
  if (existing?.documentId) {
    strapi.log.info(`[seed] Skipped ${label} (already exists)`);
    return;
  }

  await strapi.documents(uid).create({
    data,
    status: "published",
  });
  strapi.log.info(`[seed] Created and published ${label}`);
}

async function seedBathroomPages(strapi) {
  await seedSingleTypeIfEmpty(
    strapi,
    "api::custom-bathroom-remodel-page.custom-bathroom-remodel-page",
    toSeedPayload(custom),
    "Custom Bathroom Remodel Page",
  );
  await seedSingleTypeIfEmpty(
    strapi,
    "api::one-day-shower-remodel-page.one-day-shower-remodel-page",
    toSeedPayload(oneDay),
    "One-Day Shower Remodel Page",
  );
  await seedSingleTypeIfEmpty(
    strapi,
    "api::bathroom-gallery-page.bathroom-gallery-page",
    toSeedPayload(gallery),
    "Bathroom Gallery Page",
  );
}

async function syncBathroomPagesFromMasterB(strapi) {
  await upsertSingleType(
    strapi,
    "api::custom-bathroom-remodel-page.custom-bathroom-remodel-page",
    toSeedPayload(custom),
    "Custom Bathroom Remodel Page",
  );
  await upsertSingleType(
    strapi,
    "api::one-day-shower-remodel-page.one-day-shower-remodel-page",
    toSeedPayload(oneDay),
    "One-Day Shower Remodel Page",
  );
  await upsertSingleType(
    strapi,
    "api::bathroom-gallery-page.bathroom-gallery-page",
    toSeedPayload(gallery),
    "Bathroom Gallery Page",
  );
}

module.exports = { seedBathroomPages, syncBathroomPagesFromMasterB };