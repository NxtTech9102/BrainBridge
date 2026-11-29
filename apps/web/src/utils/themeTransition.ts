import { flushSync } from 'react-dom';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

export const THEME_TRANSITION_MS = 580;
export const THEME_TRANSITION_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const ACTIVE_TRANSITION_CLASS = 'theme-transition-active';
export const FORWARD_TRANSITION_CLASS = 'theme-transition-forward';
export const REVERSE_TRANSITION_CLASS = 'theme-transition-reverse';
export const VT_X_VAR = '--vt-x';
export const VT_Y_VAR = '--vt-y';

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransitionFn = (callback: () => void) => ViewTransitionLike;

interface TransitionController {
  run: (goingDark: boolean, origin: ThemeTransitionOrigin | undefined, applyTheme: () => void) => void;
}

function clearTransitionMarkers(root: HTMLElement): void {
  root.classList.remove(
    ACTIVE_TRANSITION_CLASS,
    FORWARD_TRANSITION_CLASS,
    REVERSE_TRANSITION_CLASS
  );
  root.style.removeProperty(VT_X_VAR);
  root.style.removeProperty(VT_Y_VAR);
}

/**
 * Coordinates circular radial View Transitions for theme changes while
 * disabling element CSS transitions during capture and guarding cleanup
 * against overlapping rapid clicks.
 */
export function createThemeTransitionController(): TransitionController {
  let activeTransitionId = 0;

  return {
    run(goingDark, origin, applyTheme) {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        applyTheme();
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      const startViewTransition = (
        document as Partial<Pick<Document, 'startViewTransition'>>
      ).startViewTransition as StartViewTransitionFn | undefined;

      if (typeof startViewTransition !== 'function' || prefersReducedMotion) {
        activeTransitionId += 1;
        clearTransitionMarkers(document.documentElement);
        applyTheme();
        return;
      }

      const transitionId = ++activeTransitionId;
      const root = document.documentElement;
      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      root.style.setProperty(VT_X_VAR, `${x}px`);
      root.style.setProperty(VT_Y_VAR, `${y}px`);
      root.classList.remove(FORWARD_TRANSITION_CLASS, REVERSE_TRANSITION_CLASS);
      root.classList.add(
        ACTIVE_TRANSITION_CLASS,
        goingDark ? FORWARD_TRANSITION_CLASS : REVERSE_TRANSITION_CLASS
      );

      let transition: ViewTransitionLike;
      try {
        transition = startViewTransition.call(document, () => {
          flushSync(() => {
            applyTheme();
          });
        });
      } catch {
        if (activeTransitionId === transitionId) {
          clearTransitionMarkers(root);
        }
        applyTheme();
        return;
      }

      void transition.ready
        .then(() => {
          if (activeTransitionId !== transitionId) return;

          const clipPath = goingDark
            ? [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ]
            : [
                `circle(${endRadius}px at ${x}px ${y}px)`,
                `circle(0px at ${x}px ${y}px)`,
              ];

          root.animate(
            { clipPath },
            {
              duration: THEME_TRANSITION_MS,
              easing: THEME_TRANSITION_EASING,
              fill: 'both',
              pseudoElement: goingDark
                ? '::view-transition-new(root)'
                : '::view-transition-old(root)',
            }
          );
        })
        .catch(() => undefined);

      void transition.finished
        .finally(() => {
          if (activeTransitionId === transitionId) {
            clearTransitionMarkers(root);
          }
        })
        .catch(() => undefined);
    },
  };
}
