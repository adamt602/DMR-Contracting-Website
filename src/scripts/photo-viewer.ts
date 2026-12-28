import '../styles/photo-viewer.css';

/** One photo in the full-screen viewer. */
export interface Slide {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
  /** The photo on the page; the viewer grows out of it and shrinks back into it. */
  element?: HTMLElement;
  /** Shown below the photo instead of `alt`. */
  caption?: { title: string; text?: string; url?: string };
}

const loadPhotoSwipe = () => import('photoswipe');

/** Downloads the viewer as soon as someone points at a photo, so it opens without a delay. */
export function preloadViewerFor(area: HTMLElement) {
  for (const type of ['pointerover', 'focusin'] as const) {
    area.addEventListener(type, () => void loadPhotoSwipe(), { once: true, passive: true });
  }
}

/** True for clicks that should open the viewer, not a new tab or window. */
export const isPlainClick = (event: MouseEvent) =>
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

function captionContent({ alt, caption }: Slide): Node[] {
  const title = document.createElement('strong');
  title.textContent = caption?.title ?? alt;
  const content: Node[] = [title];
  if (caption?.text) {
    const text = document.createElement('span');
    text.textContent = caption.text;
    content.push(text);
  }
  if (caption?.url) {
    const link = document.createElement('a');
    link.href = caption.url;
    link.textContent = 'View this project →';
    content.push(link);
  }
  return content;
}

export async function openViewer(slides: Slide[], index: number) {
  const { default: PhotoSwipe } = await loadPhotoSwipe();
  const viewer = new PhotoSwipe({
    dataSource: slides.map(({ element, ...slide }) => ({
      ...slide,
      element,
      msrc: element?.querySelector('img')?.currentSrc,
      thumbCropped: true,
    })),
    index,
    bgOpacity: 0.96,
    // Room for the controls above and the caption below.
    paddingFn: ({ x }) =>
      x > 880
        ? { top: 64, bottom: 112, left: 88, right: 88 }
        : { top: 64, bottom: 148, left: 0, right: 0 },
    tapAction: false,
    indexIndicatorSep: ' of ',
    closeTitle: 'Close photo viewer',
    zoomTitle: 'Zoom',
    arrowPrevTitle: 'Previous photo',
    arrowNextTitle: 'Next photo',
    errorMsg: 'This photo could not be loaded.',
  });
  viewer.on('uiRegister', () => {
    viewer.ui?.registerElement({
      name: 'caption',
      appendTo: 'root',
      onInit: (element) => {
        viewer.element?.setAttribute('aria-label', 'Photo viewer');
        viewer.element?.setAttribute('aria-modal', 'true');
        element.setAttribute('aria-live', 'polite');
        viewer.on('change', () =>
          element.replaceChildren(...captionContent(slides[viewer.currIndex])),
        );
      },
    });
  });
  viewer.init();
}
