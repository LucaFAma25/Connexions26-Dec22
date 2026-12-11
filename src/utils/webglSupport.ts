import type * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;
let cachedWebGlAvailable: boolean | null = null;

/**
 * Checks whether WebGL2 or WebGL is available in this browser context.
 */
export function isWebGLAvailable(): boolean {
  if (cachedWebGlAvailable !== null) return cachedWebGlAvailable;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) {
      cachedWebGlAvailable = false;
      return false;
    }
    const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    lose?.loseContext();
    cachedWebGlAvailable = true;
    return true;
  } catch {
    cachedWebGlAvailable = false;
    return false;
  }
}

/**
 * Detects CPU software WebGL (SwiftShader, llvmpipe, WARP) strictly from
 * the GPU renderer string so rendering cost adapts cleanly without altering layout or logic.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

/**
 * Software-WebGL frame pacing scheduler using WebGL2 fenceSync + 80ms cooldown.
 * Prevents CPU SwiftShader from starving the main thread and Playwright captures.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setHandle: (id: number) => void,
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setHandle(window.setTimeout(cb, 85));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      setHandle(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      setHandle(window.setTimeout(cb, 80));
    }
  };
  setHandle(window.setTimeout(poll, 5));
}
