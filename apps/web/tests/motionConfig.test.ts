import { describe, expect, it } from 'vitest';

import {
  getStaggerDelay,
  LENIS_CONFIG,
  lenisEaseOutExpo,
  MOSAIC_TILE_COUNT,
  MOSAIC_TILE_DELAYS,
  MOTION_CONFIG,
  SCROLL_TO_TOP_EVENT,
} from '../src/utils/motionConfig';
import { observeRevealElement } from '../src/utils/revealObserver';

describe('motionConfig', () => {
  it('generates deterministic mosaic tile delays within bounds', () => {
    expect(MOSAIC_TILE_DELAYS).toHaveLength(MOSAIC_TILE_COUNT);
    for (const delay of MOSAIC_TILE_DELAYS) {
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(10 * 42);
    }
  });

  it('caps stagger delays cleanly for long grids', () => {
    expect(getStaggerDelay(-1)).toBe(0);
    expect(getStaggerDelay(0)).toBe(0);
    expect(getStaggerDelay(1)).toBe(MOTION_CONFIG.staggerStepMs);
    expect(getStaggerDelay(20)).toBe(MOTION_CONFIG.maxStaggerDelayMs);
    expect(getStaggerDelay(5, 0, 200)).toBe(0);
  });

  it('returns an idempotent cleanup callback in non-DOM environments', () => {
    let called = false;
    const stop = observeRevealElement(null, 0.12, () => {
      called = true;
    });
    expect(called).toBe(false);
    expect(() => stop()).not.toThrow();
  });

  it('provides bounded Lenis scroll easing and threshold config', () => {
    expect(SCROLL_TO_TOP_EVENT).toBe('skillswap:scroll-to-top');
    expect(LENIS_CONFIG.scrollToTopThresholdPx).toBeGreaterThan(0);
    expect(lenisEaseOutExpo(0)).toBeCloseTo(0.001, 3);
    expect(lenisEaseOutExpo(0.5)).toBeGreaterThan(0.9);
    expect(lenisEaseOutExpo(1)).toBe(1);
  });
});
