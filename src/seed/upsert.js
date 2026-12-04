"use strict";

/**
 * Create or fully replace a Strapi single type (Master B sync).
 */
async function upsertSingleType(strapi, uid, data, label) {
  const existing = await strapi.documents(uid).findFirst({});

  if (existing?.documentId) {
    await strapi.documents(uid).update({
      documentId: existing.documentId,
      data,
      status: "published",
    });
    strapi.log.info(`[sync-master-b] Updated ${label}`);
    return existing.documentId;
  }

  const created = await strapi.documents(uid).create({
    data,
    status: "published",
  });
  strapi.log.info(`[sync-master-b] Created ${label}`);
  return created?.documentId ?? created?.id;
}

/**
 * Create or replace a collection entry matched by slug field.
 */
async function upsertBySlug(strapi, uid, slug, data, label) {
  const existing = await strapi.documents(uid).findFirst({
    filters: { slug },
  });

  if (existing?.documentId) {
    await strapi.documents(uid).update({
      documentId: existing.documentId,
      data,
      status: "published",
    });
    strapi.log.info(`[sync-master-b] Updated ${label} (${slug})`);
    return existing.documentId;
  }

  const created = await strapi.documents(uid).create({
    data,
    status: "published",
  });
  strapi.log.info(`[sync-master-b] Created ${label} (${slug})`);
  return created?.documentId ?? created?.id;
}

module.exports = {
  upsertSingleType,
  upsertBySlug,
};