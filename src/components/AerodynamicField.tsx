import { useEffect, useRef } from 'react';
import { interactionEngine } from '../utils/interactionEngine';

interface TrailNode {
  x: number;
  y: number;
  speed: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  side: -1 | 1;
  color: string;
  phase: number;
}

/**
 * Unified Aerodynamic Cursor Field + Scroll-Velocity Streaks + Living Idle Atmosphere.
 *
 * - Preserves native browser cursor for all functional interactions (`pointer-events-none`).
 * - Subscribes to the shared `interactionEngine` (no extra independent RAF loop).
 * - Keeps center reading zone clear and unobstructed while breathing subtly along edges
 *   and responding fluidly to cursor slipstream & bidirectional scroll velocity.
 */
export function AerodynamicField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isTouchOnly = window.matchMedia('(pointer: coarse)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Aerodynamic cursor slipstream trail ring buffer
    const TRAIL_LEN = 18;
    const trail: TrailNode[] = [];

    // Living atmospheric motes concentrated gently near outer viewport margins (never over body text)
    const moteCount = width < 768 ? 16 : 30;
    const motes: AmbientMote[] = Array.from({ length: moteCount }, (_, i) => {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const edgeOffset = 0.02 + ((i * 19) % 100) * 0.0014;
      return {
        x: side === -1 ? width * edgeOffset : width * (1 - edgeOffset),
        y: ((i * 43) % 100) * 0.01 * height,
        vx: (side === -1 ? 1 : -1) * (4 + (i % 4) * 2),
        vy: -8 - (i % 5) * 4,
        size: 1.2 + (i % 3) * 0.65,
        side,
        color: i % 5 === 0 ? '225, 6, 0' : i % 7 === 0 ? '255, 209, 0' : '148, 163, 184',
        phase: i * 0.77,
      };
    });

    const unsubscribe = interactionEngine.subscribe((state, dt) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Living Idle Atmospheric Light Field (subtle corner breathing glow)
      const breath = 0.035 + state.idleBreath * 0.03;
      const redGrad = ctx.createRadialGradient(
        width * (0.08 + state.cursorNX * 0.03),
        height * (0.14 + state.cursorNY * 0.03),
        10,
        width * 0.08,
        height * 0.14,
        width * 0.34,
      );
      redGrad.addColorStop(0, `rgba(225, 6, 0, ${breath.toFixed(3)})`);
      redGrad.addColorStop(1, 'rgba(225, 6, 0, 0)');
      ctx.fillStyle = redGrad;
      ctx.fillRect(0, 0, width, height);

      const navyGrad = ctx.createRadialGradient(
        width * (0.92 - state.cursorNX * 0.03),
        height * (0.84 - state.cursorNY * 0.03),
        10,
        width * 0.92,
        height * 0.84,
        width * 0.38,
      );
      navyGrad.addColorStop(0, `rgba(29, 78, 216, ${(breath * 1.25).toFixed(3)})`);
      navyGrad.addColorStop(1, 'rgba(29, 78, 216, 0)');
      ctx.fillStyle = navyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Slow Atmospheric Margin Particles + Bidirectional Scroll-Velocity Light Stretching
      const scrollStretch = state.scrollVelocity * 64;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y += (m.vy - state.scrollVelocity * 280) * dt;
        m.x += Math.sin(performance.now() * 0.0008 + m.phase) * 4 * dt;

        // Aerodynamic cursor deflection on nearby atmospheric motes
        if (!isTouchOnly && state.hasPointer) {
          const dx = m.x - state.cursorX;
          const dy = m.y - state.cursorY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 26000 && d2 > 1) {
            const dist = Math.sqrt(d2);
            const push = (1 - dist / 162) * (18 + state.cursorSpeed * 90) * dt;
            m.x += (dx / dist) * push;
            m.y += (dy / dist) * push;
          }
        }

        // Wrap vertically cleanly
        if (m.y < -20) m.y = height + 18;
        if (m.y > height + 20) m.y = -18;
        const minX = m.side === -1 ? 8 : width * 0.82;
        const maxX = m.side === -1 ? width * 0.18 : width - 8;
        if (m.x < minX) m.x = minX + 4;
        if (m.x > maxX) m.x = maxX - 4;

        const alpha = 0.22 + state.scrollSpeed * 0.42 + state.idleBreath * 0.1;
        if (Math.abs(scrollStretch) > 4) {
          ctx.strokeStyle = `rgba(${m.color}, ${(alpha * 0.8).toFixed(3)})`;
          ctx.lineWidth = m.size * 0.75;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x, m.y + scrollStretch * (0.45 + (i % 4) * 0.2));
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${m.color}, ${alpha.toFixed(3)})`;
          ctx.fillRect(m.x, m.y, m.size, m.size);
        }
      }

      // 3. Scroll-Velocity Edge Telemetry Rails (subtle Ferrari red / cobalt speed distortion at edges)
      if (state.scrollSpeed > 0.14) {
        const edgeAlpha = Math.min(0.42, (state.scrollSpeed - 0.14) * 0.55);
        const barH = Math.min(height * 0.45, 70 + state.scrollSpeed * 220);
        const yCenter =
          state.scrollDirection >= 0
            ? height * (0.35 + state.scrollProgress * 0.35)
            : height * (0.65 - state.scrollProgress * 0.35);

        const leftGrad = ctx.createLinearGradient(0, yCenter - barH * 0.5, 0, yCenter + barH * 0.5);
        leftGrad.addColorStop(0, 'rgba(225, 6, 0, 0)');
        leftGrad.addColorStop(0.5, `rgba(225, 6, 0, ${edgeAlpha.toFixed(3)})`);
        leftGrad.addColorStop(1, 'rgba(225, 6, 0, 0)');
        ctx.fillStyle = leftGrad;
        ctx.fillRect(0, yCenter - barH * 0.5, 2, barH);

        const rightGrad = ctx.createLinearGradient(0, yCenter - barH * 0.5, 0, yCenter + barH * 0.5);
        rightGrad.addColorStop(0, 'rgba(37, 99, 235, 0)');
        rightGrad.addColorStop(0.5, `rgba(255, 209, 0, ${(edgeAlpha * 0.85).toFixed(3)})`);
        rightGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = rightGrad;
        ctx.fillRect(width - 2, yCenter - barH * 0.5, 2, barH);
      }

      // 4. Aerodynamic Cursor Distortion Field & Twin Slipstream Ribbons (desktop pointer only)
      if (!isTouchOnly && state.hasPointer) {
        trail.unshift({
          x: state.cursorX,
          y: state.cursorY,
          speed: state.cursorSpeed,
        });
        if (trail.length > TRAIL_LEN) trail.pop();

        // Subtle aerodynamic halo around pointer (never obscures native cursor)
        const haloRadius = 38 + state.cursorSpeed * 58;
        const haloAlpha = 0.055 + state.cursorSpeed * 0.095;
        const halo = ctx.createRadialGradient(
          state.cursorX,
          state.cursorY,
          4,
          state.cursorX,
          state.cursorY,
          haloRadius,
        );
        halo.addColorStop(0, `rgba(255, 209, 0, ${(haloAlpha * 0.65).toFixed(3)})`);
        halo.addColorStop(0.45, `rgba(225, 6, 0, ${(haloAlpha * 0.55).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(29, 78, 216, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(state.cursorX, state.cursorY, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Twin curved aerodynamic airflow ribbons behind cursor velocity vector
        if (state.cursorSpeed > 0.03 && trail.length > 3) {
          const perpX = -Math.sin(state.cursorAngle);
          const perpY = Math.cos(state.cursorAngle);
          const wingOffset = 9 + state.cursorSpeed * 12;

          for (const wingSign of [-1, 1] as const) {
            ctx.beginPath();
            for (let i = 0; i < trail.length; i++) {
              const node = trail[i];
              const taper = 1 - i / trail.length;
              const px = node.x + perpX * wingOffset * wingSign * taper;
              const py = node.y + perpY * wingOffset * wingSign * taper;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            const ribbonAlpha = Math.min(0.42, state.cursorSpeed * 0.52);
            ctx.strokeStyle =
              wingSign === -1
                ? `rgba(225, 6, 0, ${ribbonAlpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${(ribbonAlpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }
    });

    window.addEventListener('resize', resize, { passive: true });
    return () => {
      unsubscribe();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="aerodynamic-field"
      className="pointer-events-none fixed inset-0 z-[45] w-full h-full"
    />
  );
}
