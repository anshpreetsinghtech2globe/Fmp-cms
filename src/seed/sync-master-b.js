"use strict";

/**
 * Overwrites Strapi content from repo seed files (Master B = fmp-flooring fallbacks at 30782f9).
 *
 * Run once on staging after DB backup:
 *   npm run sync:master-b
 *
 * Remove FORCE_MASTER_B_SYNC from production after sync — do not leave on for every boot.
 */

const { upsertSingleType } = require("./upsert");
const {
  homepageSeed,
  aboutSeed,
  contactSeed,
  privacyPolicySeed,
  termsOfUseSeed,
  siteSettingSeed,
  sharedSectionSeed,
} = require("./content");
const { syncServicePagesFromMasterB } = require("./service-pages");
const { syncProjectsFromMasterB } = require("./projects");
const { syncCloseoutFromMasterB } = require("./closeout");
const { syncBathroomPagesFromMasterB } = require("./bathroom");
const { syncBlogBasicsFromMasterB } = require("./blog");

async function syncMasterB(strapi) {
  strapi.log.warn(
    "[sync-master-b] Overwriting CMS from Master B seed files. Back up the database first.",
  );

  await upsertSingleType(strapi, "api::homepage.homepage", homepageSeed, "Homepage");
  await upsertSingleType(strapi, "api::about.about", aboutSeed, "About");
  await upsertSingleType(strapi, "api::contact.contact", contactSeed, "Contact");
  await upsertSingleType(strapi, "api::privacy-policy.privacy-policy", privacyPolicySeed, "Privacy Policy");
  await upsertSingleType(strapi, "api::terms-of-use.terms-of-use", termsOfUseSeed, "Terms of Use");
  await upsertSingleType(strapi, "api::site-setting.site-setting", siteSettingSeed, "Site Settings");
  await upsertSingleType(strapi, "api::shared-section.shared-section", sharedSectionSeed, "Shared Sections");

  await syncServicePagesFromMasterB(strapi);
  await syncProjectsFromMasterB(strapi);
  await syncCloseoutFromMasterB(strapi);
  await syncBathroomPagesFromMasterB(strapi);
  await syncBlogBasicsFromMasterB(strapi);

  strapi.log.info("[sync-master-b] Finished. Compare staging site to Master B, then publish/deploy.");
}

module.exports = {
  syncMasterB,
};