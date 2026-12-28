import { getCollection, type CollectionEntry } from 'astro:content';
import { additionalPhotoSets } from '../data/gallery';
import { getPhoto, type Photo } from './photos';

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
  heroPhoto: Photo;
  photos: Photo[];
}

export interface ProjectCard {
  url: string;
  name: string;
  category: string;
  address: string;
  description: string;
  photo: Photo;
  hoverPhoto: Photo;
}

export interface GallerySet {
  name: string;
  /** Filter button the photos appear under. */
  category: string;
  photos: Photo[];
  summary?: string;
  /** Present when the photos belong to a project with its own page. */
  url?: string;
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
    heroPhoto: getPhoto(heroPhoto),
    photos: photos.map(getPhoto),
  };
}

function toCard({ id, data }: ProjectEntry): ProjectCard | undefined {
  if (!data.listing) return undefined;
  return {
    ...data.listing,
    url: projectUrl(id),
    name: data.listing.name ?? data.name,
    address: data.listing.address ?? data.address,
    photo: getPhoto(data.listing.photo),
    hoverPhoto: getPhoto(data.listing.hoverPhoto),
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

/** Every photo, grouped by building: projects first, then sets without a project page. */
export async function getGallery(): Promise<GallerySet[]> {
  const projects = (await getEntries()).map(({ id, data }) => {
    const category = data.galleryCategory ?? data.listing?.category;
    if (!category) throw new Error(`${id}.json needs a galleryCategory, because it has no listing`);
    return {
      name: data.name,
      category,
      photos: data.photos.map(getPhoto),
      summary: data.gallerySummary,
      url: projectUrl(id),
    };
  });
  const others = additionalPhotoSets.map((set) => ({ ...set, photos: set.photos.map(getPhoto) }));
  return [...projects, ...others];
}
