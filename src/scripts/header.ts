import { desktopLayout } from './media';
import { lockScroll, unlockScroll } from './scroll-lock';

const header = document.querySelector<HTMLElement>('[data-header]');
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
const pageContent = document.querySelectorAll<HTMLElement>('main, footer');

function setMenuOpen(open: boolean) {
  if (!header || !toggle || !menu || menu.hidden === !open) return;
  menu.hidden = !open;
  header.classList.toggle('is-menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  // Keep keyboard and screen reader focus inside the open menu.
  pageContent.forEach((element) => (element.inert = open));
  if (open) lockScroll();
  else unlockScroll();
}

toggle?.addEventListener('click', () => setMenuOpen(Boolean(menu?.hidden)));
menu?.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a')) setMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu || menu.hidden) return;
  setMenuOpen(false);
  toggle?.focus();
});
desktopLayout.addEventListener('change', () => setMenuOpen(false));

// The home page header is transparent over the hero and turns solid after scrolling.
if (header?.hasAttribute('data-overlay')) {
  const updateScrolled = () => header.classList.toggle('is-scrolled', window.scrollY > 60);
  window.addEventListener('scroll', updateScrolled, { passive: true });
  updateScrolled();
}
