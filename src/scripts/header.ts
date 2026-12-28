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

// Sliding highlight behind the hovered link in the home page navigation pill.
const indicator = document.querySelector<HTMLElement>('[data-nav-indicator]');
const links = indicator?.parentElement;
if (indicator && links) {
  links.addEventListener('mouseover', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;
    indicator.style.left = `${link.offsetLeft}px`;
    indicator.style.width = `${link.offsetWidth}px`;
    indicator.style.opacity = '1';
  });
  links.addEventListener('mouseleave', () => (indicator.style.opacity = '0'));
}
