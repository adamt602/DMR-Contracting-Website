/**
 * Checks the built site without a browser: internal links and files, legacy redirects,
 * page metadata, the custom domain, and that no draft policy text is published.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = (file) => readFileSync(path.join(dist, file), 'utf8');
const readSource = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const problems = [];

// readdir gives exact names, so this also catches wrong letter case on macOS.
const files = new Set(readdirSync(dist, { recursive: true }).map(String));
const resolves = (pathname) => {
  const file = decodeURIComponent(pathname).slice(1);
  if (file === '') return files.has('index.html');
  return (files.has(file) && path.extname(file) !== '') || files.has(`${file}.html`);
};

const legacy = JSON.parse(readSource('src/data/legacy-redirects.json'));
for (const [oldFile, target] of Object.entries(legacy)) {
  if (!files.has(oldFile) || !read(oldFile).includes(`url=${target}"`)) {
    problems.push(`Legacy redirect missing: ${oldFile}`);
  }
  if (!resolves(target)) problems.push(`Legacy redirect target missing: ${target}`);
}

const htmlFiles = [...files].filter((file) => file.endsWith('.html'));
const pages = htmlFiles.filter((file) => !read(file).includes('http-equiv="refresh"'));
const titles = new Map();
const usedPhotos = new Set();

for (const page of pages) {
  const html = read(page);
  const urls = [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map(([, url]) => url);
  for (const [, srcset] of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    urls.push(...srcset.split(', ').map((candidate) => candidate.split(' ')[0]));
  }
  for (const [, url] of html.matchAll(/property="og:image" content="([^"]+)"/g)) {
    urls.push(new URL(url).pathname);
  }
  // The gallery script builds photo addresses from this data; see src/lib/photo-files.ts.
  const gallery = html.match(/<script[^>]*data-gallery-data[^>]*>(.*?)<\/script>/s)?.[1];
  for (const { photos } of gallery ? JSON.parse(gallery) : []) {
    for (const { id, widths } of photos) {
      urls.push(...widths.map((width) => `/images/${id}-${width}.webp`));
    }
  }
  for (const url of new Set(urls)) {
    if (url.startsWith('/images/')) usedPhotos.add(url.slice(1));
    if (url === '' || url === '#') problems.push(`${page}: empty link`);
    if (!url.startsWith('/')) continue;
    const { pathname, hash } = new URL(url.replaceAll('&amp;', '&'), 'https://x');
    if (!resolves(pathname)) problems.push(`${page}: broken link ${url}`);
    else if (hash && pathname === '/' && !read('index.html').includes(`id="${hash.slice(1)}"`)) {
      problems.push(`${page}: missing anchor ${url}`);
    }
  }

  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  if (!title) problems.push(`${page}: no title`);
  if (titles.has(title)) problems.push(`${page}: same title as ${titles.get(title)}`);
  titles.set(title, page);
  if (!/<meta name="description" content="[^"]+"/.test(html))
    problems.push(`${page}: no description`);
  if (/<img(?![^>]*\salt)/.test(html)) problems.push(`${page}: image without alt text`);
  if (html.includes('[TO CONFIRM') || html.includes('Draft — not in effect')) {
    problems.push(`${page}: contains draft policy text`);
  }
}

for (const file of files) {
  if (/^images\/.*\.(webp|jpg)$/.test(file) && !usedPhotos.has(file)) {
    problems.push(`${file}: published but not used on any page`);
  }
}

if (!files.has('CNAME') || read('CNAME').trim() !== 'www.dmrcontractinginc.com') {
  problems.push('CNAME is missing or changed');
}
for (const file of [
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'crewdeck.html',
  'crewdeck/privacy.html',
  'crewdeck/terms.html',
]) {
  if (!existsSync(path.join(dist, file))) problems.push(`Missing ${file}`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${pages.length} pages and ${htmlFiles.length - pages.length} redirects OK`);
