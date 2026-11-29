type RevealCallback = () => void;

const observerPool = new Map<number, IntersectionObserver>();
const callbackMap = new WeakMap<Element, RevealCallback>();

function getSharedObserver(threshold: number): IntersectionObserver {
  const existing = observerPool.get(threshold);
  if (existing) {
    return existing;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = callbackMap.get(entry.target);
        if (cb) {
          callbackMap.delete(entry.target);
          obs.unobserve(entry.target);
          cb();
        }
      }
    },
    { threshold }
  );

  observerPool.set(threshold, observer);
  return observer;
}

/**
 * Registers an element with a single pooled IntersectionObserver for the requested
 * threshold and returns an idempotent unsubscribe cleanup callback.
 */
export function observeRevealElement(
  element: Element | null,
  threshold: number,
  onReveal: RevealCallback
): () => void {
  if (
    typeof window === 'undefined' ||
    !element ||
    !('IntersectionObserver' in window)
  ) {
    if (typeof window !== 'undefined') {
      const rafId = window.requestAnimationFrame(onReveal);
      return () => window.cancelAnimationFrame(rafId);
    }
    return () => undefined;
  }

  const observer = getSharedObserver(threshold);
  callbackMap.set(element, onReveal);
  observer.observe(element);

  return () => {
    callbackMap.delete(element);
    observer.unobserve(element);
  };
}
