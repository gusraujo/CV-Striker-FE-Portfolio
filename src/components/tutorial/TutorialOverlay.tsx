'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useTutorial, TutorialStep } from '@/contexts/TutorialContext';
import { Icon } from '@/components/shared/Icon';

const SPOTLIGHT_PADDING = 8;
const TOOLTIP_WIDTH = 328;
const TOOLTIP_HEIGHT = 240;

interface Rect { top: number; left: number; width: number; height: number; }

/** Finds the element and retries up to MAX_RETRIES times if not yet mounted. */
function useSpotlightRect(selector: string | undefined): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  const compute = useCallback((selector: string) => {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top - SPOTLIGHT_PADDING,
      left: r.left - SPOTLIGHT_PADDING,
      width: r.width + SPOTLIGHT_PADDING * 2,
      height: r.height + SPOTLIGHT_PADDING * 2,
    });
    return true;
  }, []);

  useEffect(() => {
    if (retryRef.current) clearTimeout(retryRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    if (!selector) { setRect(null); return; }

    // Try immediately, then poll up to 10× / 200ms if element not in DOM yet
    let attempts = 0;
    const MAX = 10;
    const tryFind = () => {
      if (compute(selector)) return;
      if (attempts++ < MAX) {
        retryRef.current = setTimeout(tryFind, 200);
      }
    };
    tryFind();

    const handleResize = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => selector && compute(selector));
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [selector, compute]);

  return rect;
}

/** Always centers the card; moves it only if it would overlap the spotlight. */
function smartPosition(spotlight: Rect | null): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const H = TOOLTIP_HEIGHT;
  const G = 20;

  const cx = (vw - TOOLTIP_WIDTH) / 2;
  const cy = (vh - H) / 2;

  if (!spotlight) return { top: cy, left: cx };

  const spotRight = spotlight.left + spotlight.width;
  const spotBottom = spotlight.top + spotlight.height;

  const overlaps = !(
    cx + TOOLTIP_WIDTH < spotlight.left ||
    cx > spotRight ||
    cy + H < spotlight.top ||
    cy > spotBottom
  );

  if (!overlaps) return { top: cy, left: cx };

  const clampX = (l: number) => Math.max(16, Math.min(l, vw - TOOLTIP_WIDTH - 16));
  const clampY = (t: number) => Math.max(16, Math.min(t, vh - H - 16));

  const spaceAbove = spotlight.top;
  const spaceBelow = vh - spotBottom;
  const spaceLeft = spotlight.left;
  const spaceRight = vw - spotRight;
  const maxSpace = Math.max(spaceAbove, spaceBelow, spaceLeft, spaceRight);

  if (maxSpace === spaceBelow) return { top: clampY(spotBottom + G), left: clampX(cx) };
  if (maxSpace === spaceAbove) return { top: clampY(spotlight.top - H - G), left: clampX(cx) };
  if (maxSpace === spaceRight) return { top: clampY(cy), left: clampX(spotRight + G) };
  return { top: clampY(cy), left: clampX(spotlight.left - TOOLTIP_WIDTH - G) };
}

export function TutorialOverlay() {
  const { isActive, currentStep, stepIndex, totalSteps, next, skip } = useTutorial();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (isActive) setAnimKey((k) => k + 1);
  }, [isActive, stepIndex]);

  // Navigate when step changes
  useEffect(() => {
    if (!isActive || !currentStep?.navigateTo) return;
    router.push(currentStep.navigateTo);
  }, [isActive, stepIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Block body scroll
  useEffect(() => {
    if (!mounted) return;
    document.body.style.overflow = isActive ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isActive, mounted]);

  const hasSpotlight = isActive && !isMobile && !!currentStep?.targetSelector && currentStep.placement !== 'center';
  const spotlight = useSpotlightRect(hasSpotlight ? currentStep?.targetSelector : undefined);

  if (!mounted || !isActive || !currentStep) return null;

  const isLast = stepIndex === totalSteps - 1;
  const isFirst = stepIndex === 0;
  const pos = smartPosition(spotlight);

  return createPortal(
    <>
      <style>{`
        @keyframes tutorial-pop {
          from { opacity: 0; transform: scale(0.95); }
          to   { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* BACKDROP */}
      {spotlight ? (
        <>
          <div
            style={{
              position: 'fixed',
              top: spotlight.top,
              left: spotlight.left,
              width: spotlight.width,
              height: spotlight.height,
              borderRadius: 10,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.58)',
              zIndex: 9900,
              pointerEvents: 'none',
              transition: 'top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease',
            }}
          />
          <div style={{ position: 'fixed', inset: 0, zIndex: 9899 }} onClick={next} />
        </>
      ) : (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.58)', zIndex: 9900 }}
          onClick={next}
        />
      )}

      {/* CARD */}
      <div
        key={`card-${animKey}`}
        style={{
          position: 'fixed',
          top: pos.top,
          left: pos.left,
          width: `min(${TOOLTIP_WIDTH}px, calc(100vw - 32px))`,
          zIndex: 9901,
          animation: 'tutorial-pop 0.28s cubic-bezier(0.34, 1.4, 0.64, 1) both',
          transition: 'top 0.25s ease, left 0.25s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <TutorialCard step={currentStep} stepIndex={stepIndex} totalSteps={totalSteps} isLast={isLast} isFirst={isFirst} onNext={next} onSkip={skip} />
      </div>
    </>,
    document.body
  );
}

/* ─── Card ──────────────────────────────────────────────────────────────────── */

interface CardProps {
  step: TutorialStep;
  stepIndex: number;
  totalSteps: number;
  isLast: boolean;
  isFirst: boolean;
  onNext: () => void;
  onSkip: () => void;
}

function TutorialCard({ step, stepIndex: _stepIndex, totalSteps: _totalSteps, isLast, isFirst, onNext, onSkip }: CardProps) {
  return (
    <div
      style={{
        position: 'relative',
        background: 'var(--color-surface, #fff)',
        borderRadius: 18,
        border: '1px solid var(--color-border, #e5e7eb)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.22), 0 4px 16px rgba(0,0,0,0.10)',
        padding: '20px 24px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Close — absolute so it doesn't push content down */}
      <button
        onClick={onSkip}
        title="Fechar tutorial"
        style={{ position: 'absolute', top: 10, right: 10, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-muted, #9ca3af)' }}
      >
        <Icon name="X" size={14} strokeWidth={2.5} />
      </button>

      {/* Header */}
      <div style={{ textAlign: 'center', paddingRight: 20 }}>
        <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-accent, #6b4fff)', margin: '0 0 6px' }}>
          {step.stepLabel ? `Passo ${step.stepLabel}` : isFirst ? 'Tutorial' : 'Concluído'}
        </p>
        <h3 style={{ fontFamily: 'var(--font-family-display, inherit)', fontWeight: 700, fontSize: 16, lineHeight: 1.3, color: 'var(--color-dark, #111827)', margin: 0, whiteSpace: 'nowrap' }}>
          {step.title}
        </h3>
      </div>

      {/* Description */}
      <p style={{ fontSize: 14, color: 'var(--color-muted, #6b7280)', lineHeight: 1.6, margin: 0, textAlign: 'center' }}>
        {step.description}
      </p>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <button
          onClick={onNext}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            background: 'var(--color-accent, #6b4fff)',
            color: '#fff',
            border: 'none',
            borderRadius: 11,
            padding: '10px 18px',
            fontSize: 15,
            fontWeight: 700,
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          {isLast ? 'Começar agora' : isFirst ? 'Mostrar como funciona' : 'Próximo'}
          {!isLast && <Icon name="ArrowRight" size={15} strokeWidth={2.5} />}
        </button>
      </div>
    </div>
  );
}
