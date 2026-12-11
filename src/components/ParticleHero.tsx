import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown } from 'lucide-react';
import { FEST_CONFIG } from '../config/festConfig';
import { MagneticButton } from './MagneticButton';
import {
  computeAdaptiveParticleBudget,
  sampleOpaquePixelsToParticles,
} from '../utils/particleSampler';
import { loadParticleLogoSource } from '../utils/proceduralArt';
import {
  detectSoftwareWebGL,
  isWebGLAvailable,
  scheduleAfterDraw,
} from '../utils/webglSupport';

gsap.registerPlugin(ScrollTrigger);

interface ParticleHeroProps {
  onAssetsReady: () => void;
  onEnterGrid: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec3 aColor;
  attribute vec3 aSeed;

  uniform float uTime;
  uniform float uPointSize;
  uniform float uScrollProgress;
  uniform vec2 uPointer;
  uniform float uPointerSpeed;
  uniform float uPointerActive;
  uniform vec2 uShockCenter;
  uniform float uShockTime;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = aOrigin;

    // Subtle organic magnetic hover drift around origin
    float phase = aSeed.x + uTime * (0.9 + aSeed.y * 0.6);
    vec3 microDrift = vec3(
      sin(phase) * 0.018,
      cos(phase * 1.13) * 0.018,
      sin(phase * 0.77) * 0.035
    );

    // Cursor velocity-sensitive repulsion + curl turbulence
    vec2 toParticle = pos.xy - uPointer;
    float dist = length(toParticle);
    float radius = 2.15 + min(uPointerSpeed * 0.9, 1.35);
    float repel = smoothstep(radius, 0.0, dist) * uPointerActive;
    vec2 dir = dist > 0.0001 ? toParticle / dist : vec2(cos(aSeed.x), sin(aSeed.x));

    // Tangential swirl coupled with outward push
    vec2 curl = vec2(-dir.y, dir.x) * sin(uTime * 3.0 + aSeed.x) * 0.65;
    float force = repel * (1.15 + min(uPointerSpeed * 1.6, 2.2)) * aSeed.y;
    vec3 cursorDisp = vec3((dir + curl * 0.45) * force, repel * (0.7 + aSeed.z * 0.65));

    // Click/tap shockwave ring expansion
    vec2 toShock = pos.xy - uShockCenter;
    float shockDist = length(toShock);
    float shockFront = uShockTime * 10.5;
    float shockBand = exp(-pow((shockDist - shockFront) * 1.35, 2.0)) * exp(-uShockTime * 1.45);
    vec2 shockDir = shockDist > 0.0001 ? toShock / shockDist : vec2(1.0, 0.0);
    vec3 shockDisp = vec3(shockDir * shockBand * 1.85 * aSeed.y, shockBand * 1.6);

    // Scroll-driven disintegration into deep 3D space
    float sp = clamp(uScrollProgress, 0.0, 1.0);
    float spEase = sp * sp * (3.0 - 2.0 * sp);
    vec3 explodeDir = normalize(vec3(pos.xy * 0.42 + vec2(cos(aSeed.x), sin(aSeed.x)) * 1.2, 0.8 + aSeed.z * 0.9));
    vec3 scrollDisp = explodeDir * spEase * (7.5 + aSeed.y * 7.5);
    scrollDisp.z += spEase * (5.0 + aSeed.z * 6.0);

    vec3 displaced = pos + microDrift + cursorDisp + shockDisp + scrollDisp;

    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthScale = clamp(14.5 / max(-mvPosition.z, 1.5), 0.55, 2.6);
    gl_PointSize = uPointSize * depthScale * (1.0 + repel * 0.35 + shockBand * 0.45);

    // Preserve sampled RGB and add restrained Ferrari/Yellow heat on high-energy scatter
    float energy = clamp(repel * 0.75 + shockBand * 1.1, 0.0, 1.0);
    vec3 energyTint = mix(vec3(0.88, 0.02, 0.0), vec3(1.0, 0.82, 0.0), fract(aSeed.x));
    vColor = mix(aColor, mix(aColor, energyTint, 0.55), energy * 0.65);
    vAlpha = (1.0 - spEase * 0.88) * smoothstep(26.0, 4.0, -mvPosition.z);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = dot(c, c);
    if (r > 0.25) discard;
    float soft = smoothstep(0.25, 0.04, r);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

export function ParticleHero({ onAssetsReady, onEnterGrid }: ParticleHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const onAssetsReadyRef = useRef(onAssetsReady);
  onAssetsReadyRef.current = onAssetsReady;

  const [fallbackLogoUrl, setFallbackLogoUrl] = useState<string>('');
  const [useStaticFallback, setUseStaticFallback] = useState(false);
  const [particleCountState, setParticleCountState] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const webglOk = isWebGLAvailable();

    let cancelled = false;
    let frameId = 0;
    let isVisible = true;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    loadParticleLogoSource(FEST_CONFIG.assets.heroParticleLogoPath)
      .then((source) => {
        if (cancelled) return;
        setFallbackLogoUrl(source.dataUrl);

        if (prefersReduced || !webglOk) {
          setUseStaticFallback(true);
          onAssetsReadyRef.current();
          return;
        }

        const mount = canvasMountRef.current;
        if (!mount) {
          onAssetsReadyRef.current();
          return;
        }

        const isSoftwareGl = detectSoftwareWebGL();
        let lastW = mount.clientWidth || window.innerWidth;
        let lastH = Math.max(mount.clientHeight || window.innerHeight * 0.5, 180);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, lastW / lastH, 0.1, 100);
        camera.position.set(0, 0, 14.5);

        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(lastW, lastH, false);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        mount.innerHTML = '';
        mount.appendChild(renderer.domElement);

        // Compute exact visible world bounds inside the dedicated middle canvas band
        // so the logo occupies up to 85% width while never exceeding 84% of band height
        const logoAspect = source.imageData.width / Math.max(source.imageData.height, 1);
        const visibleHeight =
          2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
        const visibleWidth = visibleHeight * camera.aspect;
        const maxWorldWidthByHeight = visibleHeight * 0.84 * logoAspect;
        const targetLogoWorldWidth = Math.min(visibleWidth * 0.85, maxWorldWidthByHeight);

        const targetParticles = computeAdaptiveParticleBudget({
          viewportWidth: lastW,
          hardwareConcurrency: navigator.hardwareConcurrency || 4,
          devicePixelRatio: window.devicePixelRatio || 1,
          isSoftwareGl,
          prefersReducedMotion: false,
        });

        const sampled = sampleOpaquePixelsToParticles(
          source.imageData.data,
          source.imageData.width,
          source.imageData.height,
          targetParticles,
          targetLogoWorldWidth,
        );
        setParticleCountState(sampled.count);

        geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(sampled.positions, 3));
        geometry.setAttribute('aOrigin', new THREE.BufferAttribute(sampled.origins, 3));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(sampled.colors, 3));
        geometry.setAttribute('aSeed', new THREE.BufferAttribute(sampled.seeds, 3));

        const computePointSizeForStage = (stageW: number, stageH: number) => {
          const renderedPxW = Math.min(stageW * 0.85, stageH * 0.84 * logoAspect);
          const renderedPxH = renderedPxW / Math.max(logoAspect, 0.5);
          const logoAreaPx = renderedPxW * renderedPxH;
          if (isSoftwareGl) {
            // Scale particle diameter smoothly with rendered logo area so 14k particles stay solid on 1280/1440px screens
            const ideal = Math.sqrt(logoAreaPx / Math.max(sampled.count, 1)) * 1.15;
            return Math.max(2.6, Math.min(5.2, ideal));
          }
          const base =
            stageW < 640 ? 2.5 : sampled.count > 100000 ? 2.15 : 2.45;
          return base * dpr;
        };

        material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uTime: { value: 0 },
            uPointSize: {
              value: computePointSizeForStage(lastW, lastH),
            },
            uScrollProgress: { value: 0 },
            uPointer: { value: new THREE.Vector2(999, 999) },
            uPointerSpeed: { value: 0 },
            uPointerActive: { value: 0 },
            uShockCenter: { value: new THREE.Vector2(0, 0) },
            uShockTime: { value: 99 },
          },
        });

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        points.position.y = 0;
        scene.add(points);

        let currentScaleFactor = 1;

        // Ambient carbon-navy background starfield dust (low count, subtle depth)
        const ambientCount = isSoftwareGl ? 180 : 480;
        const ambientPos = new Float32Array(ambientCount * 3);
        const ambientCol = new Float32Array(ambientCount * 3);
        for (let i = 0; i < ambientCount; i++) {
          ambientPos[i * 3] = (Math.random() - 0.5) * visibleWidth * 1.5;
          ambientPos[i * 3 + 1] = (Math.random() - 0.5) * visibleHeight * 1.4;
          ambientPos[i * 3 + 2] = -2 - Math.random() * 14;
          const isRed = i % 5 === 0;
          const isGold = i % 7 === 0;
          ambientCol[i * 3] = isRed ? 0.88 : isGold ? 1.0 : 0.28;
          ambientCol[i * 3 + 1] = isRed ? 0.04 : isGold ? 0.82 : 0.44;
          ambientCol[i * 3 + 2] = isRed ? 0.04 : isGold ? 0.08 : 0.82;
        }
        const ambientGeo = new THREE.BufferGeometry();
        ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
        ambientGeo.setAttribute('color', new THREE.BufferAttribute(ambientCol, 3));
        const ambientMat = new THREE.PointsMaterial({
          size: 0.085,
          vertexColors: true,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        });
        const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
        scene.add(ambientPoints);

        // Spring-damped pointer interaction state
        const targetPointer = new THREE.Vector2(0, 0);
        const smoothPointer = new THREE.Vector2(0, 0);
        const prevPointer = new THREE.Vector2(0, 0);
        let pointerActiveTarget = 0;
        let pointerActiveSmooth = 0;
        let smoothSpeed = 0;
        let shockAge = 99;
        let scrollProgress = 0;

        const screenToWorld = (clientX: number, clientY: number, out: THREE.Vector2) => {
          const rect = renderer!.domElement.getBoundingClientRect();
          const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
          const ny = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
          const visH =
            2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
          const visW = visH * camera.aspect;
          const invScale = 1 / Math.max(currentScaleFactor, 0.01);
          out.set(nx * visW * 0.5 * invScale, ny * visH * 0.5 * invScale);
        };

        const onPointerMove = (e: PointerEvent) => {
          screenToWorld(e.clientX, e.clientY, targetPointer);
          pointerActiveTarget = 1;
        };

        const onPointerLeave = () => {
          pointerActiveTarget = 0;
        };

        const onPointerDown = (e: PointerEvent) => {
          screenToWorld(e.clientX, e.clientY, targetPointer);
          material!.uniforms.uShockCenter.value.copy(targetPointer);
          shockAge = 0;
          pointerActiveTarget = 1;
        };

        const onScroll = () => {
          const el = sectionRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const progress = Math.max(0, Math.min(1, -rect.top / (rect.height * 0.85)));
          scrollProgress = progress;
        };

        const domEl = renderer.domElement;
        domEl.addEventListener('pointermove', onPointerMove, { passive: true });
        domEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
        domEl.addEventListener('pointerdown', onPointerDown, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });

        const onContextLost = (e: Event) => {
          e.preventDefault();
          setUseStaticFallback(true);
        };
        domEl.addEventListener('webglcontextlost', onContextLost);

        resizeObserver = new ResizeObserver(() => {
          if (!renderer || !mount || !material || cancelled) return;
          const w = mount.clientWidth || window.innerWidth;
          const h = Math.max(mount.clientHeight || window.innerHeight * 0.5, 180);
          if (w === lastW && h === lastH) return;
          lastW = w;
          lastH = h;

          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);

          const newVisH =
            2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
          const newVisW = newVisH * camera.aspect;
          const desiredW = Math.min(newVisW * 0.85, newVisH * 0.84 * logoAspect);
          currentScaleFactor = desiredW / Math.max(targetLogoWorldWidth, 0.001);
          points.scale.setScalar(currentScaleFactor);
          material.uniforms.uPointSize.value = computePointSizeForStage(w, h);

          // Redraw synchronously right after setSize so the drawing buffer is never left cleared
          renderer.render(scene, camera);
        });
        resizeObserver.observe(mount);

        // Pause WebGL rendering automatically when offscreen
        intersectionObserver = new IntersectionObserver(
          (entries) => {
            const visibleNow = entries[0]?.isIntersecting ?? true;
            const wasHidden = !isVisible;
            isVisible = visibleNow;
            if (wasHidden && isVisible && !cancelled) {
              scheduleNext();
            }
          },
          { threshold: 0.02 },
        );
        if (sectionRef.current) {
          intersectionObserver.observe(sectionRef.current);
        }

        let lastTime = performance.now();
        const renderFrame = () => {
          if (cancelled || !isVisible || !renderer || !material) return;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          // Spring-based pointer smoothing & velocity calculation
          const damp = 1 - Math.exp(-10 * dt);
          prevPointer.copy(smoothPointer);
          smoothPointer.lerp(targetPointer, damp);
          const instSpeed = smoothPointer.distanceTo(prevPointer) / dt;
          smoothSpeed = THREE.MathUtils.lerp(smoothSpeed, Math.min(instSpeed * 0.14, 2.5), damp);
          pointerActiveSmooth = THREE.MathUtils.lerp(
            pointerActiveSmooth,
            pointerActiveTarget,
            1 - Math.exp(-6 * dt),
          );

          if (shockAge < 12) {
            shockAge += dt;
          }

          material.uniforms.uTime.value += dt;
          material.uniforms.uPointer.value.copy(smoothPointer);
          material.uniforms.uPointerSpeed.value = smoothSpeed;
          material.uniforms.uPointerActive.value = pointerActiveSmooth;
          material.uniforms.uShockTime.value = shockAge;
          material.uniforms.uScrollProgress.value = THREE.MathUtils.lerp(
            material.uniforms.uScrollProgress.value,
            scrollProgress,
            1 - Math.exp(-8 * dt),
          );

          ambientPoints.rotation.y += dt * 0.015;
          renderer.render(scene, camera);
          scheduleNext();
        };

        const scheduleNext = () => {
          if (cancelled || !isVisible || !renderer) return;
          if (isSoftwareGl) {
            scheduleAfterDraw(renderer, renderFrame, (id) => {
              frameId = id;
            });
          } else {
            frameId = requestAnimationFrame(renderFrame);
          }
        };

        // Initial draw and signal Lights Out that hero particles are live
        renderer.render(scene, camera);
        onAssetsReadyRef.current();
        scheduleNext();

        // Store cleanup closure on mount cleanup
        const cleanupEvents = () => {
          domEl.removeEventListener('pointermove', onPointerMove);
          domEl.removeEventListener('pointerleave', onPointerLeave);
          domEl.removeEventListener('pointerdown', onPointerDown);
          domEl.removeEventListener('webglcontextlost', onContextLost);
          window.removeEventListener('scroll', onScroll);
          ambientGeo.dispose();
          ambientMat.dispose();
        };
        (mount as HTMLDivElement & { __cleanup?: () => void }).__cleanup = cleanupEvents;
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      const mount = canvasMountRef.current as (HTMLDivElement & { __cleanup?: () => void }) | null;
      mount?.__cleanup?.();
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
    };
  }, []);

  // Bidirectional ScrollTrigger kinetic dispersion for the top institutional college header
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const line1 = section.querySelector<HTMLElement>('[data-inst-line="1"]');
      const line2 = section.querySelector<HTMLElement>('[data-inst-line="2"]');
      const meta = section.querySelector<HTMLElement>('[data-inst-line="meta"]');
      const dept = section.querySelector<HTMLElement>('[data-inst-line="dept"]');
      const presented = section.querySelector<HTMLElement>('[data-inst-line="presented"]');

      // Crisp opening choreography on first paint
      gsap.from([line1, line2, meta, dept, presented].filter(Boolean), {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      // Scroll-scrubbed kinetic split & parallax lift synchronized with hero particle dispersal
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom 38%',
          scrub: 0.45,
        },
      });

      if (line1) {
        tl.to(
          line1,
          { y: -46, x: -24, rotateX: 18, scale: 0.95, opacity: 0, ease: 'none' },
          0,
        );
      }
      if (line2) {
        tl.to(
          line2,
          { y: -40, x: 24, rotateX: 18, scale: 0.95, opacity: 0, ease: 'none' },
          0.03,
        );
      }
      if (meta) {
        tl.to(meta, { y: -30, opacity: 0, ease: 'none' }, 0.05);
      }
      if (dept) {
        tl.to(
          dept,
          { y: -24, letterSpacing: '0.24em', opacity: 0, ease: 'none' },
          0.07,
        );
      }
      if (presented) {
        tl.to(presented, { y: -16, opacity: 0, ease: 'none' }, 0.09);
      }
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      data-testid="particle-hero"
      data-particles={particleCountState}
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between pt-20 pb-7 bg-[radial-gradient(ellipse_at_50%_50%,#0D1838_0%,#080C18_50%,#07080B_100%)]"
    >
      {/* Subtle architectural carbon grid lines behind canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-45"
      />

      {/* Band 1 (Top): Institutional Header Lockup — strictly separated above the particle canvas */}
      <div
        data-testid="hero-institutional-header"
        className="relative z-20 shrink-0 pointer-events-none w-full max-w-6xl mx-auto px-4 sm:px-6 pt-1 sm:pt-2.5 pb-1.5 flex flex-col items-center text-center [perspective:900px]"
      >
        <p
          data-inst-line="1"
          className="font-institution text-[13.5px] min-[420px]:text-[15px] sm:text-2xl md:text-[1.95rem] lg:text-[2.25rem] font-bold tracking-[0.055em] sm:tracking-[0.06em] text-white uppercase leading-[1.14]"
        >
          DWARAKA DOSS GOVERDHAN DOSS VAISHNAV
        </p>
        <p
          data-inst-line="2"
          className="font-institution text-[13.5px] min-[420px]:text-[15px] sm:text-2xl md:text-[1.95rem] lg:text-[2.25rem] font-bold tracking-[0.055em] sm:tracking-[0.06em] text-white uppercase leading-[1.14] mt-0.5"
        >
          COLLEGE (AUTONOMOUS)
        </p>
        <p
          data-inst-line="meta"
          className="mt-1.5 text-[11px] sm:text-xs md:text-sm tracking-[0.04em] text-slate-400 font-normal"
        >
          Reaccredited With &apos;A++&apos; Grade by NAAC · Linguistic Minority Institution ·
          Arumbakkam, Chennai
        </p>
        <p
          data-inst-line="dept"
          className="mt-2 font-institution text-xs sm:text-sm md:text-base lg:text-[1.05rem] font-bold tracking-[0.14em] text-[#FFD100] uppercase"
        >
          DEPARTMENT OF B.COM ACCOUNTING AND FINANCE
        </p>
        <p
          data-inst-line="presented"
          className="mt-1.5 inline-flex items-center gap-2.5 font-institution text-[11px] sm:text-xs md:text-sm tracking-[0.16em] uppercase text-slate-300"
        >
          <span className="h-[1px] w-5 sm:w-7 bg-[#E10600]/80" aria-hidden="true" />
          <span>
            Presented by <span className="font-bold text-white">Luca Fama</span>
          </span>
          <span className="h-[1px] w-5 sm:w-7 bg-[#E10600]/80" aria-hidden="true" />
        </p>
        {/* Accessible H1 for SEO & screen readers while visual focus belongs to the 85%-width particle logo */}
        <h1 className="sr-only">
          CONNEXIONS ’26 — Dwaraka Doss Goverdhan Doss Vaishnav College (Autonomous), Department of
          B.Com Accounting and Finance, Presented by Luca Fama, 22 December 2026
        </h1>
      </div>

      {/* Band 2 (Middle): Dedicated Non-Overlapping Particle Disintegration Canvas Stage */}
      <div
        data-testid="hero-particle-stage"
        className="relative z-10 flex-1 w-full min-h-[240px] sm:min-h-[300px] my-1.5"
      >
        <div
          ref={canvasMountRef}
          aria-hidden="true"
          className={`absolute inset-0 cursor-crosshair touch-pan-y ${
            useStaticFallback ? 'hidden' : 'block'
          }`}
        />

        {/* Reduced-motion / WebGL fallback logo constrained cleanly inside Band 2 */}
        {useStaticFallback && (
          <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
            {fallbackLogoUrl ? (
              <img
                src={fallbackLogoUrl}
                alt="CONNEXIONS ’26 metallic emblem"
                referrerPolicy="no-referrer"
                className="w-[85vw] max-w-[1320px] max-h-[86%] h-auto object-contain"
              />
            ) : (
              <h1 className="font-display text-[15vw] font-extrabold italic tracking-tight text-white">
                CONNEXIONS <span className="text-[#E10600]">’26</span>
              </h1>
            )}
          </div>
        )}
      </div>

      {/* Band 3 (Bottom): Race Date & ENTER THE GRID Scroll Indicator */}
      <div className="relative z-20 shrink-0 w-full max-w-6xl mx-auto px-6 sm:pr-56 pt-1 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="pointer-events-none flex items-center gap-4 text-left">
          <div className="h-8 w-[2px] bg-[#E10600]" aria-hidden="true" />
          <div>
            <p className="font-mono-tabular text-[11px] tracking-[0.22em] text-slate-400">
              RACE DAY
            </p>
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-[0.08em] text-white">
              {FEST_CONFIG.eventDate}
            </p>
          </div>
        </div>

        <MagneticButton
          onClick={onEnterGrid}
          className="group pointer-events-auto inline-flex items-center gap-3 px-6 py-3 border border-white/20 bg-[#0A0E1B]/90 hover:border-[#FFD100] hover:bg-[#0E1630] transition-colors cursor-pointer"
        >
          <span className="font-display text-base sm:text-lg font-bold tracking-[0.2em] text-white group-hover:text-[#FFD100] transition-colors whitespace-nowrap">
            ENTER THE GRID
          </span>
          <ChevronDown className="w-4 h-4 text-[#E10600] group-hover:translate-y-0.5 transition-transform" />
        </MagneticButton>

        <div className="pointer-events-none hidden sm:flex flex-col items-end text-right">
          <span className="font-mono-tabular text-[11px] tracking-[0.2em] text-slate-400">
            INTERACTIVE FIELD
          </span>
          <span className="text-xs text-slate-300 mt-0.5">
            Move cursor to scatter · Click for shockwave
          </span>
        </div>
      </div>
    </section>
  );
}
