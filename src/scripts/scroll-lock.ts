let lockedAt: number | null = null;

/** Freezes the page behind an overlay. Fixing the body also works in iOS Safari. */
export function lockScroll() {
  if (lockedAt !== null) return;
  lockedAt = window.scrollY;
  Object.assign(document.body.style, {
    position: 'fixed',
    top: `-${lockedAt}px`,
    left: '0',
    right: '0',
    overflow: 'hidden',
  });
}

export function unlockScroll() {
  if (lockedAt === null) return;
  for (const property of ['position', 'top', 'left', 'right', 'overflow']) {
    document.body.style.removeProperty(property);
  }
  window.scrollTo({ top: lockedAt, behavior: 'instant' });
  lockedAt = null;
}
