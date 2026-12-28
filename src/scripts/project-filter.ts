import { initFilterBar } from './filter-bar';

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

const requested = initFilterBar(apply);
if (requested) apply(requested);
