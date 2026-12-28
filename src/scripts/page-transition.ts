import { reducedMotion } from './media';

const FADE_MS = 420;
const overlay = document.querySelector<HTMLElement>('[data-page-transition]');

/** Fades the page out before following links to other pages of this site. */
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || reducedMotion.matches || !overlay) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (!link || link.target || link.hasAttribute('download')) return;

  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return;

  event.preventDefault();
  overlay.classList.add('is-active');
  setTimeout(() => location.assign(url.href), FADE_MS);
});

// Pages restored by the back button would otherwise stay covered.
window.addEventListener('pageshow', () => overlay?.classList.remove('is-active'));
