/**
 * Photo pipeline: turns the originals into optimized WebP files and keeps the manifest.
 *
 *   node scripts/photos.mjs <audit|optimize|check|report> [options]
 *     --dry-run          show what optimize would do without writing anything
 *     --force            rebuild every photo, not only new and changed ones
 *     --prune            remove optimized photos whose original no longer exists
 *     --concurrency <n>  photos processed at once
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import config from './photos.config.mjs';

// Each running photo occupies a worker thread, and Node only starts four by default.
const cores = os.availableParallelism();
process.env.UV_THREADPOOL_SIZE ??= String(cores);
const { default: sharp } = await import('sharp');

const root = fileURLToPath(new URL('..', import.meta.url));
const originals = path.join(root, config.originals);
const output = path.join(root, config.output);
const manifestFile = path.join(root, config.manifest);
const PHOTO = /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i;
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    'dry-run': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
    prune: { type: 'boolean', default: false },
    concurrency: { type: 'string', default: String(Math.max(1, cores - 2)) },
  },
});
const concurrency = Number(options.concurrency);
if (!Number.isInteger(concurrency) || concurrency < 1) fail(['--concurrency must be 1 or more']);
sharp.concurrency(1);

const settings = hash(
  JSON.stringify([
    config.widths,
    config.quality,
    config.qualityByWidth,
    sharp.versions.vips.split('.')[0],
  ]),
);

function hash(data) {
  return createHash('sha256').update(data).digest('hex').slice(0, 16);
}

function fail(problems) {
  console.error(`\n${problems.map((problem) => `✗ ${problem}`).join('\n')}`);
  process.exit(1);
}

const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
const photoFile = (id, name) => path.join(output, `${id}-${name}`);
const outputNames = ({ widths, social }) => [
  ...widths.map((width) => `${width}.webp`),
  ...(social ? ['social.jpg'] : []),
];

async function readManifest() {
  return existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, 'utf8')) : {};
}

/** Finds the originals, keyed by photo id: the path without its extension. */
async function findOriginals() {
  const photos = new Map();
  const problems = [];
  for (const folder of config.folders) {
    const directory = path.join(originals, folder);
    if (!existsSync(directory)) continue;
    for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const file = path.relative(originals, path.join(entry.parentPath, entry.name));
      if (!PHOTO.test(file)) {
        problems.push(`${file}: not a supported photo format`);
        continue;
      }
      const id = file.replace(PHOTO, '').split(path.sep).join('/');
      if (!id.split('/').every((part) => KEBAB_CASE.test(part))) {
        problems.push(`${file}: rename using lowercase letters, numbers, and hyphens`);
      } else if (photos.has(id)) {
        problems.push(`${file}: same name as ${photos.get(id)}; rename one of them`);
      } else {
        photos.set(id, file);
      }
    }
  }
  return { photos, problems };
}

async function findSocialPhotos() {
  const directory = path.join(root, 'src/content/projects');
  const files = (await readdir(directory)).filter((file) => file.endsWith('.json'));
  const projects = await Promise.all(
    files.map(async (file) => JSON.parse(await readFile(path.join(directory, file), 'utf8'))),
  );
  return new Set([...config.socialPhotos, ...projects.map(({ heroPhoto }) => heroPhoto)]);
}

/** Runs `task` for every item, a limited number at a time. */
async function forEachLimited(items, task) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await task(item);
    }),
  );
}

/** Reads a photo. HEIC goes through macOS, because Sharp cannot decode it. */
async function readPhoto(file) {
  const source = path.join(originals, file);
  if (!/\.hei[cf]$/i.test(file)) return readFile(source);
  if (process.platform !== 'darwin') throw new Error('HEIC photos can only be converted on a Mac');
  const directory = await mkdtemp(path.join(os.tmpdir(), 'photo-'));
  try {
    const converted = path.join(directory, 'photo.tiff');
    await promisify(execFile)('sips', ['-s', 'format', 'tiff', source, '--out', converted]);
    return await readFile(converted);
  } finally {
    await rm(directory, { recursive: true });
  }
}

/** Widths for a photo, skipping any that would be nearly the same as the full size. */
function widthsFor(width) {
  const largest = Math.min(width, config.widths.at(-1));
  return [...config.widths.filter((candidate) => candidate < largest * 0.9), largest];
}

/** Cuts off a white border that is part of the photo, as in photos exported from a web page. */
async function trimWhiteBorder(photo, { width, height }) {
  const { info } = await photo
    .clone()
    .trim({ background: '#ffffff', threshold: 12 })
    .toBuffer({ resolveWithObject: true });
  if (width - info.width <= 6 && height - info.height <= 6) return { photo, width, height };

  // Two extra pixels per side remove the soft edge between border and photo.
  const area = {
    left: Math.abs(info.trimOffsetLeft ?? 0) + 2,
    top: Math.abs(info.trimOffsetTop ?? 0) + 2,
    width: info.width - 4,
    height: info.height - 4,
  };
  const trimmed = await photo.clone().extract(area).png({ compressionLevel: 1 }).toBuffer();
  return { photo: sharp(trimmed), width: area.width, height: area.height };
}

async function writeSafely(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, data);
  await rename(`${file}.tmp`, file);
}

/** Creates every version of one photo and returns its manifest entry. */
async function processPhoto(id, file, fingerprint, social) {
  const input = await readPhoto(file);
  // Applies the camera's rotation. Sharp converts to sRGB and drops all metadata, including GPS.
  const source = sharp(input).autoOrient();
  const { format, autoOrient, exif, xmp, orientation = 1 } = await source.metadata();
  const { photo, width, height } = await trimWhiteBorder(source, autoOrient);
  const widths = widthsFor(width);

  let bytes = 0;
  for (const target of widths) {
    let data = await photo
      .clone()
      .resize({ width: target })
      .webp({
        quality: config.qualityByWidth[target] ?? config.quality,
        effort: 5,
        smartSubsample: true,
      })
      .toBuffer();
    // An original that is already a clean, compact WebP is copied instead of compressed again.
    const reusable =
      format === 'webp' &&
      !exif &&
      !xmp &&
      orientation === 1 &&
      photo === source &&
      target === width;
    if (reusable && input.length < data.length * 1.15) data = input;
    await writeSafely(photoFile(id, `${target}.webp`), data);
    bytes += data.length;
  }
  if (social) {
    const data = await photo
      .clone()
      .resize({ width: 1200, height: 630, fit: 'cover' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    await writeSafely(photoFile(id, 'social.jpg'), data);
    bytes += data.length;
  }
  // A dozen pixels, stored in the manifest, that pages show as a blur until the photo arrives.
  const preview = await photo.clone().resize({ width: 12 }).webp({ quality: 20 }).toBuffer();
  return {
    original: file.split(path.sep).join('/'),
    originalHash: fingerprint,
    originalBytes: (await stat(path.join(originals, file))).size,
    settings,
    width,
    height,
    widths,
    ...(social && { social }),
    preview: preview.toString('base64'),
    bytes,
  };
}

/** Lists photos that are new, changed, or missing files. */
async function findOutdated(photos, manifest, socialPhotos) {
  const outdated = [];
  await forEachLimited(photos, async ([id, file]) => {
    const fingerprint = hash(await readFile(path.join(originals, file)));
    const entry = manifest[id];
    const reason = !entry
      ? 'new'
      : entry.originalHash !== fingerprint
        ? 'changed'
        : entry.settings !== settings
          ? 'settings changed'
          : Boolean(entry.social) !== socialPhotos.has(id)
            ? 'sharing preview changed'
            : outputNames(entry).some((name) => !existsSync(photoFile(id, name)))
              ? 'files missing'
              : options.force && 'forced';
    if (reason) outdated.push({ id, file, fingerprint, reason });
  });
  return outdated.sort((a, b) => a.id.localeCompare(b.id));
}

async function optimize() {
  if (!existsSync(originals)) {
    fail([`${config.originals}/ not found. Create it and add the original photos.`]);
  }
  const dryRun = options['dry-run'];
  const manifest = await readManifest();
  const { photos, problems } = await findOriginals();
  if (problems.length > 0) fail(problems);

  const socialPhotos = await findSocialPhotos();
  const outdated = await findOutdated(photos, manifest, socialPhotos);
  const orphans = options.prune ? Object.keys(manifest).filter((id) => !photos.has(id)) : [];
  console.log(
    `${photos.size} originals: ${outdated.length} to process, ${orphans.length} to remove`,
  );
  if (dryRun) {
    outdated.forEach(({ id, reason }) => console.log(`  ${reason}: ${id}`));
    orphans.forEach((id) => console.log(`  remove: ${id}`));
    return;
  }

  const failures = [];
  const started = performance.now();
  let done = 0;
  const removeFiles = (id, names) =>
    Promise.all(names.map((name) => rm(photoFile(id, name), { force: true })));

  await forEachLimited(outdated, async ({ id, file, fingerprint }) => {
    try {
      const entry = await processPhoto(id, file, fingerprint, socialPhotos.has(id));
      const current = new Set(outputNames(entry));
      const previous = manifest[id] ? outputNames(manifest[id]) : [];
      await removeFiles(
        id,
        previous.filter((name) => !current.has(name)),
      );
      manifest[id] = entry;
    } catch (error) {
      failures.push(`${file}: ${error.message}`);
    }
    done += 1;
    if (process.stdout.isTTY) process.stdout.write(`\r  ${done}/${outdated.length}`);
    else if (done % 50 === 0) console.log(`  ${done}/${outdated.length}`);
  });
  for (const id of orphans) {
    await removeFiles(id, outputNames(manifest[id]));
    delete manifest[id];
  }

  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })),
  );
  await writeSafely(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`\n  ${done - failures.length} processed in ${seconds}s`);
  if (failures.length > 0) fail(failures);
}

async function audit() {
  const { photos, problems } = await findOriginals();
  const byHash = new Map();
  const formats = {};
  let bytes = 0;
  let withMetadata = 0;
  await forEachLimited(photos, async ([, file]) => {
    const data = await readFile(path.join(originals, file));
    bytes += data.length;
    const extension = path.extname(file).slice(1).toLowerCase();
    formats[extension] = (formats[extension] ?? 0) + 1;
    byHash.set(hash(data), [...(byHash.get(hash(data)) ?? []), file]);
    if (!/\.hei[cf]$/i.test(file)) {
      const { exif, width } = await sharp(data).metadata();
      if (exif) withMetadata += 1;
      if (width < 960) problems.push(`${file}: only ${width}px wide; may look soft`);
    }
  });
  console.log(`${photos.size} originals, ${megabytes(bytes)}`, formats);
  console.log(`${withMetadata} contain camera metadata (removed from published versions)`);
  for (const files of byHash.values()) {
    if (files.length > 1) problems.push(`Identical photos: ${files.join(', ')}`);
  }
  problems.sort().forEach((problem) => console.log(`- ${problem}`));
}

/** Verifies the published photos. Works without the originals, so it also runs on GitHub. */
async function check() {
  const manifest = await readManifest();
  const problems = [];
  const expected = new Set();
  await forEachLimited(Object.entries(manifest), async ([id, entry]) => {
    for (const name of outputNames(entry)) {
      const file = photoFile(id, name);
      const label = path.relative(root, file);
      expected.add(file);
      if (!existsSync(file)) {
        problems.push(`${label}: missing`);
        continue;
      }
      const data = await readFile(file);
      const { width, height, exif, xmp } = await sharp(data).metadata();
      const social = name === 'social.jpg';
      const target = social ? 1200 : Number.parseInt(name, 10);
      const targetHeight = social ? 630 : (target * entry.height) / entry.width;
      if (width !== target || Math.abs(height - targetHeight) > 1) {
        problems.push(`${label}: wrong dimensions ${width}x${height}`);
      }
      if (exif || xmp) problems.push(`${label}: contains metadata`);
      const limit = social
        ? config.maxKilobytes.social
        : config.maxKilobytes[config.widths.find((candidate) => candidate >= target)];
      if (data.length > limit * 1000) {
        problems.push(
          `${label}: ${Math.round(data.length / 1000)} KB is over the ${limit} KB limit`,
        );
      }
    }
  });
  for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
    const file = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && entry.name !== '.DS_Store' && !expected.has(file)) {
      problems.push(`${path.relative(root, file)}: not created by npm run images:optimize`);
    }
  }
  if (existsSync(originals)) {
    const found = await findOriginals();
    problems.push(...found.problems);
    const outdated = await findOutdated(found.photos, manifest, await findSocialPhotos());
    problems.push(...outdated.map(({ id, reason }) => `${id}: ${reason}; run images:optimize`));
  }
  if (problems.length > 0) fail(problems.sort());
  console.log(`${Object.keys(manifest).length} photos (${expected.size} files) OK`);
}

async function report() {
  const manifest = await readManifest();
  const byWidth = {};
  let original = 0;
  let optimized = 0;
  for (const [id, entry] of Object.entries(manifest)) {
    original += entry.originalBytes;
    optimized += entry.bytes;
    for (const width of entry.widths) {
      const step = config.widths.find((candidate) => candidate >= width);
      const { size } = await stat(photoFile(id, `${width}.webp`));
      byWidth[step] ??= { files: 0, bytes: 0 };
      byWidth[step].files += 1;
      byWidth[step].bytes += size;
    }
  }
  console.log(`Originals: ${Object.keys(manifest).length} photos, ${megabytes(original)}`);
  console.log(`Published: ${megabytes(optimized)} for all sizes together`);
  console.table(
    Object.fromEntries(
      Object.entries(byWidth).map(([width, { files, bytes }]) => [
        `up to ${width}px`,
        { files, total: megabytes(bytes), average: `${Math.round(bytes / files / 1000)} KB` },
      ]),
    ),
  );
}

const commands = { audit, optimize, check, report };
const command = commands[positionals[0]];
if (!command) fail([`Use one of: ${Object.keys(commands).join(', ')}`]);
await command();
