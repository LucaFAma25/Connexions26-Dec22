import { useEffect, useState } from 'react';
import { FEST_CONFIG } from '../config/festConfig';

interface LightsOutPreloaderProps {
  assetsReady: boolean;
  onComplete: () => void;
}

/**
 * Authentic 5-pod Formula 1 Starting Lights Gantry.
 * Illuminates lights 1 through 5 sequentially, holds briefly until essential
 * hero assets finish loading, then extinguishes ("LIGHTS OUT") to reveal the hero.
 */
export function LightsOutPreloader({
  assetsReady,
  onComplete,
}: LightsOutPreloaderProps) {
  const [litCount, setLitCount] = useState(0);
  const [extinguished, setExtinguished] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    return false;
  });

  useEffect(() => {
    if (dismissed) {
      onComplete();
      return;
    }

    const timers: number[] = [];
    // Illuminate 5 lights sequentially (260ms intervals for crisp racing cadence)
    for (let i = 1; i <= 5; i++) {
      timers.push(
        window.setTimeout(() => {
          setLitCount(i);
        }, i * 240),
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [dismissed, onComplete]);

  useEffect(() => {
    if (dismissed || litCount < 5 || !assetsReady) return;

    const holdTimer = window.setTimeout(() => {
      setExtinguished(true);
    }, 340);

    const exitTimer = window.setTimeout(() => {
      setDismissed(true);
      onComplete();
    }, 860);

    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(exitTimer);
    };
  }, [dismissed, litCount, assetsReady, onComplete]);

  if (dismissed) return null;

  return (
    <div
      data-testid="lights-out-preloader"
      aria-label="Race start sequence"
      role="status"
      className={`fixed inset-0 z-[100] bg-[#050609] flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
        extinguished ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle overhead carbon gantry truss */}
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between text-xs font-mono-tabular tracking-[0.22em] text-slate-500 mb-6 px-1">
          <span>{FEST_CONFIG.name}</span>
          <span>{FEST_CONFIG.eventDateShort}</span>
        </div>

        {/* Gantry Housing */}
        <div className="relative border border-white/15 bg-[#0A0D16] p-5 sm:p-8">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#1D4ED8] to-[#FFD100]" />

          <div className="grid grid-cols-5 gap-3 sm:gap-5">
            {[1, 2, 3, 4, 5].map((pod) => {
              const isLit = !extinguished && litCount >= pod;
              return (
                <div
                  key={pod}
                  className="bg-[#05070B] border border-white/10 py-4 sm:py-6 flex flex-col items-center justify-center gap-3 sm:gap-4"
                >
                  {/* Top dormant amber/standby lens */}
                  <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-full bg-[#131826] border border-white/10" />
                  {/* Dual crimson F1 start lenses */}
                  <div
                    className={`w-7 h-7 sm:w-11 sm:h-11 rounded-full border transition-all duration-150 ${
                      isLit
                        ? 'bg-[#E10600] border-[#FF5A4E] shadow-[0_0_28px_6px_rgba(225,6,0,0.75)]'
                        : 'bg-[#190B0E] border-white/10'
                    }`}
                  />
                  <div
                    className={`w-7 h-7 sm:w-11 sm:h-11 rounded-full border transition-all duration-150 ${
                      isLit
                        ? 'bg-[#E10600] border-[#FF5A4E] shadow-[0_0_28px_6px_rgba(225,6,0,0.75)]'
                        : 'bg-[#190B0E] border-white/10'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-xs font-mono-tabular tracking-[0.2em]">
          <span className="text-slate-400">
            {extinguished ? 'LIGHTS OUT' : `STARTING SEQUENCE · 0${litCount} / 05`}
          </span>
          <button
            type="button"
            onClick={() => {
              setDismissed(true);
              onComplete();
            }}
            className="text-slate-400 hover:text-[#FFD100] transition-colors cursor-pointer"
          >
            SKIP
          </button>
        </div>
      </div>
    </div>
  );
}
