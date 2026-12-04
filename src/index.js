"use strict";

const { seedContent } = require("./seed/content");
const { syncMasterB } = require("./seed/sync-master-b");

const PROJECT_CM_CONFIG_VERSION = 3;
const PROJECT_UID = "api::project.project";

/**
 * Project Content Manager defaults: media fields + list sorted newest publish first.
 */
async function ensureProjectContentManagerDefaults(strapi) {
  const core = strapi.store({ type: "core", name: "fmp-bootstrap" });
  const applied = Number(await core.get({ key: "project_cm_layout_version" })) || 0;

  const contentTypes = strapi.plugin("content-manager").service("content-types");
  const contentType = contentTypes.findContentType(PROJECT_UID);
  if (!contentType) {
    return;
  }

  const needsSortUpdate = applied < PROJECT_CM_CONFIG_VERSION;
  if (!needsSortUpdate) {
    return;
  }

  if (applied < 1) {
    const cmStore = strapi.store({ type: "plugin", name: "content_manager" });
    const storeKey = `configuration_content_types::${PROJECT_UID}`;
    try {
      await cmStore.delete({ key: storeKey });
    } catch {
      // Fresh install — nothing to delete.
    }
    strapi.log.info(
      "[bootstrap] Project (Dynamic) admin layout reset — use Cover, Card image, and Gallery.",
    );
  }

  const configuration = await contentTypes.findConfiguration(contentType);
  await contentTypes.updateConfiguration(contentType, {
    ...configuration,
    settings: {
      ...configuration.settings,
      // Highest id first (newest row last-created in CM); matches public site tie-break.
      defaultSortBy: "id",
      defaultSortOrder: "DESC",
    },
  });

  await core.set({ key: "project_cm_layout_version", value: PROJECT_CM_CONFIG_VERSION });
  strapi.log.info(
    "[bootstrap] Project (Dynamic) list default sort: id DESC (latest entries on top).",
  );
}

async function setPublicPermissions(strapi, roleType, newPermissions) {
  const role = await strapi.db.query("plugin::users-permissions.role").findOne({
    where: { type: roleType },
  });

  if (!role) {
    strapi.log.warn(`Role "${roleType}" not found; skipped permission bootstrap`);
    return;
  }

  for (const [controller, actions] of Object.entries(newPermissions)) {
    for (const action of actions) {
      const actionId = `api::${controller}.${controller}.${action}`;
      const existing = await strapi.db.query("plugin::users-permissions.permission").findOne({
        where: {
          role: role.id,
          action: actionId,
        },
      });

      if (!existing) {
        await strapi.db.query("plugin::users-permissions.permission").create({
          data: {
            action: actionId,
            role: role.id,
          },
        });
      }
    }
  }
}

module.exports = {
  register(/* { strapi } */) {},

  async bootstrap({ strapi }) {
    await ensureProjectContentManagerDefaults(strapi);

    await setPublicPermissions(strapi, "public", {
      homepage: ["find"],
      about: ["find"],
      contact: ["find"],
      "privacy-policy": ["find"],
      "terms-of-use": ["find"],
      "service-page": ["find", "findOne"],
      project: ["find", "findOne"],
      "commercial-page": ["find"],
      "residential-page": ["find"],
      "site-setting": ["find"],
      "shared-section": ["find"],
      "blog-page": ["find"],
      "blog-post": ["find", "findOne"],
      author: ["find", "findOne"],
      lead: ["create"],
      "in-stock-specials-page": ["find"],
      "closeout-collection": ["find", "findOne"],
      "closeout-product": ["find", "findOne"],
      "custom-bathroom-remodel-page": ["find"],
      "one-day-shower-remodel-page": ["find"],
      "bathroom-gallery-page": ["find"],
    });

    try {
      if (process.env.FORCE_MASTER_B_SYNC === "true") {
        await syncMasterB(strapi);
      } else {
        await seedContent(strapi);
      }
    } catch (error) {
      strapi.log.error(`[seed] Failed: ${error.message}`);
      if (error.details) {
        strapi.log.error(`[seed] Details: ${JSON.stringify(error.details)}`);
      }
      if (error.stack) {
        strapi.log.error(error.stack);
      }
    }
  },
};
