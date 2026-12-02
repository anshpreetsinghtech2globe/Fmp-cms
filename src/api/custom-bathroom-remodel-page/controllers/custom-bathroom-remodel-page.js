"use strict";

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::custom-bathroom-remodel-page.custom-bathroom-remodel-page",
  ({ strapi }) => ({
    async find(ctx) {
      const entity = await strapi
        .documents("api::custom-bathroom-remodel-page.custom-bathroom-remodel-page")
        .findFirst({
          status: "published",
        });

      if (!entity) {
        return ctx.notFound("Custom Bathroom Remodel page not found");
      }

      const sanitized = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitized);
    },
  }),
);