import type { Element } from './types';

export interface ElementMeta {
  id: Element;
  label: string;
  color: string;
  glowColor: string;
  badgeBg: string;
  friendly: Element[];
  opposed: Element[];
  summary: string;
}

export const ELEMENTS: Record<Element, ElementMeta> = {
  feu: {
    id: 'feu',
    label: 'Feu',
    color: '#ef5b43',
    glowColor: 'rgba(239, 91, 67, 0.55)',
    badgeBg: 'rgba(239, 91, 67, 0.16)',
    friendly: ['feu', 'air'],
    opposed: ['eau'],
    summary: 'Allié : Air · Opposé : Eau',
  },
  air: {
    id: 'air',
    label: 'Air',
    color: '#6ec8e8',
    glowColor: 'rgba(110, 200, 232, 0.55)',
    badgeBg: 'rgba(110, 200, 232, 0.16)',
    friendly: ['air', 'feu'],
    opposed: ['terre'],
    summary: 'Allié : Feu · Opposé : Terre',
  },
  eau: {
    id: 'eau',
    label: 'Eau',
    color: '#4c8df6',
    glowColor: 'rgba(76, 141, 246, 0.55)',
    badgeBg: 'rgba(76, 141, 246, 0.16)',
    friendly: ['eau', 'terre'],
    opposed: ['feu'],
    summary: 'Allié : Terre · Opposé : Feu',
  },
  terre: {
    id: 'terre',
    label: 'Terre',
    color: '#8ab85c',
    glowColor: 'rgba(138, 184, 92, 0.55)',
    badgeBg: 'rgba(138, 184, 92, 0.16)',
    friendly: ['terre', 'eau'],
    opposed: ['air'],
    summary: 'Allié : Eau · Opposé : Air',
  },
  ether: {
    id: 'ether',
    label: 'Éther',
    color: '#b388ff',
    glowColor: 'rgba(179, 136, 255, 0.6)',
    badgeBg: 'rgba(179, 136, 255, 0.18)',
    friendly: ['ether'],
    opposed: [],
    summary: 'Neutre universel · +1 Flux à l’Éveil',
  },
};

export type ResonanceKind = 'friendly' | 'opposed' | 'neutral' | 'ether';

export interface ResonanceEvaluation {
  kind: ResonanceKind;
  fluxDelta: number;
  wearDelta: number; // negative reduces wear, positive increases wear
}

/**
 * Computes elemental resonance between a relic's element and an interior point's element.
 * When `inverted` is true (La Tisserande's transgression), friendly and opposed effects swap.
 */
export function evaluateResonance(
  relicElement: Element,
  pointElement: Element,
  isAwakened: boolean,
  inverted: boolean = false
): ResonanceEvaluation {
  if (relicElement === 'ether') {
    const etherBonus = isAwakened ? 1 : 0;
    const matchBonus = pointElement === 'ether' ? (inverted ? -1 : 1) : 0;
    const wearDelta = pointElement === 'ether' ? (inverted ? 3 : -2) : 0;
    return {
      kind: inverted && pointElement === 'ether' ? 'opposed' : 'ether',
      fluxDelta: etherBonus + matchBonus,
      wearDelta,
    };
  }

  const meta = ELEMENTS[relicElement];
  const isExactMatch = relicElement === pointElement;
  const isFriendly = meta.friendly.includes(pointElement);
  const isOpposed = meta.opposed.includes(pointElement);

  if (inverted) {
    if (isFriendly) {
      return { kind: 'opposed', fluxDelta: -1, wearDelta: 3 };
    }
    if (isOpposed) {
      return { kind: 'friendly', fluxDelta: 1, wearDelta: -2 };
    }
    return { kind: 'neutral', fluxDelta: 0, wearDelta: 0 };
  }

  if (isFriendly) {
    return {
      kind: 'friendly',
      fluxDelta: 1,
      wearDelta: isExactMatch ? -2 : 0,
    };
  }

  if (isOpposed) {
    return {
      kind: 'opposed',
      fluxDelta: -1,
      wearDelta: 3,
    };
  }

  return { kind: 'neutral', fluxDelta: 0, wearDelta: 0 };
}
