import { initFilterBar } from './filter-bar';
import { reducedMotion } from './media';

const cards = [...document.querySelectorAll<HTMLElement>('[data-project-grid] [data-category]')];
const count = document.querySelector('[data-project-count]');

function apply(category: string) {
  cards.forEach((card) => (card.hidden = category !== '' && card.dataset.category !== category));
  const visible = cards.filter((card) => !card.hidden).length;
  if (count) {
    const projects = visible === 1 ? 'project' : 'projects';
    count.textContent = `Showing ${visible} ${category} ${projects}`.replace('  ', ' ');
  }
}

/** Lets cards that stay glide to their new place, while the others fade. */
async function applySmoothly(category: string) {
  if (!('startViewTransition' in document) || reducedMotion.matches) {
    apply(category);
    return;
  }
  cards.forEach((card, index) => (card.style.viewTransitionName = `project-${index}`));
  const transition = document.startViewTransition(() => apply(category));
  // A newer choice replaces a running one, and then still needs the names.
  current = transition;
  await transition.finished;
  if (current === transition) cards.forEach((card) => (card.style.viewTransitionName = ''));
}
let current: ViewTransition | undefined;

const requested = initFilterBar((category) => void applySmoothly(category));
if (requested) apply(requested);
