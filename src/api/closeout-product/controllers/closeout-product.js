"use strict";

const { createCoreController } = require("@strapi/strapi").factories;
const { closeoutProductPopulate } = require("../../../utils/populate");

module.exports = createCoreController("api::closeout-product.closeout-product", ({ strapi }) => ({
  async find(ctx) {
    const pageSize = Math.min(Number(ctx.query?.pagination?.pageSize) || 250, 500);
    const page = Math.max(Number(ctx.query?.pagination?.page) || 1, 1);

    const entities = await strapi.documents("api::closeout-product.closeout-product").findMany({
      status: "published",
      populate: closeoutProductPopulate,
      sort: { sortOrder: "asc", name: "asc", id: "asc" },
      limit: pageSize,
      start: (page - 1) * pageSize,
    });

    const sanitized = await this.sanitizeOutput(entities, ctx);
    return this.transformResponse(sanitized);
  },

  async findOne(ctx) {
    const { id } = ctx.params;
    const entity = await strapi.documents("api::closeout-product.closeout-product").findFirst({
      status: "published",
      filters: {
        $or: [{ documentId: id }, { slug: id }],
      },
      populate: closeoutProductPopulate,
    });

    if (!entity) {
      return ctx.notFound("Closeout product not found");
    }

    const sanitized = await this.sanitizeOutput(entity, ctx);
    return this.transformResponse(sanitized);
  },
}));