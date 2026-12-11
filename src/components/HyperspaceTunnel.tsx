import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FEST_CONFIG } from '../config/festConfig';
import { createRulebookPlateCanvas } from '../utils/proceduralArt';
import {
  detectSoftwareWebGL,
  isWebGLAvailable,
  scheduleAfterDraw,
} from '../utils/webglSupport';
import { interactionEngine } from '../utils/interactionEngine';

const PLANE_VERT = /* glsl */ `
  uniform float uVelocity;
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Velocity-dependent longitudinal stretch & aero bend
    float stretch = 1.0 + min(abs(uVelocity) * 0.42, 0.55);
    pos.z *= stretch;
    pos.x += sin(uv.y * 3.14159) * uVelocity * 0.14;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLANE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uBorderColor;
  uniform float uVelocity;
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    // Subtle chromatic velocity edge shift when accelerating hard
    float shift = min(abs(uVelocity) * 0.006, 0.012);
    float r = texture2D(uMap, clamp(vUv + vec2(shift, 0.0), 0.0, 1.0)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, clamp(vUv - vec2(shift, 0.0), 0.0, 1.0)).b;
    vec3 tex = vec3(r, g, b);

    // Crisp hairline frame around each floating plane
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float border = 1.0 - step(0.018, min(edgeX, edgeY));
    vec3 col = mix(tex, uBorderColor, border * 0.72);

    // Distance fog fade into carbon-navy void with clean near-camera clearance
    float nearFade = smoothstep(3.8, 7.6, vDepth);
    float farFade = 1.0 - smoothstep(26.0, 44.0, vDepth);
    float alpha = nearFade * farFade * 0.96;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function HyperspaceTunnel() {
  const wrapperRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const telemetryPctRef = useRef<HTMLSpanElement>(null);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !isWebGLAvailable()) {
      setUseStaticFallback(true);
      return;
    }

    const mount = canvasMountRef.current;
    const wrapper = wrapperRef.current;
    if (!mount || !wrapper) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    let cancelled = false;
    let frameId = 0;
    let isVisible = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07080B');
    scene.fog = new THREE.FogExp2('#070B18', 0.032);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 100);
    camera.position.set(0, 0, 8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const textureLoader = new THREE.TextureLoader();
    const disposables: Array<{ dispose: () => void }> = [];
    const planeMaterials: THREE.ShaderMaterial[] = [];

    // Tunnel architecture: circular carbon/navy structural rings framing the flight corridor
    const ringGeo = new THREE.RingGeometry(5.6, 5.72, 48);
    disposables.push(ringGeo);
    const ringMatRed = new THREE.MeshBasicMaterial({
      color: '#E10600',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const ringMatBlue = new THREE.MeshBasicMaterial({
      color: '#1D4ED8',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    disposables.push(ringMatRed, ringMatBlue);

    const tunnelLength = 104;
    for (let r = 0; r < 18; r++) {
      const ring = new THREE.Mesh(ringGeo, r % 2 === 0 ? ringMatRed : ringMatBlue);
      ring.position.z = 2 - r * (tunnelLength / 18);
      scene.add(ring);
    }

    // Floating 3D textured planes (Ferrari liveries, Red Bull liveries, posters, rulebook plates)
    const assets = FEST_CONFIG.tunnelAssets;
    const planeMeshes: Array<{ mesh: THREE.Mesh; baseAngle: number; radius: number }> = [];

    assets.forEach((asset, idx) => {
      const isLandscape = asset.kind === 'livery';
      const geo = new THREE.PlaneGeometry(isLandscape ? 5.2 : 3.2, isLandscape ? 3.0 : 4.25, 8, 8);
      disposables.push(geo);

      let tex: THREE.Texture;
      if (asset.imageUrl) {
        tex = textureLoader.load(asset.imageUrl);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      } else {
        const plateCanvas = createRulebookPlateCanvas(
          asset.pageCode || `P.0${idx + 1}`,
          asset.label,
          asset.subtitle,
          asset.accent,
        );
        tex = new THREE.CanvasTexture(plateCanvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      }
      disposables.push(tex);

      const borderHex =
        asset.accent === 'ferrari'
          ? '#E10600'
          : asset.accent === 'bull'
            ? '#FFD100'
            : '#CBD5E1';

      const mat = new THREE.ShaderMaterial({
        vertexShader: PLANE_VERT,
        fragmentShader: PLANE_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: {
          uMap: { value: tex },
          uBorderColor: { value: new THREE.Color(borderHex) },
          uVelocity: { value: 0 },
        },
      });
      disposables.push(mat);
      planeMaterials.push(mat);

      const mesh = new THREE.Mesh(geo, mat);

      // Arrange helically around the flight corridor so the user physically flies between them
      const baseAngle = idx * 1.18 + (idx % 2 === 0 ? 0.35 : -0.35);
      const radius = 4.15 + (idx % 3) * 0.55;
      const zPos = -4 - (idx / assets.length) * (tunnelLength - 10);

      mesh.position.set(
        Math.cos(baseAngle) * radius,
        Math.sin(baseAngle) * radius * 0.64,
        zPos,
      );
      // Angle slightly inward toward the tunnel centerline so every plane reads crisply on approach
      mesh.lookAt(0, 0, zPos + 10);
      scene.add(mesh);
      planeMeshes.push({ mesh, baseAngle, radius });
    });

    // Instanced Ferrari crimson & Red Bull cobalt/yellow speed trails
    const streakCount = isSoftwareGl ? 72 : 220;
    const streakGeo = new THREE.BoxGeometry(0.035, 0.035, 2.6);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    disposables.push(streakGeo, streakMat);

    const streaks = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    streaks.frustumCulled = false;

    const streakData = Array.from({ length: streakCount }, (_, i) => {
      const angle = (i / streakCount) * Math.PI * 2 + (i % 7) * 0.43;
      const radius = 2.4 + ((i * 37) % 100) * 0.045;
      const z = 4 - ((i * 53) % 100) * 0.82;
      const speedMul = 0.8 + ((i * 19) % 10) * 0.12;
      return { angle, radius, z, speedMul };
    });

    const cFerrari = new THREE.Color('#E10600');
    const cCobalt = new THREE.Color('#2563EB');
    const cYellow = new THREE.Color('#FFD100');
    const dummy = new THREE.Object3D();

    streakData.forEach((s, i) => {
      const col = i % 7 === 0 ? cYellow : i % 2 === 0 ? cFerrari : cCobalt;
      streaks.setColorAt(i, col);
      dummy.position.set(Math.cos(s.angle) * s.radius, Math.sin(s.angle) * s.radius, s.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
    });
    if (streaks.instanceColor) streaks.instanceColor.needsUpdate = true;
    streaks.instanceMatrix.needsUpdate = true;
    scene.add(streaks);

    // Scroll progress tracking (natural scrolling, zero hijacking)
    let targetProgress = 0;
    let smoothProgress = 0;
    let smoothVelocity = 0;

    const updateScrollTarget = () => {
      const rect = wrapper.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height - window.innerHeight);
      targetProgress = Math.max(0, Math.min(1, -rect.top / maxScroll));
    };
    updateScrollTarget();
    window.addEventListener('scroll', updateScrollTarget, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(mount);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visibleNow = entries[0]?.isIntersecting ?? false;
        const wasHidden = !isVisible;
        isVisible = visibleNow;
        if (wasHidden && isVisible && !cancelled) {
          scheduleNext();
        }
      },
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    intersectionObserver.observe(wrapper);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseStaticFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let lastTime = performance.now();
    const tick = () => {
      if (cancelled || !isVisible) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const prevP = smoothProgress;
      smoothProgress = THREE.MathUtils.lerp(
        smoothProgress,
        targetProgress,
        1 - Math.exp(-7.5 * dt),
      );
      const rawVel = (smoothProgress - prevP) / dt;
      smoothVelocity = THREE.MathUtils.lerp(
        smoothVelocity,
        THREE.MathUtils.clamp(rawVel * 4.5, -2.5, 2.5),
        1 - Math.exp(-9 * dt),
      );

      // Ease acceleration in the middle of the tunnel and smoothly decelerate into the Event Carousel
      const gState = interactionEngine.getState();
      const travelZ = 8 - smoothProgress * (tunnelLength - 10);
      camera.position.z = travelZ;
      camera.position.x = Math.sin(smoothProgress * Math.PI * 2) * 0.42 + gState.cursorNX * 0.55;
      camera.position.y = Math.cos(smoothProgress * Math.PI * 1.5) * 0.28 - gState.cursorNY * 0.35;
      camera.rotation.z = smoothVelocity * 0.038 - gState.cursorNX * 0.025;
      camera.rotation.y = -gState.cursorNX * 0.045;
      camera.rotation.x = gState.cursorNY * 0.03;

      // Dynamic FOV widening with scroll speed, settling back to 62° at exit
      const targetFov = 62 + Math.min(Math.abs(smoothVelocity) * 11, 18);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      // Update GLSL plane velocity stretch uniform
      for (let i = 0; i < planeMaterials.length; i++) {
        planeMaterials[i].uniforms.uVelocity.value = smoothVelocity;
      }

      // Subtle counter-rotation of floating planes for spatial dynamism
      const t = now * 0.00035;
      for (let i = 0; i < planeMeshes.length; i++) {
        const p = planeMeshes[i];
        p.mesh.position.y = Math.sin(p.baseAngle + t * 0.35) * p.radius * 0.72;
      }

      // Update speed trail streak lengths based on scroll velocity
      const stretchZ = 1 + Math.min(Math.abs(smoothVelocity) * 2.8, 4.5);
      for (let i = 0; i < streakCount; i++) {
        const s = streakData[i];
        let z = s.z + ((now * 0.004 * s.speedMul) % tunnelLength);
        if (z > 8) z -= tunnelLength;
        dummy.position.set(Math.cos(s.angle) * s.radius, Math.sin(s.angle) * s.radius, z);
        dummy.scale.set(1, 1, stretchZ);
        dummy.updateMatrix();
        streaks.setMatrixAt(i, dummy.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;

      // Update lightweight DOM progress bar directly via refs (zero React re-renders at 60Hz)
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${smoothProgress.toFixed(4)})`;
      }
      if (telemetryPctRef.current) {
        telemetryPctRef.current.textContent = `${String(Math.round(smoothProgress * 100)).padStart(3, '0')}%`;
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    const scheduleNext = () => {
      if (cancelled || !isVisible) return;
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Draw initial frame so tunnel is ready immediately on arrival
    renderer.render(scene, camera);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('scroll', updateScrollTarget);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  if (useStaticFallback) {
    return (
      <section
        id="hyperspace"
        data-testid="hyperspace-tunnel"
        className="relative py-24 px-6 bg-[#07080B] border-y border-white/10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#FFD100]">
                AERO CORRIDOR · ARCHIVE
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white mt-2">
                LIVERIES &amp; RULEBOOK PLATES
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-xs text-right">
              Static archive view enabled for reduced motion or non-WebGL browsers.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEST_CONFIG.tunnelAssets.slice(0, 8).map((asset) => (
              <div
                key={asset.id}
                className="border border-white/15 bg-[#0C1120] overflow-hidden"
              >
                {asset.imageUrl ? (
                  <img
                    src={asset.imageUrl}
                    alt={asset.label}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg-[#0B132B] flex flex-col justify-between p-4 border-b border-white/10">
                    <span className="font-mono-tabular text-xs text-[#FFD100]">
                      {asset.pageCode}
                    </span>
                    <span className="font-display text-2xl font-bold text-white">
                      {asset.label}
                    </span>
                  </div>
                )}
                <div className="p-4">
                  <p className="font-display text-lg font-bold tracking-wide text-white">
                    {asset.label}
                  </p>
                  <p className="font-mono-tabular text-xs text-slate-400 mt-1">
                    {asset.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="hyperspace"
      ref={wrapperRef}
      data-testid="hyperspace-tunnel"
      aria-label="Hyperspace 3D Livery and Rulebook Tunnel"
      className="relative w-full h-[230vh] bg-[#07080B]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Isolated WebGL Canvas Container */}
        <div ref={canvasMountRef} aria-hidden="true" className="absolute inset-0 z-10" />

        {/* Subtle Top/Bottom Vignette Framing */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 z-20 bg-gradient-to-b from-[#07080B] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 z-20 bg-gradient-to-t from-[#07080B] to-transparent"
        />

        {/* Minimal Editorial HUD (No backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 top-20 z-30 max-w-7xl mx-auto px-6 flex items-start justify-between gap-6">
          <div>
            <p className="font-mono-tabular text-xs tracking-[0.24em] text-[#FFD100]">
              SECTOR 01 · HYPERSPACE APPROACH
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[0.04em] text-white mt-1">
              THROUGH THE PADDOCK ARCHIVE
            </h2>
          </div>
          <div className="hidden sm:block text-right">
            <span className="font-mono-tabular text-xs tracking-[0.2em] text-slate-400 block">
              TUNNEL PROGRESS
            </span>
            <span
              ref={telemetryPctRef}
              className="font-mono-tabular text-2xl font-semibold text-white"
            >
              000%
            </span>
          </div>
        </div>

        {/* Bottom Scroll Deceleration Indicator */}
        <div className="pointer-events-none absolute inset-x-0 bottom-8 z-30 max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between text-xs font-mono-tabular tracking-[0.2em] text-slate-400 mb-2">
            <span>LIVERIES &amp; RULEBOOK PLATES</span>
            <span>DECELERATING TO EVENT RING</span>
          </div>
          <div className="h-[2px] w-full bg-white/10 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#E10600] via-[#2563EB] to-[#FFD100]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
