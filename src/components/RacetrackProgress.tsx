import { useEffect, useRef, useState } from 'react';
import { interactionEngine } from '../utils/interactionEngine';
import {
  CIRCUIT_SECTORS,
  computeActiveSectorIndex,
} from '../utils/interactionPhysics';

/**
 * Custom closed Formula 1 Grand Prix circuit outline (high-speed straight,
 * sweeping chicane, hairpin apex, and start/finish pit straight).
 */
const CIRCUIT_PATH =
  'M 26 78 L 114 78 C 134 78 144 68 144 54 C 144 40 132 34 118 34 L 98 34 C 86 34 82 22 92 16 C 102 10 116 14 118 14 L 52 14 C 30 14 16 24 16 42 C 16 54 26 58 38 58 L 56 58 C 66 58 68 68 58 72 L 26 78 Z';

interface Point2D {
  x: number;
  y: number;
}

export function RacetrackProgress() {
  const pathRef = useRef<SVGPathElement>(null);
  const progressPathRef = useRef<SVGPathElement>(null);
  const markerGroupRef = useRef<SVGGElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  const [activeSector, setActiveSector] = useState(0);
  const [sectorPoints, setSectorPoints] = useState<Point2D[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const totalLength = pathEl.getTotalLength();
    if (progressPathRef.current) {
      progressPathRef.current.style.strokeDasharray = `${totalLength}`;
      progressPathRef.current.style.strokeDashoffset = `${totalLength}`;
    }

    const pts = CIRCUIT_SECTORS.map((sec) => {
      const pt = pathEl.getPointAtLength(sec.trackT * totalLength);
      return { x: pt.x, y: pt.y };
    });
    setSectorPoints(pts);

    let lastSector = -1;
    let frameThrottle = 0;

    const unsubscribe = interactionEngine.subscribe((state) => {
      // Update SVG racing line & traveling yellow car marker via direct DOM refs (zero React re-renders)
      const p = state.scrollProgress;
      const dist = p * totalLength;

      if (progressPathRef.current) {
        progressPathRef.current.style.strokeDashoffset = `${Math.max(0, totalLength - dist)}`;
      }
      if (markerGroupRef.current) {
        const pos = pathEl.getPointAtLength(dist);
        markerGroupRef.current.setAttribute(
          'transform',
          `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`,
        );
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
      }

      // Compute active sector every few ticks
      frameThrottle++;
      if (frameThrottle % 4 === 0) {
        const tops = CIRCUIT_SECTORS.map((sec) => {
          const el = document.getElementById(sec.id);
          return el ? el.getBoundingClientRect().top : 99999;
        });
        const idx = computeActiveSectorIndex(tops, Math.max(160, window.innerHeight * 0.34));
        if (idx !== lastSector) {
          lastSector = idx;
          setActiveSector(idx);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const navigateToSector = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const current = CIRCUIT_SECTORS[activeSector] ?? CIRCUIT_SECTORS[0];

  return (
    <aside
      aria-label="Circuit progress and sector navigation"
      data-testid="racetrack-progress"
      data-active-sector={current.code}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className="hidden md:block fixed right-4 bottom-5 sm:right-6 sm:bottom-6 z-40 select-none"
    >
      <div className="border border-white/15 bg-[#080D1D]/92 shadow-[0_14px_38px_rgba(0,0,0,0.65)] transition-all duration-300">
        {/* Top Motorsport Telemetry Bar */}
        <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between gap-4 font-mono-tabular text-[10px] tracking-[0.18em]">
          <span className="flex items-center gap-1.5 text-white">
            <span className="inline-block w-1.5 h-1.5 bg-[#E10600]" aria-hidden="true" />
            <span className="text-[#FFD100] font-semibold">{current.code}</span>
            <span className="text-slate-300">{current.label}</span>
          </span>
          <span ref={pctRef} className="text-slate-400">
            00%
          </span>
        </div>

        {/* Minimal Floating F1 Circuit Map */}
        <div className="px-2.5 py-2 flex items-center justify-center">
          <svg
            viewBox="0 0 160 92"
            className="w-[144px] h-[82px] sm:w-[164px] sm:h-[94px] overflow-visible"
            role="group"
            aria-label="Interactive racetrack sector map"
          >
            {/* Base Midnight Navy Track Outline */}
            <path
              ref={pathRef}
              d={CIRCUIT_PATH}
              fill="none"
              stroke="rgba(148, 163, 184, 0.24)"
              strokeWidth="4.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Ferrari Red Active Progress Racing Line */}
            <path
              ref={progressPathRef}
              d={CIRCUIT_PATH}
              fill="none"
              stroke="#E10600"
              strokeWidth="2.8"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Clickable Sector Nodes */}
            {CIRCUIT_SECTORS.map((sec, idx) => {
              const pt = sectorPoints[idx];
              if (!pt) return null;
              const isCurrent = idx === activeSector;
              return (
                <g
                  key={sec.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Jump to ${sec.code} ${sec.label}`}
                  onClick={() => navigateToSector(sec.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigateToSector(sec.id);
                    }
                  }}
                  className="cursor-pointer outline-none group"
                >
                  {/* Generous invisible hit area */}
                  <circle cx={pt.x} cy={pt.y} r="9" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isCurrent ? 3.8 : 2.6}
                    fill={isCurrent ? '#FFD100' : '#0B132B'}
                    stroke={isCurrent ? '#FFFFFF' : '#94A3B8'}
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}

            {/* Moving Racing-Yellow Position Telemetry Beacon */}
            <g ref={markerGroupRef} transform="translate(26, 78)" aria-hidden="true">
              <circle r="6.5" fill="rgba(255, 209, 0, 0.25)" />
              <circle r="3.2" fill="#FFD100" stroke="#07080B" strokeWidth="1" />
            </g>
          </svg>
        </div>

        {/* Expandable Quick Sector Strip on Hover (Desktop) */}
        <div
          className={`hidden sm:grid grid-cols-4 gap-px bg-white/10 border-t border-white/10 transition-all duration-200 overflow-hidden ${
            expanded ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0 border-t-0'
          }`}
        >
          {CIRCUIT_SECTORS.map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => navigateToSector(sec.id)}
              title={sec.label}
              className={`py-1 px-1.5 font-mono-tabular text-[9px] tracking-[0.12em] text-center transition-colors cursor-pointer ${
                idx === activeSector
                  ? 'bg-[#E10600] text-white font-semibold'
                  : 'bg-[#080D1D] text-slate-400 hover:bg-[#111936] hover:text-[#FFD100]'
              }`}
            >
              {sec.code}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
