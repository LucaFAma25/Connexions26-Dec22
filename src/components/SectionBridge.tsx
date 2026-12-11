import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type BridgeVariant =
  | 'particle-stream'
  | 'liquid-chrome'
  | 'wireframe-explode'
  | 'dimensional-rift';

interface SectionBridgeProps {
  variant: BridgeVariant;
  fromLabel: string;
  toLabel: string;
}

/**
 * Seamless scroll-driven connecting transitions between major sections.
 * Eliminates hard horizontal boundaries by carrying particles, liquid-metal
 * specular waves, exploded wireframe rails, and controlled RGB telemetry seams
 * continuously from one world into the next (reversible on upward scroll).
 */
export function SectionBridge({ variant, fromLabel, toLabel }: SectionBridgeProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const rails = root.querySelectorAll<HTMLElement>('[data-bridge-rail]');
      const core = root.querySelector<HTMLElement>('[data-bridge-core]');
      const rgbRed = root.querySelector<HTMLElement>('[data-bridge-rgb="red"]');
      const rgbBlue = root.querySelector<HTMLElement>('[data-bridge-rgb="blue"]');

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: 'top 95%',
          end: 'bottom 15%',
          scrub: 0.45,
        },
      });

      if (rails.length) {
        tl.fromTo(
          rails,
          { scaleX: 0.12, opacity: 0.25 },
          { scaleX: 1, opacity: 0.9, stagger: 0.08, ease: 'none' },
          0,
        );
      }

      if (core) {
        tl.fromTo(
          core,
          { xPercent: -18, scaleX: 0.72, opacity: 0.35 },
          { xPercent: 18, scaleX: 1.08, opacity: 1, ease: 'none' },
          0,
        );
      }

      if (rgbRed && rgbBlue) {
        tl.fromTo(rgbRed, { x: -10, opacity: 0.15 }, { x: 8, opacity: 0.75, ease: 'none' }, 0);
        tl.fromTo(rgbBlue, { x: 10, opacity: 0.15 }, { x: -8, opacity: 0.75, ease: 'none' }, 0);
      }
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-bridge-variant={variant}
      className="relative h-20 sm:h-24 w-full overflow-hidden bg-[#07080B] select-none"
    >
      {/* Continuous atmospheric wash linking adjacent sections without hard borders */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'liquid-chrome'
              ? 'radial-gradient(ellipse at 50% 50%, rgba(226,232,240,0.09) 0%, rgba(11,19,43,0.45) 45%, rgba(7,8,11,1) 78%)'
              : variant === 'particle-stream'
                ? 'radial-gradient(ellipse at 50% 50%, rgba(225,6,0,0.12) 0%, rgba(11,19,43,0.35) 50%, rgba(7,8,11,1) 80%)'
                : variant === 'wireframe-explode'
                  ? 'linear-gradient(180deg, #07080B 0%, rgba(13,22,51,0.45) 50%, #07080B 100%)'
                  : 'radial-gradient(ellipse at 50% 50%, rgba(255,209,0,0.08) 0%, rgba(225,6,0,0.08) 38%, rgba(7,8,11,1) 76%)',
        }}
      />

      {/* Exploded-view wireframe & controlled RGB separation seam */}
      <div className="relative z-10 h-full max-w-7xl mx-auto px-6 flex flex-col justify-center">
        <div className="relative flex items-center justify-between gap-4">
          <span className="font-mono-tabular text-[10px] tracking-[0.24em] text-slate-500 whitespace-nowrap">
            {fromLabel}
          </span>

          <div className="relative flex-1 h-7 flex items-center">
            {/* Primary rail */}
            <div
              data-bridge-rail="true"
              className="w-full h-[1px] origin-center bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
            {/* Controlled RGB chroma split rails */}
            <div
              data-bridge-rgb="red"
              className="absolute inset-x-10 top-1/2 -translate-y-[2px] h-[1px] bg-gradient-to-r from-transparent via-[#E10600]/80 to-transparent"
            />
            <div
              data-bridge-rgb="blue"
              className="absolute inset-x-10 top-1/2 translate-y-[2px] h-[1px] bg-gradient-to-r from-transparent via-[#2563EB]/80 to-transparent"
            />
            {/* Liquid-chrome / particle pulse core gliding across scroll */}
            <div
              data-bridge-core="true"
              className="absolute left-1/2 -translate-x-1/2 w-36 sm:w-56 h-[3px]"
              style={{
                background:
                  variant === 'liquid-chrome'
                    ? 'linear-gradient(90deg, transparent, #E2E8F0, #FFFFFF, #94A3B8, transparent)'
                    : variant === 'wireframe-explode'
                      ? 'linear-gradient(90deg, transparent, #FFD100, #E10600, transparent)'
                      : 'linear-gradient(90deg, transparent, #E10600, #FFD100, #2563EB, transparent)',
              }}
            />
          </div>

          <span className="font-mono-tabular text-[10px] tracking-[0.24em] text-slate-400 whitespace-nowrap">
            {toLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
