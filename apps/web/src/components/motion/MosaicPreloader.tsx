'use client';

import { useEffect, useState } from 'react';

import {
  INTRO_SEEN_STORAGE_KEY,
  INTRO_WIPE_START_EVENT,
  MOSAIC_TILE_DELAYS,
} from '../../utils/motionConfig';

export default function MosaicPreloader() {
  const [phase, setPhase] = useState<'counting' | 'wiping' | 'done'>(
    'counting'
  );
  const [count, setCount] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const alreadySeen =
      window.sessionStorage.getItem(INTRO_SEEN_STORAGE_KEY) === '1';

    if (prefersReduced || alreadySeen) {
      window.dispatchEvent(new CustomEvent(INTRO_WIPE_START_EVENT));
      const doneRaf = window.requestAnimationFrame(() => {
        setPhase('done');
      });
      return () => window.cancelAnimationFrame(doneRaf);
    }

    let rafId = 0;
    let wipeTimer = 0;
    let doneTimer = 0;
    const duration = 680;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * 100));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
        setPhase('wiping');

        wipeTimer = window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent(INTRO_WIPE_START_EVENT));
        }, 160);

        doneTimer = window.setTimeout(() => {
          setPhase('done');
        }, 980);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (wipeTimer) window.clearTimeout(wipeTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') {
    return null;
  }

  const isWiping = phase === 'wiping';

  return (
    <div
      id="mosaic-preloader"
      aria-hidden="true"
      className={`fixed inset-0 z-[80] grid grid-cols-4 grid-rows-6 sm:grid-cols-6 sm:grid-rows-4 ${
        isWiping ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {MOSAIC_TILE_DELAYS.map((delay, idx) => (
        <div
          key={idx}
          className={`mosaic-tile ${isWiping ? 'mosaic-tile--hidden' : ''}`}
          style={{ transitionDelay: isWiping ? `${delay}ms` : '0ms' }}
        />
      ))}

      <div
        className={`pointer-events-none fixed inset-0 z-[81] flex flex-col justify-between p-6 transition-opacity duration-300 sm:p-10 ${
          isWiping ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-gray-900/70 dark:text-gray-200/70">
          <span>BrainBridge</span>
          <span>Peer Skill Exchange</span>
        </div>

        <div className="flex items-end justify-between">
          <span className="text-xs font-medium uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
            Preparing Campus Workspace
          </span>
          <span className="font-mono text-6xl font-bold leading-none tracking-tight text-indigo-600 tabular-nums dark:text-indigo-400 sm:text-8xl">
            {String(count).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
}
