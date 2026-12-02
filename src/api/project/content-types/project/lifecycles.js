"use strict";

const { errors } = require("@strapi/utils");
const { ValidationError } = errors;

const UID = "api::project.project";

function mediaIsSet(value) {
  if (value == null) return false;
  if (typeof value === "object") {
    return Boolean(value.id ?? value.documentId ?? value.url);
  }
  return Boolean(value);
}

function isPublishing(data) {
  if (data?.status === "published") return true;
  if (data?.publishedAt) return true;
  return false;
}

function hasLegacyImagePaths(data, existing) {
  const image = data?.image !== undefined ? data.image : existing?.image;
  const listImage = data?.listImage !== undefined ? data.listImage : existing?.listImage;
  return Boolean(String(image || "").trim() || String(listImage || "").trim());
}

function hasCoverMedia(data, existing) {
  const cover = data?.cover !== undefined ? data.cover : existing?.cover;
  return mediaIsSet(cover);
}

async function loadExisting(documentId) {
  if (!documentId) return null;
  try {
    return await strapi.documents(UID).findOne({
      documentId,
      fields: ["image", "listImage", "publishedAt"],
      populate: { cover: true },
    });
  } catch {
    return null;
  }
}

async function assertCoverOrLegacyOnPublish(event) {
  const data = event.params?.data;
  if (!data || !isPublishing(data)) return;

  const documentId =
    event.params?.documentId ||
    data.documentId ||
    event.params?.where?.documentId;

  const existing = (await loadExisting(documentId)) || event?.state?.oldData || null;

  if (hasCoverMedia(data, existing) || hasLegacyImagePaths(data, existing)) {
    return;
  }

  throw new ValidationError(
    "Cover image is required to publish this project. Upload Cover in the media field, or keep a legacy image path from seed until you add one.",
  );
}

module.exports = {
  async beforeCreate(event) {
    await assertCoverOrLegacyOnPublish(event);
  },

  async beforeUpdate(event) {
    await assertCoverOrLegacyOnPublish(event);
  },
};