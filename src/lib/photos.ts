import manifest from '../data/photos.json';
import { photoFiles, type PhotoFiles } from './photo-files';

/**
 * Optimized photos made by `npm run images:optimize`. A photo's id is its path in
 * `photo-originals/` without the extension, for example `projects/method-studios/method-studios-01`.
 */
export interface Photo extends PhotoFiles {
  id: string;
  width: number;
  height: number;
  /** Widths of the published versions, smallest first. */
  widths: number[];
  /** Tiny version, as base64 WebP; see `previewImage`. */
  preview: string;
  /** Sharing preview; only main project photos have one. */
  socialSrc?: string;
}

interface ManifestEntry {
  width: number;
  height: number;
  widths: number[];
  preview: string;
  social?: boolean;
}

const entries = manifest as Record<string, ManifestEntry>;

export function getPhoto(id: string): Photo {
  const entry = Object.hasOwn(entries, id) ? entries[id] : undefined;
  if (!entry) {
    throw new Error(`Unknown photo "${id}". Check the name, or run npm run images:optimize.`);
  }
  return {
    id,
    width: entry.width,
    height: entry.height,
    widths: entry.widths,
    preview: entry.preview,
    ...photoFiles(id, entry.widths),
    socialSrc: entry.social ? `/images/${id}-social.jpg` : undefined,
  };
}

/** How wide photos are displayed, so browsers download no more than they need. */
export const photoSizes = {
  hero: '(max-width: 880px) 75vh, 100vw',
  quarterWidth: '(max-width: 880px) 45vw, min(25vw, 336px)',
  thirdWidth: '(max-width: 880px) calc(100vw - 48px), min(33vw, 454px)',
  contentWidth: '(max-width: 1440px) 100vw, 1344px',
  halfWidth: '(max-width: 880px) calc(100vw - 48px), min(50vw, 690px)',
};

/**
 * Splits photos, in order, into columns of similar height. This is done at build time because
 * browsers that balance columns themselves move photos around, and download far too many of
 * them, while a long page is still arriving.
 */
export function splitIntoColumns<T extends { width: number; height: number }>(
  photos: T[],
  count: number,
): T[][] {
  const GAP = 0.045;
  const heightOf = ({ width, height }: T) => height / width + GAP;

  const fill = (limit: number) => {
    const columns: T[][] = [[]];
    let height = 0;
    for (const photo of photos) {
      if (height > 0 && height + heightOf(photo) > limit) {
        columns.push([]);
        height = 0;
      }
      columns[columns.length - 1].push(photo);
      height += heightOf(photo);
    }
    return columns;
  };

  // Find the shortest column height that still needs no more than `count` columns.
  let low = 0;
  let high = photos.reduce((total, photo) => total + heightOf(photo), 0);
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2;
    if (fill(middle).length <= count) high = middle;
    else low = middle;
  }
  return fill(high);
}
