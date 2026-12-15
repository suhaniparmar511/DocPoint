import React, { useEffect, useRef } from 'react';

export function GridBackground({ variant = 'subtle', className = '' }) {
  const isHero = variant === 'hero';
  const gridLayerRef = useRef(null);

  useEffect(() => {
    const el = gridLayerRef.current;
    if (!el || !isHero) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Respect reduced-motion and simplify on narrow mobile devices
    if (prefersReduced || window.innerWidth < 640) {
      el.style.transform = 'scale(1) translate3d(0, 0, 0)';
      return;
    }

    let rafId = null;

    const updateTransform = () => {
      rafId = null;
      const scrollY = window.scrollY || 0;
      const progress = Math.min(Math.max(scrollY / 1400, 0), 1);
      const scale = 1 + progress * 0.045; // Subtle 1.00 -> 1.045 zoom
      const translateY = Math.min(scrollY, 900) * 0.03; // Gentle parallax
      el.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${translateY.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateTransform);
      }
    };

    updateTransform();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isHero]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Fine Technical Grid Layer with Scroll-Driven Zoom */}
      <div
        ref={gridLayerRef}
        style={{ transformOrigin: 'center top', willChange: isHero ? 'transform' : 'auto' }}
        className={`absolute -inset-6 transition-transform duration-75 ease-out ${
          isHero ? 'bg-docpoint-grid-hero' : 'bg-docpoint-grid'
        }`}
      />

      {/* Subtle Coral & Sage Ambient Radial Highlights */}
      {isHero ? (
        <>
          <div
            className="absolute -top-28 left-1/4 w-[480px] h-[480px] rounded-full opacity-25 dark:opacity-15 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 194, 180, 0.5) 0%, rgba(255, 194, 180, 0) 70%)',
            }}
          />
          <div
            className="absolute top-24 -right-24 w-[420px] h-[420px] rounded-full opacity-22 dark:opacity-15 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(157, 190, 184, 0.45) 0%, rgba(157, 190, 184, 0) 70%)',
            }}
          />
        </>
      ) : (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[320px] rounded-full opacity-15 dark:opacity-10 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(157, 190, 184, 0.32) 0%, rgba(255, 194, 180, 0.14) 45%, transparent 75%)',
          }}
        />
      )}

      {/* Minimalist Grid Intersection Markers */}
      <div className="hidden md:block">
        <span className="absolute top-[112px] left-[16%] w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral/35 ring-4 ring-coral/10" />
        <span className="absolute top-[224px] right-[14%] w-1.5 h-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-sage-dark/35" />
        <span className="absolute bottom-[112px] left-[28%] text-[10px] font-mono text-coral/40 select-none -translate-x-1/2 translate-y-1/2">
          +
        </span>
      </div>
    </div>
  );
}
