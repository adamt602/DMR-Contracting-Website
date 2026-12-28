import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** For example `projects/method-studios/method-studios-01`; see src/lib/photos.ts. */
const photoId = z.string();

/** Construction projects: one JSON file per project; the file name is the URL slug. */
const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: z.strictObject({
    /** Position on the projects page (ascending). */
    order: z.number(),
    name: z.string(),
    category: z.string(),
    address: z.string(),
    /** Overview paragraphs; the first is shown as the lead. */
    description: z.array(z.string()).min(1),
    details: z.array(z.strictObject({ label: z.string(), value: z.string() })),
    heroPhoto: photoId,
    photos: z.array(photoId).min(1),
    /** Card on the projects page. Omit to keep the project off that page. */
    listing: z
      .strictObject({
        name: z.string().optional(),
        address: z.string().optional(),
        /** Also used as the filter button label. */
        category: z.string(),
        description: z.string(),
        photo: photoId,
        hoverPhoto: photoId,
      })
      .optional(),
    /** Card in the home page "Featured Work" section; uses the listing's photos. */
    featured: z
      .strictObject({ order: z.number(), category: z.string(), description: z.string() })
      .optional(),
    /** One line shown with the project's photos in the gallery. */
    gallerySummary: z.string().optional(),
    /** Gallery filter; only needed without a `listing`, whose category is used otherwise. */
    galleryCategory: z.string().optional(),
  }),
});

/** CrewDeck policies. Only `approved` documents are published; see README. */
const crewdeckPolicies = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/crewdeck' }),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    status: z.enum(['draft', 'approved']),
    /** Required once approved, for example "January 15, 2027". */
    effectiveDate: z.string().optional(),
  }),
});

export const collections = { projects, crewdeckPolicies };
