# DMR Contracting Inc. website

The public website at [www.dmrcontractinginc.com](https://www.dmrcontractinginc.com): a static,
multipage site built with [Astro](https://astro.build) and TypeScript, hosted on GitHub Pages.

There is no server, database, or UI framework. Astro renders every page to HTML at build time;
small scripts in `src/scripts/` add the menu, lightbox, filters, form, and animations.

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

| Command             | What it checks                                                     |
| ------------------- | ------------------------------------------------------------------ |
| `npm run check`     | TypeScript and Astro types                                         |
| `npm run lint`      | ESLint                                                             |
| `npm run format`    | Formats all files with Prettier                                    |
| `npm run test:site` | Links, files, redirects, and metadata in `dist/`                   |
| `npm run test:e2e`  | Every page and interaction in a browser, plus accessibility        |
| `npm run verify`    | All of the above; run `npx playwright install chromium` once first |

Tests never contact the form service; submissions are intercepted.

## Structure

```
src/
  pages/            One file per route; projects/[slug].astro generates every project page
  layouts/          BaseLayout (every page) and ProjectLayout
  components/       layout/, ui/ (shared), home/, projects/, gallery/, quote/, crewdeck/
  content/          projects/*.json, galleries/*.json, crewdeck/*.md
  content.config.ts Schemas that validate the content at build time
  data/             Company details, home page lists, legacy redirects
  lib/              projects.ts and crewdeck.ts load content; images.ts holds photo settings
  scripts/          Browser scripts
  styles/           tokens.css (colors, spacing) and global.css
  integrations/     static-redirects.ts, which writes the redirect pages
  assets/images/    branding/, site/, gallery/, projects/<slug>/
public/             Files served unchanged: CNAME, robots.txt, icons
scripts/            Preview server and build checks
tests/e2e/          Playwright tests
docs/               image-migration.csv maps old photo names to new ones
```

## Projects

Each project is one file, `src/content/projects/<slug>.json`, and the file name becomes the URL
`/projects/<slug>`. The build fails with a clear message if a field or photo is missing.

**Add a project**

1. Put its photos in `src/assets/images/projects/<slug>/`, named `<slug>-01.jpg`, `<slug>-02.jpg`…
   Use lowercase names and the best quality available; smaller versions are generated.
2. Copy an existing project file, rename it, and edit it.
3. To show its photos in the gallery, add `{ "project": "<slug>" }` to
   `src/content/galleries/full.json`.

| Field         | Purpose                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `order`       | Position on the projects page                                                    |
| `listing`     | Card on the projects page. Without it, the project page exists but is not listed |
| `featured`    | Adds the project to the home page                                                |
| `galleryTile` | The gallery photo that links to the project                                      |

`listing.category` creates the filter button. `listing` and `galleryTile` can override `name` and
`address` where the wording differs from the project page.

**Remove a project:** delete its JSON file, its photo folder, and its gallery entries. If it is in
`src/data/legacy-redirects.json`, point that entry to `/projects`.

## Other changes

- **Phone, email, menus, social links:** `src/data/site.ts`. The X, Facebook, Privacy Policy, and
  Terms of Service footer items have no destination yet; add an `href` to turn each into a link.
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
  collection calls with API requests; pages and components use its exported types. Remote photos also
  need their dimensions from the API and `image.domains` in `astro.config.mjs`.
- **Schema:** `src/content.config.ts` is a starting point for the API's data model.
- **Publishing:** either rebuild when content changes (hosting stays static) or add an Astro server
  adapter and render on request, which requires leaving GitHub Pages.
- **Quote requests:** change `quoteFormEndpoint` in `src/data/site.ts`; the form already sends JSON.
- **Accounts and administration:** these need server-side authorization in the API. Host them as a
  separate application or after moving to server rendering, never as hidden static pages.
