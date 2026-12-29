import { reducedMotion } from './media';

/**
 * The wall that builds itself on the home page. It plays once when it comes into view; choosing
 * a step stops it there. With reduced motion only the finished wall is shown at first.
 */
const STEP_MS = 2600;

const section = document.querySelector<HTMLElement>('[data-process]');
const drawing = section?.querySelector<SVGElement>('[data-wall-build]');
const buttons = [...(section?.querySelectorAll<HTMLElement>('[data-process-step]') ?? [])];

if (section && drawing && buttons.length > 0) {
  let timer = 0;
  section.style.setProperty('--step-time', `${STEP_MS}ms`);

  const show = (step: number) => {
    drawing.dataset.step = String(step);
    buttons.forEach((button, index) => {
      button.classList.toggle('is-done', index + 1 < step);
      if (index + 1 === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  };
  const stop = () => {
    clearTimeout(timer);
    delete section.dataset.playing;
  };
  const play = (step: number) => {
    show(step);
    if (step === buttons.length) stop();
    else timer = window.setTimeout(() => play(step + 1), STEP_MS);
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      section.dataset.playing = '';
      play(1);
    },
    { threshold: 0.5 },
  );

  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      observer.disconnect();
      stop();
      show(index + 1);
    }),
  );

  if (reducedMotion.matches) {
    show(buttons.length);
  } else {
    show(0);
    observer.observe(drawing);
  }
}
