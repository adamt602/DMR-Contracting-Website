import { reducedMotion } from './media';

/** Moves hero photos more slowly than the page, up to 90px. */
const layers = document.querySelectorAll<HTMLElement>('[data-parallax]');

function update() {
  const offset = Math.min(window.scrollY * 0.15, 90);
  layers.forEach((layer) => (layer.style.transform = `translateY(${offset}px)`));
}

if (layers.length > 0 && !reducedMotion.matches) {
  window.addEventListener('scroll', update, { passive: true });
  update();
}
