import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_';

interface TextScrambleProps {
  text: string;
  className?: string;
  trigger?: 'mount' | 'inView' | 'hover';
  durationMs?: number;
  replayOnHover?: boolean;
  chars?: string;
  as?: 'span' | 'h2' | 'p';
  id?: string;
}

/**
 * Decodes text through a short deterministic glyph scramble once on reveal
 * or hover. Keeps aria-label stable for assistive tech and honors reduced motion.
 */
export function TextScramble({
  text,
  className,
  trigger = 'inView',
  durationMs = 620,
  replayOnHover = false,
  chars = DEFAULT_CHARS,
  as = 'span',
  id,
}: TextScrambleProps) {
  const [display, setDisplay] = useState(text);
  const elRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number>(0);
  const hasRunRef = useRef(false);
  const isAnimatingRef = useRef(false);

  const runScramble = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text);
      return;
    }
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    const start = performance.now();
    const length = text.length;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const settledCount = Math.floor(progress * length);

      let next = '';
      for (let i = 0; i < length; i++) {
        const ch = text[i];
        if (ch === ' ' || ch === '\n' || i < settledCount) {
          next += ch;
        } else {
          // Only scramble a tight frontier of 6 characters ahead for calm readability
          if (i < settledCount + 6) {
            next += chars[Math.floor(Math.random() * chars.length)];
          } else {
            next += ch;
          }
        }
      }

      setDisplay(next);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        setDisplay(text);
        isAnimatingRef.current = false;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [text, durationMs, chars]);

  useEffect(() => {
    setDisplay(text);
    if (trigger === 'mount' && !hasRunRef.current) {
      hasRunRef.current = true;
      runScramble();
    }
  }, [text, trigger, runScramble]);

  useEffect(() => {
    if (trigger !== 'inView') return;
    const node = elRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasRunRef.current) {
            hasRunRef.current = true;
            runScramble();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [trigger, runScramble]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleEnter = trigger === 'hover' || replayOnHover ? runScramble : undefined;

  if (as === 'h2') {
    return (
      <h2
        id={id}
        ref={elRef as React.RefObject<HTMLHeadingElement>}
        className={className}
        aria-label={text}
        onMouseEnter={handleEnter}
        onFocus={handleEnter}
      >
        {display}
      </h2>
    );
  }

  if (as === 'p') {
    return (
      <p
        id={id}
        ref={elRef as React.RefObject<HTMLParagraphElement>}
        className={className}
        aria-label={text}
        onMouseEnter={handleEnter}
        onFocus={handleEnter}
      >
        {display}
      </p>
    );
  }

  return (
    <span
      id={id}
      ref={elRef as React.RefObject<HTMLSpanElement>}
      className={className}
      aria-label={text}
      onMouseEnter={handleEnter}
      onFocus={handleEnter}
    >
      {display}
    </span>
  );
}
