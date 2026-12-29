# DMR Contracting Inc. website

The public website at [www.dmrcontractinginc.com](https://www.dmrcontractinginc.com): a static,
multipage site built with [Astro](https://astro.build) and TypeScript, hosted on GitHub Pages.

There is no server, database, or UI framework. Astro renders every page to HTML at build time;
small scripts in `src/scripts/` add the menu, gallery, filters, form, and animations.
[PhotoSwipe](https://photoswipe.com) is the full-screen photo viewer, and [Embla](https://www.embla-carousel.com) moves the reviews.
[Motion](https://motion.dev) ties movement to scrolling. The browser itself animates changes between pages.

**DMR CrewDeck is a separate application maintained outside this repository.** This site only hosts
its public information pages and links to it.

## Local development

Requires Node.js 22.23.4 or newer.

```sh
npm ci
npm run dev       # development server with live reload
npm run build     # production build in dist/
npm run preview   # serve dist/ with the same URL rules as GitHub Pages
```

| Command                | What it checks                                                     |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run check`        | TypeScript and Astro types                                         |
| `npm run lint`         | ESLint                                                             |
| `npm run format`       | Formats all files with Prettier                                    |
| `npm run images:check` | Published photos: missing, oversized, or outdated files            |
| `npm run test:site`    | Links, files, redirects, and metadata in `dist/`                   |
| `npm run test:e2e`     | Every page and interaction in a browser, plus accessibility        |
| `npm run verify`       | All of the above; run `npx playwright install chromium` once first |

Tests never contact the form service; submissions are intercepted.

## Structure

```
src/
  pages/            One file per route; projects/[slug].astro generates every project page
  layouts/          BaseLayout (every page) and ProjectLayout
  components/       layout/, ui/ (shared), home/, projects/, quote/, crewdeck/
  content/          projects/*.json, crewdeck/*.md
  content.config.ts Schemas that validate the content at build time
  data/             Company details, home and gallery lists, photo manifest, legacy redirects
  lib/              projects.ts and crewdeck.ts load content; photos.ts finds optimized photos
  scripts/          Browser scripts
  styles/           tokens.css (colors, spacing) and global.css
  integrations/     static-redirects.ts, which writes the redirect pages
  assets/images/    The logo
public/             Files served unchanged: CNAME, robots.txt, icons, and optimized photos (images/)
photo-originals/    Full-quality photos, on this computer only (not in Git)
scripts/            Photo pipeline, preview server, and build checks
tests/e2e/          Playwright tests
docs/               image-migration.csv maps old photo names to new ones
```

## Projects

Each project is one file, `src/content/projects/<slug>.json`, and the file name becomes the URL
`/projects/<slug>`. The build fails with a clear message if a field or photo is missing.

**Add a project**

1. Add its photos as described under [Photos](#photos), in `photo-originals/projects/<slug>/`.
2. Copy an existing project file, rename it, and edit it. Photos are written without a file ending:
   `projects/<slug>/<slug>-01`.
3. Run `npm run images:optimize` again, which adds the sharing preview for the main photo.

The project then appears in the gallery and in the previous/next links automatically.

| Field             | Purpose                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| `order`           | Position on the projects page                                                    |
| `listing`         | Card on the projects page. Without it, the project page exists but is not listed |
| `featured`        | Position on the home page; omit to leave it off                                  |
| `gallerySummary`  | One line shown with the project's photos in the gallery                          |
| `galleryCategory` | Gallery filter; only needed when there is no `listing`                           |

`listing.category` creates the filter button. `listing.address` can be a shorter address.

**Remove a project:** delete its JSON file and its folder in `photo-originals/`, then run
`npm run images:optimize -- --prune`. If it is in
`src/data/legacy-redirects.json`, point that entry to `/projects`.

## Photos

Originals stay on this computer in `photo-originals/`. A script turns them into WebP files of several
sizes in `public/images/`, which are committed and published. Nothing is uploaded to other services.

**Add or replace photos**

1. Put the originals (JPEG, PNG, HEIC, WebP, TIFF, or AVIF) in `photo-originals/projects/<slug>/`, or in
   `gallery/`, `site/`, or `team/`. Use lowercase names with hyphens, such as `<slug>-01.jpg`.
2. Run `npm run images:optimize`. Only new and changed photos are processed.
3. Use the photo in a project file, `src/data/gallery.ts`, or a component with `getPhoto()`.
4. Run `npm run verify`, then commit `public/images/` and `src/data/photos.json`.

White borders that are part of a photo are cut off automatically.

The gallery page shows ten random photos per visit. `src/lib/photo-wall.ts` picks them so that
categories and buildings stay mixed, and `src/scripts/gallery.ts` runs the page.

| Command                   | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `npm run images:audit`    | Lists small, duplicate, and badly named originals                    |
| `npm run images:optimize` | Processes new and changed photos                                     |
| `npm run images:rebuild`  | Processes every photo again                                          |
| `npm run images:check`    | Finds missing, outdated, oversized, or unknown files; runs on GitHub |
| `npm run images:report`   | Shows total and average sizes                                        |

Add options after `--`, for example `npm run images:optimize -- --dry-run`. The others are
`--concurrency 4` and `--prune`, which removes photos whose original was deleted. Sizes, quality, and
size limits are in `scripts/photos.config.mjs`. `src/data/photos.json` links each original to its
published versions.

**Back up `photo-originals/`.** Git does not store it, and `git clean -x` would delete it. The photos
from before December 2026 are also in the Git history, in commit `b0b83b7`.

## Other changes

- **Phone, email, menus, social links:** `src/data/site.ts`.
- **Home page lists:** `src/data/home.ts`. Other home page text is in `src/components/home/`.
- **Colors and spacing:** `src/styles/tokens.css`. The single breakpoint is 880px.
- **Components:** styles live in each `.astro` file and apply only to that component.
- **New page:** add `src/pages/<name>.astro`, wrap it in `BaseLayout` with a unique `title` and
  `description`, and add the path to `src/pages/sitemap.xml.ts` and, if needed, the menu.

## CrewDeck pages

| Page                | Source                            |
| ------------------- | --------------------------------- |
| `/crewdeck`         | `src/pages/crewdeck/index.astro`  |
| `/crewdeck/privacy` | `src/content/crewdeck/privacy.md` |
| `/crewdeck/terms`   | `src/content/crewdeck/terms.md`   |

Policies have a `status`. While it is `draft`, the live page only says the document is being
finalized and is hidden from search engines; `npm run dev` shows the draft text. To publish:

1. Resolve every `[TO CONFIRM: …]` note with facts verified by the CrewDeck developer.
2. Get the company's approval of the final text.
3. Set `effectiveDate` and change `status` to `approved`. The build fails if notes remain.

Keep these pages general: do not describe what CrewDeck does. Never add employee data, credentials, endpoints, or infrastructure details. This repository is public.

## URLs and redirects

GitHub Pages cannot send custom redirects, so the build writes small redirect pages for:

- old addresses such as `/All Projects.dc.html`, listed in `src/data/legacy-redirects.json`
- addresses with a trailing slash, such as `/crewdeck/`

When a page moves, add its old file name to `legacy-redirects.json`.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which checks, builds, tests, and publishes the
site. Pull requests run the same checks without publishing. The repository's Pages source must stay
set to **GitHub Actions**. To roll back, revert the commit and push.

`public/CNAME` sets the domain to `www.dmrcontractinginc.com`; GitHub redirects the version without
`www`. DNS is managed in Cloudflare and needs no change when deploying.

## Future backend

Nothing below exists yet. The site is ready to connect to a separate Spring Boot REST API backed by
PostgreSQL at these points:

- **Projects:** `src/lib/projects.ts` is the only module that reads project content. Replace its
  collection calls with API requests; pages and components use its exported types. Photos
  need an id, dimensions, and widths, as in `src/data/photos.json`; `src/lib/photos.ts` builds the URLs.
- **Schema:** `src/content.config.ts` is a starting point for the API's data model.
- **Publishing:** either rebuild when content changes (hosting stays static) or add an Astro server
  adapter and render on request, which requires leaving GitHub Pages.
- **Quote requests:** change `quoteFormEndpoint` in `src/data/site.ts`; the form already sends JSON.
- **Accounts and administration:** these need server-side authorization in the API. Host them as a
  separate application or after moving to server rendering, never as hidden static pages.
