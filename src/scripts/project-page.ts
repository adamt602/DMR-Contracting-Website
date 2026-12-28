/** Scroll progress bar, and the overview that appears once the visitor starts scrolling. */
const progressBar = document.querySelector<HTMLElement>('[data-scroll-progress]');
const overview = document.querySelector('[data-overview]');

function update() {
  const { scrollHeight, clientHeight } = document.documentElement;
  const scrollable = scrollHeight - clientHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  if (progressBar) progressBar.style.width = `${progress}%`;
  if (window.scrollY > 80) overview?.classList.add('is-visible');
}

window.addEventListener('scroll', update, { passive: true });
update();
