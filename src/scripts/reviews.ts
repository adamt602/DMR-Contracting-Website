import { desktopLayout, reducedMotion } from './media';

/**
 * The review belt on the home page: it glides by itself, pauses under the mouse, and stops for
 * good once someone swipes or uses the arrows, so a review never moves away from its reader.
 */
const PIXELS_PER_FRAME = { desktop: 0.7, phone: 0.5 };

const find = <T extends HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-reviews${name}]`);
const section = find('');
const viewport = find('-window');
const controls = find('-controls');
const toggle = find<HTMLButtonElement>('-toggle');

async function start(area: HTMLElement, belt: HTMLElement, buttons: HTMLElement) {
  const [{ default: EmblaCarousel }, { default: AutoScroll }] = await Promise.all([
    import('embla-carousel'),
    import('embla-carousel-auto-scroll'),
  ]);
  const autoScroll = AutoScroll({
    speed: desktopLayout.matches ? PIXELS_PER_FRAME.desktop : PIXELS_PER_FRAME.phone,
    startDelay: 0,
    playOnInit: false,
    stopOnFocusIn: false,
  });
  belt.classList.add('is-ready');
  belt.removeAttribute('tabindex');
  const carousel = EmblaCarousel(belt, { loop: true, align: 'center', duration: 32 }, [autoScroll]);

  let isWanted = !reducedMotion.matches;
  let isHovered = false;
  let isOnScreen = false;
  const update = () => {
    if (isWanted && !isHovered && isOnScreen) autoScroll.play();
    else autoScroll.stop();
    toggle?.toggleAttribute('data-paused', !isWanted);
    toggle?.setAttribute('aria-label', isWanted ? 'Pause reviews' : 'Play reviews');
  };
  const takeOver = () => {
    isWanted = false;
    update();
  };

  // Touch screens report "hover" after a tap, which would pause the belt without a reason.
  belt.addEventListener('pointerenter', ({ pointerType }) => {
    isHovered = pointerType === 'mouse';
    update();
  });
  belt.addEventListener('pointerleave', () => {
    isHovered = false;
    update();
  });
  carousel.on('pointerDown', takeOver);
  buttons.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    if (button === toggle) {
      isWanted = !isWanted;
      update();
      return;
    }
    takeOver();
    if (button.matches('[data-reviews-next]')) carousel.scrollNext();
    else carousel.scrollPrev();
  });
  new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    update();
  }).observe(area);

  if (toggle) toggle.hidden = reducedMotion.matches;
  buttons.hidden = false;
}

// The carousel code is downloaded shortly before the reviews come into view.
if (section && viewport && controls) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void start(section, viewport, controls);
    },
    { rootMargin: '800px' },
  );
  observer.observe(section);
}
