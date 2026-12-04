/**
 * Builds src/seed/homepage-data.js from fmp-flooring/data/home-page-content.js
 */
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const homeModule = await import(
  pathToFileURL(path.resolve(__dirname, "../../fmp-flooring/data/home-page-content.js")).href
);

const v = (value) => ({ value });
const img = (url) => ({ url });
const pick = (arr) => (Array.isArray(arr) ? arr[0] : arr);

const hero = pick(homeModule.heroContent);
const homepageSeed = {
  title: "Homepage",
  hero: {
    badge: hero.badge,
    title: hero.title,
    titleHighlight: hero.titleHighlight,
    backgroundImage: hero.backgroundImage,
    backgroundImages: (hero.backgroundImages || []).map(img),
    description: (hero.description || []).map((part) => ({
      text: part.text,
      highlight: Boolean(part.highlight),
    })),
    ctas: hero.ctas || [],
    formTitle: hero.form?.title,
    formDescription: hero.form?.description,
    formButtonText: hero.form?.buttonText,
    formServices: (hero.form?.services || []).map(v),
    stats: hero.stats || [],
  },
  federal: (() => {
    const f = pick(homeModule.federalContent);
    if (!f) return undefined;
    return {
      marqueeItems: (f.marqueeItems || []).map(v),
      headlineBlue: f.headlineBlue,
      headlineTeal: f.headlineTeal,
      description: f.description,
      buttonText: f.buttonText,
      buttonHref: f.buttonHref,
      sectors: f.sectors || [],
    };
  })(),
  process: (() => {
    const p = pick(homeModule.processContent);
    if (!p) return undefined;
    return {
      title: p.title,
      subtitle: p.subtitle,
      backgroundImage: p.backgroundImage,
      buttonText: p.buttonText,
      buttonHref: p.buttonHref,
      steps: p.steps || [],
    };
  })(),
  services: (() => {
    const s = pick(homeModule.servicesContent);
    if (!s) return undefined;
    return {
      eyebrow: s.eyebrow,
      title: s.title,
      description: s.description,
      services: (s.services || []).map((item) => ({
        title: item.title,
        description: item.description,
        image: item.image,
        href: item.href,
        badge: item.badge,
      })),
    };
  })(),
  howWeManageProjects: pick(homeModule.howWeManageProjectsContent),
  videos: pick(homeModule.videosContent),
  brands: pick(homeModule.brandsContent),
  beforeAfter: (() => {
    const b = pick(homeModule.beforeAfterContent);
    if (!b) return undefined;
    return {
      ...b,
      paragraphs: (b.paragraphs || []).map((p) =>
        typeof p === "string" ? { value: p } : p,
      ),
    };
  })(),
  offers: pick(homeModule.offersContent),
  educationalResources: pick(homeModule.educationalResourcesContent),
  faq: pick(homeModule.faqContent),
  cta: pick(homeModule.ctaContent),
  flooringWindow: pick(homeModule.flooringWindowContent),
  categoryCards: pick(homeModule.categoryCardsContent),
  featuredProjects: pick(homeModule.featuredProjectsContent),
  founder: pick(homeModule.founderContent),
  team: pick(homeModule.teamContent),
  features: (() => {
    const w = pick(homeModule.whyFmpContent);
    if (!w) return undefined;
    return {
      eyebrow: w.eyebrow,
      title: w.title,
      description: w.description,
      cards: (w.points || []).map((p) => ({
        step: p.step,
        icon: p.icon,
        title: p.title,
        description: p.description,
        image: p.image,
        imageAlt: p.imageAlt,
      })),
      trustLine: w.trustLine,
      trustNoteEyebrow: w.trustNote?.eyebrow,
      trustNoteText: w.trustNote?.text,
    };
  })(),
  whyChoose: (() => {
    const w = pick(homeModule.whyBuyDirectContent);
    if (!w) return undefined;
    return w;
  })(),
  latestProjects: pick(homeModule.latestProjectsContent),
  educationalVideos: pick(homeModule.educationalVideosContent),
  testimonials: pick(homeModule.testimonialsContent),
};

const homepageSeo = {
  title: "Flooring & Bathroom Remodeling in Concord, NC | FMP Flooring",
  description:
    "Explore hardwood, carpet, luxury vinyl plank, tile and commercial flooring solutions in Concord, NC. FMP Flooring also offers professional bathroom and shower remodeling services.",
};

const OUT = path.resolve(__dirname, "../src/seed/homepage-data.js");
const file = `/* Auto-generated from fmp-flooring/data/home-page-content.js */

const v = (value) => ({ value });

const homepageSeo = ${JSON.stringify(homepageSeo, null, 2)};

const homepageSeed = ${JSON.stringify(
  {
    ...homepageSeed,
    federal: homepageSeed.federal
      ? {
          ...homepageSeed.federal,
          marqueeItems: (pick(homeModule.federalContent).marqueeItems || []).map(v),
        }
      : undefined,
    hero: {
      ...homepageSeed.hero,
      backgroundImages: (hero.backgroundImages || []).map(img),
      formServices: (hero.form?.services || []).map(v),
    },
  },
  null,
  2,
)};

module.exports = {
  homepageSeed,
  homepageSeo,
};
`;

fs.writeFileSync(OUT, file, "utf8");
console.log(`[generate] Wrote ${OUT}`);