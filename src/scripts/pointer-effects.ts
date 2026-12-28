import { finePointer } from './media';

/** Pointer position relative to the element, from 0 to 1 on each axis. */
function relativePosition(element: HTMLElement, event: MouseEvent) {
  const box = element.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) / box.width,
    y: (event.clientY - box.top) / box.height,
    box,
  };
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

if (finePointer.matches) initSpotlight();
