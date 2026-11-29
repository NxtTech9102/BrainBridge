'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

import {
  GUIDE_CLOSE_EVENT,
  GUIDE_OPEN_EVENT,
  LENIS_CONFIG,
  SCROLL_TO_TOP_EVENT,
} from '../../utils/motionConfig';

const RING_RADIUS = 19.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function ScrollToTop() {
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const progressCircleRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

      if (progressCircleRef.current) {
        progressCircleRef.current.style.strokeDashoffset = (
          RING_CIRCUMFERENCE *
          (1 - progress)
        ).toFixed(2);
      }

      const shouldShow = scrollY > LENIS_CONFIG.scrollToTopThresholdPx;
      setIsScrolledPastHero((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    const onGuideOpen = () => setIsGuideOpen(true);
    const onGuideClose = () => setIsGuideOpen(false);

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener(GUIDE_OPEN_EVENT, onGuideOpen);
    window.addEventListener(GUIDE_CLOSE_EVENT, onGuideClose);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener(GUIDE_OPEN_EVENT, onGuideOpen);
      window.removeEventListener(GUIDE_CLOSE_EVENT, onGuideClose);
    };
  }, []);

  const handleScrollToTop = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const event = new CustomEvent(SCROLL_TO_TOP_EVENT, { cancelable: true });
    window.dispatchEvent(event);
    if (!event.defaultPrevented) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isVisible = isScrolledPastHero && !isGuideOpen;

  return (
    <div
      className={`fixed bottom-20 right-4 z-40 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:right-6 ${
        isVisible
          ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none translate-y-3 scale-90 opacity-0'
      }`}
    >
      <button
        type="button"
        onClick={handleScrollToTop}
        aria-label="Scroll back to top"
        title="Back to top"
        tabIndex={isVisible ? 0 : -1}
        className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full border border-indigo-200/80 bg-white/95 text-indigo-700 shadow-[0_8px_22px_rgba(79,70,229,0.16),0_3px_10px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-indigo-500/30 dark:bg-gray-900/95 dark:text-indigo-300 dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] dark:hover:border-indigo-500 dark:hover:bg-indigo-500 dark:hover:text-white"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 42 42"
          className="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx="21"
            cy="21"
            r={RING_RADIUS}
            fill="none"
            className="stroke-indigo-500/20 dark:stroke-indigo-400/20"
            strokeWidth="1.6"
          />
          <circle
            ref={progressCircleRef}
            cx="21"
            cy="21"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={RING_CIRCUMFERENCE.toFixed(2)}
            className="stroke-indigo-600 transition-colors duration-200 group-hover:stroke-white/90 dark:stroke-indigo-400"
          />
        </svg>

        <ArrowUp
          className="relative z-10 size-4 transition-transform duration-200 group-hover:-translate-y-0.5"
          strokeWidth={2}
        />
      </button>
    </div>
  );
}
