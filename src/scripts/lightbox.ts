/**
 * Opens `a[data-lightbox]` photo links in a viewer; without JavaScript they open the file.
 * Previous and next stay inside the closest `[data-lightbox-group]`, or cover the whole page.
 */
const SWIPE_DISTANCE = 50;
const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox-overlay]');
const image = dialog?.querySelector('img');
const caption = dialog?.querySelector('[data-lightbox-caption]');

if (dialog && image && caption) {
  let links: HTMLAnchorElement[] = [];
  let current = 0;

  const show = (index: number) => {
    current = (index + links.length) % links.length;
    const alt = links[current].querySelector('img')?.alt ?? '';
    image.src = links[current].href;
    image.alt = alt;
    caption.textContent = `${alt} of ${links.length}`;
  };
  const step = (offset: number) => links.length > 1 && show(current + offset);

  document.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[data-lightbox]')
        : null;
    if (!link) return;
    event.preventDefault();
    const group = link.closest('[data-lightbox-group]') ?? document;
    links = [...group.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]')];
    show(links.indexOf(link));
    document.body.style.overflow = 'hidden';
    // The browser keeps focus inside, closes on Escape, and returns focus afterwards.
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    document.body.style.overflow = '';
  });
  dialog.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>('[data-lightbox-step]');
    if (button) step(Number(button.dataset.lightboxStep));
    else if (event.target !== image) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });

  let touchStart = 0;
  dialog.addEventListener('touchstart', (event) => (touchStart = event.touches[0].clientX), {
    passive: true,
  });
  dialog.addEventListener('touchend', (event) => {
    const distance = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(distance) > SWIPE_DISTANCE) step(distance > 0 ? -1 : 1);
  });
}
