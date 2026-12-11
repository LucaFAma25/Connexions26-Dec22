import { useEffect, useRef, useState } from 'react';
import { Phone } from 'lucide-react';
import { FEST_CONFIG, type HeadCoordinator } from '../config/festConfig';
import {
  buildPixelRiftClipPath,
  computeRiftState,
  type RiftState,
} from '../utils/scrollEffectsMath';

interface Shard {
  yFrac: number;
  offsetX: number;
  spreadX: number;
  size: number;
  color: string;
  speed: number;
}

const SHARD_COLORS = ['#E10600', '#FFD100', '#FFFFFF', '#38BDF8', '#E10600'] as const;

function createRiftShards(count: number): Shard[] {
  const shards: Shard[] = [];
  let s = 918273;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    shards.push({
      yFrac: rand(),
      offsetX: (rand() - 0.5) * 26,
      spreadX: (rand() - 0.5) * 420,
      size: 3 + Math.floor(rand() * 7),
      color: SHARD_COLORS[i % SHARD_COLORS.length],
      speed: 0.55 + rand() * 0.9,
    });
  }
  return shards;
}

function CoordinatorPlate({
  head,
  index,
  total,
}: {
  head: HeadCoordinator;
  index: number;
  total: number;
}) {
  const numLabel = String(index + 1).padStart(2, '0');
  const totalLabel = String(total).padStart(2, '0');
  const isRedAccent = index % 2 === 0;

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 sm:p-14 lg:p-16 bg-[#090D1A] border border-white/15 overflow-hidden">
      {/* Subtle Motorsport Telemetry Grid Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 bg-telemetry-grid"
      />

      {/* Top Accent Bar */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[3px]"
        style={{
          background: isRedAccent
            ? 'linear-gradient(90deg, #E10600 0%, #FFD100 65%, transparent 100%)'
            : 'linear-gradient(90deg, #FFD100 0%, #E10600 65%, transparent 100%)',
        }}
      />

      {/* Header Row */}
      <div className="relative z-10 flex items-center justify-between gap-4 font-mono-tabular text-xs sm:text-sm tracking-[0.22em]">
        <span className={isRedAccent ? 'text-[#E10600]' : 'text-[#FFD100]'}>
          HEAD CO-ORDINATOR · {numLabel} / {totalLabel}
        </span>
        <span className="text-slate-400 hidden sm:inline">LUCA FAMA · CONNEXIONS ’26</span>
      </div>

      {/* Main Editorial Identity */}
      <div className="relative z-10 my-auto py-8">
        <p className="font-mono-tabular text-xs sm:text-sm tracking-[0.26em] text-[#FFD100] uppercase">
          {head.role}
        </p>
        <h3 className="font-display text-5xl sm:text-7xl lg:text-8xl font-extrabold tracking-[0.02em] text-white mt-3 leading-[0.92] uppercase">
          {head.name}
        </h3>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <a
            href={`tel:${head.contact}`}
            className="inline-flex items-center gap-3 px-6 py-3.5 border border-white/20 bg-[#0D1326] hover:border-[#FFD100] hover:text-[#FFD100] text-white font-mono-tabular text-base sm:text-lg tracking-[0.14em] transition-colors"
          >
            <Phone className="w-4 h-4 text-[#E10600]" aria-hidden="true" />
            <span>{head.contact}</span>
          </a>
          <span className="font-mono-tabular text-xs tracking-[0.2em] text-slate-400">
            DEPARTMENT OF B.COM ACCOUNTING &amp; FINANCE
          </span>
        </div>
      </div>

      {/* Bottom Corner Telemetry Signature */}
      <div className="relative z-10 flex items-center justify-between pt-5 border-t border-white/10 font-mono-tabular text-[11px] tracking-[0.2em] text-slate-400">
        <span>RACE CONTROL · OFFICIAL CONTACT</span>
        <span className="text-slate-500">SCROLL TO RIFT →</span>
      </div>
    </div>
  );
}

/**
 * Head Co-ordinators Pixel-Crack Rift Transition Showcase
 *
 * Natural scroll-driven stage (zero scroll hijacking):
 * Scrolling down collapses the active Head Co-ordinator into thin glowing
 * cracks of pixels that physically tear open into the next Head Co-ordinator.
 * Scrolling up reverses the rift cleanly.
 */
export function HeadCoordinatorsRift() {
  const heads = FEST_CONFIG.headCoordinators;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const [riftState, setRiftState] = useState<RiftState>(() => computeRiftState(0, heads.length));

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReduced) return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const shards = createRiftShards(220);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let rafId = 0;
    let smoothProgress = 0;
    let lastStateBucket = '';

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getScrollProgress = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(section.offsetHeight - window.innerHeight, 1);
      const traveled = -rect.top;
      return Math.max(0, Math.min(1, traveled / scrollable));
    };

    resize();
    smoothProgress = getScrollProgress();

    const drawRiftOverlay = (state: RiftState, timeMs: number) => {
      ctx.clearRect(0, 0, width, height);
      const intensity = state.riftIntensity;
      if (intensity <= 0.01) return;

      const t = timeMs * 0.004;
      const cx = width * 0.5;
      const isCollapsing = state.phase === 'collapse';

      // Width of the pixel tear opening
      const visibleWidthRatio = isCollapsing
        ? Math.max(0.015, 1 - state.collapseAmount)
        : Math.max(0.015, state.openAmount);
      const halfOpenPx = visibleWidthRatio * width * 0.5;

      // 1. Dark fracture void behind the tearing pixel edges
      ctx.fillStyle = `rgba(5, 6, 10, ${(intensity * 0.35).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);

      // 2. Jagged glowing pixel cracks along both torn edges (snapped to 4px pixel grid)
      const gridStep = 8;
      const rows = Math.ceil(height / gridStep);
      const seedOff = state.fromIndex * 3.1 + state.toIndex * 1.7;

      for (let r = 0; r < rows; r++) {
        const y = r * gridStep;
        const jag =
          (Math.sin(r * 0.85 + seedOff) * 14 + Math.cos(r * 1.9 + seedOff * 2) * 8) *
          (0.35 + intensity * 0.85);

        const leftEdgeX = Math.round((cx - halfOpenPx + jag) / 4) * 4;
        const rightEdgeX = Math.round((cx + halfOpenPx + jag * 0.85) / 4) * 4;

        // Horizontal pixel crack fractures radiating from seam
        const crackLen = Math.round((12 + Math.abs(Math.sin(r * 2.3 + t)) * 68) * intensity);
        const isCrimson = r % 3 === 0;
        const isGold = r % 3 === 1;
        const seamColor = isCrimson
          ? `rgba(225, 6, 0, ${(0.45 + intensity * 0.55).toFixed(3)})`
          : isGold
            ? `rgba(255, 209, 0, ${(0.4 + intensity * 0.55).toFixed(3)})`
            : `rgba(255, 255, 255, ${(0.5 + intensity * 0.5).toFixed(3)})`;

        // Left pixel edge glow + thin pixel fissure
        ctx.fillStyle = seamColor;
        ctx.fillRect(leftEdgeX - 3, y, 6, gridStep - 1);
        if (r % 2 === 0) {
          ctx.fillStyle = isCrimson
            ? `rgba(225, 6, 0, ${(intensity * 0.6).toFixed(3)})`
            : `rgba(56, 189, 248, ${(intensity * 0.45).toFixed(3)})`;
          ctx.fillRect(leftEdgeX - crackLen, y + 2, crackLen, 3);
        }

        // Right pixel edge glow + thin pixel fissure
        ctx.fillStyle = seamColor;
        ctx.fillRect(rightEdgeX - 3, y, 6, gridStep - 1);
        if (r % 2 === 1) {
          ctx.fillStyle = isGold
            ? `rgba(255, 209, 0, ${(intensity * 0.6).toFixed(3)})`
            : `rgba(225, 6, 0, ${(intensity * 0.5).toFixed(3)})`;
          ctx.fillRect(rightEdgeX, y + 2, crackLen, 3);
        }
      }

      // 3. Peak central white-hot pixel seam when collapsed to minimum width
      if (intensity > 0.55) {
        const coreAlpha = (intensity - 0.55) / 0.45;
        const coreGrad = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
        coreGrad.addColorStop(0, 'rgba(225, 6, 0, 0)');
        coreGrad.addColorStop(0.35, `rgba(225, 6, 0, ${(coreAlpha * 0.75).toFixed(3)})`);
        coreGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(coreAlpha * 0.95).toFixed(3)})`);
        coreGrad.addColorStop(0.65, `rgba(255, 209, 0, ${(coreAlpha * 0.75).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(255, 209, 0, 0)');
        ctx.fillStyle = coreGrad;
        ctx.fillRect(cx - 28, 0, 56, height);
      }

      // 4. Crisp square pixel shards erupting along the tearing rift
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        const side = i % 2 === 0 ? -1 : 1;
        const anchorX = cx + side * halfOpenPx;
        const scatter = isCollapsing
          ? (1 - state.collapseAmount * 0.65) * sh.spreadX * intensity
          : state.openAmount * sh.spreadX * intensity * 1.15;
        const px = Math.round((anchorX + sh.offsetX + scatter * sh.speed) / 4) * 4;
        const py = Math.round((sh.yFrac * height) / 4) * 4;

        ctx.globalAlpha = Math.min(1, intensity * 1.15);
        ctx.fillStyle = sh.color;
        ctx.fillRect(px, py, sh.size, sh.size);
      }
      ctx.globalAlpha = 1;
    };

    let rafActive = false;

    const tick = (timeMs: number) => {
      if (!isVisible) {
        rafActive = false;
        return;
      }
      const target = getScrollProgress();
      smoothProgress += (target - smoothProgress) * 0.28;

      const settled = Math.abs(target - smoothProgress) < 0.0005;
      if (settled) {
        smoothProgress = target;
      }

      const nextState = computeRiftState(smoothProgress, heads.length);
      drawRiftOverlay(nextState, timeMs);

      const bucket = `${nextState.fromIndex}|${nextState.toIndex}|${nextState.phase}|${Math.round(
        nextState.collapseAmount * 60,
      )}|${Math.round(nextState.openAmount * 60)}`;
      if (bucket !== lastStateBucket) {
        lastStateBucket = bucket;
        setRiftState(nextState);
      }

      if (settled) {
        rafActive = false;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wakeLoop = () => {
      if (!isVisible || rafActive) return;
      rafActive = true;
      rafId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      resize();
      wakeLoop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const nowVisible = entries.some((e) => e.isIntersecting);
        isVisible = nowVisible;
        if (nowVisible) {
          wakeLoop();
        } else {
          cancelAnimationFrame(rafId);
          rafActive = false;
        }
      },
      { rootMargin: '180px 0px' },
    );

    observer.observe(section);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', wakeLoop, { passive: true });
    wakeLoop();

    return () => {
      cancelAnimationFrame(rafId);
      rafActive = false;
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', wakeLoop);
    };
  }, [heads.length, prefersReduced]);

  const scrollToCoordinator = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(section.offsetHeight - window.innerHeight, 1);
    const targetProgress = heads.length > 1 ? index / (heads.length - 1) : 0;
    window.scrollTo({
      top: sectionTop + targetProgress * scrollable,
      behavior: 'smooth',
    });
  };

  // Reduced-motion accessible fallback: clean editorial stack of all 5 Head Co-ordinators
  if (prefersReduced) {
    return (
      <section
        id="coordinators"
        ref={sectionRef}
        data-testid="section-coordinators"
        className="relative py-24 sm:py-28 px-6 bg-[#07080B] border-t border-white/10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-10">
            <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#E10600]">
              SECTOR 05 · RACE CONTROL
            </p>
            <h2 className="font-display text-5xl sm:text-6xl font-extrabold tracking-[0.03em] text-white mt-2 leading-none">
              HEAD CO-ORDINATORS
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {heads.map((head, idx) => (
              <div key={head.name} className="min-h-[260px]">
                <CoordinatorPlate head={head} index={idx} total={heads.length} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Compute live pixel-rift clip-path & chromatic shear for active card
  const displayedIndex =
    riftState.phase === 'open' ? riftState.toIndex : riftState.fromIndex;
  const displayedHead = heads[displayedIndex] ?? heads[0];

  const openRatio =
    riftState.phase === 'collapse'
      ? Math.max(0.02, 1 - riftState.collapseAmount)
      : riftState.phase === 'open'
        ? Math.max(0.02, riftState.openAmount)
        : 1;

  const clipPath =
    riftState.phase === 'hold'
      ? 'none'
      : buildPixelRiftClipPath(openRatio, riftState.fromIndex * 2 + riftState.toIndex);

  const scaleX =
    riftState.phase === 'collapse'
      ? 1 - riftState.collapseAmount * 0.14
      : riftState.phase === 'open'
        ? 0.86 + riftState.openAmount * 0.14
        : 1;

  const glitchSkew =
    riftState.phase === 'hold'
      ? 0
      : (riftState.phase === 'collapse' ? -1 : 1) * riftState.riftIntensity * 3.2;

  return (
    <section
      id="coordinators"
      ref={sectionRef}
      data-testid="section-coordinators"
      data-rift-phase={riftState.phase}
      data-rift-active-index={riftState.activeIndex}
      aria-label="Head Co-ordinators"
      className="relative bg-[#07080B] border-t border-white/10"
      style={{ height: `${heads.length * 92}vh` }}
    >
      {/* Screen-reader complete roster so all 5 contacts are always discoverable */}
      <div className="sr-only">
        <h2>Head Co-ordinators — Luca Fama</h2>
        <ul>
          {heads.map((h) => (
            <li key={h.name}>
              {h.role}: {h.name} — {h.contact}
            </li>
          ))}
        </ul>
      </div>

      {/* Sticky Viewport Stage */}
      <div className="sticky top-0 h-screen flex flex-col justify-between px-6 pt-24 pb-8 max-w-7xl mx-auto">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#E10600]">
              SECTOR 05 · RACE CONTROL · PIXEL RIFT SEQUENCE
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[0.03em] text-white mt-1.5 leading-none">
              HEAD CO-ORDINATORS
            </h2>
          </div>
          <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#FFD100]">
            {String(riftState.activeIndex + 1).padStart(2, '0')} /{' '}
            {String(heads.length).padStart(2, '0')} · LUCA FAMA
          </p>
        </div>

        {/* Center Rift Transition Stage */}
        <div
          data-testid="rift-stage"
          className="relative my-6 flex-1 min-h-[340px] max-h-[520px] w-full overflow-hidden"
        >
          {/* Underlying next-frame glimpse during collapse / outgoing glimpse during open */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-25"
          >
            <CoordinatorPlate
              head={heads[riftState.toIndex] ?? heads[0]}
              index={riftState.toIndex}
              total={heads.length}
            />
          </div>

          {/* Active Coordinator Plate clipped & sheared by jagged pixel cracks */}
          <div
            data-testid="rift-active-plate"
            className="relative w-full h-full will-change-transform"
            style={{
              clipPath,
              transform: `scaleX(${scaleX.toFixed(4)}) skewX(${glitchSkew.toFixed(2)}deg)`,
            }}
          >
            <CoordinatorPlate
              head={displayedHead}
              index={displayedIndex}
              total={heads.length}
            />
          </div>

          {/* Real-time Pixel-Crack & Shard Canvas Overlay */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-testid="rift-pixel-canvas"
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
          />
        </div>

        {/* Bottom 5-Coordinator Telemetry Selector Bar */}
        <div
          role="tablist"
          aria-label="Jump to Head Co-ordinator"
          className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
        >
          {heads.map((head, idx) => {
            const isActive = idx === riftState.activeIndex;
            return (
              <button
                key={head.name}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => scrollToCoordinator(idx)}
                className={`text-left px-3.5 py-2.5 border transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#E10600] bg-[#140B12] text-white'
                    : 'border-white/10 bg-[#0A0E1B]/80 text-slate-400 hover:border-white/25 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between font-mono-tabular text-[10px] tracking-[0.18em]">
                  <span className={isActive ? 'text-[#FFD100]' : 'text-slate-500'}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate ml-2 uppercase">{head.role}</span>
                </div>
                <p className="font-display text-base sm:text-lg font-bold tracking-wide truncate mt-0.5">
                  {head.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
