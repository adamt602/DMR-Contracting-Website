/** Opens `a[data-lightbox]` photo links in an overlay; without JavaScript they open the file. */
const lightbox = document.querySelector<HTMLElement>('[data-lightbox-overlay]');
const image = lightbox?.querySelector('img');
const closeButton = lightbox?.querySelector('button');

if (lightbox && image && closeButton) {
  let opener: HTMLElement | null = null;

  const close = () => {
    lightbox.hidden = true;
    image.removeAttribute('src');
    document.body.style.overflow = '';
    opener?.focus({ preventScroll: true });
  };

  document.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[data-lightbox]')
        : null;
    if (!link) return;
    event.preventDefault();
    opener = link;
    image.src = link.href;
    image.alt = link.querySelector('img')?.alt ?? '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeButton.focus();
  });

  lightbox.addEventListener('click', close);
  lightbox.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
    // The close button is the only control, so focus stays on it.
    if (event.key === 'Tab') event.preventDefault();
  });
}
