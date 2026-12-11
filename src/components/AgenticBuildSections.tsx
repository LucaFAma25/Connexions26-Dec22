import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FEST_CONFIG } from '../config/festConfig';
import { AgenticRaceSchedule } from './AgenticRaceSchedule';
import { HeadCoordinatorsRift } from './HeadCoordinatorsRift';
import { SectionBridge } from './SectionBridge';

gsap.registerPlugin(ScrollTrigger);

/**
 * Architectural SVG perimeter frame that draws itself smoothly on scroll up/down.
 */
function BlueprintFrameOverlay({ accent = '#E10600' }: { accent?: string }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
      viewBox="0 0 1200 420"
      preserveAspectRatio="none"
      fill="none"
    >
      <rect
        data-draw-line="true"
        x="1"
        y="1"
        width="1198"
        height="418"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <line
        data-draw-line="true"
        x1="0"
        y1="2"
        x2="380"
        y2="2"
        stroke={accent}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
      <line
        data-draw-line="true"
        x1="820"
        y1="418"
        x2="1200"
        y2="418"
        stroke="#FFD100"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function AgenticBuildSections() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // 6B: General Regulations — bidirectional scroll-scrubbed blueprint construction
      const regSection = root.querySelector<HTMLElement>('[data-agentic-section="regulations"]');
      if (regSection) {
        const lines = regSection.querySelectorAll<SVGGeometryElement>('[data-draw-line]');
        const wire = regSection.querySelector<HTMLElement>('[data-agentic-wire]');
        const items = regSection.querySelectorAll<HTMLElement>('[data-agentic-item]');
        const accents = regSection.querySelectorAll<HTMLElement>('[data-agentic-accent]');

        lines.forEach((line) => {
          const len = typeof line.getTotalLength === 'function' ? line.getTotalLength() : 1600;
          gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: regSection,
            start: 'top 88%',
            end: 'bottom 78%',
            scrub: 0.55,
          },
        });

        if (wire) {
          tl.fromTo(
            wire,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.25, ease: 'none' },
            0,
          );
        }

        if (lines.length) {
          tl.to(lines, { strokeDashoffset: 0, duration: 0.45, stagger: 0.05, ease: 'none' }, 0);
        }

        if (items.length) {
          tl.fromTo(
            items,
            { y: 28, x: -18, opacity: 0.12 },
            { y: 0, x: 0, opacity: 1, duration: 0.45, stagger: 0.07, ease: 'power2.out' },
            0.08,
          );
        }

        if (accents.length) {
          tl.fromTo(
            accents,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.25, stagger: 0.05, ease: 'none' },
            0.18,
          );
        }
      }
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="bg-[#07080B] bg-telemetry-grid">
      {/* 6A: RACE SCHEDULE — AUTONOMOUS ROBOTIC AGENTIC BUILD + PARTICLE MORPH */}
      <AgenticRaceSchedule />

      <SectionBridge
        variant="wireframe-explode"
        fromLabel="SECTOR 03 · TIMETABLE"
        toLabel="SECTOR 04 · SPORTING CODE"
      />

      {/* 6B: GENERAL REGULATIONS — BIDIRECTIONAL SCROLL-SCRUBBED BLUEPRINT */}
      <section
        id="regulations"
        data-agentic-section="regulations"
        data-testid="section-regulations"
        className="relative py-24 sm:py-28 px-6"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#FFD100]">
                SECTOR 04 · SPORTING CODE
              </p>
              <h2 className="font-display text-5xl sm:text-6xl font-extrabold tracking-[0.03em] text-white mt-2 leading-none">
                GENERAL REGULATIONS
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md md:text-right">
              Intra-departmental regulations governing participation across all eight competitions
              on {FEST_CONFIG.eventDate}.
            </p>
          </div>

          <div
            data-agentic-wire="true"
            className="h-[1px] w-full bg-white/15 mb-8"
            aria-hidden="true"
          />

          <div className="relative bg-[#0A0E1C]/90 p-6 sm:p-10">
            <BlueprintFrameOverlay accent="#FFD100" />
            <div className="relative z-10 divide-y divide-white/10">
              {FEST_CONFIG.generalRegulations.map((reg) => (
                <div
                  key={reg.code}
                  data-agentic-item="true"
                  className="py-6 first:pt-2 last:pb-2 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
                >
                  <div className="md:col-span-2 flex items-center gap-3">
                    <span className="font-mono-tabular text-xs tracking-[0.18em] text-[#E10600]">
                      {reg.code}
                    </span>
                    <span
                      data-agentic-accent="true"
                      className="hidden md:inline-block h-[1px] w-8 bg-white/20"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-display text-2xl font-bold tracking-[0.04em] text-white">
                      {reg.title}
                    </h3>
                  </div>
                  <div className="md:col-span-6">
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {reg.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SectionBridge
        variant="dimensional-rift"
        fromLabel="SECTOR 04 · SPORTING CODE"
        toLabel="SECTOR 05 · HEAD CO-ORDINATORS"
      />

      {/* 6C: HEAD CO-ORDINATORS — PIXEL-CRACK RIFT TRANSITION */}
      <HeadCoordinatorsRift />
    </div>
  );
}
