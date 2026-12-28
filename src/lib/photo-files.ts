/** Addresses of a photo's published versions. Used at build time and in the browser. */
export interface PhotoFiles {
  /** Largest version, for the photo viewer. */
  src: string;
  /** Every version, for the browser to choose from. */
  srcset: string;
}

export function photoFiles(id: string, widths: number[]): PhotoFiles {
  const file = (width: number) => `/images/${id}-${width}.webp`;
  return {
    src: file(widths[widths.length - 1]),
    srcset: widths.map((width) => `${file(width)} ${width}w`).join(', '),
  };
}

/** CSS background that shows a blurred version of the photo while it downloads. */
export const previewImage = (preview: string) => `url(data:image/webp;base64,${preview})`;
