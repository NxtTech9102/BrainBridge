'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';

import {
  LENIS_CONFIG,
  SCROLL_TO_TOP_EVENT,
  lenisEaseOutExpo,
} from '../../utils/motionConfig';

export interface SmoothScrollProps {
  children: ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: LENIS_CONFIG.duration,
      easing: lenisEaseOutExpo,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: LENIS_CONFIG.wheelMultiplier,
      touchMultiplier: LENIS_CONFIG.touchMultiplier,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    let animationFrameId = 0;
    function raf(time: number) {
      lenis.raf(time);
      animationFrameId = window.requestAnimationFrame(raf);
    }

    animationFrameId = window.requestAnimationFrame(raf);

    const handleAnchorClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (href && href.startsWith('#') && href.length > 1) {
        const targetEl = document.querySelector(href);
        if (targetEl instanceof HTMLElement) {
          event.preventDefault();
          lenis.scrollTo(targetEl, { offset: LENIS_CONFIG.anchorOffsetPx });
        }
      }
    };

    const handleScrollToTop = (event: Event) => {
      event.preventDefault();
      lenis.scrollTo(0, { duration: LENIS_CONFIG.scrollToTopDurationSec });
    };

    document.addEventListener('click', handleAnchorClick);
    window.addEventListener(SCROLL_TO_TOP_EVENT, handleScrollToTop);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener(SCROLL_TO_TOP_EVENT, handleScrollToTop);
      window.cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
  }, [pathname]);

  return <>{children}</>;
}
