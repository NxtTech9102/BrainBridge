export const MOTION_CONFIG = {
  /** Base stagger step (ms) between sibling items inside grids and lists */
  staggerStepMs: 65,
  /** Maximum stagger delay (ms) so long grids never feel sluggish */
  maxStaggerDelayMs: 280,
  /** Maximum character stagger span (ms) for SplitTextReveal headlines */
  splitMaxDelayMs: 400,
  /** Viewport visibility ratio before ScrollReveal triggers */
  scrollThreshold: 0.12,
  /** Viewport visibility ratio before SplitTextReveal triggers */
  splitThreshold: 0.1,
  /** Safety timeout (ms) ensuring intro-mode elements never stay hidden */
  introFailsafeMs: 1250,
} as const;

export const INTRO_SEEN_STORAGE_KEY = 'skillswap_intro_seen';
export const INTRO_WIPE_START_EVENT = 'skillswap:intro-wipe-start';
export const SCROLL_TO_TOP_EVENT = 'skillswap:scroll-to-top';
export const GUIDE_OPEN_EVENT = 'skillswap:guide-open';
export const GUIDE_CLOSE_EVENT = 'skillswap:guide-close';

export const LENIS_CONFIG = {
  duration: 1.2,
  wheelMultiplier: 1,
  touchMultiplier: 1.5,
  anchorOffsetPx: -20,
  scrollToTopDurationSec: 1.0,
  scrollToTopThresholdPx: 420,
} as const;

export function lenisEaseOutExpo(t: number): number {
  return Math.min(1, 1.001 - Math.pow(2, -10 * t));
}

export const MOSAIC_TILE_COUNT = 24;

/**
 * Deterministic pseudo-random tile stagger delays (0..420ms) to prevent hydration mismatch.
 */
export const MOSAIC_TILE_DELAYS: readonly number[] = Array.from(
  { length: MOSAIC_TILE_COUNT },
  (_, i) => ((i * 97 + 43) % 11) * 42
);

/**
 * Computes a capped stagger delay (ms) for mapped UI lists and grids.
 */
export function getStaggerDelay(
  index: number,
  stepMs: number = MOTION_CONFIG.staggerStepMs,
  maxDelayMs: number = MOTION_CONFIG.maxStaggerDelayMs
): number {
  if (index <= 0 || stepMs <= 0 || maxDelayMs <= 0) return 0;
  return Math.min(index * stepMs, maxDelayMs);
}
