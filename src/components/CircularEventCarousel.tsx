import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { FEST_CONFIG, type FestEvent } from '../config/festConfig';
import {
  computeCircularRingPoses,
  nearestIndexForRotation,
  shortestAngleToIndex,
  wrapIndex,
} from '../utils/carouselMath';
import { interactionEngine } from '../utils/interactionEngine';
import { MagneticButton } from './MagneticButton';

interface CircularEventCarouselProps {
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onOpenEventDetail: (event: FestEvent, originRect: DOMRect | null) => void;
}

export function CircularEventCarousel({
  selectedIndex,
  onSelectIndex,
  onOpenEventDetail,
}: CircularEventCarouselProps) {
  const events = FEST_CONFIG.events;
  const count = events.length;

  const [rotationRad, setRotationRad] = useState(() =>
    shortestAngleToIndex(0, selectedIndex, count),
  );
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [isDragging, setIsDragging] = useState(false);

  const rotationRef = useRef(rotationRad);
  const targetRotationRef = useRef(rotationRad);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const lastPointerTimeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const stageTiltRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [frontTilt, setFrontTilt] = useState({ rx: 0, ry: 0, px: 50, py: 35, hovering: false });

  // Resolve official event poster URLs from config
  const posterUrls = useMemo(() => events.map((ev) => ev.posterUrl), [events]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Couple environmental lighting & subtle elevated camera tilt to Global Interaction Engine
  useEffect(() => {
    const unsubscribe = interactionEngine.subscribe((gState) => {
      if (ambientGlowRef.current) {
        const gx = (50 + gState.cursorNX * 14).toFixed(1);
        const gy = (52 + gState.cursorNY * 10).toFixed(1);
        ambientGlowRef.current.style.background = `radial-gradient(ellipse at ${gx}% ${gy}%, rgba(225,6,0,${(
          0.11 +
          gState.idleBreath * 0.05
        ).toFixed(3)}) 0%, rgba(19,35,84,0.44) 34%, rgba(7,8,11,0.96) 72%)`;
      }
      if (stageTiltRef.current) {
        const velTiltX = gState.scrollVelocity * -4.2;
        const cursorShiftY = gState.cursorNY * -2.2;
        stageTiltRef.current.style.transform = `rotateX(${(velTiltX + cursorShiftY).toFixed(2)}deg)`;
      }
    });
    return unsubscribe;
  }, []);

  // Animation loop for smooth inertia & magnetic snapping to circular ring slots
  const startSpringLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    let last = performance.now();

    const step = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (draggingRef.current) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      // Apply residual momentum first, then settle onto the snapped target angle
      if (Math.abs(velocityRef.current) > 0.04) {
        rotationRef.current += velocityRef.current * dt;
        velocityRef.current *= Math.exp(-5.2 * dt);
        const snappedIdx = nearestIndexForRotation(rotationRef.current, count);
        targetRotationRef.current = shortestAngleToIndex(
          rotationRef.current,
          snappedIdx,
          count,
        );
        setRotationRad(rotationRef.current);
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      velocityRef.current = 0;
      const diff = targetRotationRef.current - rotationRef.current;
      if (Math.abs(diff) > 0.0008) {
        rotationRef.current += diff * (1 - Math.exp(-10.5 * dt));
        setRotationRad(rotationRef.current);
        rafRef.current = requestAnimationFrame(step);
      } else {
        rotationRef.current = targetRotationRef.current;
        setRotationRad(rotationRef.current);
        rafRef.current = null;
        const finalIndex = nearestIndexForRotation(rotationRef.current, count);
        onSelectIndex(finalIndex);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [count, onSelectIndex]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Sync external selectedIndex changes (e.g. from Navbar EVENTS (08) dropdown)
  useEffect(() => {
    const currentIdx = nearestIndexForRotation(targetRotationRef.current, count);
    if (currentIdx !== selectedIndex) {
      velocityRef.current = 0;
      targetRotationRef.current = shortestAngleToIndex(
        rotationRef.current,
        selectedIndex,
        count,
      );
      startSpringLoop();
    }
  }, [selectedIndex, count, startSpringLoop]);

  const rotateTo = useCallback(
    (nextIndex: number) => {
      const wrapped = wrapIndex(nextIndex, count);
      velocityRef.current = 0;
      targetRotationRef.current = shortestAngleToIndex(
        rotationRef.current,
        wrapped,
        count,
      );
      onSelectIndex(wrapped);
      startSpringLoop();
    },
    [count, onSelectIndex, startSpringLoop],
  );

  // Pointer drag & touch swipe on the 3D circular stage
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow direct button clicks to still trigger if pointer barely moves
    draggingRef.current = true;
    dragMovedRef.current = false;
    setIsDragging(true);
    velocityRef.current = 0;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerXRef.current;
    if (Math.abs(dx) > 4) dragMovedRef.current = true;
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastPointerTimeRef.current) / 1000);

    const sensitivity = viewportWidth < 640 ? 0.0068 : 0.0038;
    const deltaRad = dx * sensitivity;
    rotationRef.current += deltaRad;
    targetRotationRef.current = rotationRef.current;
    velocityRef.current = Math.max(-5.5, Math.min(5.5, deltaRad / dt));

    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;
    setRotationRad(rotationRef.current);
  };

  const finishDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    const projected = rotationRef.current + velocityRef.current * 0.16;
    const snapped = nearestIndexForRotation(projected, count);
    targetRotationRef.current = shortestAngleToIndex(rotationRef.current, snapped, count);
    onSelectIndex(snapped);
    startSpringLoop();
  };

  // Keyboard navigation when carousel section is focused
  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      rotateTo(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rotateTo(activeIndex - 1);
    } else if (e.key === 'Enter' && document.activeElement === sectionRef.current) {
      e.preventDefault();
      const activeCard = cardRefs.current[activeIndex];
      onOpenEventDetail(events[activeIndex], activeCard?.getBoundingClientRect() ?? null);
    }
  };

  // Horizontal ring geometry tuned per viewport width (true wide horizontal ring, elevated viewpoint)
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const radiusX = isMobile ? 210 : isTablet ? 350 : 510;
  const radiusZ = isMobile ? 165 : isTablet ? 255 : 350;
  const elevationTiltY = isMobile ? 34 : 52;
  const cardWidth = isMobile ? 186 : isTablet ? 228 : 264;
  const cardHeight = Math.round(cardWidth * 1.34);

  const poses = useMemo(
    () =>
      computeCircularRingPoses(count, rotationRad, radiusX, radiusZ, elevationTiltY),
    [count, rotationRad, radiusX, radiusZ, elevationTiltY],
  );

  const activeIndex = nearestIndexForRotation(rotationRad, count);
  const activeEvent = events[activeIndex];

  const handleCardClick = (ev: FestEvent, idx: number, el: HTMLButtonElement | null) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    if (idx !== activeIndex) {
      rotateTo(idx);
      return;
    }
    onOpenEventDetail(ev, el?.getBoundingClientRect() ?? null);
  };

  return (
    <section
      id="events"
      ref={sectionRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid="circular-event-carousel"
      data-active-event={activeEvent.id}
      aria-label="CONNEXIONS ’26 Eight Events Circular Ring"
      className="relative py-24 sm:py-32 bg-[#07080B] overflow-hidden border-t border-white/10 focus:outline-none"
    >
      {/* Dynamic cursor-sensitive Ferrari/Red Bull environmental spotlight behind the horizontal ring */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_54%,rgba(19,35,84,0.42)_0%,rgba(7,8,11,0.96)_68%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-12">
          <div>
            <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#FFD100]">
              SECTOR 02 · THE STARTING GRID
            </p>
            <h2 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-[0.02em] text-white mt-2 leading-[0.95]">
              EIGHT EVENTS ON THE RING
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-tabular text-sm text-slate-400">
              0{activeIndex + 1} / 0{count}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => rotateTo(activeIndex - 1)}
                aria-label="Previous event"
                className="w-11 h-11 inline-flex items-center justify-center border border-white/20 bg-[#0B1122] text-white hover:border-[#FFD100] hover:text-[#FFD100] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => rotateTo(activeIndex + 1)}
                aria-label="Next event"
                className="w-11 h-11 inline-flex items-center justify-center border border-white/20 bg-[#0B1122] text-white hover:border-[#FFD100] hover:text-[#FFD100] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal 3D Circular Ring Stage (slightly elevated camera perspective) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={finishDrag}
        className={`relative z-10 w-full select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          height: isMobile ? 430 : 540,
          perspective: isMobile ? '980px' : '1550px',
          perspectiveOrigin: '50% 34%',
        }}
      >
        {/* Subtle elliptical floor track line grounding the circular ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.09]"
          style={{
            width: radiusX * 2.15,
            height: radiusZ * 0.72,
            transform: 'translate(-50%, 54%) rotateX(74deg)',
          }}
        />

        {/* Ring Cards */}
        <div
          ref={stageTiltRef}
          className="relative w-full h-full transition-transform duration-150 ease-out"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {events.map((ev, idx) => {
            const pose = poses[idx];
            const isFront = idx === activeIndex;
            const isRearArc = Math.abs(pose.rotateYDeg) > 90;
            const posterSrc = posterUrls[idx];

            return (
              <button
                key={ev.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                aria-label={
                  isFront
                    ? `Inspect ${ev.title} — ${ev.discipline}`
                    : `Rotate ${ev.title} — ${ev.discipline} to front`
                }
                aria-current={isFront ? 'true' : undefined}
                onClick={() => handleCardClick(ev, idx, cardRefs.current[idx])}
                onPointerMove={(e) => {
                  if (!isFront || draggingRef.current || e.pointerType === 'touch') return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
                  const ry = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
                  setFrontTilt({
                    rx: (0.5 - ry / 100) * 10,
                    ry: (rx / 100 - 0.5) * 12,
                    px: rx,
                    py: ry,
                    hovering: true,
                  });
                }}
                onPointerLeave={() => {
                  if (isFront) {
                    setFrontTilt((prev) => ({ ...prev, rx: 0, ry: 0, hovering: false }));
                  }
                }}
                className="group absolute left-1/2 top-1/2 text-left focus-visible:outline-2 focus-visible:outline-[#FFD100] cursor-pointer"
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  marginLeft: -cardWidth / 2,
                  marginTop: -cardHeight / 2,
                  zIndex: pose.zIndex,
                  opacity: pose.opacity,
                  transform: `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, ${(
                    pose.z + (isFront && frontTilt.hovering ? 26 : 0)
                  ).toFixed(1)}px) rotateY(${(
                    pose.rotateYDeg + (isFront ? frontTilt.ry : 0)
                  ).toFixed(2)}deg) rotateX(${(isFront ? frontTilt.rx : 0).toFixed(2)}deg) scale(${(
                    pose.scale * (isFront && frontTilt.hovering ? 1.03 : 1)
                  ).toFixed(3)})`,
                  willChange: 'transform, opacity',
                }}
              >
                {!isRearArc ? (
                  <div
                    className={`relative w-full h-full overflow-hidden border transition-colors duration-200 bg-[#0A0F1D] ${
                      isFront
                        ? ev.accent === 'ferrari'
                          ? 'border-[#E10600] shadow-[0_28px_70px_rgba(225,6,0,0.28)]'
                          : 'border-[#FFD100] shadow-[0_28px_70px_rgba(29,78,216,0.34)]'
                        : 'border-white/15'
                    }`}
                  >
                    <img
                      src={posterSrc}
                      alt={`${ev.title} — ${ev.discipline} official event poster`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                    {/* Cursor-sensitive metallic specular reflection on front poster */}
                    {isFront && (
                      <div
                        aria-hidden="true"
                        className="poster-sheen pointer-events-none absolute inset-0 transition-opacity duration-200"
                        style={
                          {
                            opacity: frontTilt.hovering ? 1 : 0.25,
                            '--px': `${frontTilt.px.toFixed(1)}%`,
                            '--py': `${frontTilt.py.toFixed(1)}%`,
                          } as React.CSSProperties
                        }
                      />
                    )}
                    {/* Minimal top corner telemetry tag respecting baked official poster title */}
                    <div className="pointer-events-none absolute top-0 inset-x-0 h-14 bg-gradient-to-b from-[#07080B]/80 to-transparent" />
                    <div className="pointer-events-none absolute top-2.5 inset-x-3 flex items-center justify-between font-mono-tabular text-[11px] tracking-[0.18em]">
                      <span className="text-white/95">{ev.code}</span>
                      <span
                        className={
                          ev.accent === 'ferrari' ? 'text-[#E10600]' : 'text-[#FFD100]'
                        }
                      >
                        {FEST_CONFIG.eventDateShort}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    aria-hidden="true"
                    style={{ transform: 'scaleX(-1)' }}
                    className="relative w-full h-full border border-white/15 bg-carbon-weave p-5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between font-mono-tabular text-[11px] tracking-[0.2em] text-slate-400">
                      <span>{ev.code}</span>
                      <span className="text-[#FFD100]">’26</span>
                    </div>
                    <div className="my-auto text-center">
                      <div
                        className={`mx-auto h-[2px] w-12 mb-3 ${
                          ev.accent === 'ferrari' ? 'bg-[#E10600]' : 'bg-[#FFD100]'
                        }`}
                      />
                      <p className="font-display text-2xl font-extrabold tracking-[0.06em] text-white/85">
                        {ev.title}
                      </p>
                      <p className="font-mono-tabular text-[10px] tracking-[0.2em] text-slate-400 mt-1 uppercase">
                        {ev.discipline}
                      </p>
                    </div>
                    <div className="font-mono-tabular text-[10px] tracking-[0.22em] text-slate-500 text-center">
                      CONNEXIONS ’26 · LUCA FAMA
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Event Spotlight Bar & Accessible 8-Event Selector */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 mt-6">
        <div className="border-t border-white/10 pt-6 lg:pr-52 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 text-xs font-mono-tabular tracking-[0.2em] text-slate-400">
              <span className="text-[#FFD100]">{activeEvent.code}</span>
              <span aria-hidden="true">/</span>
              <span>{activeEvent.discipline}</span>
              <span aria-hidden="true">/</span>
              <span>{FEST_CONFIG.eventDate}</span>
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.04em] text-white mt-1.5">
              {activeEvent.title}
            </h3>
            <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
              {activeEvent.summary}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <MagneticButton
              onClick={() =>
                onOpenEventDetail(
                  activeEvent,
                  cardRefs.current[activeIndex]?.getBoundingClientRect() ?? null,
                )
              }
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#E10600] hover:bg-[#C70500] text-white font-display text-base font-bold tracking-[0.16em] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>OPEN EVENT BRIEF</span>
              <ArrowUpRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>

        {/* Direct Accessible Event Index (ensures zero-animation / keyboard access to all 8 events) */}
        <div
          role="tablist"
          aria-label="Select event on ring"
          className="mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2"
        >
          {events.map((ev, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={ev.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => rotateTo(idx)}
                className={`px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#FFD100] bg-[#0F172E] text-white'
                    : 'border-white/10 bg-[#0A0D16] text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                <span className="block font-mono-tabular text-[10px] tracking-[0.16em] text-slate-500">
                  0{ev.index}
                </span>
                <span className="block font-display text-sm font-bold tracking-[0.06em] truncate mt-0.5">
                  {ev.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
