import { access, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/**
 * GitHub Pages cannot issue custom HTTP redirects, so redirects are small static pages.
 * The script keeps any query string and hash; the meta refresh covers visitors without JavaScript.
 */
function redirectPage(target: string, site: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Redirecting…</title>
<link rel="canonical" href="${new URL(target, site).href}">
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${target}">
</head>
<body><p>This page has moved to <a href="${target}">${target}</a>.</p></body>
</html>
`;
}

async function writeNewFile(file: string, contents: string) {
  const exists = await access(file).then(
    () => true,
    () => false,
  );
  if (exists) throw new Error(`Redirect would overwrite a real page: ${file}`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, contents);
}

/**
 * Writes redirect pages after the build:
 * - one per legacy URL (old file name -> new path)
 * - one per page for its trailing-slash form (`/crewdeck/` -> `/crewdeck`)
 */
export default function staticRedirects(legacy: Record<string, string>): AstroIntegration {
  let site = '';
  return {
    name: 'static-redirects',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site ?? '';
      },
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const pages = (await readdir(outDir, { recursive: true }))
          .filter((file) => file.endsWith('.html') && !/(^|\/)(index|404)\.html$/.test(file))
          .map((file) => file.slice(0, -'.html'.length));

        for (const page of pages) {
          await writeNewFile(path.join(outDir, page, 'index.html'), redirectPage(`/${page}`, site));
        }
        for (const [oldFile, target] of Object.entries(legacy)) {
          await writeNewFile(path.join(outDir, oldFile), redirectPage(target, site));
        }
        logger.info(
          `${pages.length} trailing-slash and ${Object.keys(legacy).length} legacy redirects`,
        );
      },
    },
  };
}
