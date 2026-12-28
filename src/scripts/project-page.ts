/** Scroll progress bar. */
const progressBar = document.querySelector<HTMLElement>('[data-scroll-progress]');

function update() {
  const { scrollHeight, clientHeight } = document.documentElement;
  const scrollable = scrollHeight - clientHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  if (progressBar) progressBar.style.width = `${progress}%`;
}

window.addEventListener('scroll', update, { passive: true });
update();
