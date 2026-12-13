import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCircularRingPoses,
  nearestIndexForRotation,
  normalizeAngle,
  shortestAngleToIndex,
  wrapIndex,
} from './carouselMath';
import {
  computeAdaptiveParticleBudget,
  sampleOpaquePixelsToParticles,
} from './particleSampler';
import { FEST_CONFIG, isLinkConfigured } from '../config/festConfig';
import {
  buildPixelRiftClipPath,
  computeRiftState,
  evaluateMorphParticle,
  generateScheduleMorphParticles,
} from './scrollEffectsMath';
import {
  CIRCUIT_SECTORS,
  computeActiveSectorIndex,
  computeFinaleMorphState,
  createInitialInteractionState,
  stepInteractionPhysics,
} from './interactionPhysics';
import {
  AGENTIC_BOOT_MS,
  AGENTIC_FRAME_MS,
  AGENTIC_ROW_STEP_MS,
  computeAgenticTimeline,
  getAgenticTotalDurationMs,
  scrambleDecodeText,
} from './agenticScheduleMath';

test('circular ring places item 0 at dead front (z = +radiusZ, focusFactor = 1)', () => {
  const poses = computeCircularRingPoses(8, 0, 480, 320, 44);
  assert.equal(poses.length, 8);
  const front = poses[0];
  assert.ok(Math.abs(front.x) < 1e-6);
  assert.ok(Math.abs(front.z - 320) < 1e-6);
  assert.equal(front.focusFactor, 1);
  assert.equal(front.scale, 1);
  assert.equal(front.opacity, 1);

  // Opposite item (index 4) sits at the rear of the ring
  const back = poses[4];
  assert.ok(Math.abs(back.z + 320) < 1e-6);
  assert.equal(back.focusFactor, 0);
  assert.ok(back.zIndex < front.zIndex);
});

test('shortestAngleToIndex wraps smoothly across the 0 / 7 boundary', () => {
  const step = (Math.PI * 2) / 8;
  // Starting at index 0 (rot = 0), jumping to index 7 should move +step (not -7*step)
  const target = shortestAngleToIndex(0, 7, 8);
  assert.ok(Math.abs(target - step) < 1e-6);
  assert.equal(nearestIndexForRotation(target, 8), 7);

  // Starting at index 7 (+step), jumping to index 0 should return to 0
  const backToZero = shortestAngleToIndex(target, 0, 8);
  assert.ok(Math.abs(backToZero) < 1e-6);
  assert.equal(nearestIndexForRotation(backToZero, 8), 0);
});

test('wrapIndex and normalizeAngle handle negative and oversized inputs', () => {
  assert.equal(wrapIndex(-1, 8), 7);
  assert.equal(wrapIndex(9, 8), 1);
  const norm = normalizeAngle(Math.PI * 3);
  assert.ok(norm <= Math.PI && norm > -Math.PI);
});

test('sampleOpaquePixelsToParticles ignores transparent pixels and preserves exact RGB', () => {
  // 2x2 image: (0,0) red opaque, (1,0) transparent, (0,1) yellow opaque, (1,1) transparent
  const rgba = new Uint8ClampedArray([
    225, 6, 0, 255,
    0, 0, 0, 0,
    255, 209, 0, 255,
    10, 20, 30, 10,
  ]);
  const res = sampleOpaquePixelsToParticles(rgba, 2, 2, 2, 10, 36);
  assert.equal(res.count, 2);
  // First pixel is Ferrari red (225, 6, 0)
  assert.ok(Math.abs(res.colors[0] - 225 / 255) < 1e-5);
  assert.ok(Math.abs(res.colors[1] - 6 / 255) < 1e-5);
  assert.ok(Math.abs(res.colors[2] - 0) < 1e-5);
  // Second pixel is Red Bull yellow (255, 209, 0)
  assert.ok(Math.abs(res.colors[3] - 1) < 1e-5);
  assert.ok(Math.abs(res.colors[4] - 209 / 255) < 1e-5);
  assert.ok(Math.abs(res.colors[5] - 0) < 1e-5);
});

test('computeAdaptiveParticleBudget allocates 100k–150k on capable desktop GPUs and scales down safely', () => {
  const highDesktop = computeAdaptiveParticleBudget({
    viewportWidth: 1440,
    hardwareConcurrency: 8,
    devicePixelRatio: 2,
    isSoftwareGl: false,
    prefersReducedMotion: false,
  });
  assert.ok(highDesktop >= 100000 && highDesktop <= 150000);

  const software = computeAdaptiveParticleBudget({
    viewportWidth: 1440,
    hardwareConcurrency: 8,
    devicePixelRatio: 1,
    isSoftwareGl: true,
    prefersReducedMotion: false,
  });
  assert.ok(software > 0 && software <= 20000);

  const reduced = computeAdaptiveParticleBudget({
    viewportWidth: 1440,
    hardwareConcurrency: 8,
    devicePixelRatio: 2,
    isSoftwareGl: false,
    prefersReducedMotion: true,
  });
  assert.equal(reduced, 0);
});

test('festConfig enforces official 8 events, 22 December 2026 date, schedule, coordinators, and active form links', () => {
  assert.equal(FEST_CONFIG.events.length, 8);
  assert.equal(FEST_CONFIG.eventDate, '22 December 2026');
  assert.equal(isLinkConfigured(''), false);
  assert.equal(isLinkConfigured('   '), false);
  assert.equal(isLinkConfigured('//example.com/bad'), false);
  assert.equal(isLinkConfigured('/local/file.pdf'), false);
  assert.equal(isLinkConfigured('https://docs.google.com/forms/d/example'), true);
  assert.equal(
    FEST_CONFIG.links.rulebookDriveUrl,
    'https://drive.google.com/file/d/1DDuIFy3uaw6uXoHueVg__S52KweZJV25/view?usp=sharing',
  );
  assert.equal(isLinkConfigured(FEST_CONFIG.links.rulebookDriveUrl), true);

  // All 8 events have live Google Form registration URLs
  for (const ev of FEST_CONFIG.events) {
    assert.equal(
      isLinkConfigured(ev.registrationFormUrl),
      true,
      `Expected configured Google Form URL for ${ev.id}`,
    );
    assert.ok(ev.registrationFormUrl.startsWith('https://docs.google.com/forms/'));
  }

  // Schedule matches uploaded 10-row timetable
  assert.equal(FEST_CONFIG.schedule.slots.length, 10);
  assert.equal(FEST_CONFIG.schedule.slots[0].eventTitle, 'DRIVERS DUEL');
  assert.equal(FEST_CONFIG.schedule.slots[9].eventTitle, 'VALEDICTORY CEREMONY');

  // Head Coordinators include Cultural Secretary & Assistant Cultural Secretary
  assert.equal(
    FEST_CONFIG.headCoordinators.some(
      (c) =>
        c.name === 'Abhijith Manoj' &&
        c.role === 'Cultural Secretary' &&
        c.contact === '9345625509',
    ),
    true,
  );
  assert.equal(
    FEST_CONFIG.headCoordinators.some(
      (c) =>
        c.name === 'Pradeep' &&
        c.role === 'Assistant Cultural Secretary' &&
        c.contact === '9444073752',
    ),
    true,
  );

  const debate = FEST_CONFIG.events.find((e) => e.id === 'drivers-duel');
  assert.ok(debate);
  assert.deepEqual(debate.rules, [
    'It is a duo event.',
    'Time allotted: 2 minutes per speaker.',
    'The topic will be given on the spot with scope for formal & informal topics.',
    'The judging criteria will be announced on spot by the judge.',
    'Any form of vulgarity will lead to disqualification.',
    'The Judge’s decision will be final.',
  ]);
  assert.equal(
    debate.coordinators.some((c) => c.name === 'Abhijith' || c.contact === '9345625509'),
    false,
  );
  assert.equal(
    debate.coordinators.some((c) => c.name === 'Sathya' && c.contact === '9962279521'),
    true,
  );

  const leadership = FEST_CONFIG.managementAndFaculty.filter((p) => p.group === 'leadership');
  const faculty = FEST_CONFIG.managementAndFaculty.filter((p) => p.group === 'faculty');
  assert.deepEqual(
    leadership.map((p) => p.name),
    ['Dr. D. Jayaprakash', 'Capt. Dr. S. Santhosh Baboo', 'Shri. Ashok Kumar Mundhra'],
  );
  assert.deepEqual(
    faculty.map((p) => p.name),
    ['Dr. K. Tamilselvi', 'Mr. Balaji U'],
  );
});

test('schedule particle morph produces distinct reversible formations across scroll progress', () => {
  const seeds = generateScheduleMorphParticles(64);
  assert.equal(seeds.length, 64);

  const p0 = evaluateMorphParticle(seeds[5], 0, 0);
  const pMid = evaluateMorphParticle(seeds[5], 0.5, 0);
  const p1 = evaluateMorphParticle(seeds[5], 1, 0);

  for (const pt of [p0, pMid, p1]) {
    assert.ok(pt.x >= 0 && pt.x <= 1);
    assert.ok(pt.y >= 0 && pt.y <= 1);
    assert.ok(pt.alpha > 0 && pt.size > 0);
  }
  // Distinct positions across the 3 morph stages
  assert.ok(Math.hypot(pMid.x - p0.x, pMid.y - p0.y) > 0.01);
  assert.ok(Math.hypot(p1.x - pMid.x, p1.y - pMid.y) > 0.01);
  // Deterministic reversibility
  const p0Again = evaluateMorphParticle(seeds[5], 0, 0);
  assert.equal(p0Again.x, p0.x);
  assert.equal(p0Again.y, p0.y);
});

test('head coordinator rift state transitions cleanly through hold, collapse, and open phases', () => {
  const count = FEST_CONFIG.headCoordinators.length;
  assert.equal(count, 5);

  const start = computeRiftState(0, count);
  assert.equal(start.phase, 'hold');
  assert.equal(start.activeIndex, 0);
  assert.equal(start.riftIntensity, 0);

  // Segment 0 midpoint (0 -> 1 transition): collapse at 0.36/4, open at 0.64/4
  const collapsing = computeRiftState(0.36 / 4, count);
  assert.equal(collapsing.phase, 'collapse');
  assert.equal(collapsing.fromIndex, 0);
  assert.equal(collapsing.toIndex, 1);
  assert.ok(collapsing.collapseAmount > 0 && collapsing.collapseAmount < 1);
  assert.ok(collapsing.riftIntensity > 0);

  const opening = computeRiftState(0.64 / 4, count);
  assert.equal(opening.phase, 'open');
  assert.equal(opening.activeIndex, 1);
  assert.ok(opening.openAmount > 0 && opening.openAmount < 1);

  const end = computeRiftState(1, count);
  assert.equal(end.phase, 'hold');
  assert.equal(end.activeIndex, 4);
  assert.equal(end.riftIntensity, 0);

  const poly = buildPixelRiftClipPath(0.2, 1);
  assert.ok(poly.startsWith('polygon('));
  assert.equal(buildPixelRiftClipPath(1, 1), 'none');
});

test('global interaction physics tracks cursor inertia, bidirectional scroll velocity, and idle breathing', () => {
  const init = createInitialInteractionState(1440, 900);
  const down = stepInteractionPhysics(
    init,
    {
      targetCursorX: 1080,
      targetCursorY: 225,
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollY: 120,
      maxScrollY: 4000,
      lastActivityTimeMs: 1000,
      nowMs: 1016,
      dtSec: 0.016,
    },
    true,
  );
  assert.ok(down.cursorX > init.cursorX && down.cursorX < 1080);
  assert.ok(down.cursorSpeed > 0);
  assert.equal(down.scrollDirection, 1);
  assert.ok(down.scrollVelocity > 0);
  assert.equal(down.isIdle, false);

  // Reverse scroll upward produces negative velocity and direction -1
  const up = stepInteractionPhysics(
    down,
    {
      targetCursorX: 1080,
      targetCursorY: 225,
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollY: 20,
      maxScrollY: 4000,
      lastActivityTimeMs: 1016,
      nowMs: 1032,
      dtSec: 0.016,
    },
    true,
  );
  assert.ok(up.scrollVelocity < down.scrollVelocity);

  // Idle state triggers cleanly after > 2.2s without activity
  const idle = stepInteractionPhysics(
    up,
    {
      targetCursorX: up.cursorX,
      targetCursorY: up.cursorY,
      viewportWidth: 1440,
      viewportHeight: 900,
      scrollY: 20,
      maxScrollY: 4000,
      lastActivityTimeMs: 1000,
      nowMs: 5000,
      dtSec: 0.016,
    },
    true,
  );
  assert.equal(idle.isIdle, true);
  assert.ok(idle.idleBreath >= 0 && idle.idleBreath <= 1);
});

test('racetrack sector index and finale flag-to-logo morph state transition cleanly and reversibly', () => {
  assert.equal(CIRCUIT_SECTORS.length, 8);
  const idx = computeActiveSectorIndex([-900, -400, 120, 700, 1400, 2200, 3100, 4000], 220);
  assert.equal(idx, 2); // S3 EVENTS RING

  const flagPhase = computeFinaleMorphState(0.15);
  assert.equal(flagPhase.phase, 'flag');
  assert.equal(flagPhase.morphFactor, 0);
  assert.equal(flagPhase.scatterIntensity, 0);

  const midPhase = computeFinaleMorphState(0.59);
  assert.equal(midPhase.phase, 'fragmenting');
  assert.ok(midPhase.morphFactor > 0.4 && midPhase.morphFactor < 0.6);
  assert.ok(midPhase.scatterIntensity > 0.9);

  const logoPhase = computeFinaleMorphState(0.95);
  assert.equal(logoPhase.phase, 'logo');
  assert.equal(logoPhase.morphFactor, 1);
  assert.equal(logoPhase.scatterIntensity, 0);
});

test('agentic race schedule timeline drives robotic cursor, click pulses, and deterministic glyph decode', () => {
  assert.equal(scrambleDecodeText('POLE POSITION', 1, 2), 'POLE POSITION');
  const midDecode = scrambleDecodeText('POLE POSITION', 0.45, 2);
  assert.equal(midDecode.length, 'POLE POSITION'.length);
  assert.ok(midDecode.startsWith('POLE '));
  assert.notEqual(midDecode, 'POLE POSITION');

  const titles = FEST_CONFIG.schedule.slots.map((s) => s.eventTitle);
  const boot = computeAgenticTimeline(180, titles.length, titles);
  assert.equal(boot.phase, 'boot');
  assert.equal(boot.cursorVisible, true);
  assert.ok(boot.clickPulse > 0);

  const frame = computeAgenticTimeline(AGENTIC_BOOT_MS + 220, titles.length, titles);
  assert.equal(frame.phase, 'frame');
  assert.ok(frame.frameProgress > 0 && frame.frameProgress < 1);

  const buildingRow4 = computeAgenticTimeline(
    AGENTIC_BOOT_MS + AGENTIC_FRAME_MS + AGENTIC_ROW_STEP_MS * 3 + 100,
    titles.length,
    titles,
  );
  assert.equal(buildingRow4.phase, 'building');
  assert.equal(buildingRow4.activeRowIndex, 3);
  assert.equal(buildingRow4.cursorVisible, true);
  assert.ok(buildingRow4.clickPulse > 0);
  assert.equal(buildingRow4.rowProgress[0], 1);
  assert.equal(buildingRow4.rowProgress[9], 0);

  const done = computeAgenticTimeline(
    getAgenticTotalDurationMs(titles.length) + 100,
    titles.length,
    titles,
  );
  assert.equal(done.phase, 'complete');
  assert.equal(done.lockedCount, 10);
  assert.equal(done.cursorVisible, false);
  assert.ok(done.rowProgress.every((p) => p === 1));
});


