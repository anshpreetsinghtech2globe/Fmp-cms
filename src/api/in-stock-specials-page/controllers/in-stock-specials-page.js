"use strict";

const { createCoreController } = require("@strapi/strapi").factories;
const { inStockSpecialsPagePopulate } = require("../../../utils/populate");

module.exports = createCoreController(
  "api::in-stock-specials-page.in-stock-specials-page",
  ({ strapi }) => ({
    async find(ctx) {
      const entity = await strapi.documents("api::in-stock-specials-page.in-stock-specials-page").findFirst(
        {
          status: "published",
          populate: inStockSpecialsPagePopulate,
        },
      );

      if (!entity) {
        return ctx.notFound("In Stock Specials page not found");
      }

      const sanitized = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitized);
    },
  }),
);