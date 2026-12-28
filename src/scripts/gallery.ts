import { photoFiles } from '../lib/photo-files';
import { arrangeWall, BLOCK_SIZE } from '../lib/photo-wall';
import { initFilterBar } from './filter-bar';
import { reducedMotion } from './media';
import { isPlainClick, openViewer, preloadViewerFor } from './photo-viewer';

/** The gallery wall: random photos, "Shuffle", filters, "Show more", and the photo viewer. */

/** Written into the page by gallery.astro. */
export interface GalleryData {
  name: string;
  category: string;
  summary?: string;
  url?: string;
  photos: { id: string; width: number; height: number; widths: number[] }[];
}

interface WallState {
  seed: number;
  shown: number;
}

const LEAVE_MS = 220;
const LEAVE_STAGGER_MS = 25;
/** Photos of the first block that are on screen when the page opens. */
const EAGER_COUNT = 5;

const find = <T extends HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-gallery-${name}]`);
const wall = find('wall');
const template = find<HTMLTemplateElement>('tile');
const data = find('data');
const count = find('count');
const more = find<HTMLButtonElement>('more');
const shuffleButton = find<HTMLButtonElement>('shuffle');

if (wall && template && data && count && more && shuffleButton) {
  const sets: GalleryData[] = JSON.parse(data.textContent ?? '[]');
  const photos = sets.flatMap(({ photos: setPhotos, ...set }) =>
    setPhotos.map((photo, index) => ({
      ...photo,
      ...photoFiles(photo.id, photo.widths),
      alt: `${set.name}, photo ${index + 1}`,
      building: set.name,
      category: set.category,
      caption: { title: set.name, text: set.summary, url: set.url },
    })),
  );

  let category = '';
  let seed = 0;
  let order: typeof photos = [];
  let tiles: HTMLElement[] = [];
  /** Changes with every new wall, so a slower earlier change cannot overwrite it. */
  let change = 0;

  // Each photo appears once its tile is on screen and the file has arrived.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-on-screen');
        observer.unobserve(target);
      }
    },
    { threshold: 0.1 },
  );

  const createTile = (index: number) => {
    const photo = order[index];
    const tile = template.content.firstElementChild?.cloneNode(true) as HTMLAnchorElement;
    const image = tile.querySelector('img') as HTMLImageElement;
    const label = tile.querySelector('span') as HTMLElement;
    const position = index % BLOCK_SIZE;

    tile.href = photo.src;
    tile.style.setProperty('--position', String(position));
    label.textContent = photo.building;
    image.alt = photo.alt;
    image.loading = index < EAGER_COUNT ? 'eager' : 'lazy';
    if (index === 0) image.fetchPriority = 'high';
    image.addEventListener('load', () => tile.classList.add('is-loaded'), { once: true });
    image.sizes =
      position === 0 || position === BLOCK_SIZE - 1
        ? '(max-width: 880px) calc(100vw - 48px), min(50vw, 690px)'
        : '(max-width: 880px) 50vw, min(25vw, 340px)';
    image.srcset = photo.srcset;
    image.src = photo.src;
    observer.observe(tile);
    return tile;
  };

  const showNextBlock = () => {
    const start = tiles.length;
    const length = Math.min(BLOCK_SIZE, order.length - start);
    const block = document.createElement('div');
    block.className = length === BLOCK_SIZE ? 'block' : 'block is-partial';
    block.style.setProperty('--tiles', String(length));
    const added = Array.from({ length }, (_, offset) => createTile(start + offset));
    block.append(...added);
    wall.append(block);
    tiles.push(...added);
  };

  const update = () => {
    const kind = category ? `${category} ` : '';
    count.textContent = `Showing ${tiles.length} of ${order.length} ${kind}photos`;
    more.hidden = tiles.length === order.length;
    shuffleButton.hidden = order.length <= BLOCK_SIZE;
    const state: WallState = { seed, shown: tiles.length };
    history.replaceState(state, '');
  };

  const showWall = (newSeed: number, shown = BLOCK_SIZE) => {
    seed = newSeed;
    order = arrangeWall(
      photos.filter((photo) => !category || photo.category === category),
      seed,
    );
    tiles = [];
    observer.disconnect();
    wall.replaceChildren();
    do showNextBlock();
    while (tiles.length < Math.min(shown, order.length));
    update();
  };

  const newSeed = () => Math.floor(Math.random() * 2 ** 31);

  /** Fades the current photos out one after another, then shows new ones. */
  const changeWall = async () => {
    change += 1;
    const current = change;
    if (!reducedMotion.matches) {
      const visible = tiles.filter((tile) => {
        const { top, bottom } = tile.getBoundingClientRect();
        return bottom > 0 && top < innerHeight;
      });
      const animations = visible.map((tile, index) =>
        tile.animate(
          { opacity: 0, transform: 'scale(0.94)' },
          {
            duration: LEAVE_MS,
            delay: index * LEAVE_STAGGER_MS,
            easing: 'ease-in',
            fill: 'forwards',
          },
        ),
      );
      await Promise.allSettled(animations.map(({ finished }) => finished));
    }
    if (current === change) showWall(newSeed());
  };

  category = initFilterBar((selected) => {
    category = selected;
    void changeWall();
  });
  shuffleButton.addEventListener('click', () => void changeWall());
  more.addEventListener('click', () => {
    showNextBlock();
    update();
  });

  preloadViewerFor(wall);
  wall.addEventListener('click', (event) => {
    const tile = event.target instanceof Element ? event.target.closest('a') : null;
    if (!tile || !isPlainClick(event)) return;
    event.preventDefault();
    // Next and previous continue through every photo, including those not on the wall yet.
    const slides = order.map((photo, index) => ({ ...photo, element: tiles[index] }));
    void openViewer(slides, tiles.indexOf(tile));
  });

  // Every visit starts with other photos, except when returning with the back button.
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const previous: WallState | null = navigation?.type === 'back_forward' ? history.state : null;
  if (previous?.seed) showWall(previous.seed, previous.shown);
  else showWall(newSeed());
}
