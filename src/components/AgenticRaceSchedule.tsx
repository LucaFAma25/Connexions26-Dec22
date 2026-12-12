import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Clock, Cpu, Globe, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import { FEST_CONFIG } from '../config/festConfig';
import { RaceScheduleParticleMorph } from './RaceScheduleParticleMorph';
import { MagneticButton } from './MagneticButton';
import {
  computeAgenticTimeline,
  getAgenticTotalDurationMs,
  scrambleDecodeText,
  type AgenticBuildSnapshot,
} from '../utils/agenticScheduleMath';

const HEADERS = ['FORMAT / CATEGORY', 'EVENT NAME', 'VENUE', 'TIMINGS'];

export function AgenticRaceSchedule() {
  const sectionRef = useRef<HTMLElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  const slots = FEST_CONFIG.schedule.slots;
  const rowTitles = useMemo(() => slots.map((s) => s.eventTitle), [slots]);
  const totalDurationMs = useMemo(() => getAgenticTotalDurationMs(slots.length), [slots.length]);

  const [morphProgress, setMorphProgress] = useState(0.5);
  const [snapshot, setSnapshot] = useState<AgenticBuildSnapshot>(() =>
    computeAgenticTimeline(totalDurationMs, slots.length, rowTitles),
  );

  // Interactive user click-inspect pulse (lets the robotic agent snap & click any row after build!)
  const [inspectState, setInspectState] = useState<{
    rowIndex: number;
    cursorX: number;
    cursorY: number;
    progress: number;
    clickPulse: number;
  } | null>(null);

  const hasAutoPlayedRef = useRef(false);
  const rafRef = useRef<number>(0);
  const inspectRafRef = useRef<number>(0);
  const runningRef = useRef(false);

  const handleScheduleMorphProgress = useCallback((progress: number) => {
    const quantized = Math.round(progress * 30) / 30;
    setMorphProgress((prev) => (prev === quantized ? prev : quantized));
  }, []);

  const runAgenticBuild = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (inspectRafRef.current) {
      window.cancelAnimationFrame(inspectRafRef.current);
      inspectRafRef.current = 0;
    }
    setInspectState(null);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setSnapshot(computeAgenticTimeline(totalDurationMs, slots.length, rowTitles));
      runningRef.current = false;
      return;
    }

    const startTime = performance.now();
    runningRef.current = true;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const next = computeAgenticTimeline(elapsed, slots.length, rowTitles);
      setSnapshot(next);

      if (elapsed < totalDurationMs + 80) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        runningRef.current = false;
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [rowTitles, slots.length, totalDurationMs]);

  // Trigger the autonomous robotic build automatically when #schedule scrolls into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setSnapshot(computeAgenticTimeline(totalDurationMs, slots.length, rowTitles));
      return;
    }

    // Start in crisp pre-build ready state until observer fires
    setSnapshot(computeAgenticTimeline(0, slots.length, rowTitles));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAutoPlayedRef.current) {
            hasAutoPlayedRef.current = true;
            runAgenticBuild();
          }
        }
      },
      { threshold: 0.22 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (inspectRafRef.current) window.cancelAnimationFrame(inspectRafRef.current);
    };
  }, [rowTitles, runAgenticBuild, slots.length, totalDurationMs]);

  // Clicking/tapping any row snaps the robotic cursor to that row with a tactile click pulse + text re-decode
  const handleInspectRow = useCallback(
    (rowIdx: number, e: React.MouseEvent<HTMLElement>) => {
      if (runningRef.current) return;
      const box = consoleRef.current?.getBoundingClientRect();
      if (!box || box.width <= 0 || box.height <= 0) return;

      const targetX = Math.max(0.06, Math.min(0.94, (e.clientX - box.left) / box.width));
      const targetY = Math.max(0.14, Math.min(0.95, (e.clientY - box.top) / box.height));

      if (inspectRafRef.current) {
        window.cancelAnimationFrame(inspectRafRef.current);
      }

      const start = performance.now();
      const duration = 520;

      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const pulse = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0;
        if (p < 1) {
          setInspectState({
            rowIndex: rowIdx,
            cursorX: targetX,
            cursorY: targetY,
            progress: p,
            clickPulse: pulse,
          });
          inspectRafRef.current = window.requestAnimationFrame(step);
        } else {
          setInspectState(null);
          inspectRafRef.current = 0;
        }
      };

      inspectRafRef.current = window.requestAnimationFrame(step);
    },
    [],
  );

  const activeScrollRowIndex = Math.min(
    slots.length - 1,
    Math.max(0, Math.floor(morphProgress * slots.length)),
  );
  const morphPhaseLabel =
    morphProgress < 0.34
      ? 'GRID FORMATION'
      : morphProgress < 0.72
        ? 'TELEMETRY MATRIX'
        : 'APEX DISPERSAL';

  const showRoboticCursor = snapshot.cursorVisible || inspectState !== null;
  const cursorX = inspectState ? inspectState.cursorX : snapshot.cursorNormX;
  const cursorY = inspectState ? inspectState.cursorY : snapshot.cursorNormY;
  const clickPulse = inspectState ? inspectState.clickPulse : snapshot.clickPulse;

  const coordX = Math.round(cursorX * 1280);
  const coordY = Math.round(cursorY * 720);

  const decodedHeading = scrambleDecodeText('RACE SCHEDULE', snapshot.headerProgress, 9);
  const activeCommand = inspectState
    ? `INSPECT_LOCK // ROW_${String(inspectState.rowIndex + 1).padStart(2, '0')} :: "${slots[inspectState.rowIndex]?.eventTitle ?? ''}"`
    : snapshot.commandLine;

  return (
    <section
      id="schedule"
      ref={sectionRef}
      data-agentic-section="schedule"
      data-testid="section-schedule"
      data-morph-phase={morphPhaseLabel}
      data-agentic-phase={snapshot.phase}
      className="relative py-20 sm:py-32 px-3.5 sm:px-6 overflow-hidden"
    >
      {/* Preserved Bidirectional Scroll Particle Morph Canvas */}
      <RaceScheduleParticleMorph
        sectionRef={sectionRef}
        onProgressChange={handleScheduleMorphProgress}
      />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Top Sector Header + Robotic Replay Control */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#E10600] flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#FFD100]" aria-hidden="true" />
              <span>SECTOR 03 · AUTONOMOUS RACE CONTROL</span>
            </p>
            <h2 className="font-display text-5xl sm:text-6xl font-extrabold tracking-[0.03em] text-white mt-2 leading-none">
              {decodedHeading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <p className="font-mono-tabular text-xs sm:text-sm tracking-[0.18em] text-[#FFD100]">
              {FEST_CONFIG.eventDate.toUpperCase()} · DG VAISHNAV COLLEGE
            </p>
            <MagneticButton
              onClick={runAgenticBuild}
              strength={0.18}
              ariaLabel="Replay agentic schedule build animation"
              className="px-3.5 py-2 border border-white/20 bg-[#0B1224]/95 hover:border-[#FFD100] font-mono-tabular text-[11px] tracking-[0.16em] text-slate-200 hover:text-[#FFD100] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E10600]" aria-hidden="true" />
              <span>REPLAY BUILD</span>
            </MagneticButton>
          </div>
        </div>

        {/* Robotic Progress Laser Rail */}
        <div className="relative h-[2px] w-full bg-white/10 mb-6 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-[#E10600] via-[#FFD100] to-[#38BDF8] transition-[width] duration-75"
            style={{ width: `${Math.round(snapshot.overallProgress * 100)}%` }}
          />
        </div>

        {/* Autonomous AI & Robotic Build Console Container */}
        <div
          ref={consoleRef}
          data-testid="agentic-schedule-console"
          className="relative rounded-xl border border-white/15 bg-[#080B13]/92 overflow-hidden shadow-[0_24px_75px_rgba(0,0,0,0.68)]"
        >
          {/* SVG Robotic Blueprint Perimeter & Machined Corner Reticles */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
            viewBox="0 0 1200 680"
            preserveAspectRatio="none"
            fill="none"
          >
            <rect
              x="1"
              y="1"
              width="1198"
              height="678"
              stroke="rgba(255, 209, 0, 0.42)"
              strokeWidth="1.5"
              strokeDasharray="3752"
              strokeDashoffset={Math.round(3752 * (1 - snapshot.frameProgress))}
              vectorEffect="non-scaling-stroke"
            />
            {/* Top-left & bottom-right robotic weld accents */}
            <path
              d="M 2 34 L 2 2 L 38 2"
              stroke="#E10600"
              strokeWidth="3"
              opacity={snapshot.frameProgress > 0.05 ? 1 : 0.15}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M 1198 646 L 1198 678 L 1162 678"
              stroke="#38BDF8"
              strokeWidth="3"
              opacity={snapshot.frameProgress > 0.5 ? 1 : 0.15}
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Integrated Robotic Agent Command Execution Header */}
          <div className="relative z-10 px-3.5 sm:px-5 py-3 border-b border-white/10 bg-[#0D1322]/95 flex flex-wrap items-center justify-between gap-2 sm:gap-3 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`inline-block w-2 h-2 shrink-0 ${
                  snapshot.phase === 'complete' && !inspectState
                    ? 'bg-[#14B8A6]'
                    : 'bg-[#E10600] shadow-[0_0_10px_#E10600]'
                }`}
                aria-hidden="true"
              />
              <span className="text-[#FFD100] font-semibold shrink-0">AGENT://TIMETABLE</span>
              <span className="text-slate-300 truncate">{activeCommand}</span>
            </div>
            <div className="flex items-center gap-4 shrink-0 text-[10px] text-slate-400">
              <span>
                LOCKED:{' '}
                <strong className="text-white">
                  {String(snapshot.lockedCount).padStart(2, '0')}/
                  {String(slots.length).padStart(2, '0')}
                </strong>
              </span>
              <span className="hidden sm:inline text-[#38BDF8]">
                XY[{String(coordX).padStart(4, '0')},{String(coordY).padStart(3, '0')}]
              </span>
            </div>
          </div>

          {/* Mobile (<768px): Zero-Horizontal-Scroll Stacked Telemetry Schedule */}
          <div
            data-testid="mobile-schedule-list"
            className="relative z-10 md:hidden divide-y divide-white/[0.09]"
            role="list"
            aria-label="CONNEXIONS 26 Official Race Schedule"
          >
            {slots.map((slot, idx) => {
              const baseRowP = snapshot.rowProgress[idx] ?? 1;
              const isInspectingThis = inspectState?.rowIndex === idx;
              const effectiveP = isInspectingThis
                ? Math.max(0.12, inspectState.progress)
                : baseRowP;

              const isBeingBuilt =
                (snapshot.phase === 'building' && snapshot.activeRowIndex === idx) ||
                isInspectingThis;
              const isRevealed = effectiveP > 0.01;
              const isScrollFocus =
                snapshot.phase === 'complete' && !inspectState && idx === activeScrollRowIndex;

              const categoryText = isRevealed
                ? scrambleDecodeText(slot.category, effectiveP, idx * 3 + 1)
                : '';
              const titleText = isRevealed
                ? scrambleDecodeText(slot.eventTitle, effectiveP, idx * 3 + 2)
                : '';
              const venueText = isRevealed
                ? scrambleDecodeText(slot.venue, effectiveP, idx * 3 + 3)
                : '';
              const timeText = isRevealed
                ? scrambleDecodeText(slot.time, effectiveP, idx * 3 + 4)
                : '';

              const rowBg = isBeingBuilt
                ? 'bg-[#171E35]/95'
                : slot.variant === 'title'
                  ? 'bg-[#210B0D]/86'
                  : slot.variant === 'valedictory'
                    ? 'bg-[#1D1608]/86'
                    : isScrollFocus
                      ? 'bg-[#111728]/88'
                      : 'bg-[#090C12]/78 active:bg-[#10182C]/85';

              return (
                <div
                  key={`mobile-${slot.eventTitle}-${idx}`}
                  role="listitem"
                  data-schedule-row-mobile="true"
                  data-row-locked={effectiveP >= 0.99 ? 'true' : 'false'}
                  onClick={(e) => handleInspectRow(idx, e)}
                  style={{
                    opacity: isRevealed ? Math.min(1, 0.25 + effectiveP * 0.75) : 0.1,
                    transform: isRevealed
                      ? `translate3d(${((1 - Math.min(1, effectiveP * 1.4)) * -8).toFixed(1)}px, 0, 0)`
                      : 'translate3d(-10px, 0, 0)',
                  }}
                  className={`relative px-3.5 py-3.5 ${rowBg} transition-colors duration-150 cursor-pointer ${
                    isBeingBuilt
                      ? 'shadow-[inset_3px_0_0_#FFD100,inset_0_0_20px_rgba(225,6,0,0.22)]'
                      : isScrollFocus
                        ? 'shadow-[inset_3px_0_0_#E10600]'
                        : 'shadow-[inset_3px_0_0_transparent]'
                  }`}
                >
                  {/* Top Row: Event Name + Category */}
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span
                      className={`font-mono-tabular text-[0.95rem] font-bold tracking-[0.04em] leading-snug ${
                        isBeingBuilt ? 'text-[#FFD100]' : 'text-white'
                      }`}
                    >
                      {titleText || '··········'}
                    </span>

                    <span className="shrink-0">
                      {slot.variant === 'title' ? (
                        <span className="inline-flex items-center gap-1.5 text-[#E10600] font-mono-tabular text-[11px] font-semibold tracking-[0.08em]">
                          <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{categoryText || '······'}</span>
                        </span>
                      ) : slot.variant === 'online' ? (
                        <span className="inline-flex items-center gap-1.5 text-slate-300 font-mono-tabular text-[11px]">
                          <Globe className="w-3.5 h-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                          <span>{categoryText || '······'}</span>
                        </span>
                      ) : slot.variant === 'valedictory' ? (
                        <span className="inline-flex items-center gap-1.5 text-[#F5C400] font-mono-tabular text-[11px] font-semibold tracking-[0.08em]">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{categoryText || '······'}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono-tabular text-[11px] tracking-[0.05em]">
                          {categoryText || '······'}
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Bottom Row: Venue + Timing (side-by-side, wraps gracefully on ultra-narrow screens) */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono-tabular transition-colors ${
                        isBeingBuilt
                          ? 'border-[#FFD100]/60 bg-[#1B2542] text-white'
                          : 'border-white/10 bg-[#12161E]/90 text-slate-200'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#14B8A6]" aria-hidden="true" />
                      <span>{venueText || '······'}</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-slate-200">
                      <Clock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isBeingBuilt ? 'text-[#E10600]' : 'text-[#F5C400]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{timeText || '········'}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet (>=768px): Official 4-Column Race Schedule Table */}
          <div className="relative z-10 hidden md:block">
            <table
              className="w-full text-left border-collapse"
              aria-label="CONNEXIONS 26 Official Race Schedule"
            >
              <thead>
                <tr className="bg-[#111726]/95 border-b border-white/10 font-mono-tabular text-xs font-semibold tracking-[0.14em] text-slate-400">
                  {HEADERS.map((label, colIdx) => {
                    const colLit =
                      snapshot.phase === 'frame' && snapshot.activeColIndex === colIdx;
                    const colDecoded =
                      snapshot.frameProgress >= colIdx * 0.22
                        ? scrambleDecodeText(
                            label,
                            Math.min(1, (snapshot.frameProgress - colIdx * 0.18) / 0.35),
                            colIdx + 3,
                          )
                        : '········';
                    return (
                      <th
                        key={label}
                        className={`py-4 px-5 lg:px-6 transition-colors duration-150 ${
                          colLit ? 'text-[#FFD100] bg-[#19233B]' : ''
                        }`}
                      >
                        {colDecoded}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.09]">
                {slots.map((slot, idx) => {
                  const baseRowP = snapshot.rowProgress[idx] ?? 1;
                  const isInspectingThis = inspectState?.rowIndex === idx;
                  const effectiveP = isInspectingThis
                    ? Math.max(0.12, inspectState.progress)
                    : baseRowP;

                  const isBeingBuilt =
                    (snapshot.phase === 'building' && snapshot.activeRowIndex === idx) ||
                    isInspectingThis;
                  const isRevealed = effectiveP > 0.01;
                  const isScrollFocus =
                    snapshot.phase === 'complete' && !inspectState && idx === activeScrollRowIndex;

                  const categoryText = isRevealed
                    ? scrambleDecodeText(slot.category, effectiveP, idx * 3 + 1)
                    : '';
                  const titleText = isRevealed
                    ? scrambleDecodeText(slot.eventTitle, effectiveP, idx * 3 + 2)
                    : '';
                  const venueText = isRevealed
                    ? scrambleDecodeText(slot.venue, effectiveP, idx * 3 + 3)
                    : '';
                  const timeText = isRevealed
                    ? scrambleDecodeText(slot.time, effectiveP, idx * 3 + 4)
                    : '';

                  const rowBg = isBeingBuilt
                    ? 'bg-[#171E35]/95'
                    : slot.variant === 'title'
                      ? 'bg-[#210B0D]/86'
                      : slot.variant === 'valedictory'
                        ? 'bg-[#1D1608]/86'
                        : isScrollFocus
                          ? 'bg-[#111728]/88'
                          : 'bg-[#090C12]/78 hover:bg-[#10182C]/85';

                  return (
                    <tr
                      key={`${slot.eventTitle}-${idx}`}
                      data-schedule-row="true"
                      data-row-locked={effectiveP >= 0.99 ? 'true' : 'false'}
                      onClick={(e) => handleInspectRow(idx, e)}
                      style={{
                        opacity: isRevealed ? Math.min(1, 0.25 + effectiveP * 0.75) : 0.1,
                        transform: isRevealed
                          ? `translate3d(${((1 - Math.min(1, effectiveP * 1.4)) * -10).toFixed(1)}px, 0, 0)`
                          : 'translate3d(-12px, 0, 0)',
                      }}
                      className={`relative ${rowBg} transition-colors duration-150 cursor-pointer ${
                        isBeingBuilt
                          ? 'shadow-[inset_3px_0_0_#FFD100,inset_0_0_24px_rgba(225,6,0,0.22)]'
                          : isScrollFocus
                            ? 'shadow-[inset_3px_0_0_#E10600]'
                            : 'shadow-[inset_3px_0_0_transparent]'
                      }`}
                    >
                      <td className="py-4.5 px-5 lg:px-6 text-sm font-medium whitespace-nowrap">
                        {slot.variant === 'title' ? (
                          <span className="inline-flex items-center gap-2 text-[#E10600] font-mono-tabular text-xs font-semibold tracking-[0.08em]">
                            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{categoryText || '······'}</span>
                          </span>
                        ) : slot.variant === 'online' ? (
                          <span className="inline-flex items-center gap-2 text-slate-200">
                            <Globe
                              className="w-4 h-4 shrink-0 text-[#38BDF8]"
                              aria-hidden="true"
                            />
                            <span>{categoryText || '······'}</span>
                          </span>
                        ) : slot.variant === 'valedictory' ? (
                          <span className="inline-flex items-center gap-2 text-[#F5C400] font-mono-tabular text-xs font-semibold tracking-[0.08em]">
                            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{categoryText || '······'}</span>
                          </span>
                        ) : (
                          <span className="text-slate-200 font-mono-tabular text-xs sm:text-sm">
                            {categoryText || '······'}
                          </span>
                        )}
                      </td>

                      <td className="py-4.5 px-5 lg:px-6 text-sm sm:text-[0.95rem] font-bold tracking-[0.04em] text-white whitespace-nowrap font-mono-tabular">
                        <span className={isBeingBuilt ? 'text-[#FFD100]' : 'text-white'}>
                          {titleText || '··········'}
                        </span>
                      </td>

                      <td className="py-4.5 px-5 lg:px-6 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs sm:text-sm font-mono-tabular transition-colors ${
                            isBeingBuilt
                              ? 'border-[#FFD100]/60 bg-[#1B2542] text-white'
                              : 'border-white/10 bg-[#12161E]/90 text-slate-200'
                          }`}
                        >
                          <MapPin
                            className="w-3.5 h-3.5 shrink-0 text-[#14B8A6]"
                            aria-hidden="true"
                          />
                          <span>{venueText || '······'}</span>
                        </span>
                      </td>

                      <td className="py-4.5 px-5 lg:px-6 font-mono-tabular text-xs sm:text-sm text-slate-200 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <Clock
                            className={`w-4 h-4 shrink-0 ${
                              isBeingBuilt ? 'text-[#E10600]' : 'text-[#F5C400]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{timeText || '········'}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Autonomous Robotic Cursor + Targeting Crosshairs + Click Shockwave Overlay */}
          {showRoboticCursor && (
            <div
              aria-hidden="true"
              data-testid="agentic-robotic-cursor"
              className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
            >
              {/* Full-width horizontal robotic laser scan line tracking cursor Y */}
              <div
                className="absolute inset-x-0 h-[1px]"
                style={{
                  top: `${(cursorY * 100).toFixed(2)}%`,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(225,6,0,0.65) 20%, rgba(255,209,0,0.9) 50%, rgba(56,189,248,0.65) 80%, transparent 100%)',
                }}
              />
              {/* Vertical precision alignment hairline tracking cursor X */}
              <div
                className="absolute inset-y-0 w-[1px]"
                style={{
                  left: `${(cursorX * 100).toFixed(2)}%`,
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.45) 50%, transparent 100%)',
                }}
              />

              {/* Robotic Cursor Rig anchored at (cursorX, cursorY) */}
              <div
                className="absolute"
                style={{
                  left: `${(cursorX * 100).toFixed(2)}%`,
                  top: `${(cursorY * 100).toFixed(2)}%`,
                }}
              >
                {/* Expanding Click Shockwave Ring 1 (Ferrari Red) */}
                {clickPulse > 0.04 && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#E10600]"
                    style={{
                      width: `${Math.round(14 + (1 - clickPulse) * 44)}px`,
                      height: `${Math.round(14 + (1 - clickPulse) * 44)}px`,
                      opacity: clickPulse * 0.95,
                      boxShadow: '0 0 18px rgba(225,6,0,0.7)',
                    }}
                  />
                )}
                {/* Expanding Click Shockwave Ring 2 (Racing Yellow) */}
                {clickPulse > 0.08 && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFD100]"
                    style={{
                      width: `${Math.round(8 + (1 - clickPulse) * 28)}px`,
                      height: `${Math.round(8 + (1 - clickPulse) * 28)}px`,
                      opacity: clickPulse,
                    }}
                  />
                )}

                {/* Machined Robotic AI Pointer SVG */}
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 28 28"
                  fill="none"
                  className="-translate-x-[3px] -translate-y-[3px] drop-shadow-[0_0_10px_rgba(255,209,0,0.75)]"
                  style={{
                    transform: `scale(${(1 - clickPulse * 0.16).toFixed(3)})`,
                  }}
                >
                  <path
                    d="M3 2 L22 11.5 L14 14 L11.5 22 L3 2 Z"
                    fill={clickPulse > 0.25 ? '#FFD100' : '#0B132B'}
                    stroke={clickPulse > 0.25 ? '#E10600' : '#FFD100'}
                    strokeWidth="1.8"
                    strokeLinejoin="miter"
                  />
                  <circle cx="3" cy="2" r="2" fill="#E10600" />
                </svg>

                {/* Live Robotic Agent Tag attached to Cursor */}
                <div className="ml-5 -mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#090E1C]/95 border border-[#FFD100]/60 font-mono-tabular text-[9px] tracking-[0.16em] text-white whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.6)]">
                  <span
                    className={`w-1.5 h-1.5 ${
                      clickPulse > 0.25 ? 'bg-[#E10600]' : 'bg-[#38BDF8]'
                    }`}
                  />
                  <span className="text-[#FFD100] font-semibold">
                    {clickPulse > 0.25 ? 'CLICK' : 'AGENT'}
                  </span>
                  <span className="text-slate-300">
                    {coordX},{coordY}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
