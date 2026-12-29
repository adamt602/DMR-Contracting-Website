import { reducedMotion } from './media';

/**
 * The job that builds itself on the home page. It starts when someone first sees it, plays once,
 * and waits while it is off screen. Choosing a step stops it there. With reduced motion it does
 * not play: the finished room is shown, and the steps can still be chosen.
 */
type State = 'waiting' | 'playing' | 'paused' | 'stopped' | 'finished';

const LABELS: Partial<Record<State, string>> = {
  playing: 'Pause animation',
  finished: 'Replay animation',
};

const section = document.querySelector<HTMLElement>('[data-process]');
const drawing = section?.querySelector<SVGElement>('[data-wall-build]');
const control = section?.querySelector<HTMLButtonElement>('[data-process-control]');
const buttons = [...(section?.querySelectorAll<HTMLElement>('[data-process-step]') ?? [])];

if (section && drawing && control && buttons.length > 0) {
  let step = 0;

  const show = (next: number) => {
    step = next;
    drawing.dataset.step = String(step);
    buttons.forEach((button, index) => {
      button.classList.toggle('is-done', index + 1 < step);
      if (index + 1 === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  };
  const setState = (state: State) => {
    section.dataset.state = state;
    control.hidden = state === 'waiting' || reducedMotion.matches;
    control.setAttribute('aria-label', LABELS[state] ?? 'Play animation');
  };

  // The bar under the current step has filled up.
  section.addEventListener('animationend', ({ pseudoElement }) => {
    if (pseudoElement !== '::after' || section.dataset.state !== 'playing') return;
    if (step < buttons.length) show(step + 1);
    else setState('finished');
  });

  control.addEventListener('click', () => {
    const { state } = section.dataset;
    if (state === 'playing') {
      setState('paused');
      return;
    }
    if (state === 'finished' || (state === 'stopped' && step === buttons.length)) show(1);
    else if (state === 'stopped') show(step + 1);
    setState('playing');
  });

  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      show(index + 1);
      setState('stopped');
    }),
  );

  if (reducedMotion.matches) {
    show(buttons.length);
    setState('stopped');
  } else {
    show(0);
    setState('waiting');
    new IntersectionObserver(
      ([{ intersectionRatio }]) => {
        section.toggleAttribute('data-away', intersectionRatio < 0.15);
        if (intersectionRatio >= 0.5 && section.dataset.state === 'waiting') {
          show(1);
          setState('playing');
        }
      },
      { threshold: [0, 0.15, 0.5] },
    ).observe(drawing);
  }
}
