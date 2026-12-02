"use strict";

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::bathroom-gallery-page.bathroom-gallery-page",
  ({ strapi }) => ({
    async find(ctx) {
      const entity = await strapi
        .documents("api::bathroom-gallery-page.bathroom-gallery-page")
        .findFirst({
          status: "published",
        });

      if (!entity) {
        return ctx.notFound("Bathroom Gallery page not found");
      }

      const sanitized = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitized);
    },
  }),
);