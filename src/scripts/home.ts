import { reducedMotion } from './media';

const SLIDE_INTERVAL_MS = 5000;
const COUNT_UP_MS = 1300;

function initHeroSlides() {
  const slides = document.querySelectorAll('[data-hero-slide]');
  if (slides.length < 2 || reducedMotion.matches) return;
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('is-active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('is-active');
  }, SLIDE_INTERVAL_MS);
}

function initStats() {
  const section = document.querySelector<HTMLElement>('[data-stats]');
  if (!section || reducedMotion.matches) return;

  // The HTML holds the final values, so they are correct without JavaScript.
  const counters = [...section.querySelectorAll<HTMLElement>('[data-count-to]')].map((element) => ({
    element,
    target: Number(element.dataset.countTo),
    decimals: Number(element.dataset.decimals),
    suffix: element.dataset.suffix ?? '',
  }));
  const render = (progress: number) => {
    for (const { element, target, decimals, suffix } of counters) {
      element.textContent = (target * progress).toFixed(decimals) + suffix;
    }
  };

  render(0);
  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const elapsed = Math.min(1, Math.max(0, (now - start) / COUNT_UP_MS));
        render(1 - (1 - elapsed) ** 3);
        if (elapsed < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    { threshold: 0.2 },
  ).observe(section);
}

initHeroSlides();
initStats();
