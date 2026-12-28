import type { ImageMetadata } from 'astro';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

/**
 * The only module that knows where project content comes from. Pages and components use the
 * types below, so the content collection can later be replaced by REST API calls here.
 */

export interface Project {
  slug: string;
  url: string;
  name: string;
  category: string;
  address: string;
  description: string[];
  details: { label: string; value: string }[];
  heroPhoto: ImageMetadata;
  photos: ImageMetadata[];
}

export interface ProjectCard {
  url: string;
  name: string;
  category: string;
  address: string;
  description: string;
  size: 'small' | 'large';
  photo: ImageMetadata;
  hoverPhoto: ImageMetadata;
}

export interface GalleryItem {
  photo: ImageMetadata;
  mobilePhoto?: ImageMetadata;
  /** Present when the photo links to a project instead of opening the lightbox. */
  project?: { url: string; name: string; address: string; summary: string };
}

type ProjectEntry = CollectionEntry<'projects'>;

export const projectUrl = (slug: string) => `/projects/${slug}`;

async function getEntries(): Promise<ProjectEntry[]> {
  const entries = await getCollection('projects');
  return entries.sort((a, b) => a.data.order - b.data.order);
}

function toProject({ id, data }: ProjectEntry): Project {
  const { name, category, address, description, details, heroPhoto, photos } = data;
  return {
    slug: id,
    url: projectUrl(id),
    name,
    category,
    address,
    description,
    details,
    heroPhoto,
    photos,
  };
}

function toCard({ id, data }: ProjectEntry): ProjectCard | undefined {
  if (!data.listing) return undefined;
  return {
    ...data.listing,
    url: projectUrl(id),
    name: data.listing.name ?? data.name,
    address: data.listing.address ?? data.address,
  };
}

export async function getProjects(): Promise<Project[]> {
  return (await getEntries()).map(toProject);
}

export async function getProjectCards(): Promise<ProjectCard[]> {
  return (await getEntries()).flatMap((entry) => toCard(entry) ?? []);
}

export async function getFeaturedProjectCards(): Promise<ProjectCard[]> {
  return (await getEntries())
    .flatMap((entry) => {
      const card = toCard(entry);
      return card && entry.data.featured ? [{ card, featured: entry.data.featured }] : [];
    })
    .sort((a, b) => a.featured.order - b.featured.order)
    .map(({ card, featured: { category, description } }) => ({ ...card, category, description }));
}

export async function getGallery(id: 'full' | 'home-preview'): Promise<GalleryItem[]> {
  const gallery = await getEntry('galleries', id);
  if (!gallery) throw new Error(`Unknown gallery: ${id}`);
  const entries = await getEntries();

  const linkedProjects = new Map(
    entries.flatMap(({ id: slug, data }) => {
      const tile = data.galleryTile;
      if (!tile) return [];
      const project = {
        url: projectUrl(slug),
        name: tile.name ?? data.name,
        address: tile.address ?? data.address,
        summary: tile.summary,
      };
      return [[tile.photo.src, project] as const];
    }),
  );

  return gallery.data.sections.flatMap((section) => {
    if ('photos' in section) {
      return section.photos.map((item) => ({
        ...item,
        project: linkedProjects.get(item.photo.src),
      }));
    }
    const entry = entries.find(({ id: slug }) => slug === section.project.id);
    if (!entry) throw new Error(`Gallery "${id}" references missing project ${section.project.id}`);
    return entry.data.photos.map((photo) => ({ photo, project: linkedProjects.get(photo.src) }));
  });
}
