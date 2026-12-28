/** Filters the projects page. The choice is kept in the address, so Back and sharing work. */
const grid = document.querySelector<HTMLElement>('[data-project-grid]');
const count = document.querySelector('[data-project-count]');
const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];

function apply(category: string) {
  const cards = [...(grid?.querySelectorAll<HTMLElement>('[data-category]') ?? [])];
  buttons.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === category)),
  );
  cards.forEach((card) => (card.hidden = category !== '' && card.dataset.category !== category));

  const visible = cards.filter((card) => !card.hidden).length;
  if (count) {
    const projects = visible === 1 ? 'project' : 'projects';
    count.textContent = `Showing ${visible} ${category} ${projects}`.replace('  ', ' ');
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter ?? '';
    const url = new URL(location.href);
    if (category) url.searchParams.set('type', category);
    else url.searchParams.delete('type');
    history.replaceState(null, '', url);
    apply(category);
  });
});

const requested = new URLSearchParams(location.search).get('type');
if (requested && buttons.some(({ dataset }) => dataset.filter === requested)) apply(requested);
