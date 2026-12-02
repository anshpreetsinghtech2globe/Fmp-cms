"use strict";

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController("api::closeout-collection.closeout-collection", ({ strapi }) => ({
  async find(ctx) {
    const pageSize = Math.min(Number(ctx.query?.pagination?.pageSize) || 100, 200);
    const page = Math.max(Number(ctx.query?.pagination?.page) || 1, 1);

    const entities = await strapi.documents("api::closeout-collection.closeout-collection").findMany({
      status: "published",
      sort: { sortOrder: "asc", id: "asc" },
      limit: pageSize,
      start: (page - 1) * pageSize,
    });

    const sanitized = await this.sanitizeOutput(entities, ctx);
    return this.transformResponse(sanitized);
  },

  async findOne(ctx) {
    const { id } = ctx.params;
    const entity = await strapi.documents("api::closeout-collection.closeout-collection").findFirst({
      status: "published",
      filters: {
        $or: [{ documentId: id }, { slug: id }],
      },
    });

    if (!entity) {
      return ctx.notFound("Closeout collection not found");
    }

    const sanitized = await this.sanitizeOutput(entity, ctx);
    return this.transformResponse(sanitized);
  },
}));