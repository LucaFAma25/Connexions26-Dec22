/**
 * Pure, deterministic math for:
 *  1) Race Schedule bidirectional scroll-driven Particle Morph formations
 *  2) Head Co-ordinators Pixel-Crack Rift Transition choreography
 */

export interface MorphParticleSeed {
  id: number;
  /** Starting Grid formation (progress = 0) normalized [0..1] */
  x0: number;
  y0: number;
  /** Timetable Telemetry Matrix formation (progress = 0.5) normalized [0..1] */
  x1: number;
  y1: number;
  /** Apex Vortex / Dispersal formation (progress = 1.0) normalized [0..1] */
  x2: number;
  y2: number;
  /** Per-particle phase & curl amplitude for organic swirl during morph */
  phase: number;
  curl: number;
  size: number;
  colorIndex: 0 | 1 | 2 | 3; // 0: Ferrari Red, 1: Red Bull Yellow, 2: Cyan Telemetry, 3: Chrome White
}

export interface EvaluatedParticle {
  x: number;
  y: number;
  alpha: number;
  size: number;
}

export type RiftPhase = 'hold' | 'collapse' | 'open';

export interface RiftState {
  /** Index of coordinator currently visible or collapsing */
  fromIndex: number;
  /** Index of coordinator being revealed by the rift */
  toIndex: number;
  /** Active index for UI highlights/navigation */
  activeIndex: number;
  /** Normalized progress within the current transition segment [0..1] */
  segmentProgress: number;
  /** Phase of the pixel rift */
  phase: RiftPhase;
  /** 0 during hold, ramps 0->1 during collapse, 1->0 during open */
  riftIntensity: number;
  /** Collapse factor [0..1] for outgoing coordinator (0 = intact, 1 = collapsed into thin crack) */
  collapseAmount: number;
  /** Open factor [0..1] for incoming coordinator (0 = thin crack, 1 = fully torn open) */
  openAmount: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/** Deterministic PRNG (Mulberry32) so particle layouts are stable across renders & tests */
function createRng(seed: number): () => number {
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
 * Generates deterministic seeds for the 3 morph stages of the Race Schedule particle field:
 *  Stage 0 (top):    F1 Starting Grid columns & staggered start-box lanes
 *  Stage 1 (middle): Horizontal Timetable tracks & timing nodes flanking the 10 schedule rows
 *  Stage 2 (bottom): High-speed Circuit Apex Vortex sweeping into General Regulations
 */
export function generateScheduleMorphParticles(count: number): MorphParticleSeed[] {
  const rng = createRng(20261222);
  const particles: MorphParticleSeed[] = new Array(count);

  const gridCols = 8;
  const scheduleRows = 10;

  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(count - 1, 1);

    // Stage 0: Staggered F1 Starting Grid lanes
    const col = i % gridCols;
    const laneX = (col + 0.5) / gridCols;
    const rowInLane = Math.floor(i / gridCols) / Math.max(Math.ceil(count / gridCols), 1);
    const stagger = col % 2 === 0 ? 0.035 : -0.035;
    const x0 = clamp01(laneX + (rng() - 0.5) * 0.03);
    const y0 = clamp01(0.06 + rowInLane * 0.88 + stagger + (rng() - 0.5) * 0.02);

    // Stage 1: Horizontal Timetable Telemetry Matrix (10 horizontal rails + framing verticals)
    const row = i % scheduleRows;
    const isFrameParticle = i % 7 === 0;
    let x1: number;
    let y1: number;
    if (isFrameParticle) {
      // Crisp left/right outer telemetry margins framing the table
      const side = i % 14 === 0 ? 0.025 + rng() * 0.035 : 0.94 + rng() * 0.035;
      x1 = side;
      y1 = 0.06 + rng() * 0.88;
    } else {
      x1 = 0.04 + rng() * 0.92;
      y1 = clamp01(0.11 + (row / (scheduleRows - 1)) * 0.81 + (rng() - 0.5) * 0.012);
    }

    // Stage 2: Angled F1 Apex Vortex sweeping outward toward the Sporting Code
    const angle = frac * Math.PI * 10 + (rng() - 0.5) * 0.35;
    const radius = 0.12 + Math.pow(rng(), 0.72) * 0.42;
    const x2 = clamp01(0.5 + Math.cos(angle) * radius * 1.15);
    const y2 = clamp01(0.5 + Math.sin(angle) * radius * 0.88);

    // Color palette weighted to Ferrari Red, Red Bull Yellow, Cyan Telemetry & Chrome White
    const rCol = rng();
    const colorIndex: 0 | 1 | 2 | 3 =
      rCol < 0.34 ? 0 : rCol < 0.62 ? 1 : rCol < 0.8 ? 2 : 3;

    particles[i] = {
      id: i,
      x0,
      y0,
      x1,
      y1,
      x2,
      y2,
      phase: rng() * Math.PI * 2,
      curl: (rng() - 0.5) * 0.11,
      size: 1.4 + rng() * 2.1,
      colorIndex,
    };
  }

  return particles;
}

/**
 * Evaluates a particle's normalized position at scroll progress `progress` in [0, 1].
 * Fully reversible when scrolling up or down.
 */
export function evaluateMorphParticle(
  seed: MorphParticleSeed,
  progress: number,
  timeSec: number,
): EvaluatedParticle {
  const p = clamp01(progress);

  let bx: number;
  let by: number;
  let arc: number;

  if (p <= 0.5) {
    const t = smoothstep(p * 2);
    arc = Math.sin(t * Math.PI);
    bx = seed.x0 + (seed.x1 - seed.x0) * t;
    by = seed.y0 + (seed.y1 - seed.y0) * t;
  } else {
    const t = smoothstep((p - 0.5) * 2);
    arc = Math.sin(t * Math.PI);
    bx = seed.x1 + (seed.x2 - seed.x1) * t;
    by = seed.y1 + (seed.y2 - seed.y1) * t;
  }

  // Organic rotational curl peak during mid-morph transitions + subtle alive drift
  const curlOffsetX = Math.cos(seed.phase + p * Math.PI * 2) * seed.curl * arc;
  const curlOffsetY = Math.sin(seed.phase + p * Math.PI * 2) * seed.curl * arc;
  const microDriftX = Math.sin(timeSec * 0.9 + seed.phase) * 0.0025;
  const microDriftY = Math.cos(timeSec * 0.75 + seed.phase) * 0.0025;

  const x = clamp01(bx + curlOffsetX + microDriftX);
  const y = clamp01(by + curlOffsetY + microDriftY);
  const alpha = 0.42 + arc * 0.48;
  const size = seed.size * (1 + arc * 0.45);

  return { x, y, alpha, size };
}

/**
 * Computes the exact Pixel-Crack Rift Transition state for `count` Head Co-ordinators
 * given a normalized scroll progress `scrollProgress` in [0, 1].
 *
 * Each transition between coordinator i and i+1 follows:
 *  - [0.00 .. 0.22]: Crisp hold on coordinator i
 *  - [0.22 .. 0.50]: Collapse coordinator i into thin glowing pixel cracks
 *  - [0.50 .. 0.78]: Tear open pixel cracks to reveal coordinator i+1
 *  - [0.78 .. 1.00]: Crisp hold on coordinator i+1
 */
export function computeRiftState(scrollProgress: number, count: number): RiftState {
  if (count <= 1) {
    return {
      fromIndex: 0,
      toIndex: 0,
      activeIndex: 0,
      segmentProgress: 0,
      phase: 'hold',
      riftIntensity: 0,
      collapseAmount: 0,
      openAmount: 1,
    };
  }

  const clamped = clamp01(scrollProgress);
  const maxSegment = count - 1;
  const rawSegment = clamped * maxSegment;

  if (rawSegment >= maxSegment) {
    return {
      fromIndex: maxSegment,
      toIndex: maxSegment,
      activeIndex: maxSegment,
      segmentProgress: 1,
      phase: 'hold',
      riftIntensity: 0,
      collapseAmount: 0,
      openAmount: 1,
    };
  }

  const fromIndex = Math.floor(rawSegment);
  const toIndex = Math.min(fromIndex + 1, maxSegment);
  const localT = rawSegment - fromIndex;

  const HOLD_START = 0.22;
  const MID_TEAR = 0.5;
  const HOLD_END = 0.78;

  if (localT < HOLD_START) {
    return {
      fromIndex,
      toIndex,
      activeIndex: fromIndex,
      segmentProgress: localT,
      phase: 'hold',
      riftIntensity: 0,
      collapseAmount: 0,
      openAmount: 0,
    };
  }

  if (localT < MID_TEAR) {
    const collapseAmount = smoothstep((localT - HOLD_START) / (MID_TEAR - HOLD_START));
    return {
      fromIndex,
      toIndex,
      activeIndex: fromIndex,
      segmentProgress: localT,
      phase: 'collapse',
      riftIntensity: collapseAmount,
      collapseAmount,
      openAmount: 0,
    };
  }

  if (localT < HOLD_END) {
    const openAmount = smoothstep((localT - MID_TEAR) / (HOLD_END - MID_TEAR));
    return {
      fromIndex,
      toIndex,
      activeIndex: toIndex,
      segmentProgress: localT,
      phase: 'open',
      riftIntensity: 1 - openAmount,
      collapseAmount: 1,
      openAmount,
    };
  }

  return {
    fromIndex: toIndex,
    toIndex,
    activeIndex: toIndex,
    segmentProgress: localT,
    phase: 'hold',
    riftIntensity: 0,
    collapseAmount: 0,
    openAmount: 1,
  };
}

/**
 * Generates a jagged, pixel-stepped CSS `polygon(...)` clip-path representing
 * either the collapsing card pinching inward into a thin central pixel crack,
 * or the incoming card tearing outward from a thin central pixel crack.
 */
export function buildPixelRiftClipPath(
  openWidthRatio: number,
  seedOffset: number,
  steps = 18,
): string {
  const half = clamp01(openWidthRatio) * 50;
  if (half >= 49.8) return 'none';

  const leftEdge: string[] = [];
  const rightEdge: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const yPct = (i / steps) * 100;
    // Stepped jagged pixel teeth along the fracture seam
    const toothA = Math.sin(i * 3.7 + seedOffset * 1.9) * 3.2;
    const toothB = Math.cos(i * 5.3 + seedOffset * 2.7) * 2.4;
    const jag = (1 - openWidthRatio) * (toothA + toothB);

    const lx = Math.max(0, Math.min(50, 50 - half + jag));
    const rx = Math.max(50, Math.min(100, 50 + half + jag * 0.85));

    leftEdge.push(`${lx.toFixed(2)}% ${yPct.toFixed(2)}%`);
    rightEdge.unshift(`${rx.toFixed(2)}% ${yPct.toFixed(2)}%`);
  }

  return `polygon(${[...leftEdge, ...rightEdge].join(', ')})`;
}
