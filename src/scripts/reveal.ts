/**
 * Adds `is-revealed` to `[data-reveal]` elements when they scroll into view.
 * - `data-reveal-threshold`: visible fraction required (default 0.2)
 * - `data-reveal-stagger="4x90"`: delay by position, here 90ms steps in cycles of 4
 */
const observers = new Map<number, IntersectionObserver>();

function reveal(element: HTMLElement) {
  element.classList.add('is-revealed');
  element.dispatchEvent(new CustomEvent('reveal'));
}

function observerFor(threshold: number): IntersectionObserver {
  let observer = observers.get(threshold);
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || !(target instanceof HTMLElement)) continue;
          setTimeout(() => reveal(target), Number(target.dataset.revealDelay ?? 0));
          observer?.unobserve(target);
        }
      },
      { threshold },
    );
    observers.set(threshold, observer);
  }
  return observer;
}

document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
  const { revealStagger, revealThreshold } = element.dataset;
  if (revealStagger) {
    const [cycle, step] = revealStagger.split('x').map(Number);
    const position = Array.prototype.indexOf.call(element.parentElement?.children, element);
    element.dataset.revealDelay = String((position % cycle) * step);
  }
  observerFor(Number(revealThreshold ?? 0.2)).observe(element);
});
