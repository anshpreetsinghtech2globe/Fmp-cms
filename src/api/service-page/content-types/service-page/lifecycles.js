"use strict";

const EXAMPLE_SLUG = "example-service-page";

module.exports = {
  async beforeCreate(event) {
    const data = event.params?.data;
    if (!data) return;

    if (data.slug === EXAMPLE_SLUG) {
      data.isExampleTemplate = true;
      return;
    }

    if (data.slug) {
      data.isExampleTemplate = false;
    }
  },

  async beforeUpdate(event) {
    const data = event.params?.data;
    if (!data) return;

    if (data.slug === EXAMPLE_SLUG) {
      data.isExampleTemplate = true;
      return;
    }

    if (data.slug) {
      data.isExampleTemplate = false;
    }
  },
};