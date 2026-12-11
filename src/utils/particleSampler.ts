/**
 * Pure pixel sampling & adaptive particle budget utilities for the
 * CONNEXIONS '26 WebGL Particle Disintegration Hero.
 */

export interface ParticleBuffers {
  count: number;
  positions: Float32Array;
  origins: Float32Array;
  colors: Float32Array;
  seeds: Float32Array;
}

export interface AdaptiveBudgetOptions {
  viewportWidth: number;
  hardwareConcurrency: number;
  devicePixelRatio: number;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
}

/**
 * Selects an adaptive GPU particle budget:
 * - High-tier desktop GPU: 115,000–135,000 particles (honoring 100k–150k spec)
 * - Mid-tier laptop / tablet: 65,000–90,000 particles
 * - Mobile viewport: 32,000–45,000 particles
 * - Software WebGL (SwiftShader / llvmpipe): 14,000 particles for crisp logo fidelity without CPU stalls
 */
export function computeAdaptiveParticleBudget(
  opts: AdaptiveBudgetOptions,
): number {
  if (opts.prefersReducedMotion) return 0;
  if (opts.isSoftwareGl) return 14000;
  if (opts.viewportWidth < 640) return 36000;
  if (opts.viewportWidth < 1024) return 68000;
  if (opts.hardwareConcurrency >= 8) return 128000;
  if (opts.hardwareConcurrency >= 4) return 108000;
  return 72000;
}

/** Deterministic PRNG (Mulberry32) so particle scatter seeds are reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Samples opaque pixels from an RGBA pixel buffer (e.g. from connexions26-logo.png
 * drawn onto an offscreen canvas), preserving exact RGB colors and mapping coordinates
 * cleanly to world space so the logo occupies `targetWorldWidth`.
 */
export function sampleOpaquePixelsToParticles(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  targetParticleCount: number,
  targetWorldWidth: number,
  alphaThreshold = 36,
): ParticleBuffers {
  if (width <= 0 || height <= 0 || targetParticleCount <= 0) {
    return {
      count: 0,
      positions: new Float32Array(0),
      origins: new Float32Array(0),
      colors: new Float32Array(0),
      seeds: new Float32Array(0),
    };
  }

  // First pass: collect opaque pixel indices and tight bounding box
  const opaqueIndices: number[] = [];
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = rgba[idx + 3];
      if (a >= alphaThreshold) {
        opaqueIndices.push(y * width + x);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const opaqueTotal = opaqueIndices.length;
  if (opaqueTotal === 0) {
    return {
      count: 0,
      positions: new Float32Array(0),
      origins: new Float32Array(0),
      colors: new Float32Array(0),
      seeds: new Float32Array(0),
    };
  }

  const bboxW = Math.max(1, maxX - minX + 1);
  const bboxH = Math.max(1, maxY - minY + 1);
  const centerX = minX + bboxW * 0.5;
  const centerY = minY + bboxH * 0.5;
  const scale = targetWorldWidth / bboxW;

  const count = Math.min(targetParticleCount, Math.max(opaqueTotal, targetParticleCount));
  const positions = new Float32Array(count * 3);
  const origins = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  const rand = mulberry32(20261222);

  for (let i = 0; i < count; i++) {
    // Stratified sampling across all opaque pixels; if target > opaqueTotal, sub-pixel jitter fills smoothly
    const pick =
      count <= opaqueTotal
        ? opaqueIndices[Math.floor((i * opaqueTotal) / count)]
        : opaqueIndices[i % opaqueTotal];

    const px = pick % width;
    const py = Math.floor(pick / width);
    const rgbaIdx = pick * 4;

    const jitterX = (rand() - 0.5) * 0.85;
    const jitterY = (rand() - 0.5) * 0.85;

    const wx = (px + jitterX - centerX) * scale;
    const wy = -(py + jitterY - centerY) * scale;
    const wz = (rand() - 0.5) * 0.14;

    const o3 = i * 3;
    positions[o3] = wx;
    positions[o3 + 1] = wy;
    positions[o3 + 2] = wz;

    origins[o3] = wx;
    origins[o3 + 1] = wy;
    origins[o3 + 2] = wz;

    // Exact RGB preserved in normalized 0..1 space
    colors[o3] = rgba[rgbaIdx] / 255;
    colors[o3 + 1] = rgba[rgbaIdx + 1] / 255;
    colors[o3 + 2] = rgba[rgbaIdx + 2] / 255;

    // Per-particle deterministic turbulence/dispersion seeds
    seeds[o3] = rand() * Math.PI * 2;
    seeds[o3 + 1] = 0.5 + rand() * 1.1;
    seeds[o3 + 2] = (rand() - 0.5) * 2.0;
  }

  return { count, positions, origins, colors, seeds };
}
