# Local content workflow (live site → Strapi)

## Goal

Pre-fill **local** Strapi from **`fmp-flooring`** (what you see on `http://localhost:3000`), edit in admin, and test without touching production.

## Regenerate seeds from the website

```powershell
cd E:\fmp\fmp-flooring
node scripts/split-home-content.mjs   # only after editing app/(site)/page.js constants manually

cd E:\fmp\fmp-cms
npm run generate:live-seeds
```

This:

1. Builds `src/seed/homepage-data.js` from `data/home-page-content.js`
2. Builds `src/seed/service-pages-data.js` from git `HEAD` service `page.js` files
3. Copies service seed → `fmp-flooring/data/service-pages-data.js`

Homepage seeds now include **flooringWindow**, **categoryCards**, and **featuredProjects** (JSON fields on Homepage).

In-stock page copy: `node scripts/split-in-stock-content.mjs` in **fmp-flooring** after editing `in-stock-specials/page.js` (fallback in `data/in-stock-specials-content.js`).

## Load into local Strapi (overwrite local DB)

Back up local Postgres first.

```powershell
cd E:\fmp\fmp-cms
$env:FORCE_MASTER_B_SYNC='true'
npm run develop
```

Remove `FORCE_MASTER_B_SYNC` after one successful boot. Do **not** leave it enabled on production.

## Run the site

```powershell
# fmp-flooring/.env.local
STRAPI_URL=http://localhost:1337

cd E:\fmp\fmp-flooring
npx next dev --webpack
```

## Routes wired to Strapi (local)

| Area | CMS source |
|------|------------|
| Sitewide chrome | `site-setting` (header logo/CTA, footer, areas we serve) |
| Home | `homepage` |
| Contact | `contact` |
| About | `about` |
| Privacy / Terms | `privacy-policy`, `terms-of-use` |
| Blog list | `blog-page` + `blog-post` |
| Commercial / Residential | `commercial-page`, `residential-page`, `project` |
| In-stock specials | `in-stock-specials-page`, closeout collections/products |
| Services (8 slugs) | `service-page` |
| Educational videos | Homepage `videos` (fallback: local data) |
| Rotation / closeout PDP | `closeout-product` (`detailContent` JSON + card fields); `/flooring/[slug]` |
| Bathroom pages | Full `content` JSON on bathroom single types |
| Google reviews (home) | `in-stock-specials-page.googleReviews` |

Closeout PDP detail: after schema change, run `FORCE_MASTER_B_SYNC=true` once locally (or set `detailContent` on Rotation in admin). Regenerate rotation detail: `node scripts/export-rotation-detail.mjs` in **fmp-flooring**.

## Production later

1. Commit updated seed files when intentional.
2. Deploy `fmp-flooring` with `STRAPI_URL=https://cms.fmpflooring.com`.
3. Promote content to production Strapi (export/import or one controlled sync with backup). Do not routine-force sync on prod.