import { defineCollection, reference, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Construction projects: one JSON file per project; the file name is the URL slug. */
const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: ({ image }: SchemaContext) =>
    z.strictObject({
      /** Position on the projects page (ascending). */
      order: z.number(),
      name: z.string(),
      category: z.string(),
      address: z.string(),
      /** Overview paragraphs; the first is shown as the lead. */
      description: z.array(z.string()).min(1),
      details: z.array(z.strictObject({ label: z.string(), value: z.string() })),
      heroPhoto: image(),
      photos: z.array(image()).min(1),
      /** Card on the projects page. Omit to keep the project off that page. */
      listing: z
        .strictObject({
          name: z.string().optional(),
          address: z.string().optional(),
          /** Also used as the filter button label. */
          category: z.string(),
          description: z.string(),
          size: z.enum(['small', 'large']),
          photo: image(),
          hoverPhoto: image(),
        })
        .optional(),
      /** Card in the home page "Featured Work" section; uses the listing's photos. */
      featured: z
        .strictObject({ order: z.number(), category: z.string(), description: z.string() })
        .optional(),
      /** The gallery photo that links to this project, with its caption. */
      galleryTile: z
        .strictObject({
          photo: image(),
          name: z.string().optional(),
          address: z.string().optional(),
          summary: z.string(),
        })
        .optional(),
    }),
});

/** Ordered photo galleries. A section is either a whole project or a hand-picked list. */
const galleries = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/galleries' }),
  schema: ({ image }: SchemaContext) =>
    z.strictObject({
      sections: z.array(
        z.union([
          z.strictObject({ project: reference('projects') }),
          z.strictObject({
            photos: z.array(
              z.strictObject({
                photo: image(),
                /** Replacement shown at the mobile breakpoint. */
                mobilePhoto: image().optional(),
              }),
            ),
          }),
        ]),
      ),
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

export const collections = { projects, galleries, crewdeckPolicies };
