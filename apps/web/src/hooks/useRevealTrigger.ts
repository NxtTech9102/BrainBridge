'use client';

import { useEffect, useState, type RefObject } from 'react';

import {
  INTRO_SEEN_STORAGE_KEY,
  INTRO_WIPE_START_EVENT,
  MOTION_CONFIG,
} from '../utils/motionConfig';
import { observeRevealElement } from '../utils/revealObserver';

export type RevealMode = 'scroll' | 'intro' | 'immediate';

/**
 * Shared reveal lifecycle hook supporting viewport observation, intro-preloader
 * wipe synchronization, immediate mount reveals, and reduced-motion preferences.
 */
export function useRevealTrigger(
  ref: RefObject<Element | null>,
  mode: RevealMode,
  threshold: number
): boolean {
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rafId = window.requestAnimationFrame(() => setIsRevealed(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    if (mode === 'immediate') {
      const rafId = window.requestAnimationFrame(() => setIsRevealed(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    if (mode === 'intro') {
      if (window.sessionStorage.getItem(INTRO_SEEN_STORAGE_KEY) === '1') {
        const rafId = window.requestAnimationFrame(() => setIsRevealed(true));
        return () => window.cancelAnimationFrame(rafId);
      }

      const handleIntroStart = () => setIsRevealed(true);
      window.addEventListener(INTRO_WIPE_START_EVENT, handleIntroStart);
      const fallbackTimer = window.setTimeout(
        () => setIsRevealed(true),
        MOTION_CONFIG.introFailsafeMs
      );

      return () => {
        window.removeEventListener(INTRO_WIPE_START_EVENT, handleIntroStart);
        window.clearTimeout(fallbackTimer);
      };
    }

    return observeRevealElement(ref.current, threshold, () =>
      setIsRevealed(true)
    );
  }, [ref, mode, threshold]);

  return isRevealed;
}
