import { scroll } from 'motion';
import { animate } from 'motion/mini';
import { reducedMotion } from './media';

/**
 * Movement tied to scrolling. Motion hands it to the browser's own scroll timeline where there
 * is one, so it stays smooth while the page is busy.
 * - `data-scroll-sink`: hero photo that moves more slowly than the page
 * - `data-scroll-fade`: hero text that fades as it leaves
 * - `data-scroll-drift`: photo that drifts inside its frame while passing by
 * - `data-scroll-progress`: bar that shows how far down the page someone is
 */
const all = (name: string) => document.querySelectorAll<HTMLElement>(`[data-scroll-${name}]`);
const LEAVING = ['start start', 'end start'] as const;
const PASSING = ['start end', 'end start'] as const;

function link(
  element: HTMLElement,
  keyframes: { transform?: string[]; opacity?: number[] },
  range?: typeof LEAVING | typeof PASSING,
) {
  // Follows the frame around the photo, because the photo itself is moving.
  const frame = range === PASSING ? element.parentElement : element.closest('section');
  const target = frame ?? element;
  scroll(
    animate(element, keyframes, { ease: 'linear' }),
    range ? { target, offset: [...range] } : undefined,
  );
}

all('progress').forEach((bar) => link(bar, { transform: ['scaleX(0)', 'scaleX(1)'] }));

if (!reducedMotion.matches) {
  all('sink').forEach((photo) =>
    link(photo, { transform: ['translateY(0%)', 'translateY(9%)'] }, LEAVING),
  );
  all('fade').forEach((text) =>
    link(text, { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(-48px)'] }, LEAVING),
  );
  all('drift').forEach((photo) =>
    link(photo, { transform: ['translateY(-7%)', 'translateY(7%)'] }, PASSING),
  );
}
