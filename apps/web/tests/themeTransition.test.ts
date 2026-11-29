import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ACTIVE_TRANSITION_CLASS,
  createThemeTransitionController,
  FORWARD_TRANSITION_CLASS,
  REVERSE_TRANSITION_CLASS,
  VT_X_VAR,
  VT_Y_VAR,
} from '../src/utils/themeTransition';

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
}

function createDeferred(): Deferred {
  let resolveFn: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  return { promise, resolve: resolveFn };
}

interface AnimateCall {
  keyframes: { clipPath: string[] };
  options: {
    duration: number;
    easing: string;
    fill: string;
    pseudoElement: string;
  };
}

function createMockRoot() {
  const classes = new Set<string>();
  const props = new Map<string, string>();
  const animateCalls: AnimateCall[] = [];

  return {
    classes,
    props,
    animateCalls,
    element: {
      classList: {
        add: (...tokens: string[]) => {
          for (const token of tokens) classes.add(token);
        },
        remove: (...tokens: string[]) => {
          for (const token of tokens) classes.delete(token);
        },
        contains: (token: string) => classes.has(token),
      },
      style: {
        setProperty: (name: string, value: string) => {
          props.set(name, value);
        },
        removeProperty: (name: string) => {
          props.delete(name);
        },
      },
      animate: (
        keyframes: { clipPath: string[] },
        options: AnimateCall['options']
      ) => {
        animateCalls.push({ keyframes, options });
        return {};
      },
    },
  };
}

function setupGlobals(options: {
  reducedMotion?: boolean;
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
}) {
  const mockRoot = createMockRoot();

  vi.stubGlobal('window', {
    innerWidth: 1000,
    innerHeight: 800,
    matchMedia: () => ({ matches: options.reducedMotion ?? false }),
  });

  vi.stubGlobal('document', {
    documentElement: mockRoot.element,
    startViewTransition: options.startViewTransition,
  });

  return mockRoot;
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('themeTransition', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('orchestrates forward Light -> Dark expansion and cleans up on finish', async () => {
    const ready = createDeferred();
    const finished = createDeferred();
    let applied = false;

    const mockRoot = setupGlobals({
      startViewTransition: (cb) => {
        cb();
        return { ready: ready.promise, finished: finished.promise };
      },
    });

    const controller = createThemeTransitionController();
    controller.run(true, { x: 40, y: 760 }, () => {
      applied = true;
    });

    expect(applied).toBe(true);
    expect(mockRoot.classes.has(ACTIVE_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.classes.has(FORWARD_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.classes.has(REVERSE_TRANSITION_CLASS)).toBe(false);
    expect(mockRoot.props.get(VT_X_VAR)).toBe('40px');
    expect(mockRoot.props.get(VT_Y_VAR)).toBe('760px');

    ready.resolve();
    await flushMicrotasks();

    expect(mockRoot.animateCalls).toHaveLength(1);
    expect(mockRoot.animateCalls[0]?.options.pseudoElement).toBe(
      '::view-transition-new(root)'
    );
    expect(mockRoot.animateCalls[0]?.options.fill).toBe('both');
    expect(mockRoot.animateCalls[0]?.keyframes.clipPath[0]).toBe(
      'circle(0px at 40px 760px)'
    );

    finished.resolve();
    await flushMicrotasks();

    expect(mockRoot.classes.size).toBe(0);
    expect(mockRoot.props.size).toBe(0);
  });

  it('orchestrates reverse Dark -> Light shrink on old snapshot without forward clip', async () => {
    const ready = createDeferred();
    const finished = createDeferred();

    const mockRoot = setupGlobals({
      startViewTransition: (cb) => {
        cb();
        return { ready: ready.promise, finished: finished.promise };
      },
    });

    const controller = createThemeTransitionController();
    controller.run(false, { x: 40, y: 760 }, () => undefined);

    expect(mockRoot.classes.has(ACTIVE_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.classes.has(REVERSE_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.classes.has(FORWARD_TRANSITION_CLASS)).toBe(false);

    ready.resolve();
    await flushMicrotasks();

    expect(mockRoot.animateCalls).toHaveLength(1);
    expect(mockRoot.animateCalls[0]?.options.pseudoElement).toBe(
      '::view-transition-old(root)'
    );
    expect(mockRoot.animateCalls[0]?.keyframes.clipPath[1]).toBe(
      'circle(0px at 40px 760px)'
    );

    finished.resolve();
    await flushMicrotasks();

    expect(mockRoot.classes.size).toBe(0);
  });

  it('prevents an older superseded transition from clearing active reverse classes', async () => {
    const firstReady = createDeferred();
    const firstFinished = createDeferred();
    const secondReady = createDeferred();
    const secondFinished = createDeferred();
    const queue = [
      { ready: firstReady.promise, finished: firstFinished.promise },
      { ready: secondReady.promise, finished: secondFinished.promise },
    ];

    const mockRoot = setupGlobals({
      startViewTransition: (cb) => {
        cb();
        const next = queue.shift();
        if (!next) throw new Error('Unexpected transition');
        return next;
      },
    });

    const controller = createThemeTransitionController();
    controller.run(true, { x: 40, y: 760 }, () => undefined);
    controller.run(false, { x: 40, y: 760 }, () => undefined);

    // Older transition resolves after being superseded: must not animate or clean up
    firstReady.resolve();
    firstFinished.resolve();
    await flushMicrotasks();

    expect(mockRoot.animateCalls).toHaveLength(0);
    expect(mockRoot.classes.has(ACTIVE_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.classes.has(REVERSE_TRANSITION_CLASS)).toBe(true);
    expect(mockRoot.props.get(VT_X_VAR)).toBe('40px');

    // Newer reverse transition animates and cleans up when it finishes
    secondReady.resolve();
    await flushMicrotasks();
    expect(mockRoot.animateCalls).toHaveLength(1);
    expect(mockRoot.animateCalls[0]?.options.pseudoElement).toBe(
      '::view-transition-old(root)'
    );

    secondFinished.resolve();
    await flushMicrotasks();
    expect(mockRoot.classes.size).toBe(0);
    expect(mockRoot.props.size).toBe(0);
  });

  it('falls back synchronously when reduced motion is enabled or API is missing', () => {
    let appliedCount = 0;
    const startSpy = vi.fn();

    const mockRoot = setupGlobals({
      reducedMotion: true,
      startViewTransition: startSpy,
    });

    const controller = createThemeTransitionController();
    controller.run(true, { x: 40, y: 760 }, () => {
      appliedCount += 1;
    });

    expect(appliedCount).toBe(1);
    expect(startSpy).not.toHaveBeenCalled();
    expect(mockRoot.classes.size).toBe(0);

    setupGlobals({
      reducedMotion: false,
      startViewTransition: undefined,
    });

    controller.run(false, undefined, () => {
      appliedCount += 1;
    });

    expect(appliedCount).toBe(2);
  });
});
