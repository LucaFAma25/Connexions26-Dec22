/**
 * Pure mathematical engine for the Horizontal 3D Circular Ring Event Carousel.
 * Computes card transforms along a horizontal circumference viewed from a slightly
 * elevated perspective, plus infinite shortest-path rotation and snapping.
 */

export interface RingCardPose {
  index: number;
  /** Angle around the ring in radians (0 = dead front facing viewer) */
  angleRad: number;
  /** Horizontal X offset in px */
  x: number;
  /** Vertical Y offset in px (subtle elevation perspective arc) */
  y: number;
  /** Depth Z coordinate in px (positive = front, negative = far back of ring) */
  z: number;
  /** RotateY in degrees so cards follow the curved circumference */
  rotateYDeg: number;
  /** Depth-attenuated opacity (0..1) */
  opacity: number;
  /** Depth-attenuated scale */
  scale: number;
  /** Depth-normalized focus factor (1 = front center, 0 = far rear) */
  focusFactor: number;
  /** Stacking z-index derived strictly from depth */
  zIndex: number;
}

const TWO_PI = Math.PI * 2;

/** Normalize an angle in radians to [-PI, PI). */
export function normalizeAngle(rad: number): number {
  let a = ((rad + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI;
  if (a === -Math.PI) a = Math.PI;
  return a;
}

/** Wrap an arbitrary integer index into [0, count - 1]. */
export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/**
 * Given the current continuous rotation angle (in radians) and a target item index,
 * returns the new continuous target angle via the shortest circular path.
 */
export function shortestAngleToIndex(
  currentRotationRad: number,
  targetIndex: number,
  count: number,
): number {
  if (count <= 0) return currentRotationRad;
  const step = TWO_PI / count;
  const desiredBase = -wrapIndex(targetIndex, count) * step;
  const delta = normalizeAngle(desiredBase - currentRotationRad);
  return currentRotationRad + delta;
}

/**
 * Given a continuous rotation angle, returns the nearest snapped index [0, count - 1].
 */
export function nearestIndexForRotation(
  rotationRad: number,
  count: number,
): number {
  if (count <= 0) return 0;
  const step = TWO_PI / count;
  const rawIndex = Math.round(-rotationRad / step);
  return wrapIndex(rawIndex, count);
}

/**
 * Compute horizontal circular ring 3D poses for all items.
 * Viewed from a slightly elevated angle: front cards sit slightly lower & closer,
 * back cards recede higher into depth along the ellipse of the ring.
 */
export function computeCircularRingPoses(
  count: number,
  rotationRad: number,
  radiusX: number,
  radiusZ: number,
  elevationTiltY = 48,
): RingCardPose[] {
  if (count <= 0) return [];
  const step = TWO_PI / count;
  const poses: RingCardPose[] = [];

  for (let i = 0; i < count; i++) {
    const rawAngle = i * step + rotationRad;
    const angleRad = normalizeAngle(rawAngle);

    // sin(0) = 0 (center X), cos(0) = +1 (front Z)
    const sinA = Math.sin(angleRad);
    const cosA = Math.cos(angleRad);

    const x = sinA * radiusX;
    const z = cosA * radiusZ;

    // Slightly elevated viewpoint: rear of ring appears higher (-y), front sits lower (+y)
    const y = cosA * elevationTiltY;

    // Cards orient tangentially along the circular circumference
    const rotateYDeg = (angleRad * 180) / Math.PI;

    // Focus factor: 1 at cosA = +1 (front), 0 at cosA = -1 (back)
    const focusFactor = (cosA + 1) * 0.5;

    // Gentle natural depth recession in scale and visibility
    const scale = 0.66 + 0.34 * Math.pow(focusFactor, 0.85);
    const opacity = 0.28 + 0.72 * Math.pow(focusFactor, 1.15);
    const zIndex = Math.round(100 + focusFactor * 200);

    poses.push({
      index: i,
      angleRad,
      x,
      y,
      z,
      rotateYDeg,
      opacity,
      scale,
      focusFactor,
      zIndex,
    });
  }

  return poses;
}
