'use client';

import { useEffect, useSyncExternalStore } from 'react';

let activeOverlays = 0;
const listeners = new Set<() => void>();

function notifyOverlayListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeOverlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getOverlaySnapshot(): boolean {
  return activeOverlays > 0;
}

function getOverlayServerSnapshot(): boolean {
  return false;
}

export function useOverlayLock(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    activeOverlays += 1;
    document.documentElement.dataset.overlayOpen = 'true';
    notifyOverlayListeners();

    return () => {
      activeOverlays = Math.max(0, activeOverlays - 1);
      if (activeOverlays === 0) {
        delete document.documentElement.dataset.overlayOpen;
      }
      notifyOverlayListeners();
    };
  }, [isOpen]);
}

export function useIsOverlayOpen(): boolean {
  return useSyncExternalStore(
    subscribeOverlay,
    getOverlaySnapshot,
    getOverlayServerSnapshot
  );
}
