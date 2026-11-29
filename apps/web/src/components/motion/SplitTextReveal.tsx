'use client';

import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

import { useRevealTrigger, type RevealMode } from '../../hooks/useRevealTrigger';
import { MOTION_CONFIG } from '../../utils/motionConfig';

export interface SplitTextRevealProps {
  children: ReactNode;
  mode?: RevealMode;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  className?: string;
  ariaLabel?: string;
  maxDelayMs?: number;
}

interface SplittableProps {
  children?: ReactNode;
  'data-no-split'?: string | boolean;
}

function splitNodesRecursively(
  nodes: ReactNode,
  counterRef: { value: number },
  maxDelayMs: number
): ReactNode {
  return Children.map(nodes, (child, idx) => {
    if (typeof child === 'string') {
      const tokens = child.split(/(\s+)/);
      return tokens.map((token, tIdx) => {
        if (/^\s+$/.test(token)) {
          return token;
        }
        if (token.length === 0) {
          return null;
        }
        return (
          <span
            key={`w-${idx}-${tIdx}`}
            className="inline-block whitespace-nowrap"
          >
            {Array.from(token).map((char, cIdx) => {
              const current = counterRef.value++;
              const delay = (current * 37) % maxDelayMs;
              return (
                <span
                  key={`c-${idx}-${tIdx}-${cIdx}`}
                  className="split-char"
                  style={{ transitionDelay: `${delay}ms` }}
                >
                  {char}
                </span>
              );
            })}
          </span>
        );
      });
    }

    if (isValidElement<SplittableProps>(child)) {
      if (
        child.props['data-no-split'] ||
        child.type === 'br' ||
        child.type === 'img'
      ) {
        return child;
      }
      if (child.props.children) {
        return cloneElement(child, {
          children: splitNodesRecursively(
            child.props.children,
            counterRef,
            maxDelayMs
          ),
        });
      }
    }

    return child;
  });
}

export default function SplitTextReveal({
  children,
  mode = 'scroll',
  as: Tag = 'div',
  className = '',
  ariaLabel,
  maxDelayMs = MOTION_CONFIG.splitMaxDelayMs,
}: SplitTextRevealProps) {
  const elementRef = useRef<HTMLElement | null>(null);
  const setElementRef = useCallback((node: HTMLElement | null) => {
    elementRef.current = node;
  }, []);

  const isRevealed = useRevealTrigger(
    elementRef,
    mode,
    MOTION_CONFIG.splitThreshold
  );

  const splitContent = useMemo(() => {
    const counter = { value: 0 };
    return splitNodesRecursively(children, counter, maxDelayMs);
  }, [children, maxDelayMs]);

  return (
    <Tag
      ref={setElementRef}
      aria-label={ariaLabel}
      className={`${className} ${isRevealed ? 'is-revealed' : ''}`.trim()}
    >
      {ariaLabel ? (
        <>
          <span className="sr-only">{ariaLabel}</span>
          <span aria-hidden="true">{splitContent}</span>
        </>
      ) : (
        splitContent
      )}
    </Tag>
  );
}
