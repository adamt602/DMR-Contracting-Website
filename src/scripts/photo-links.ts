import { isPlainClick, openViewer, preloadViewerFor } from './photo-viewer';

/** Opens the page's `a[data-photo-link]` photos in the viewer. */
const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-photo-link]')];

const slides = () =>
  links.map((element) => {
    const image = element.querySelector('img');
    return {
      element,
      src: element.href,
      srcset: image?.srcset ?? '',
      width: Number(image?.getAttribute('width')),
      height: Number(image?.getAttribute('height')),
      alt: image?.alt ?? '',
    };
  });

links.forEach((link, index) => {
  preloadViewerFor(link);
  link.addEventListener('click', (event) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    void openViewer(slides(), index);
  });
});
