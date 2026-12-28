const grid = document.querySelector<HTMLElement>('[data-project-grid]');
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    // Large cards only span two columns when every project is shown.
    grid?.classList.toggle('is-filtered', Boolean(category));
    grid?.querySelectorAll<HTMLElement>('[data-category]').forEach((card) => {
      card.hidden = Boolean(category) && card.dataset.category !== category;
    });
  });
});
