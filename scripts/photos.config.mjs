/** Settings for `npm run images:*`. See "Photos" in README.md. */
export default {
  /** Full-quality originals. Kept on this computer only; Git ignores this folder. */
  originals: 'photo-originals',
  /** Optimized photos, committed and published as they are. */
  output: 'public/images',
  /** Links each original to its optimized versions; the website reads photo sizes from here. */
  manifest: 'src/data/photos.json',
  /** Folders inside `originals` that hold website photos. Others are archive only. */
  folders: ['projects', 'gallery', 'site', 'team'],

  /**
   * Widths to generate. Photos are never enlarged: a smaller photo ends at its own width.
   * 480px is for the small tiles in the gallery; everything else needs 640px or more.
   */
  widths: [480, 640, 960, 1280, 1920, 2560],
  quality: 85,
  /** Quality for one width, where it differs. */
  qualityByWidth: { 480: 75 },
  /** Sharing preview (JPEG, 1200x630), made for each project's main photo and these photos. */
  socialPhotos: ['site/home-hero-exterior'],

  /** `images:check` fails above these sizes, in KB. */
  maxKilobytes: { 480: 110, 640: 220, 960: 420, 1280: 700, 1920: 1100, 2560: 1800, social: 350 },
};
