/**
 * Pure, deterministic choreography and robotic text-decoding math for the
 * Race Schedule Agentic Build sequence (AI cursor path, click pulses,
 * wireframe assembly, and character-by-character glyph decoding).
 */

export type AgenticPhase = 'idle' | 'boot' | 'frame' | 'building' | 'complete';

export interface AgenticBuildSnapshot {
  phase: AgenticPhase;
  /** Normalized overall progress [0..1] */
  overallProgress: number;
  /** Header robotic text decode progress [0..1] */
  headerProgress: number;
  /** Console perimeter & column blueprint draw progress [0..1] */
  frameProgress: number;
  /** Normalized cursor position inside the schedule console [0..1] */
  cursorNormX: number;
  cursorNormY: number;
  /** True while the autonomous robotic cursor should be visibly active */
  cursorVisible: boolean;
  /** Sharp click shockwave pulse [0..1] peaking at each robotic click */
  clickPulse: number;
  /** Currently targeted row index (-1 before rows start) */
  activeRowIndex: number;
  /** Currently targeted column index (0..3) */
  activeColIndex: number;
  /** Per-row build & decode progress [0..1] */
  rowProgress: number[];
  /** Live robotic execution command readout */
  commandLine: string;
  /** Number of fully locked-in schedule rows */
  lockedCount: number;
}

const GLYPHS = '01X#$%/_<>[]=+*ABCDEF09';

export const AGENTIC_BOOT_MS = 420;
export const AGENTIC_FRAME_MS = 560;
export const AGENTIC_ROW_STEP_MS = 340;
export const AGENTIC_SETTLE_MS = 380;

export function getAgenticTotalDurationMs(rowCount: number): number {
  return AGENTIC_BOOT_MS + AGENTIC_FRAME_MS + rowCount * AGENTIC_ROW_STEP_MS + AGENTIC_SETTLE_MS;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Deterministic robotic character decoder: transforms cryptographic/telemetry glyphs
 * into exact `target` text left-to-right with an active scrambled frontier.
 */
export function scrambleDecodeText(target: string, progress: number, seed = 0): string {
  const p = clamp01(progress);
  if (p >= 0.995) return target;
  if (p <= 0.01) {
    let blank = '';
    for (let i = 0; i < target.length; i++) {
      const ch = target[i];
      blank += ch === ' ' ? ' ' : '_';
    }
    return blank;
  }

  const len = target.length;
  const lockedChars = Math.floor(p * len);
  const frontierWidth = Math.max(2, Math.min(5, Math.ceil(len * 0.25)));
  const tick = Math.floor(p * 28);

  let out = '';
  for (let i = 0; i < len; i++) {
    const ch = target[i];
    if (ch === ' ' || ch === '–' || ch === ':') {
      out += ch;
      continue;
    }
    if (i < lockedChars) {
      out += ch;
    } else if (i < lockedChars + frontierWidth) {
      const idx = Math.abs((i * 17 + tick * 7 + seed * 13) % GLYPHS.length);
      out += GLYPHS[idx];
    } else {
      out += '·';
    }
  }
  return out;
}

/**
 * Evaluates the autonomous AI/robotic cursor, click shockwaves, wireframe draw,
 * and per-row build progress at `elapsedMs` since sequence start.
 */
export function computeAgenticTimeline(
  elapsedMs: number,
  rowCount: number,
  rowTitles?: string[],
): AgenticBuildSnapshot {
  const safeRows = Math.max(1, rowCount);
  const totalMs = getAgenticTotalDurationMs(safeRows);
  const tMs = Math.max(0, elapsedMs);
  const overallProgress = clamp01(tMs / totalMs);

  const rowProgress = new Array<number>(safeRows).fill(0);

  // Phase 1: Boot & Header Lock-on
  if (tMs < AGENTIC_BOOT_MS) {
    const p = clamp01(tMs / AGENTIC_BOOT_MS);
    const e = easeInOutCubic(p);
    // Click peaks right at p = 0.45 on the header command bar
    const clickDist = Math.abs(p - 0.45);
    const clickPulse = clickDist < 0.22 ? 1 - clickDist / 0.22 : 0;

    return {
      phase: 'boot',
      overallProgress,
      headerProgress: clamp01((p - 0.2) / 0.8),
      frameProgress: 0,
      cursorNormX: 0.08 + e * 0.18,
      cursorNormY: 0.03 + e * 0.035,
      cursorVisible: true,
      clickPulse,
      activeRowIndex: -1,
      activeColIndex: 0,
      rowProgress,
      commandLine: 'AGENT_INIT // SYNC_TIMETABLE_BUS :: CLICK(HEADER_LOCK)',
      lockedCount: 0,
    };
  }

  // Phase 2: Console Blueprint Wireframe & Column Headers Welding
  const frameElapsed = tMs - AGENTIC_BOOT_MS;
  if (frameElapsed < AGENTIC_FRAME_MS) {
    const p = clamp01(frameElapsed / AGENTIC_FRAME_MS);
    // Cursor sweeps across the 4 table column headers clicking each column lock
    const colFloat = p * 4;
    const activeColIndex = Math.min(3, Math.floor(colFloat));
    const colFrac = colFloat - activeColIndex;
    const colAnchorsX = [0.12, 0.36, 0.62, 0.84];
    const fromX = activeColIndex === 0 ? 0.26 : colAnchorsX[activeColIndex - 1];
    const toX = colAnchorsX[activeColIndex];
    const cursorNormX = fromX + (toX - fromX) * easeInOutCubic(Math.min(1, colFrac * 1.6));
    const clickPulse = colFrac > 0.35 && colFrac < 0.85 ? Math.sin(((colFrac - 0.35) / 0.5) * Math.PI) : 0;

    return {
      phase: 'frame',
      overallProgress,
      headerProgress: 1,
      frameProgress: easeInOutCubic(p),
      cursorNormX,
      cursorNormY: 0.115,
      cursorVisible: true,
      clickPulse,
      activeRowIndex: -1,
      activeColIndex,
      rowProgress,
      commandLine: `WELD_SCHEMA // MOUNT_COLUMN[0${activeColIndex + 1}/04] :: CLICK_ANCHOR`,
      lockedCount: 0,
    };
  }

  // Phase 3: Sequential Autonomous Row Click + Laser Scan + Text Decode
  const buildElapsed = frameElapsed - AGENTIC_FRAME_MS;
  const rowsTotalMs = safeRows * AGENTIC_ROW_STEP_MS;

  if (buildElapsed < rowsTotalMs) {
    const rawRowFloat = buildElapsed / AGENTIC_ROW_STEP_MS;
    const activeRowIndex = Math.min(safeRows - 1, Math.floor(rawRowFloat));
    const rowLocal = rawRowFloat - activeRowIndex;

    let lockedCount = 0;
    for (let i = 0; i < safeRows; i++) {
      // Slightly overlapping trailing decode gives crisp high-speed AI cadence
      const localStart = i * AGENTIC_ROW_STEP_MS;
      const localP = clamp01((buildElapsed - localStart) / (AGENTIC_ROW_STEP_MS * 1.18));
      rowProgress[i] = localP;
      if (localP >= 0.99) lockedCount++;
    }

    // Cursor zig-zags across columns row by row with sharp robotic precision
    const rowYStart = 0.185;
    const rowYEnd = 0.945;
    const rowStepY = (rowYEnd - rowYStart) / Math.max(1, safeRows - 1);
    const prevY = activeRowIndex === 0 ? 0.115 : rowYStart + (activeRowIndex - 1) * rowStepY;
    const targetY = rowYStart + activeRowIndex * rowStepY;

    // Two robotic hops inside each row: click Event Name -> sweep to Venue/Timing lock
    const colPatternX = activeRowIndex % 2 === 0 ? [0.33, 0.78] : [0.28, 0.84];
    const prevX = activeRowIndex === 0 ? 0.84 : activeRowIndex % 2 === 0 ? 0.84 : 0.78;

    let cursorNormX: number;
    let cursorNormY: number;
    let clickPulse = 0;
    let activeColIndex = 1;

    if (rowLocal < 0.42) {
      // Rapid slew to row's primary event cell + CLICK
      const moveP = easeInOutCubic(rowLocal / 0.28);
      cursorNormX = prevX + (colPatternX[0] - prevX) * moveP;
      cursorNormY = prevY + (targetY - prevY) * moveP;
      activeColIndex = 1;
      if (rowLocal >= 0.22) {
        clickPulse = Math.sin(((rowLocal - 0.22) / 0.2) * Math.PI);
      }
    } else {
      // Horizontal sweep to Venue/Timings cell + secondary lock CLICK
      const sweepP = easeInOutCubic((rowLocal - 0.42) / 0.36);
      cursorNormX = colPatternX[0] + (colPatternX[1] - colPatternX[0]) * sweepP;
      cursorNormY = targetY;
      activeColIndex = sweepP > 0.55 ? 3 : 2;
      if (rowLocal >= 0.72) {
        clickPulse = Math.sin(((rowLocal - 0.72) / 0.28) * Math.PI) * 0.85;
      }
    }

    const rowLabel = rowTitles?.[activeRowIndex] ?? `SLOT_${String(activeRowIndex + 1).padStart(2, '0')}`;
    const slotNum = String(activeRowIndex + 1).padStart(2, '0');
    const totalNum = String(safeRows).padStart(2, '0');

    return {
      phase: 'building',
      overallProgress,
      headerProgress: 1,
      frameProgress: 1,
      cursorNormX,
      cursorNormY,
      cursorVisible: true,
      clickPulse: clamp01(clickPulse),
      activeRowIndex,
      activeColIndex,
      rowProgress,
      commandLine: `CLICK_LOCK [${slotNum}/${totalNum}] :: DECODE "${rowLabel}"`,
      lockedCount,
    };
  }

  // Phase 4: Settle & Final Verification Complete
  const settleElapsed = buildElapsed - rowsTotalMs;
  for (let i = 0; i < safeRows; i++) {
    rowProgress[i] = 1;
  }

  if (settleElapsed < AGENTIC_SETTLE_MS) {
    const p = clamp01(settleElapsed / AGENTIC_SETTLE_MS);
    const clickPulse = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0;
    return {
      phase: 'building',
      overallProgress,
      headerProgress: 1,
      frameProgress: 1,
      cursorNormX: 0.84 + easeInOutCubic(p) * 0.08,
      cursorNormY: 0.945 - easeInOutCubic(p) * 0.88,
      cursorVisible: true,
      clickPulse,
      activeRowIndex: safeRows - 1,
      activeColIndex: 3,
      rowProgress,
      commandLine: 'VERIFY_CHECKSUM // 10/10 RACE SLOTS SYNCHRONIZED',
      lockedCount: safeRows,
    };
  }

  return {
    phase: 'complete',
    overallProgress: 1,
    headerProgress: 1,
    frameProgress: 1,
    cursorNormX: 0.92,
    cursorNormY: 0.06,
    cursorVisible: false,
    clickPulse: 0,
    activeRowIndex: -1,
    activeColIndex: -1,
    rowProgress,
    commandLine: 'GRID_READY // 10/10 SLOTS LOCKED · CLICK ANY ROW TO INSPECT',
    lockedCount: safeRows,
  };
}
