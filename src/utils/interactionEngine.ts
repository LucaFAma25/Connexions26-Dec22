import {
  createInitialInteractionState,
  stepInteractionPhysics,
  type InteractionState,
} from './interactionPhysics';

export type InteractionListener = (state: InteractionState, dtSec: number) => void;

/**
 * Unified Global Interaction Engine (Singleton)
 *
 * Tracks cursor position, cursor velocity, scroll position, signed scroll velocity,
 * scroll direction, and living idle state in a SINGLE shared animation tick.
 *
 * Automatically reduces frame rate when idle (and rests cleanly when hidden or
 * prefers-reduced-motion is enabled) so heavy pages remain silky smooth on
 * smartphones and headless browsers alike.
 */
class GlobalInteractionEngine {
  private state: InteractionState = createInitialInteractionState();
  private listeners = new Set<InteractionListener>();
  private started = false;
  private rafId = 0;
  private idleTimerId = 0;
  private lastTickMs = 0;
  private lastActivityMs = 0;

  private targetCursorX = 720;
  private targetCursorY = 450;
  private hasPointer = false;
  private prefersReduced = false;

  private handlePointerMove = (e: PointerEvent) => {
    this.targetCursorX = e.clientX;
    this.targetCursorY = e.clientY;
    this.hasPointer = true;
    this.lastActivityMs = performance.now();
    this.ensureRunning();
  };

  private handleScroll = () => {
    this.lastActivityMs = performance.now();
    this.ensureRunning();
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.stopTimers();
    } else {
      this.lastTickMs = performance.now();
      this.ensureRunning();
    }
  };

  private handleResize = () => {
    this.lastActivityMs = performance.now();
    this.ensureRunning();
  };

  public start(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    this.prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.targetCursorX = window.innerWidth * 0.5;
    this.targetCursorY = window.innerHeight * 0.5;
    this.state = createInitialInteractionState(window.innerWidth, window.innerHeight);
    this.lastTickMs = performance.now();
    this.lastActivityMs = this.lastTickMs;

    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('scroll', this.handleScroll, { passive: true });
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.ensureRunning();
  }

  public stop(): void {
    if (!this.started || typeof window === 'undefined') return;
    this.started = false;
    this.stopTimers();
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('scroll', this.handleScroll);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  public getState(): InteractionState {
    return this.state;
  }

  public subscribe(listener: InteractionListener): () => void {
    this.start();
    this.listeners.add(listener);
    listener(this.state, 0.016);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private stopTimers(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.idleTimerId) {
      window.clearTimeout(this.idleTimerId);
      this.idleTimerId = 0;
    }
  }

  private ensureRunning(): void {
    if (!this.started || document.hidden) return;
    if (this.rafId) return;
    if (this.idleTimerId) {
      window.clearTimeout(this.idleTimerId);
      this.idleTimerId = 0;
    }
    this.lastTickMs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private syncRootCssVars(s: InteractionState): void {
    const style = document.documentElement.style;
    style.setProperty('--cursor-nx', s.cursorNX.toFixed(3));
    style.setProperty('--cursor-ny', s.cursorNY.toFixed(3));
    style.setProperty('--cursor-speed', s.cursorSpeed.toFixed(3));
    style.setProperty('--scroll-vel', s.scrollVelocity.toFixed(3));
    style.setProperty('--scroll-speed', s.scrollSpeed.toFixed(3));
    style.setProperty('--idle-breath', s.idleBreath.toFixed(3));
  }

  private tick = (nowMs: number) => {
    this.rafId = 0;
    if (!this.started || document.hidden) return;

    const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTickMs) / 1000));
    this.lastTickMs = nowMs;

    const docEl = document.documentElement;
    const maxScrollY = Math.max(1, docEl.scrollHeight - window.innerHeight);

    this.state = stepInteractionPhysics(
      this.state,
      {
        targetCursorX: this.targetCursorX,
        targetCursorY: this.targetCursorY,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        scrollY: window.scrollY,
        maxScrollY,
        lastActivityTimeMs: this.lastActivityMs,
        nowMs,
        dtSec,
      },
      this.hasPointer,
    );

    this.syncRootCssVars(this.state);

    for (const listener of this.listeners) {
      listener(this.state, dtSec);
    }

    if (this.prefersReduced) {
      return;
    }

    // Active motion runs at full 60Hz; settled idle breathes gently at ~12Hz to keep CPU & headless captures snappy
    const settled =
      this.state.cursorSpeed < 0.004 &&
      this.state.scrollSpeed < 0.004 &&
      this.state.idleSeconds > 0.65;

    if (settled) {
      this.idleTimerId = window.setTimeout(() => {
        this.idleTimerId = 0;
        if (this.started && !document.hidden) {
          this.rafId = requestAnimationFrame(this.tick);
        }
      }, 85);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };
}

export const interactionEngine = new GlobalInteractionEngine();
