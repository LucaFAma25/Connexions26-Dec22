/**
 * Pure, deterministic physics & state calculations for the Global Interaction Engine,
 * Racetrack Progress Indicator, and Chequered-Flag-to-Logo Finale Morph.
 */

export interface InteractionInput {
  targetCursorX: number;
  targetCursorY: number;
  viewportWidth: number;
  viewportHeight: number;
  scrollY: number;
  maxScrollY: number;
  lastActivityTimeMs: number;
  nowMs: number;
  dtSec: number;
}

export interface InteractionState {
  /** Smoothed cursor position in viewport pixels */
  cursorX: number;
  cursorY: number;
  /** Normalized cursor coordinates in [-1, 1] */
  cursorNX: number;
  cursorNY: number;
  /** Smoothed cursor velocity (px/sec) */
  cursorVX: number;
  cursorVY: number;
  /** Normalized cursor speed in [0, 1] */
  cursorSpeed: number;
  /** Cursor travel heading in radians */
  cursorAngle: number;
  /** True once pointer has moved at least once */
  hasPointer: boolean;

  /** Current scroll position & normalized page progress [0..1] */
  scrollY: number;
  scrollProgress: number;
  /** Signed smoothed scroll velocity in [-1, 1] (+ down, - up) */
  scrollVelocity: number;
  /** Absolute scroll speed in [0, 1] */
  scrollSpeed: number;
  /** Scroll direction: 1 down, -1 up, 0 stationary */
  scrollDirection: -1 | 0 | 1;

  /** Idle tracking */
  idleSeconds: number;
  isIdle: boolean;
  /** Smooth 0..1 breathing oscillator for subtle living idle states */
  idleBreath: number;
}

export interface CircuitSector {
  id: string;
  code: string;
  label: string;
  /** Normalized position along the closed circuit path [0..1) */
  trackT: number;
}

export const CIRCUIT_SECTORS: CircuitSector[] = [
  { id: 'hero', code: 'S1', label: 'GRID START', trackT: 0.04 },
  { id: 'hyperspace', code: 'S2', label: 'HYPERSPACE', trackT: 0.16 },
  { id: 'events', code: 'S3', label: 'EVENTS RING', trackT: 0.3 },
  { id: 'schedule', code: 'S4', label: 'SCHEDULE', trackT: 0.45 },
  { id: 'regulations', code: 'S5', label: 'REGULATIONS', trackT: 0.59 },
  { id: 'coordinators', code: 'S6', label: 'CO-ORDINATORS', trackT: 0.74 },
  { id: 'faculty', code: 'S7', label: 'LEADERSHIP', trackT: 0.87 },
  { id: 'finale', code: 'S8', label: 'FINISH', trackT: 0.96 },
];

export interface FinaleMorphState {
  /** 0 = solid assembled chequered flag, 1 = fully reconstructed CONNEXIONS '26 logo */
  morphFactor: number;
  /** Peak turbulence scatter factor during mid-fragmentation [0..1] */
  scatterIntensity: number;
  phase: 'flag' | 'fragmenting' | 'logo';
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialInteractionState(
  viewportWidth = 1440,
  viewportHeight = 900,
): InteractionState {
  return {
    cursorX: viewportWidth * 0.5,
    cursorY: viewportHeight * 0.5,
    cursorNX: 0,
    cursorNY: 0,
    cursorVX: 0,
    cursorVY: 0,
    cursorSpeed: 0,
    cursorAngle: 0,
    hasPointer: false,
    scrollY: 0,
    scrollProgress: 0,
    scrollVelocity: 0,
    scrollSpeed: 0,
    scrollDirection: 0,
    idleSeconds: 0,
    isIdle: false,
    idleBreath: 0.5,
  };
}

/**
 * Advances the unified interaction physics by `dtSec` with inertia-damped cursor
 * motion, signed bidirectional scroll velocity, and smooth idle breathing.
 */
export function stepInteractionPhysics(
  prev: InteractionState,
  input: InteractionInput,
  hasPointer: boolean,
): InteractionState {
  const dt = clamp(input.dtSec, 0.001, 0.06);
  const vw = Math.max(input.viewportWidth, 1);
  const vh = Math.max(input.viewportHeight, 1);

  // Fluid inertia-damped cursor kinematics
  const cursorDamp = 1 - Math.exp(-13.5 * dt);
  const nextX = prev.cursorX + (input.targetCursorX - prev.cursorX) * cursorDamp;
  const nextY = prev.cursorY + (input.targetCursorY - prev.cursorY) * cursorDamp;

  const rawVX = (nextX - prev.cursorX) / dt;
  const rawVY = (nextY - prev.cursorY) / dt;
  const velDamp = 1 - Math.exp(-10 * dt);
  const cursorVX = prev.cursorVX + (rawVX - prev.cursorVX) * velDamp;
  const cursorVY = prev.cursorVY + (rawVY - prev.cursorVY) * velDamp;

  const speedPx = Math.hypot(cursorVX, cursorVY);
  const cursorSpeed = clamp(speedPx / 1800, 0, 1);
  const cursorAngle = speedPx > 12 ? Math.atan2(cursorVY, cursorVX) : prev.cursorAngle;

  const cursorNX = clamp((nextX / vw) * 2 - 1, -1, 1);
  const cursorNY = clamp((nextY / vh) * 2 - 1, -1, 1);

  // Bidirectional scroll velocity physics (+ down, - up)
  const rawScrollVelPx = (input.scrollY - prev.scrollY) / dt;
  const normalizedTargetScrollVel = clamp(rawScrollVelPx / 2600, -1, 1);
  const scrollDamp = 1 - Math.exp(-11 * dt);
  const scrollVelocity =
    prev.scrollVelocity + (normalizedTargetScrollVel - prev.scrollVelocity) * scrollDamp;
  const cleanedScrollVel = Math.abs(scrollVelocity) < 0.002 ? 0 : scrollVelocity;
  const scrollSpeed = clamp(Math.abs(cleanedScrollVel), 0, 1);
  const scrollDirection: -1 | 0 | 1 =
    cleanedScrollVel > 0.01 ? 1 : cleanedScrollVel < -0.01 ? -1 : 0;

  const maxScroll = Math.max(input.maxScrollY, 1);
  const scrollProgress = clamp(input.scrollY / maxScroll, 0, 1);

  // Living idle state calculation
  const idleSeconds = Math.max(0, (input.nowMs - input.lastActivityTimeMs) / 1000);
  const isIdle = idleSeconds >= 2.2;
  const idleBreath = 0.5 + 0.5 * Math.sin(input.nowMs * 0.00115);

  return {
    cursorX: nextX,
    cursorY: nextY,
    cursorNX,
    cursorNY,
    cursorVX,
    cursorVY,
    cursorSpeed,
    cursorAngle,
    hasPointer,
    scrollY: input.scrollY,
    scrollProgress,
    scrollVelocity: cleanedScrollVel,
    scrollSpeed,
    scrollDirection,
    idleSeconds,
    isIdle,
    idleBreath,
  };
}

/**
 * Given section top offsets relative to viewport top, determines the active circuit sector.
 */
export function computeActiveSectorIndex(sectionTops: number[], thresholdPx = 220): number {
  if (sectionTops.length === 0) return 0;
  let active = 0;
  for (let i = 0; i < sectionTops.length; i++) {
    if (sectionTops[i] <= thresholdPx) {
      active = i;
    }
  }
  return active;
}

/**
 * Computes the Chequered Flag -> Particle Fragmentation -> CONNEXIONS '26 Logo morph state.
 * Input `progress` in [0, 1] represents arrival/depth through the Finale section.
 */
export function computeFinaleMorphState(progress: number): FinaleMorphState {
  const p = clamp(progress, 0, 1);
  if (p <= 0.34) {
    return {
      morphFactor: 0,
      scatterIntensity: 0,
      phase: 'flag',
    };
  }
  if (p >= 0.84) {
    return {
      morphFactor: 1,
      scatterIntensity: 0,
      phase: 'logo',
    };
  }
  const t = (p - 0.34) / 0.5;
  const eased = t * t * (3 - 2 * t);
  const scatterIntensity = Math.sin(eased * Math.PI);
  return {
    morphFactor: eased,
    scatterIntensity,
    phase: 'fragmenting',
  };
}
