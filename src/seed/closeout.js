"use strict";

const { closeoutCollections, closeoutProducts } = require("./closeout-products-data");
const closeoutProductDetails = require("./closeout-product-details-data");
const { upsertSingleType, upsertBySlug } = require("./upsert");

const v = (value) => ({ value });

function compact(obj) {
  if (obj == null || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      out[key] = value.map((item) => (typeof item === "object" ? compact(item) : item));
    } else if (typeof value === "object") {
      out[key] = compact(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

const inStockSpecialsPageSeed = {
  title: "In Stock Specials",
  seoTitle: "In Stock Specials | Closeout Flooring Deals | FMP Flooring",
  seoDescription:
    "Shop in-stock flooring specials from FMP Flooring. Waterproof LVP, laminate, and engineered hardwood ready to install — plus FREE quarter round with LVP purchases.",
  hero: {
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "In Stock Specials" },
    ],
    slides: [
      {
        slideId: "closeout-specials",
        backgroundImage: "/images/lvp-banner.webp",
        eyebrow: "In Stock Specials",
        titleBefore: "Closeout Flooring Deals — ",
        titleHighlightValue: "Limited Stock",
        titleAfter: "",
        description:
          "Waterproof LVP, laminate, and engineered hardwood ready to install. Limited quantities — once they're gone, they're gone.",
        buttonText: "Shop In-Stock Floors",
        buttonHref: "#specials",
        benefits: [],
      },
      {
        slideId: "closeout-financing",
        backgroundImage: "/images/finance-banner.webp",
        eyebrow: "Flexible Payment Options",
        title: "0 % Financing",
        description:
          "Buy now and pay over time! We offer several different financing programs for your flooring project.",
        benefits: [
          { icon: "approvals", title: "Fast Approvals*" },
          { icon: "noPayments", title: "No Payments*" },
          { icon: "zeroPercent", title: "Financing" },
        ],
        buttonText: "Explore Financing Options",
        buttonHref: "/contact-us",
        footnote: "*Subject to credit approval. Terms and conditions apply.",
      },
    ],
    formTitle: "Free In-Home Estimate",
    formDescription: "Fill out the form below and we'll get back to you shortly.",
    formButtonText: "Get My Free Estimate",
    defaultService: "Luxury Vinyl Plank",
    formServices: [
      "Luxury Vinyl Plank",
      "Broadloom Carpet",
      "Carpet Tile",
      "Ceramic Flooring",
      "Rubber",
      "Hardwood",
      "Laminate",
      "VCT",
    ],
  },
  promoStrip: {
    emoji: "🎁",
    textBefore: "FREE Quarter Round",
    textHighlight: "with any LVP purchase",
  },
  financeBanner: {
    title: "Floors Now, Pay Over Time",
    description: "Convenient monthly payments for your budget¹",
    buttonText: "View Financing Options",
    buttonHref: "/contact-us",
    backgroundImage: "/images/finance-banner.webp",
    footnote: "¹With approved credit.",
    footnoteLinkText: "Details",
    footnoteHref: "/contact-us",
  },
  faq: {
    title: "In Stock Specials FAQs",
    items: [
      {
        question: "What is closeout flooring?",
        answer:
          "Closeout flooring includes products from clearance, overstock, discontinued styles, or limited remaining inventory. Available products and quantities vary based on current stock.",
      },
      {
        question: "Where can I find in-stock flooring near me?",
        answer:
          "FMP Flooring offers clearance and in-stock flooring options for customers in Concord and the greater Charlotte area. Contact our team or visit us to check current availability.",
      },
      {
        question: "Do you offer closeout flooring options?",
        answer:
          "Yes. Our clearance, closeout, and in-stock selections can provide quality flooring options for residential and commercial projects. Available products vary based on current inventory.",
      },
      {
        question: "What types of flooring are available in your clearance selection?",
        answer:
          "Our clearance and closeout inventory may include luxury vinyl plank, laminate, engineered hardwood, carpet, carpet tile, and other flooring products. Selection and availability change regularly.",
      },
      {
        question: "Do you have LVP flooring in stock?",
        answer:
          "Yes. Our in-stock and closeout inventory may include luxury vinyl plank flooring. Check the current selection while supplies last.",
      },
      {
        question: "How long are flooring clearance deals available?",
        answer:
          "Clearance and closeout flooring is available only while current inventory lasts. Quantities may be limited, and some products may not be restocked once they are sold.",
      },
    ],
  },
  googleReviews: {
    eyebrow: "Customer Reviews",
    title: "What Our Customers Say",
    rating: "5.0",
    reviewCount: "43",
    description:
      "See what homeowners say about our in-stock LVP and installation quality.",
    viewAllHref:
      "https://www.google.com/maps/search/?api=1&query=FMP+Flooring+LLC+4013+Dearborn+Pl+Concord+NC+28027",
    writeReviewHref:
      "https://www.google.com/maps/search/?api=1&query=FMP+Flooring+LLC+4013+Dearborn+Pl+Concord+NC+28027",
    reviews: [
      {
        author: "Vitalika M.",
        date: "Posted on Google",
        rating: 5,
        avatarColor: "#2abcaf",
        text: "We're very happy with the work this team did for us! They replaced our flooring with beautiful LVP and completely redid our staircase — everything looks stunning and was done with great attention to detail.",
      },
      {
        author: "Georgia Austin",
        date: "Posted on Google",
        rating: 5,
        avatarColor: "#221e53",
        text: "The best investment I've made! Furnish My Place Flooring's LVP flooring is high-quality, easy to install and completely transformed my space!!",
      },
      {
        author: "Philip Kylian",
        date: "Posted on Google",
        rating: 5,
        avatarColor: "#4285F4",
        text: "I recently purchased LVP flooring from Furnish My Place. The quality is outstanding—durable, stylish, and exactly what I was looking for.",
      },
    ],
  },
  testimonials: {
    eyebrow: "Testimonials",
    title: "What Our Customers Say",
    backgroundImage: "/images/laminate-reviews.webp",
    items: [
      {
        quote:
          "A wide range of LVP vinyl plank flooring options on FMP Flooring LLC exceeded my expectations. I could easily find the perfect flooring for my home.",
        author: "Verified Customer",
      },
      {
        quote:
          "I am more than happy to express that my new waterproof vinyl plank flooring amazingly transformed my space.",
        author: "Verified Customer",
      },
      {
        quote:
          "Unable to find the best luxury vinyl plank flooring options for your space? FMP Flooring LLC impressed me with a variety of waterproof vinyl flooring.",
        author: "Verified Customer",
      },
    ],
  },
  cta: {
    eyebrow: "Shop the Current Selection",
    title: "Find Your Flooring Deal Before It's Gone",
    description:
      "Our clearance and closeout inventory changes regularly. Explore our current in-stock flooring or contact FMP Flooring to check availability for your project.",
    secondaryButtonText: "Shop In-Stock Floors",
    secondaryButtonHref: "#specials",
    buttonText: "Get a Free Estimate",
    buttonHref: "/estimate",
    backgroundImage: "/images/lvp-banner.webp",
  },
};

function mapPageData(raw) {
  const hero = raw.hero;
  return compact({
    title: raw.title,
    seoTitle: raw.seoTitle,
    seoDescription: raw.seoDescription,
    hero: hero
      ? compact({
          breadcrumbs: (hero.breadcrumbs || []).map((item) =>
            compact({ label: item.label, href: item.href }),
          ),
          slides: (hero.slides || []).map((slide) =>
            compact({
              slideId: slide.slideId,
              backgroundImage: slide.backgroundImage,
              eyebrow: slide.eyebrow,
              title: slide.title,
              titleBefore: slide.titleBefore,
              titleHighlightValue: slide.titleHighlightValue,
              titleAfter: slide.titleAfter,
              description: slide.description,
              buttonText: slide.buttonText,
              buttonHref: slide.buttonHref,
              footnote: slide.footnote,
              benefits: (slide.benefits || []).map((b) => compact({ icon: b.icon, title: b.title })),
            }),
          ),
          formTitle: hero.formTitle,
          formDescription: hero.formDescription,
          formButtonText: hero.formButtonText,
          defaultService: hero.defaultService,
          formServices: (hero.formServices || []).map(v),
        })
      : undefined,
    promoStrip: raw.promoStrip ? compact(raw.promoStrip) : undefined,
    financeBanner: raw.financeBanner ? compact(raw.financeBanner) : undefined,
    faq: raw.faq
      ? compact({
          title: raw.faq.title,
          items: (raw.faq.items || []).map((item) =>
            compact({ question: item.question, answer: item.answer }),
          ),
        })
      : undefined,
    testimonials: raw.testimonials
      ? compact({
          eyebrow: raw.testimonials.eyebrow,
          title: raw.testimonials.title,
          backgroundImage: raw.testimonials.backgroundImage,
          items: (raw.testimonials.items || []).map((item) =>
            compact({ quote: item.quote, author: item.author }),
          ),
        })
      : undefined,
    googleReviews: raw.googleReviews
      ? compact({
          eyebrow: raw.googleReviews.eyebrow,
          title: raw.googleReviews.title,
          rating: raw.googleReviews.rating,
          reviewCount: raw.googleReviews.reviewCount,
          description: raw.googleReviews.description,
          viewAllHref: raw.googleReviews.viewAllHref,
          writeReviewHref: raw.googleReviews.writeReviewHref,
          reviews: (raw.googleReviews.reviews || []).map((item) =>
            compact({
              author: item.author,
              date: item.date,
              rating: item.rating,
              avatarColor: item.avatarColor,
              text: item.text,
            }),
          ),
        })
      : undefined,
    cta: raw.cta ? compact(raw.cta) : undefined,
  });
}

async function seedSingleTypeIfEmpty(strapi, uid, data, label) {
  const existing = await strapi.documents(uid).findFirst({});
  if (existing?.documentId) {
    strapi.log.info(`[seed] Skipped ${label} (already exists)`);
    return;
  }

  await strapi.documents(uid).create({
    data,
    status: "published",
  });
  strapi.log.info(`[seed] Created and published ${label}`);
}

async function ensureInStockGoogleReviews(strapi) {
  const existing = await strapi.documents("api::in-stock-specials-page.in-stock-specials-page").findFirst({
    populate: { googleReviews: { populate: { reviews: true } } },
  });
  if (!existing?.documentId) return;
  if (existing.googleReviews?.reviews?.length) {
    strapi.log.info("[seed] Skipped In Stock Google Reviews (already set)");
    return;
  }

  const googleReviews = mapPageData(inStockSpecialsPageSeed).googleReviews;
  if (!googleReviews) return;

  await strapi.documents("api::in-stock-specials-page.in-stock-specials-page").update({
    documentId: existing.documentId,
    data: { googleReviews },
  });
  strapi.log.info("[seed] Added Google Reviews to In Stock Specials Page");
}

async function seedCloseout(strapi) {
  await seedSingleTypeIfEmpty(
    strapi,
    "api::in-stock-specials-page.in-stock-specials-page",
    mapPageData(inStockSpecialsPageSeed),
    "In Stock Specials Page",
  );
  await ensureInStockGoogleReviews(strapi);

  const collectionSlugToDocId = {};
  let collectionsCreated = 0;
  let collectionsSkipped = 0;

  for (let i = 0; i < closeoutCollections.length; i += 1) {
    const entry = closeoutCollections[i];
    const slug = entry.id;

    const existing = await strapi.documents("api::closeout-collection.closeout-collection").findFirst({
      filters: { slug },
    });

    if (existing?.documentId) {
      collectionSlugToDocId[slug] = existing.documentId;
      collectionsSkipped += 1;
      continue;
    }

    const created = await strapi.documents("api::closeout-collection.closeout-collection").create({
      data: compact({
        title: entry.title,
        slug,
        eyebrow: entry.eyebrow,
        filterLabel: entry.filterLabel,
        description: entry.description,
        badge: entry.badge,
        urgent: Boolean(entry.urgent),
        sortOrder: i,
      }),
      status: "published",
    });
    collectionSlugToDocId[slug] = created.documentId;
    collectionsCreated += 1;
  }

  strapi.log.info(
    `[seed] Closeout collections created=${collectionsCreated} skipped=${collectionsSkipped}`,
  );

  let productsCreated = 0;
  let productsSkipped = 0;

  for (let i = 0; i < closeoutProducts.length; i += 1) {
    const entry = closeoutProducts[i];
    const slug = entry.id;

    const existing = await strapi.documents("api::closeout-product.closeout-product").findFirst({
      filters: { slug },
    });

    if (existing?.documentId) {
      productsSkipped += 1;
      continue;
    }

    const collectionIds = (entry.collections || [])
      .map((collSlug) => collectionSlugToDocId[collSlug])
      .filter(Boolean);

    try {
      await strapi.documents("api::closeout-product.closeout-product").create({
        data: compact({
          name: entry.name,
          slug,
          specs: entry.specs,
          tags: (entry.tags || []).map(v),
          legacyImageUrl: entry.image,
          stockName: entry.name,
          detailHref: entry.detailHref,
          sortOrder: i,
          collections: collectionIds,
        }),
        status: "published",
      });
      productsCreated += 1;
    } catch (error) {
      strapi.log.error(`[seed] Closeout product "${slug}" failed: ${error.message}`);
      throw error;
    }
  }

  strapi.log.info(`[seed] Closeout products created=${productsCreated} skipped=${productsSkipped}`);
}

/** Master B: in-stock page + collections + products from closeout-products-data.js */
async function syncCloseoutFromMasterB(strapi) {
  await upsertSingleType(
    strapi,
    "api::in-stock-specials-page.in-stock-specials-page",
    mapPageData(inStockSpecialsPageSeed),
    "In Stock Specials Page",
  );

  const collectionSlugToDocId = {};

  for (let i = 0; i < closeoutCollections.length; i += 1) {
    const entry = closeoutCollections[i];
    const slug = entry.id;
    const data = compact({
      title: entry.title,
      slug,
      eyebrow: entry.eyebrow,
      filterLabel: entry.filterLabel,
      description: entry.description,
      badge: entry.badge,
      urgent: Boolean(entry.urgent),
      sortOrder: i,
    });

    const documentId = await upsertBySlug(
      strapi,
      "api::closeout-collection.closeout-collection",
      slug,
      data,
      "Closeout collection",
    );
    collectionSlugToDocId[slug] = documentId;
  }

  for (let i = 0; i < closeoutProducts.length; i += 1) {
    const entry = closeoutProducts[i];
    const slug = entry.id;
    const collectionIds = (entry.collections || [])
      .map((collSlug) => collectionSlugToDocId[collSlug])
      .filter(Boolean);

    const data = compact({
      name: entry.name,
      slug,
      specs: entry.specs,
      tags: (entry.tags || []).map(v),
      legacyImageUrl: entry.image,
      stockName: entry.name,
      detailHref: entry.detailHref,
      detailContent: closeoutProductDetails[slug] || null,
      sortOrder: i,
      collections: collectionIds,
    });

    await upsertBySlug(strapi, "api::closeout-product.closeout-product", slug, data, "Closeout product");
  }

  strapi.log.info("[sync-master-b] Closeout page, collections, and products synced");
}

module.exports = {
  seedCloseout,
  inStockSpecialsPageSeed,
  syncCloseoutFromMasterB,
};