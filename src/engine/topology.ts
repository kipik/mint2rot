import type { Element, InteriorPointState, WheelSlot } from './types';

export const INTERIOR_ELEMENTS: Element[] = ['feu', 'air', 'eau', 'terre', 'ether'];

export const EXTERIOR_LABELS = ['E1', 'E2', 'E3', 'E4', 'E5'] as const;
export const INTERIOR_LABELS = ['I1', 'I2', 'I3', 'I4', 'I5'] as const;

/**
 * Each exterior vertex E_k (0..4) connects to two interior points:
 * - CCW (antihoraire): I_k
 * - CW  (horaire):     I_{(k+1) % 5}
 */
export function getConnectedInteriorIds(vertexId: number): { ccw: number; cw: number } {
  const ccw = ((vertexId % 5) + 5) % 5;
  const cw = (ccw + 1) % 5;
  return { ccw, cw };
}

/**
 * Interior ring connections: I_k connects to I_{(k+4)%5} (CCW) and I_{(k+1)%5} (CW)
 */
export function getRelayTarget(interiorId: number, direction: 'ccw' | 'cw'): number {
  if (direction === 'ccw') {
    return (interiorId + 4) % 5;
  }
  return (interiorId + 1) % 5;
}

export function createInitialInteriorPoints(): InteriorPointState[] {
  return INTERIOR_ELEMENTS.map((element, id) => ({
    id,
    element,
    gauge: 0,
    owner: 'neutral',
  }));
}

export function createInitialWheelSlots(): WheelSlot[] {
  return [0, 1, 2, 3, 4].map((vertexId) => ({
    vertexId,
    playerRelic: null,
    enemyRelic: null,
  }));
}

export interface Point2D {
  x: number;
  y: number;
}

export const WHEEL_CENTER: Point2D = { x: 300, y: 300 };
export const EXTERIOR_RADIUS = 218;
export const INTERIOR_RADIUS = 108;

/**
 * Precomputed SVG positions inside a 600x600 viewBox.
 * E1 sits at top (angle -90°); I1 sits at -126° and I2 at -54°
 * so E_k cleanly sits symmetrically between I_k (CCW) and I_{(k+1)%5} (CW).
 */
export function getExteriorCoord(vertexId: number): Point2D {
  const angleDeg = -90 + vertexId * 72;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: WHEEL_CENTER.x + EXTERIOR_RADIUS * Math.cos(rad),
    y: WHEEL_CENTER.y + EXTERIOR_RADIUS * Math.sin(rad),
  };
}

export function getInteriorCoord(interiorId: number): Point2D {
  const angleDeg = -126 + interiorId * 72;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: WHEEL_CENTER.x + INTERIOR_RADIUS * Math.cos(rad),
    y: WHEEL_CENTER.y + INTERIOR_RADIUS * Math.sin(rad),
  };
}
