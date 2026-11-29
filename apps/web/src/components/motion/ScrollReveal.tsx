'use client';

import { useRef, type ReactNode } from 'react';

import { useRevealTrigger, type RevealMode } from '../../hooks/useRevealTrigger';
import { MOTION_CONFIG } from '../../utils/motionConfig';

export interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  mode?: RevealMode;
  threshold?: number;
}

export default function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  mode = 'scroll',
  threshold = MOTION_CONFIG.scrollThreshold,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isRevealed = useRevealTrigger(ref, mode, threshold);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`scroll-reveal ${isRevealed ? 'is-revealed' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
