'use client';

import { useEffect } from 'react';

let activeOverlays = 0;

export function useOverlayLock(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    activeOverlays += 1;
    document.documentElement.dataset.overlayOpen = 'true';

    return () => {
      activeOverlays = Math.max(0, activeOverlays - 1);
      if (activeOverlays === 0) {
        delete document.documentElement.dataset.overlayOpen;
      }
    };
  }, [isOpen]);
}
