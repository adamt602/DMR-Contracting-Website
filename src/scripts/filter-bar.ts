/**
 * Connects the FilterBar buttons. The choice is kept in the address (`?type=`), so Back and
 * sharing work. Returns the category requested by the address, or '' for all.
 */
export function initFilterBar(onChange: (category: string) => void): string {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const select = (category: string) =>
    buttons.forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.filter === category)),
    );

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter ?? '';
      const url = new URL(location.href);
      if (category) url.searchParams.set('type', category);
      else url.searchParams.delete('type');
      history.replaceState(null, '', url);
      select(category);
      onChange(category);
    });
  });

  const requested = new URLSearchParams(location.search).get('type') ?? '';
  if (!buttons.some(({ dataset }) => dataset.filter === requested)) return '';
  select(requested);
  return requested;
}
