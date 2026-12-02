"use strict";

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::one-day-shower-remodel-page.one-day-shower-remodel-page",
  ({ strapi }) => ({
    async find(ctx) {
      const entity = await strapi
        .documents("api::one-day-shower-remodel-page.one-day-shower-remodel-page")
        .findFirst({
          status: "published",
        });

      if (!entity) {
        return ctx.notFound("One-Day Shower Remodel page not found");
      }

      const sanitized = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitized);
    },
  }),
);