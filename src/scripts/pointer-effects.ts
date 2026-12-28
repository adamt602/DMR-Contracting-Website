import { desktopLayout, finePointer, reducedMotion } from './media';

const RETURN_TRANSITION = 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)';

/** Pointer position relative to the element, from 0 to 1 on each axis. */
function relativePosition(element: HTMLElement, event: MouseEvent) {
  const box = element.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) / box.width,
    y: (event.clientY - box.top) / box.height,
    box,
  };
}

/** Buttons drift toward the pointer. The strength is set per page in BaseLayout. */
function initMagnetic() {
  const strength = Number(document.body.dataset.magneticStrength);
  const scale = document.body.dataset.magneticScale;

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((element) => {
    element.addEventListener('mousemove', (event) => {
      const { x, y, box } = relativePosition(element, event);
      const dx = (x - 0.5) * box.width * strength;
      const dy = (y - 0.5) * box.height * strength;
      element.style.transform = `translate(${dx}px, ${dy}px)${scale ? ` scale(${scale})` : ''}`;
    });
    element.addEventListener('mouseleave', () => {
      element.style.transition = RETURN_TRANSITION;
      element.style.transform = '';
      setTimeout(() => (element.style.transition = ''), 400);
    });
  });
}

function initTilt() {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((element) => {
    element.addEventListener('mousemove', (event) => {
      const { x, y } = relativePosition(element, event);
      const rotateX = ((0.5 - y) * 8).toFixed(2);
      const rotateY = ((x - 0.5) * 8).toFixed(2);
      element.style.transform = `translateY(-6px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    element.addEventListener('mouseleave', () => (element.style.transform = ''));
  });
}

function initSpotlight() {
  document.querySelectorAll<HTMLElement>('[data-spotlight]').forEach((element) => {
    const glow = element.querySelector<HTMLElement>('.spotlight-glow');
    if (!glow) return;
    element.addEventListener('mousemove', (event) => {
      const { x, y } = relativePosition(element, event);
      glow.style.setProperty('--mx', `${x * 100}%`);
      glow.style.setProperty('--my', `${y * 100}%`);
      glow.style.opacity = '1';
    });
    element.addEventListener('mouseleave', () => (glow.style.opacity = '0'));
  });
}

/** Decorative dot and ring that follow the pointer; CSS shows them on desktop only. */
function initCursor() {
  const dot = document.querySelector<HTMLElement>('[data-cursor-dot]');
  const ring = document.querySelector<HTMLElement>('[data-cursor-ring]');
  if (!dot || !ring) return;

  let framePending = false;
  let pointer = { x: -100, y: -100 };
  window.addEventListener('mousemove', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (framePending || !desktopLayout.matches) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      dot.style.transform = `translate3d(${pointer.x - 4}px, ${pointer.y - 4}px, 0)`;
      ring.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
    });
  });
  document.addEventListener('mouseover', (event) => {
    const interactive =
      event.target instanceof Element && event.target.closest('a, button, [data-spotlight]');
    ring.classList.toggle('is-active', Boolean(interactive));
  });
}

if (finePointer.matches) {
  initSpotlight();
  initCursor();
  if (!reducedMotion.matches) {
    initMagnetic();
    initTilt();
  }
}
