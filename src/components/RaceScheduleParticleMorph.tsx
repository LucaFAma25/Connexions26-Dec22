import { useEffect, useRef } from 'react';
import {
  evaluateMorphParticle,
  generateScheduleMorphParticles,
} from '../utils/scrollEffectsMath';
import { interactionEngine } from '../utils/interactionEngine';

interface RaceScheduleParticleMorphProps {
  /** Ref to the Race Schedule <section> whose scroll progress drives the morph */
  sectionRef: React.RefObject<HTMLElement | null>;
  /** Optional callback to sync active scroll progress (0..1) and scroll velocity (-1..1) */
  onProgressChange?: (progress: number, velocity: number) => void;
}

const COLORS = [
  '225, 6, 0',     // Ferrari Red
  '255, 209, 0',   // Red Bull Yellow
  '56, 189, 248',  // Telemetry Cyan
  '226, 232, 240', // Metallic Chrome
] as const;

export function RaceScheduleParticleMorph({
  sectionRef,
  onProgressChange,
}: RaceScheduleParticleMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbackRef = useRef(onProgressChange);
  callbackRef.current = onProgressChange;

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const particleCount = prefersReduced ? 220 : isMobile ? 420 : 960;
    const seeds = generateScheduleMorphParticles(particleCount);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let rafId = 0;

    let targetProgress = 0;
    let smoothProgress = 0;
    let prevProgress = 0;
    let smoothVelocity = 0;

    const computeScrollProgress = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const totalSpan = rect.height + vh;
      const traveled = vh - rect.top;
      return Math.max(0, Math.min(1, traveled / Math.max(totalSpan, 1)));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    targetProgress = computeScrollProgress();
    smoothProgress = targetProgress;
    prevProgress = targetProgress;

    const renderFrame = (timeMs: number) => {
      const timeSec = timeMs * 0.001;

      // Smoothly track bidirectional scroll progress
      targetProgress = computeScrollProgress();
      smoothProgress += (targetProgress - smoothProgress) * (prefersReduced ? 1 : 0.14);

      const rawVel = (smoothProgress - prevProgress) * 60;
      smoothVelocity += (rawVel - smoothVelocity) * 0.18;
      prevProgress = smoothProgress;

      callbackRef.current?.(smoothProgress, smoothVelocity);

      ctx.clearRect(0, 0, width, height);

      // Subtle dynamic scanline glow band following scroll progress
      const scanY = (0.08 + smoothProgress * 0.84) * height;
      const bandGrad = ctx.createLinearGradient(0, scanY - 70, 0, scanY + 70);
      bandGrad.addColorStop(0, 'rgba(225, 6, 0, 0)');
      bandGrad.addColorStop(0.5, 'rgba(225, 6, 0, 0.085)');
      bandGrad.addColorStop(1, 'rgba(255, 209, 0, 0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, scanY - 70, width, 140);

      // Compute directional velocity stretch (scrolling down -> trails up; scrolling up -> trails down)
      const trailY = Math.max(-34, Math.min(34, -smoothVelocity * 28));
      const speedMag = Math.min(1, Math.abs(smoothVelocity) * 1.4);

      // Read aerodynamic cursor field relative to schedule canvas
      const gState = interactionEngine.getState();
      const canvasRect = canvas.getBoundingClientRect();
      const localCursorX = gState.cursorX - canvasRect.left;
      const localCursorY = gState.cursorY - canvasRect.top;
      const cursorInside =
        gState.hasPointer &&
        localCursorX > -120 &&
        localCursorX < width + 120 &&
        localCursorY > -120 &&
        localCursorY < height + 120;

      // Draw morphing telemetry particles + connecting velocity trails
      for (let i = 0; i < seeds.length; i++) {
        const seed = seeds[i];
        const pt = evaluateMorphParticle(seed, smoothProgress, timeSec);
        let px = pt.x * width;
        let py = pt.y * height;

        // Subtle aerodynamic cursor deflection on nearby schedule particles
        if (cursorInside) {
          const cdx = px - localCursorX;
          const cdy = py - localCursorY;
          const distSq = cdx * cdx + cdy * cdy;
          const radius = 125 + gState.cursorSpeed * 65;
          if (distSq < radius * radius && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const push = (1 - dist / radius) * (22 + gState.cursorSpeed * 38);
            px += (cdx / dist) * push;
            py += (cdy / dist) * push;
          }
        }

        // Proximity boost near the active scroll scanline
        const distToScan = Math.abs(py - scanY);
        const scanBoost = Math.max(0, 1 - distToScan / 130);
        const alpha = Math.min(0.95, pt.alpha * 0.72 + scanBoost * 0.35 + speedMag * 0.22);
        const rgb = COLORS[seed.colorIndex];

        if (Math.abs(trailY) > 1.8) {
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, pt.size * 0.65);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + trailY * (0.55 + (i % 5) * 0.14));
          ctx.stroke();
        }

        // Crisp square telemetry pixel particles (F1 HUD aesthetic)
        const s = pt.size + scanBoost * 1.3;
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.fillRect(px - s * 0.5, py - s * 0.5, s, s);
      }

      // Draw subtle morphing telemetry constellation links between nearby focal particles
      if (!prefersReduced) {
        const step = isMobile ? 28 : 22;
        ctx.lineWidth = 0.75;
        for (let i = 0; i < seeds.length - step; i += step) {
          const a = evaluateMorphParticle(seeds[i], smoothProgress, timeSec);
          const b = evaluateMorphParticle(seeds[i + 1], smoothProgress, timeSec);
          const ax = a.x * width;
          const ay = a.y * height;
          const bx = b.x * width;
          const by = b.y * height;
          const dx = ax - bx;
          const dy = ay - by;
          const distSq = dx * dx + dy * dy;
          if (distSq < 15000) {
            const lineAlpha = (1 - distSq / 15000) * (0.18 + speedMag * 0.25);
            ctx.strokeStyle =
              i % 2 === 0
                ? `rgba(225, 6, 0, ${lineAlpha.toFixed(3)})`
                : `rgba(255, 209, 0, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }
    };

    let rafActive = false;

    const tick = (t: number) => {
      if (!isVisible) {
        rafActive = false;
        return;
      }
      renderFrame(t);

      const settled =
        prefersReduced ||
        (Math.abs(targetProgress - smoothProgress) < 0.0004 &&
          Math.abs(smoothVelocity) < 0.004);

      if (settled) {
        smoothProgress = targetProgress;
        smoothVelocity = 0;
        renderFrame(t);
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

    const onScroll = () => {
      wakeLoop();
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
      { rootMargin: '220px 0px' },
    );

    observer.observe(section);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    wakeLoop();

    return () => {
      cancelAnimationFrame(rafId);
      rafActive = false;
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, [sectionRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="schedule-particle-morph-canvas"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    />
  );
}
