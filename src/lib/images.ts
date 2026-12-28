/**
 * Shared settings for responsive photos. Every photo uses the same widths, so an image that
 * appears in several places is only encoded once per width. Lightboxes open the original file.
 */
const quality = 85;
const widths = [480, 880, 1320];

const mobilePhoto = '(max-width: 880px) calc(100vw - 96px)';

export const photoColumns3 = {
  widths,
  quality,
  sizes: `${mobilePhoto}, min(33vw, 454px)`,
};

export const photoColumns2 = {
  widths,
  quality,
  sizes: `${mobilePhoto}, min(50vw, 690px)`,
};

/** Cards crop to a fixed height, so tall photos need the full card width. */
export const projectCard = photoColumns3;

export const largeProjectCard = {
  widths: [...widths, 1920],
  quality,
  sizes: `${mobilePhoto}, min(66vw, 922px)`,
};

export const hero = {
  widths: [880, 1320, 1920, 2560],
  quality,
  sizes: '(max-aspect-ratio: 3/2) 190vh, 100vw',
};
