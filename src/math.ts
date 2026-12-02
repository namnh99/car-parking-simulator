/** Small pure math helpers. No simulation state lives here. */

import type { Aabb, Vec2 } from "./types";

/** Clip a convex polygon to a horizontal wall slab, including its boundaries. */
export function clipToYBand(polygon: Vec2[], minY: number, maxY: number): Vec2[] {
  let result = polygon;
  for (const [boundary, direction] of [[minY, 1], [maxY, -1]]) {
    const input = result;
    result = [];
    for (let i = 0; i < input.length; i++) {
      const a = input[i];
      const b = input[(i + 1) % input.length];
      const aInside = (a.y - boundary) * direction >= 0;
      const bInside = (b.y - boundary) * direction >= 0;
      if (aInside) result.push(a);
      if (aInside !== bInside) {
        const fraction = (boundary - a.y) / (b.y - a.y);
        result.push({ x: a.x + fraction * (b.x - a.x), y: boundary });
      }
    }
  }
  return result;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Move `current` towards `target` by at most `maxDelta`. */
export function moveToward(current: number, target: number, maxDelta: number): number {
  const delta = target - current;
  if (Math.abs(delta) <= maxDelta) return target;
  return current + Math.sign(delta) * maxDelta;
}

/** Normalise an angle to `[0, 2*PI)`. */
export function wrapTwoPi(angle: number): number {
  const twoPi = Math.PI * 2;
  return ((angle % twoPi) + twoPi) % twoPi;
}

export function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * Format a number with up to `decimals` places, trimming trailing zeros so
 * 4.200 prints as "4.2" while 4.275 stays "4.275".
 */
export function formatNumber(value: number, decimals = 3): string {
  if (!Number.isFinite(value)) return "0";
  const fixed = value.toFixed(decimals);
  if (!fixed.includes(".")) return fixed;
  const trimmed = fixed.replace(/0+$/, "").replace(/\.$/, "");
  return trimmed === "" || trimmed === "-0" ? "0" : trimmed;
}

/**
 * Separating Axis Theorem test between a convex polygon (a car body, tyre or
 * mirror outline) and an axis-aligned box (a wall or kerb). The candidate
 * axes are world X, world Y and every polygon edge normal. Touching counts as
 * intersecting, so a car resting against a wall is treated as in contact.
 */
export function convexIntersectsAabb(polygon: ReadonlyArray<Vec2>, box: Aabb): boolean {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  if (maxX < box.minX || minX > box.maxX || maxY < box.minY || minY > box.maxY) return false;

  const boxCenterX = (box.minX + box.maxX) / 2;
  const boxCenterY = (box.minY + box.maxY) / 2;
  const boxHalfX = (box.maxX - box.minX) / 2;
  const boxHalfY = (box.maxY - box.minY) / 2;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const axisX = a.y - b.y;
    const axisY = b.x - a.x;
    if (axisX === 0 && axisY === 0) continue;
    let low = Infinity;
    let high = -Infinity;
    for (const p of polygon) {
      const projection = p.x * axisX + p.y * axisY;
      if (projection < low) low = projection;
      if (projection > high) high = projection;
    }
    const boxCenter = boxCenterX * axisX + boxCenterY * axisY;
    const boxRadius = Math.abs(axisX) * boxHalfX + Math.abs(axisY) * boxHalfY;
    if (high < boxCenter - boxRadius || low > boxCenter + boxRadius) return false;
  }
  return true;
}
