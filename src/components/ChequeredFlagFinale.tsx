import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { FEST_CONFIG } from '../config/festConfig';
import { CollegeLogo, LucaFamaLogo } from './BrandMarks';
import { MagneticButton } from './MagneticButton';
import { loadParticleLogoSource } from '../utils/proceduralArt';
import { sampleOpaquePixelsToParticles } from '../utils/particleSampler';
import { computeFinaleMorphState } from '../utils/interactionPhysics';

gsap.registerPlugin(ScrollTrigger);

const COLS = 10;
const ROWS = 4;

interface FinaleParticle {
  /** Starting normalized coordinate inside the 10x4 chequered flag matrix [0..1] */
  sx: number;
  sy: number;
  /** Starting chequered tile RGB */
  sr: number;
  sg: number;
  sb: number;
  /** Target normalized coordinate inside the CONNEXIONS '26 logo [0..1] */
  ex: number;
  ey: number;
  /** Exact sampled RGB color from connexions26-logo.png */
  er: number;
  eg: number;
  eb: number;
  /** Swirl burst parameters */
  swirlAngle: number;
  swirlRadius: number;
  delay: number;
  size: number;
}

function tileColorFor(row: number, col: number): [number, number, number] {
  if (row === 1 && col === 4) return [225, 6, 0]; // Ferrari Red accent
  if (row === 2 && col === 5) return [255, 209, 0]; // Red Bull Yellow accent
  return (row + col) % 2 === 0 ? [241, 245, 249] : [18, 28, 56];
}

interface ChequeredFlagFinaleProps {
  onBackToTop: () => void;
}

export function ChequeredFlagFinale({ onBackToTop }: ChequeredFlagFinaleProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flagGridRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [morphPhase, setMorphPhase] = useState<'flag' | 'fragmenting' | 'logo'>('flag');
  const [manualOverride, setManualOverride] = useState<'auto' | 'flag' | 'logo'>('auto');
  const manualOverrideRef = useRef<'auto' | 'flag' | 'logo'>('auto');
  const wakeMorphRef = useRef<() => void>(() => {});

  useEffect(() => {
    manualOverrideRef.current = manualOverride;
    wakeMorphRef.current();
  }, [manualOverride]);

  // 1. GSAP 3D Assembling Chequered Flag Matrix on scroll entry
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const tiles = root.querySelectorAll<HTMLElement>('[data-flag-tile]');
      const statement = root.querySelector<HTMLElement>('[data-closing-statement]');

      gsap.fromTo(
        tiles,
        { scale: 0.2, opacity: 0.05, rotateY: 85 },
        {
          scale: 1,
          opacity: 1,
          rotateY: 0,
          stagger: {
            amount: 0.6,
            from: 'start',
            grid: [ROWS, COLS],
          },
          ease: 'power2.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 94%',
            end: 'top 46%',
            scrub: 0.5,
          },
        },
      );

      if (statement) {
        gsap.fromTo(
          statement,
          { y: 32, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: statement,
              start: 'top 94%',
              end: 'top 58%',
              scrub: 0.45,
            },
          },
        );
      }
    }, root);

    return () => ctx.revert();
  }, []);

  // 2. Chequered Flag -> Particle Fragmentation -> CONNEXIONS '26 Logo Reconstruction
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let particles: FinaleParticle[] = [];
    let width = stage.clientWidth || 860;
    let height = stage.clientHeight || 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let running = false;
    let lastPhase: 'flag' | 'fragmenting' | 'logo' = 'flag';

    // Interactive cursor ripple on the reconstructed logo particles
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(280, Math.round(rect.width));
      height = Math.max(140, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const readScrollProgress = (): number => {
      if (manualOverrideRef.current === 'flag') return 0;
      if (manualOverrideRef.current === 'logo') return 1;

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Progress = 0 when footer top is at 58% vh (chequered flag freshly assembled)
      // Progress = 1 when footer bottom approaches viewport bottom (full logo reconstruction)
      const startTop = vh * 0.58;
      const endTop = vh - rect.height + 28;
      const span = Math.max(200, startTop - endTop);
      const raw = (startTop - rect.top) / span;
      return Math.max(0, Math.min(1, raw));
    };

    const drawFrame = (progress: number) => {
      const state = computeFinaleMorphState(progress);
      if (state.phase !== lastPhase) {
        lastPhase = state.phase;
        setMorphPhase(state.phase);
      }

      // Cross-fade solid DOM chequered flag tiles cleanly into particle stream
      if (flagGridRef.current) {
        const flagOpacity =
          state.morphFactor <= 0.02
            ? 1
            : Math.max(0, 1 - state.morphFactor * 2.1);
        flagGridRef.current.style.opacity = flagOpacity.toFixed(3);
      }

      ctx.clearRect(0, 0, width, height);
      if (particles.length === 0 || state.morphFactor <= 0.01) {
        return;
      }

      const m = state.morphFactor;
      const scatter = state.scatterIntensity;

      // Subtle dark radial vignette & crimson/navy bloom behind reconstructed logo
      const bloomAlpha = 0.28 * m;
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        12,
        width * 0.5,
        height * 0.5,
        width * 0.46,
      );
      bgGrad.addColorStop(0, `rgba(225, 6, 0, ${(bloomAlpha * 0.55).toFixed(3)})`);
      bgGrad.addColorStop(0.55, `rgba(17, 32, 74, ${(bloomAlpha * 0.65).toFixed(3)})`);
      bgGrad.addColorStop(1, 'rgba(5, 6, 10, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw morphing particles with deterministic vortex burst & exact logo RGB
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // Stagger particle liftoff slightly for an organic tearing wave across the flag
        const localT = Math.max(0, Math.min(1, (m - p.delay * 0.22) / (1 - p.delay * 0.22)));
        const eased = localT * localT * (3 - 2 * localT);

        // Interpolate from chequered flag tile position to exact CONNEXIONS '26 logo pixel
        const baseX = (p.sx + (p.ex - p.sx) * eased) * width;
        const baseY = (p.sy + (p.ey - p.sy) * eased) * height;

        // Controlled aerodynamic vortex dispersal during mid-fragmentation
        const localScatter = Math.sin(eased * Math.PI) * scatter;
        const swirl = p.swirlRadius * localScatter;
        let px = baseX + Math.cos(p.swirlAngle + eased * 2.6) * swirl * width * 0.14;
        let py = baseY + Math.sin(p.swirlAngle + eased * 2.6) * swirl * height * 0.24;

        // Subtle cursor aerodynamic repulsion on hover over the logo
        if (pointerActive) {
          const dx = px - pointerX;
          const dy = py - pointerY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 8500 && d2 > 1) {
            const dist = Math.sqrt(d2);
            const force = (1 - dist / 92) * 26;
            px += (dx / dist) * force;
            py += (dy / dist) * force;
          }
        }

        // Interpolate RGB from chequered tile color to exact logo RGB
        const r = Math.round(p.sr + (p.er - p.sr) * eased);
        const g = Math.round(p.sg + (p.eg - p.sg) * eased);
        const b = Math.round(p.sb + (p.eb - p.sb) * eased);

        const alpha = Math.min(1, 0.42 + eased * 0.58);
        const sz = p.size * (1 + localScatter * 0.55);

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
        ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
    };

    const tick = () => {
      if (disposed) {
        running = false;
        return;
      }
      targetProgress = readScrollProgress();

      if (prefersReduced) {
        currentProgress = targetProgress;
        drawFrame(currentProgress);
        running = false;
        return;
      }

      const diff = targetProgress - currentProgress;
      currentProgress += diff * 0.14;
      if (Math.abs(diff) < 0.0015) {
        currentProgress = targetProgress;
      }

      drawFrame(currentProgress);

      if (Math.abs(targetProgress - currentProgress) > 0.0015 || pointerActive) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (disposed) return;
      targetProgress = readScrollProgress();
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeMorphRef.current = wake;

    // Sample the exact uploaded CONNEXIONS '26 metallic logo PNG for true RGB reconstruction
    void loadParticleLogoSource(FEST_CONFIG.assets.heroParticleLogoPath).then(({ imageData }) => {
      if (disposed) return;

      const isNarrow = window.innerWidth < 768;
      const targetBudget = isNarrow ? 1300 : 2800;
      const sampled = sampleOpaquePixelsToParticles(
        imageData.data,
        imageData.width,
        imageData.height,
        targetBudget,
        1,
        36,
      );

      // Compute aspect-preserving normalized target bounding box centered in stage with clean padding
      const logoAspect = imageData.width / Math.max(imageData.height, 1);
      const stageAspect = width / Math.max(height, 1);
      let boxW = 0.8;
      let boxH = boxW * (stageAspect / logoAspect);
      if (boxH > 0.74) {
        boxH = 0.74;
        boxW = boxH * (logoAspect / stageAspect);
      }

      const built: FinaleParticle[] = [];
      for (let i = 0; i < sampled.count; i++) {
        // Assign particle to one of the 40 chequered flag tiles deterministically
        const tileIdx = i % (COLS * ROWS);
        const row = Math.floor(tileIdx / COLS);
        const col = tileIdx % COLS;
        const [sr, sg, sb] = tileColorFor(row, col);

        // Deterministic jitter inside tile so tiles dissolve evenly
        const h1 = Math.sin(i * 12.9898) * 43758.5453;
        const h2 = Math.sin(i * 78.233) * 24634.6345;
        const u = h1 - Math.floor(h1);
        const v = h2 - Math.floor(h2);

        const sx = (col + 0.1 + u * 0.8) / COLS;
        const sy = (row + 0.1 + v * 0.8) / ROWS;

        // sampled.positions are centered around 0 with worldWidth = 1 -> convert to [0..1]
        const normLogoX = sampled.positions[i * 3] + 0.5;
        const normLogoY = 0.5 - sampled.positions[i * 3 + 1] * logoAspect;

        const ex = 0.5 + (normLogoX - 0.5) * boxW;
        const ey = 0.5 + (normLogoY - 0.5) * boxH;

        const er = Math.round(sampled.colors[i * 3] * 255);
        const eg = Math.round(sampled.colors[i * 3 + 1] * 255);
        const eb = Math.round(sampled.colors[i * 3 + 2] * 255);

        built.push({
          sx,
          sy,
          sr,
          sg,
          sb,
          ex,
          ey,
          er,
          eg,
          eb,
          swirlAngle: (i % 360) * (Math.PI / 180),
          swirlRadius: 0.35 + u * 0.95,
          delay: (col / COLS) * 0.65 + (row / ROWS) * 0.35,
          size: isNarrow ? 2.1 : 2.35,
        });
      }

      particles = built;
      // Snap immediately on first paint if already scrolled to finale
      currentProgress = readScrollProgress();
      drawFrame(currentProgress);
      wake();
    });

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = stage.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      pointerActive = true;
      wake();
    };
    const handlePointerLeave = () => {
      pointerActive = false;
      pointerX = -9999;
      pointerY = -9999;
      wake();
    };
    const handleResize = () => {
      resize();
      wake();
    };

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    stage.addEventListener('pointermove', handlePointerMove, { passive: true });
    stage.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', handleResize);
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  const tiles = Array.from({ length: ROWS * COLS }, (_, idx) => {
    const r = Math.floor(idx / COLS);
    const c = idx % COLS;
    const isLight = (r + c) % 2 === 0;
    const isRedAccent = r === 1 && c === 4;
    const isYellowAccent = r === 2 && c === 5;
    return { idx, isLight, isRedAccent, isYellowAccent };
  });

  const handleToggleMorph = () => {
    setManualOverride((prev) => {
      if (prev === 'auto') return morphPhase === 'logo' ? 'flag' : 'logo';
      if (prev === 'logo') return 'flag';
      return 'auto';
    });
  };

  return (
    <footer
      id="finale"
      ref={sectionRef}
      data-testid="section-finale"
      data-finale-phase={morphPhase}
      className="relative bg-[#05060A] pt-20 sm:pt-24 pb-10 px-6 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        {/* Sector Tag + Interactive Morph Phase Readout */}
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3 mb-3">
          <p className="font-mono-tabular text-[11px] tracking-[0.24em] text-[#E10600]">
            SECTOR 07 ·{' '}
            {morphPhase === 'flag'
              ? 'CHEQUERED MATRIX'
              : morphPhase === 'fragmenting'
                ? 'PARTICLE DISPERSAL'
                : 'LOGO RECONSTRUCTION'}
          </p>
          <button
            type="button"
            onClick={handleToggleMorph}
            className="inline-flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.2em] text-slate-400 hover:text-[#FFD100] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 text-[#FFD100]" aria-hidden="true" />
            <span>
              {morphPhase === 'logo' ? 'REASSEMBLE CHEQUERED FLAG' : 'MORPH TO CONNEXIONS ’26 LOGO'}
            </span>
          </button>
        </div>

        {/* Animated Assembling Chequered Flag Matrix -> Particle Logo Morph Stage */}
        <div
          ref={stageRef}
          className="relative mx-auto max-w-3xl border border-white/15 p-2 sm:p-2.5 bg-[#080B14] shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
          style={{ perspective: '900px' }}
        >
          {/* Solid 40-Tile 3D Chequered Flag Matrix */}
          <div
            ref={flagGridRef}
            aria-hidden="true"
            className="grid grid-cols-10 gap-1 sm:gap-1.5 transition-opacity duration-150"
          >
            {tiles.map((t) => (
              <div
                key={t.idx}
                data-flag-tile="true"
                className={`aspect-square ${
                  t.isRedAccent
                    ? 'bg-[#E10600]'
                    : t.isYellowAccent
                      ? 'bg-[#FFD100]'
                      : t.isLight
                        ? 'bg-[#F1F5F9]'
                        : 'bg-[#0C1224]'
                }`}
              />
            ))}
          </div>

          {/* Layered Particle Canvas: Flag Fragments -> Exact CONNEXIONS '26 Logo RGB */}
          <canvas
            ref={canvasRef}
            aria-label="Chequered flag morphing into CONNEXIONS 26 particle logo"
            data-testid="finale-particle-canvas"
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
          />
        </div>

        {/* Institutional Lockup & Closing Statement */}
        <div
          data-closing-statement="true"
          className="mt-10 sm:mt-12 text-center flex flex-col items-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 mb-5">
            <CollegeLogo />
            <span className="h-6 w-[1px] bg-white/20" aria-hidden="true" />
            <LucaFamaLogo />
          </div>

          <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-[0.02em] text-white leading-[0.94] max-w-5xl [text-wrap:balance]">
            {FEST_CONFIG.closingStatement}
          </h2>

          <p className="mt-4 font-mono-tabular text-xs sm:text-sm tracking-[0.22em] text-[#FFD100]">
            {FEST_CONFIG.name} · {FEST_CONFIG.eventDate.toUpperCase()}
          </p>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
            {FEST_CONFIG.department} · {FEST_CONFIG.college}
          </p>
        </div>

        {/* Quiet Institutional Bottom Bar with Magnetic CTA (cleared left of RacetrackProgress HUD) */}
        <div className="mt-10 pt-5 sm:pr-52 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © 2026 {FEST_CONFIG.organizer}, {FEST_CONFIG.department}, {FEST_CONFIG.college}.
          </p>
          <MagneticButton
            onClick={onBackToTop}
            strength={0.22}
            className="px-4 py-2 border border-white/15 bg-[#0A0E1C]/90 font-mono-tabular text-[11px] tracking-[0.18em] text-slate-200 hover:text-[#FFD100] cursor-pointer"
          >
            <span>RETURN TO GRID START</span>
            <ArrowUp className="w-3.5 h-3.5 text-[#E10600]" />
          </MagneticButton>
        </div>
      </div>
    </footer>
  );
}
