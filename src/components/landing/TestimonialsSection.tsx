'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { Card } from '@/components/shared/Card';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import { TESTIMONIALS } from '@/lib/constants';

const INTERVAL_MS = 7500;
const GAP_PX = 20;
const SWIPE_THRESHOLD = 50;
const TOTAL = TESTIMONIALS.length;

// Triple the list so there are always cards on both sides for seamless wrapping
const ALL_ITEMS = [...TESTIMONIALS, ...TESTIMONIALS, ...TESTIMONIALS];

export function TestimonialsSection() {
  const [visibleCount, setVisibleCount] = useState(3);
  const visibleCountRef = useRef(3);
  const [isHovered, setIsHovered] = useState(false);

  // Start in the middle copy
  const [current, setCurrent] = useState(TOTAL);
  const currentRef = useRef(TOTAL);
  const isSnapping = useRef(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPaused = useRef(false);
  const dragStartX = useRef<number | null>(null);

  // Keep refs in sync with state
  useEffect(() => { visibleCountRef.current = visibleCount; }, [visibleCount]);
  useEffect(() => { currentRef.current = current; }, [current]);

  // Responsive visible count
  useEffect(() => {
    const update = () => {
      const vis = window.innerWidth >= 1024 ? 3 : window.innerWidth >= 768 ? 2 : 1;
      visibleCountRef.current = vis;
      setVisibleCount(vis);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const applyTransform = useCallback((idx: number, animate: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.children[0] as HTMLElement | null;
    if (!firstCard) return;
    const offset = idx * (firstCard.offsetWidth + GAP_PX);
    track.style.transition = animate
      ? 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
      : 'none';
    track.style.transform = `translateX(-${offset}px)`;
  }, []);

  // Animate on current change (skip during instant snap)
  useEffect(() => {
    if (isSnapping.current) return;
    applyTransform(current, true);
  }, [current, visibleCount, applyTransform]);

  // After each slide transition: if we've moved into a clone zone, snap instantly
  // back to the equivalent position in the middle copy — user never notices
  const handleTransitionEnd = () => {
    const c = currentRef.current;
    let next: number | null = null;
    if (c < TOTAL) next = c + TOTAL;
    else if (c >= TOTAL * 2) next = c - TOTAL;

    if (next !== null) {
      isSnapping.current = true;
      applyTransform(next, false);
      currentRef.current = next;
      setCurrent(next);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => { isSnapping.current = false; })
      );
    }
  };

  // Auto-advance
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (isPaused.current) return;
      const next = currentRef.current + 1;
      currentRef.current = next;
      setCurrent(next);
    }, INTERVAL_MS);
  }, []);

  useEffect(() => {
    startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startTimer]);

  const navigate = (dir: 1 | -1) => {
    const next = currentRef.current + dir;
    currentRef.current = next;
    setCurrent(next);
    startTimer();
  };

  // Swipe / drag — works for both touch and mouse
  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    isPaused.current = true;
    // Capture keeps pointer events firing even if finger leaves the element
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const finishDrag = (clientX: number) => {
    if (dragStartX.current === null) return;
    const delta = clientX - dragStartX.current;
    dragStartX.current = null;

    if (Math.abs(delta) >= SWIPE_THRESHOLD) {
      const next = currentRef.current + (delta < 0 ? 1 : -1);
      currentRef.current = next;
      setCurrent(next);
    }
    // Always restart timer after any interaction
    startTimer();
    // Resume auto-advance (on mobile there's no mouseleave to clear this)
    isPaused.current = false;
  };

  const handlePointerUp = (e: React.PointerEvent) => finishDrag(e.clientX);
  const handlePointerCancel = () => {
    dragStartX.current = null;
    isPaused.current = false;
    startTimer();
  };

  return (
    <section id="depoimentos" className="py-20 md:py-28 px-4">
      {/* Header */}
      <ScrollReveal>
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
            Depoimentos
          </span>
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-bold text-dark mb-3"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            O que dizem quem <GradientText>usou de verdade</GradientText>
          </h2>
          <p className="text-dark/55 text-base leading-relaxed">
            Experiências reais de quem usou a plataforma para se candidatar com mais confiança.
          </p>
        </div>
      </ScrollReveal>

      {/* Carousel */}
      <div className="max-w-6xl mx-auto">
        <div
          className="relative"
          onMouseEnter={() => { isPaused.current = true; setIsHovered(true); }}
          onMouseLeave={() => { isPaused.current = false; setIsHovered(false); dragStartX.current = null; }}
        >
          {/* Prev arrow */}
          <button
            aria-label="Anterior"
            onClick={() => navigate(-1)}
            className="absolute z-10 flex items-center justify-center rounded-full transition-all duration-200"
            style={{
              width: 40,
              height: 40,
              top: '50%',
              left: 0,
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              boxShadow: '0 2px 12px rgba(107,79,255,0.10)',
              opacity: isHovered ? 1 : 0,
              pointerEvents: isHovered ? 'auto' : 'none',
              transform: `translateY(-50%) translateX(${isHovered ? '-50%' : '-30%'})`,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8l5 5" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {/* Next arrow */}
          <button
            aria-label="Próximo"
            onClick={() => navigate(1)}
            className="absolute z-10 flex items-center justify-center rounded-full transition-all duration-200"
            style={{
              width: 40,
              height: 40,
              top: '50%',
              right: 0,
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              boxShadow: '0 2px 12px rgba(107,79,255,0.10)',
              opacity: isHovered ? 1 : 0,
              pointerEvents: isHovered ? 'auto' : 'none',
              transform: `translateY(-50%) translateX(${isHovered ? '50%' : '30%'})`,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 3l5 5-5 5" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div
            className="overflow-hidden cursor-grab active:cursor-grabbing select-none"
            style={{ touchAction: 'pan-y', padding: '8px 4px', margin: '-8px -4px' }}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          >
          <div
            ref={trackRef}
            className="flex"
            style={{ gap: `${GAP_PX}px` }}
            onTransitionEnd={handleTransitionEnd}
          >
            {ALL_ITEMS.map((testimonial, idx) => (
              <div
                key={idx}
                className="shrink-0 w-full md:w-[calc(50%-10px)] lg:w-[calc(33.3333%-13.3333px)]"
                style={{ filter: 'drop-shadow(0 4px 16px rgba(107,79,255,0.07)) drop-shadow(0 1px 3px rgba(0,0,0,0.04))' }}
              >
                <Card hoverable={false} className="flex flex-col h-full pointer-events-none">
                  {/* Stars */}
                  {'stars' in testimonial && testimonial.stars && (
                    <div className="flex gap-0.5 mb-3">
                      {Array.from({ length: 5 }).map((_, i) => {
                        const starCount =
                          (testimonial.stars as string).split('⭐').length - 1;
                        return (
                          <svg key={i} className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M8 1.5l1.7 3.4 3.8.55-2.75 2.68.65 3.77L8 10.1l-3.4 1.8.65-3.77L2.5 5.45l3.8-.55z"
                              fill={i < starCount ? 'var(--color-warning)' : 'none'}
                              stroke={
                                i < starCount
                                  ? 'var(--color-warning)'
                                  : 'var(--color-border)'
                              }
                              strokeWidth="1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        );
                      })}
                    </div>
                  )}

                  {/* Quote */}
                  <p
                    className="italic text-dark/60 text-sm leading-relaxed flex-grow mb-5"
                    style={{ fontFamily: 'var(--font-family-serif)' }}
                  >
                    &quot;{testimonial.text}&quot;
                  </p>

                  {/* Author */}
                  <div className="flex items-center gap-3 pt-4 border-t border-border">
                    {'avatar' in testimonial && testimonial.avatar ? (
                      <Image
                        src={testimonial.avatar as string}
                        alt={testimonial.author}
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-accent/20"
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                        style={{ background: 'var(--color-accent)', color: 'white' }}
                      >
                        {testimonial.author.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-sm text-dark">{testimonial.author}</p>
                      {'role' in testimonial && testimonial.role && (
                        <p className="text-xs text-muted mt-0.5">
                          {testimonial.role as string}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
