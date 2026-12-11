/**
 * Procedural Canvas2D artwork generators for:
 * 1. Sculpted metallic CONNEXIONS '26 logo (used as transparent RGBA pixel source when
 *    public/assets/connexions26-logo.png is not yet supplied)
 * 2. Official CONNEXIONS '26 Rulebook Dossier plates for the 3D Hyperspace Tunnel
 * 3. Editorial motorsport posters for events without photographic artwork
 */

export interface MetallicLogoBitmap {
  imageData: ImageData;
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Renders a razor-sharp brushed-titanium, Ferrari-red, and Red Bull-gold metallic
 * CONNEXIONS '26 wordmark on a transparent canvas for exact RGB particle sampling.
 */
export function renderMetallicLogoBitmap(
  width = 1280,
  height = 380,
): MetallicLogoBitmap {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  // Top precision telemetry bar (Ferrari crimson -> Red Bull yellow)
  const barGrad = ctx.createLinearGradient(96, 0, width - 96, 0);
  barGrad.addColorStop(0, '#E10600');
  barGrad.addColorStop(0.66, '#FF2E1F');
  barGrad.addColorStop(0.72, '#1D4ED8');
  barGrad.addColorStop(1, '#FFD100');
  ctx.fillStyle = barGrad;
  ctx.fillRect(96, 60, width - 192, 8);

  // Subtle metallic racing chevron accents left & right with generous breathing room
  ctx.fillStyle = '#E10600';
  ctx.beginPath();
  ctx.moveTo(46, 114);
  ctx.lineTo(80, 114);
  ctx.lineTo(58, 266);
  ctx.lineTo(24, 266);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFD100';
  ctx.beginPath();
  ctx.moveTo(width - 52, 114);
  ctx.lineTo(width - 22, 114);
  ctx.lineTo(width - 44, 266);
  ctx.lineTo(width - 74, 266);
  ctx.closePath();
  ctx.fill();

  // Main CONNEXIONS wordmark in sculpted metallic chrome gradient
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const mainFont = '800 198px "Barlow Condensed", "Arial Narrow", Impact, sans-serif';
  ctx.font = mainFont;

  const chromeGrad = ctx.createLinearGradient(0, 92, 0, 290);
  chromeGrad.addColorStop(0.0, '#FFFFFF');
  chromeGrad.addColorStop(0.26, '#E2EAF6');
  chromeGrad.addColorStop(0.49, '#93A2BA');
  chromeGrad.addColorStop(0.52, '#FFFFFF');
  chromeGrad.addColorStop(0.76, '#C3D0E4');
  chromeGrad.addColorStop(1.0, '#73849F');

  // Slight italic shear for F1 velocity silhouette
  ctx.transform(1, 0, -0.13, 1, 20, 0);

  // Deep navy rim stroke for crisp particle edge definition
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#1E3A8A';
  ctx.strokeText('CONNEXIONS', width * 0.435, 194);

  ctx.fillStyle = chromeGrad;
  ctx.fillText('CONNEXIONS', width * 0.435, 194);

  // Sculpted Ferrari crimson + gold ’26 badge cleanly separated to the right
  const yearGrad = ctx.createLinearGradient(width * 0.77, 96, width * 0.91, 286);
  yearGrad.addColorStop(0, '#FF2A1F');
  yearGrad.addColorStop(0.55, '#E10600');
  yearGrad.addColorStop(1, '#FFD100');

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FFD100';
  ctx.strokeText('’26', width * 0.855, 194);
  ctx.fillStyle = yearGrad;
  ctx.fillText('’26', width * 0.855, 194);
  ctx.restore();

  // Bottom machined hairline + micro-stripes
  const lowerGrad = ctx.createLinearGradient(96, 0, width - 96, 0);
  lowerGrad.addColorStop(0, '#1D4ED8');
  lowerGrad.addColorStop(0.45, '#CBD5E1');
  lowerGrad.addColorStop(1, '#E10600');
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(96, 314, width - 192, 6);

  return {
    imageData: ctx.getImageData(0, 0, width, height),
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
  };
}

/**
 * Loads an external/local logo PNG (e.g. /assets/connexions26-logo.png) and extracts
 * its RGBA ImageData. If the file isn't present yet, cleanly falls back to the
 * high-resolution metallic CONNEXIONS '26 bitmap.
 */
export async function loadParticleLogoSource(
  configuredUrl: string,
): Promise<{ imageData: ImageData; dataUrl: string; usedUploadedAsset: boolean }> {
  if (configuredUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Logo not found'));
        el.src = configuredUrl;
      });

      if (img.naturalWidth > 32 && img.naturalHeight > 32) {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        return {
          imageData: ctx.getImageData(0, 0, w, h),
          dataUrl: configuredUrl,
          usedUploadedAsset: true,
        };
      }
    } catch {
      // Fall back silently to built-in sculpted metallic CONNEXIONS '26 artwork
    }
  }

  const builtIn = renderMetallicLogoBitmap();
  return {
    imageData: builtIn.imageData,
    dataUrl: builtIn.dataUrl,
    usedUploadedAsset: false,
  };
}

/**
 * Generates an editorial CONNEXIONS '26 Rulebook Dossier plate as an HTMLCanvasElement
 * for Three.js CanvasTexture inside the 3D Hyperspace Tunnel.
 */
export function createRulebookPlateCanvas(
  pageCode: string,
  title: string,
  subtitle: string,
  accent: 'ferrari' | 'bull' | 'chrome',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Midnight carbon dossier backdrop
  const bg = ctx.createLinearGradient(0, 0, 512, 680);
  bg.addColorStop(0, '#0B132B');
  bg.addColorStop(1, '#07080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);

  // Subtle technical grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 680);
    ctx.stroke();
  }
  for (let y = 32; y < 680; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const accentHex =
    accent === 'ferrari' ? '#E10600' : accent === 'bull' ? '#FFD100' : '#E2E8F0';

  // Perimeter border
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 640);

  // Top racing bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(20, 20, 472, 10);

  // Header metadata
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('CONNEXIONS ’26  ·  OFFICIAL RULEBOOK', 42, 68);
  ctx.fillStyle = accentHex;
  ctx.fillText(pageCode, 424, 68);

  // Oversized title
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 54px "Barlow Condensed", sans-serif';
  ctx.fillText(title, 42, 152);

  ctx.fillStyle = accentHex;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 42, 192);

  // Geometric F1 circuit telemetry graphic
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(42, 310);
  ctx.lineTo(130, 310);
  ctx.lineTo(176, 250);
  ctx.lineTo(310, 250);
  ctx.lineTo(364, 345);
  ctx.lineTo(470, 345);
  ctx.stroke();

  // Horizontal telemetry bars
  const lines = [
    'LUCA FAMA · DG VAISHNAV COLLEGE',
    'DEPT. OF B.COM ACCOUNTING & FINANCE',
    'RACE DATE: 22 DECEMBER 2026',
    'INTRA-DEPARTMENTAL REGULATIONS',
    'EIGHT COMPETITIVE EVENTS ON GRID',
  ];
  ctx.font = '500 17px "JetBrains Mono", monospace';
  lines.forEach((line, idx) => {
    const y = 418 + idx * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(42, y - 22, 428, 1);
    ctx.fillStyle = idx === 2 ? accentHex : '#CBD5E1';
    ctx.fillText(line, 42, y);
  });

  // Footer stamp
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('FIA-INSPIRED MOTORSPORT EDITION  ·  22.12.2026', 42, 634);

  return canvas;
}

/**
 * Generates bespoke Swiss-editorial motorsport poster graphics as cached data URLs
 * for events without custom photographic assets.
 */
const posterCache = new Map<string, string>();

export function getGraphicEventPosterDataUrl(
  eventId: string,
  code: string,
  title: string,
  discipline: string,
  theme: 'quiz' | 'shipwreck' | 'greenscreen' | 'livery',
): string {
  const key = `${eventId}-${theme}`;
  const cached = posterCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;

  // Base gradient tailored per motorsport discipline
  const bg = ctx.createLinearGradient(0, 0, 600, 800);
  if (theme === 'quiz') {
    bg.addColorStop(0, '#0B1739');
    bg.addColorStop(0.55, '#070B18');
    bg.addColorStop(1, '#120810');
  } else if (theme === 'shipwreck') {
    bg.addColorStop(0, '#09142C');
    bg.addColorStop(0.6, '#070910');
    bg.addColorStop(1, '#1B070B');
  } else if (theme === 'greenscreen') {
    bg.addColorStop(0, '#1B0609');
    bg.addColorStop(0.5, '#080C17');
    bg.addColorStop(1, '#0A1633');
  } else {
    bg.addColorStop(0, '#1D0608');
    bg.addColorStop(0.45, '#08090F');
    bg.addColorStop(1, '#0C1736');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 600, 800);

  // Subtle geometric grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 600; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 800);
    ctx.stroke();
  }
  for (let y = 0; y <= 800; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(600, y);
    ctx.stroke();
  }

  // Distinct architectural graphic centerpiece per theme
  if (theme === 'quiz') {
    // Precision telemetry rings & radar crosshair
    ctx.strokeStyle = 'rgba(255, 209, 0, 0.25)';
    ctx.lineWidth = 2;
    for (const r of [90, 150, 210]) {
      ctx.beginPath();
      ctx.arc(300, 350, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#E10600';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(300, 350, 150, -Math.PI * 0.7, Math.PI * 0.35);
    ctx.stroke();

    ctx.strokeStyle = '#FFD100';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(110, 350);
    ctx.lineTo(490, 350);
    ctx.moveTo(300, 160);
    ctx.lineTo(300, 540);
    ctx.stroke();

    // Central telemetry core
    ctx.fillStyle = '#0B132B';
    ctx.beginPath();
    ctx.arc(300, 350, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFD100';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Q3', 300, 363);
  } else if (theme === 'shipwreck') {
    // Dramatic diagonal hull & wave contours
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,209,0,0.28)' : 'rgba(225,6,0,0.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(40, 260 + i * 34);
      ctx.bezierCurveTo(200, 210 + i * 28, 380, 340 + i * 24, 560, 250 + i * 34);
      ctx.stroke();
    }
    // Single golden beacon buoy ring
    ctx.strokeStyle = '#FFD100';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(300, 340, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#E10600';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(300, 340, 88, 0.2, 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(300, 340, 88, 3.3, 4.5);
    ctx.stroke();
  } else if (theme === 'greenscreen') {
    // Broadcast camera viewfinder & studio chroma frame
    ctx.strokeStyle = '#E10600';
    ctx.lineWidth = 4;
    ctx.strokeRect(86, 175, 428, 310);

    // Corner broadcast brackets
    ctx.strokeStyle = '#FFD100';
    ctx.lineWidth = 6;
    const drawCorner = (x: number, y: number, dx: number, dy: number) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * 38, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * 38);
      ctx.stroke();
    };
    drawCorner(66, 155, 1, 1);
    drawCorner(534, 155, -1, 1);
    drawCorner(66, 505, 1, -1);
    drawCorner(534, 505, -1, -1);

    // Studio waveform bars
    const heights = [40, 96, 140, 72, 168, 118, 60, 146, 88, 52];
    heights.forEach((h, i) => {
      ctx.fillStyle = i % 3 === 0 ? '#E10600' : i % 3 === 1 ? '#FFD100' : '#3B82F6';
      ctx.fillRect(138 + i * 34, 330 - h / 2, 16, h);
    });
  } else {
    // Livery — sweeping aerodynamic racing stripes in Ferrari crimson & Red Bull yellow/cobalt
    ctx.save();
    ctx.translate(300, 340);
    ctx.rotate(-0.42);
    const stripes = [
      { y: -120, h: 44, c: '#E10600' },
      { y: -62, h: 16, c: '#FFFFFF' },
      { y: -32, h: 52, c: '#1D4ED8' },
      { y: 34, h: 24, c: '#FFD100' },
      { y: 74, h: 36, c: '#E10600' },
    ];
    for (const s of stripes) {
      ctx.fillStyle = s.c;
      ctx.fillRect(-420, s.y, 840, s.h);
    }
    ctx.restore();
  }

  // Dark editorial scrim at bottom for typography legibility
  const scrim = ctx.createLinearGradient(0, 480, 0, 800);
  scrim.addColorStop(0, 'rgba(7,8,11,0)');
  scrim.addColorStop(0.45, 'rgba(7,8,11,0.82)');
  scrim.addColorStop(1, 'rgba(7,8,11,0.98)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 480, 600, 320);

  // Top telemetry header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(code, 38, 58);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFD100';
  ctx.fillText('22.12.2026', 562, 58);

  // Subtle top accent bar
  ctx.fillStyle = theme === 'quiz' || theme === 'shipwreck' ? '#FFD100' : '#E10600';
  ctx.fillRect(38, 76, 524, 3);

  // Bottom oversized graphic caption baked onto poster
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillText(discipline.toUpperCase(), 38, 650);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 66px "Barlow Condensed", sans-serif';
  ctx.fillText(title, 38, 722);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('CONNEXIONS ’26  ·  LUCA FAMA', 38, 764);

  const dataUrl = canvas.toDataURL('image/png');
  posterCache.set(key, dataUrl);
  return dataUrl;
}
