import { getPactProfile } from './pacts';
import { EXTERIOR_LABELS, INTERIOR_LABELS } from './topology';
import type {
  DemonId,
  DemonProfile,
  DuelState,
  EnemyRelic,
  TelegraphedEnemyAction,
  TransgressionState,
  WheelSlot,
} from './types';

export function formatCircleName(circle: number): string {
  switch (circle) {
    case 1:
      return 'Premier Cercle';
    case 2:
      return 'Deuxième Cercle';
    case 3:
      return 'Troisième Cercle';
    case 4:
      return 'Quatrième Cercle';
    default:
      return `${circle}e Cercle`;
  }
}

export function formatCircleShort(circle: number): string {
  switch (circle) {
    case 1:
      return 'Ier Cercle';
    case 2:
      return 'IIe Cercle';
    case 3:
      return 'IIIe Cercle';
    case 4:
      return 'IVe Cercle';
    default:
      return `${circle}e Cercle`;
  }
}

export const DEMONS: Record<DemonId, DemonProfile> = {
  greffier: {
    id: 'greffier',
    circle: 1,
    name: 'Le Greffier Cendré',
    title: 'Archiviste des Dettes Scellées',
    maxCohesion: 10,
    transgressionName: 'Encre Corrosive',
    transgressionSummary:
      'Chaque Friction face à une relique du Greffier inflige +1 Souillure aux reliques alliées actives (non en veille).',
    rewardEssence: 45,
    rewardGold: 20,
  },
  encenseur: {
    id: 'encenseur',
    circle: 1,
    name: 'L’Encenseur de Cendre',
    title: 'Prêtre des Fumées Suffocantes',
    maxCohesion: 11,
    transgressionName: 'Encens Suffocant',
    transgressionSummary:
      'Chaque tour, un point intérieur télégraphié est étouffé : votre poussée positive y est plafonnée à +1, sauf si une relique alliée Éveillée l’alimente.',
    rewardEssence: 50,
    rewardGold: 22,
  },
  tisserande: {
    id: 'tisserande',
    circle: 2,
    name: 'La Tisserande d’Éther',
    title: 'Fileuse des Lignes Inverses',
    maxCohesion: 15,
    transgressionName: 'Inversion de Flux',
    transgressionSummary:
      'Aux tours pairs, la Tisserande inverse les affinités élémentaires sur un point intérieur télégraphié.',
    rewardEssence: 65,
    rewardGold: 35,
  },
  verrier: {
    id: 'verrier',
    circle: 2,
    name: 'Le Verrier d’Obsidienne',
    title: 'Souffleur des Éclats Cristallins',
    maxCohesion: 15,
    transgressionName: 'Résonance Cristalline',
    transgressionSummary:
      'Chaque tour, un sommet extérieur télégraphié vibre : une relique Scellée y subit une lourde usure, mais une relique Éveillée ou sublimée à l’Or Philosophal y gagne +1 Flux.',
    rewardEssence: 70,
    rewardGold: 38,
  },
  falsificateur: {
    id: 'falsificateur',
    circle: 3,
    name: 'Le Falsificateur',
    title: 'Seigneur des Faux Sceaux',
    maxCohesion: 18,
    transgressionName: 'Sceau Falsifié',
    transgressionSummary:
      'Chaque tour, une liaison E→I télégraphiée est falsifiée : le flux allié qui l’emprunte subit un siphon de -2.',
    rewardEssence: 90,
    rewardGold: 55,
  },
  collecteur: {
    id: 'collecteur',
    circle: 3,
    name: 'Le Collecteur de Dîme',
    title: 'Usurier des Âmes Endettées',
    maxCohesion: 19,
    transgressionName: 'Dîme Sanglante',
    transgressionSummary:
      'Chaque tour, un point intérieur télégraphié exige tribut : dominez-le ou envoyez-y au moins 1 Flux allié, sinon subissez 1 dégât direct de Cohésion.',
    rewardEssence: 95,
    rewardGold: 60,
  },
  archiviste: {
    id: 'archiviste',
    circle: 4,
    name: 'L’Archiviste du Néant',
    title: 'Gardien des Reliques Oubliées',
    maxCohesion: 22,
    transgressionName: 'Décret d’Oubli',
    transgressionSummary:
      'Chaque tour, un sommet extérieur télégraphié subit l’Oubli : la relique alliée active y subit -1 Flux et une usure accrue (ignoré par Perce-Sceau / Transmutation).',
    rewardEssence: 130,
    rewardGold: 80,
  },
  horloger: {
    id: 'horloger',
    circle: 4,
    name: 'L’Horloger Astral',
    title: 'Architecte du Dernier Pendule',
    maxCohesion: 24,
    transgressionName: 'Engrenage Céleste',
    transgressionSummary:
      'Chaque tour, un sommet extérieur subit le Pendule (+1 Flux Horaire ennemi, -1 Antihoraire allié et usure accrue). Tous les 3 tours, les reliques ennemies gagnent Relais +1 Horaire.',
    rewardEssence: 140,
    rewardGold: 85,
  },
};

export const EXPEDITION_DEMON_ORDER: DemonId[] = [
  'greffier',
  'tisserande',
  'falsificateur',
  'archiviste',
];

export const CIRCLE_DEMON_POOLS: Record<number, [DemonId, DemonId]> = {
  1: ['greffier', 'encenseur'],
  2: ['tisserande', 'verrier'],
  3: ['falsificateur', 'collecteur'],
  4: ['archiviste', 'horloger'],
};

export const ALL_DEMONS_ORDERED: DemonProfile[] = [
  DEMONS.greffier,
  DEMONS.encenseur,
  DEMONS.tisserande,
  DEMONS.verrier,
  DEMONS.falsificateur,
  DEMONS.collecteur,
  DEMONS.archiviste,
  DEMONS.horloger,
];

/**
 * Deterministically computes the 4 Circle Guardians for a given expedition seed.
 * - seed 0 always yields the classic 4 guardians: [greffier, tisserande, falsificateur, archiviste].
 * - incrementing seed steps by coprime 11 (mod 16) so every 16 seeds visits all 16 combinations cleanly.
 */
export function getExpeditionDemons(seed: number): DemonId[] {
  const normalized = Math.abs(Math.floor(seed));
  const mask = (normalized * 11) % 16;
  return [1, 2, 3, 4].map((circle, idx) => {
    const pool = CIRCLE_DEMON_POOLS[circle];
    const bit = (mask >> idx) & 1;
    return pool[bit];
  });
}

export function getDemonByCircle(
  circle: number,
  demonIdOrSeed?: DemonId | number
): DemonProfile {
  if (typeof demonIdOrSeed === 'string' && DEMONS[demonIdOrSeed]) {
    return DEMONS[demonIdOrSeed];
  }
  if (typeof demonIdOrSeed === 'number') {
    const route = getExpeditionDemons(demonIdOrSeed);
    const clampedIdx = Math.max(0, Math.min(route.length - 1, circle - 1));
    return DEMONS[route[clampedIdx]];
  }
  const id =
    EXPEDITION_DEMON_ORDER[
      Math.max(0, Math.min(EXPEDITION_DEMON_ORDER.length - 1, circle - 1))
    ];
  return DEMONS[id];
}

const DEMON_ROSTERS: Record<DemonId, Omit<EnemyRelic, 'id'>[]> = {
  greffier: [
    {
      name: 'Plume de Plomb',
      element: 'terre',
      flowCCW: 2,
      flowCW: 1,
      awakened: false,
      integrity: 80,
      maxIntegrity: 80,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'ancre', value: 1 },
    },
    {
      name: 'Registre de Suie',
      element: 'feu',
      flowCCW: 1,
      flowCW: 2,
      awakened: false,
      integrity: 75,
      maxIntegrity: 75,
      relayPower: 0,
      relayDirection: 'none',
    },
    {
      name: 'Tampon d’Obsidienne',
      element: 'eau',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 45,
      maxIntegrity: 80,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'fiel', value: 1 },
    },
    {
      name: 'Billet Raturé',
      element: 'air',
      flowCCW: 2,
      flowCW: 1,
      awakened: false,
      integrity: 70,
      maxIntegrity: 70,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'perce_sceau' },
    },
  ],
  encenseur: [
    {
      name: 'Thuriféraire Noir',
      element: 'feu',
      flowCCW: 2,
      flowCW: 1,
      awakened: false,
      integrity: 80,
      maxIntegrity: 80,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'ancre', value: 1 },
    },
    {
      name: 'Volute Suffocante',
      element: 'air',
      flowCCW: 1,
      flowCW: 2,
      awakened: false,
      integrity: 75,
      maxIntegrity: 75,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'symbiose', value: 1 },
    },
    {
      name: 'Charbon Liturgique',
      element: 'terre',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 46,
      maxIntegrity: 80,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'fiel', value: 1 },
    },
    {
      name: 'Clochette de Suie',
      element: 'ether',
      flowCCW: 1,
      flowCW: 2,
      awakened: false,
      integrity: 72,
      maxIntegrity: 72,
      relayPower: 0,
      relayDirection: 'none',
    },
  ],
  tisserande: [
    {
      name: 'Fuseau Astral',
      element: 'ether',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 48,
      maxIntegrity: 85,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'symbiose', value: 1 },
    },
    {
      name: 'Bobine de Brume',
      element: 'air',
      flowCCW: 1,
      flowCW: 3,
      awakened: false,
      integrity: 78,
      maxIntegrity: 78,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'perce_sceau' },
    },
    {
      name: 'Trame Glacée',
      element: 'eau',
      flowCCW: 3,
      flowCW: 1,
      awakened: true,
      integrity: 42,
      maxIntegrity: 80,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'ancre', value: 1 },
    },
    {
      name: 'Navette d’Ambre',
      element: 'feu',
      flowCCW: 2,
      flowCW: 2,
      awakened: false,
      integrity: 75,
      maxIntegrity: 75,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'miroir', value: 1 },
    },
  ],
  verrier: [
    {
      name: 'Prisme Volcanique',
      element: 'feu',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 46,
      maxIntegrity: 85,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'miroir', value: 1 },
    },
    {
      name: 'Canne de Souffleur',
      element: 'air',
      flowCCW: 3,
      flowCW: 1,
      awakened: false,
      integrity: 78,
      maxIntegrity: 78,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'perce_sceau' },
    },
    {
      name: 'Lentille Fendue',
      element: 'eau',
      flowCCW: 1,
      flowCW: 3,
      awakened: true,
      integrity: 44,
      maxIntegrity: 80,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'siphon', value: 1 },
    },
    {
      name: 'Éclat de Silice',
      element: 'terre',
      flowCCW: 2,
      flowCW: 2,
      awakened: false,
      integrity: 80,
      maxIntegrity: 80,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'ancre', value: 1 },
    },
  ],
  falsificateur: [
    {
      name: 'Contre-Sceau Doré',
      element: 'ether',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 45,
      maxIntegrity: 90,
      relayPower: 1,
      relayDirection: 'both',
      ability: { keyword: 'miroir', value: 2 },
    },
    {
      name: 'Parjure d’Airain',
      element: 'feu',
      flowCCW: 3,
      flowCW: 1,
      awakened: true,
      integrity: 40,
      maxIntegrity: 85,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'siphon', value: 1 },
    },
    {
      name: 'Serment Creux',
      element: 'terre',
      flowCCW: 1,
      flowCW: 3,
      awakened: true,
      integrity: 44,
      maxIntegrity: 85,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'ancre', value: 2 },
    },
    {
      name: 'Bague de Cendre',
      element: 'air',
      flowCCW: 2,
      flowCW: 2,
      awakened: false,
      integrity: 80,
      maxIntegrity: 80,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'symbiose', value: 1 },
    },
  ],
  collecteur: [
    {
      name: 'Balance d’Usure',
      element: 'terre',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 45,
      maxIntegrity: 90,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'ancre', value: 2 },
    },
    {
      name: 'Registre Sanguin',
      element: 'eau',
      flowCCW: 2,
      flowCW: 3,
      awakened: true,
      integrity: 42,
      maxIntegrity: 85,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'siphon', value: 1 },
    },
    {
      name: ' Coffret d’Obole',
      element: 'feu',
      flowCCW: 3,
      flowCW: 1,
      awakened: true,
      integrity: 44,
      maxIntegrity: 85,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'fiel', value: 1 },
    },
    {
      name: 'Chaîne de Créance',
      element: 'ether',
      flowCCW: 2,
      flowCW: 2,
      awakened: false,
      integrity: 82,
      maxIntegrity: 82,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'symbiose', value: 1 },
    },
  ],
  archiviste: [
    {
      name: 'Codex du Néant',
      element: 'ether',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 45,
      maxIntegrity: 95,
      relayPower: 1,
      relayDirection: 'both',
      ability: { keyword: 'miroir', value: 2 },
    },
    {
      name: 'Balance d’Os',
      element: 'terre',
      flowCCW: 2,
      flowCW: 3,
      awakened: true,
      integrity: 44,
      maxIntegrity: 90,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'ancre', value: 2 },
    },
    {
      name: 'Sceau de Cendre',
      element: 'eau',
      flowCCW: 3,
      flowCW: 1,
      awakened: true,
      integrity: 42,
      maxIntegrity: 90,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'fiel', value: 2 },
    },
    {
      name: 'Clé du Vide',
      element: 'feu',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 46,
      maxIntegrity: 90,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'siphon', value: 1 },
    },
  ],
  horloger: [
    {
      name: 'Pendule Zénithal',
      element: 'ether',
      flowCCW: 2,
      flowCW: 3,
      awakened: true,
      integrity: 45,
      maxIntegrity: 95,
      relayPower: 1,
      relayDirection: 'cw',
      ability: { keyword: 'symbiose', value: 1 },
    },
    {
      name: 'Rouage Solaire',
      element: 'feu',
      flowCCW: 2,
      flowCW: 2,
      awakened: true,
      integrity: 44,
      maxIntegrity: 90,
      relayPower: 1,
      relayDirection: 'both',
      ability: { keyword: 'perce_sceau' },
    },
    {
      name: 'Échappement Noir',
      element: 'air',
      flowCCW: 1,
      flowCW: 3,
      awakened: true,
      integrity: 43,
      maxIntegrity: 90,
      relayPower: 0,
      relayDirection: 'none',
      ability: { keyword: 'miroir', value: 2 },
    },
    {
      name: 'Cadran de Plomb',
      element: 'terre',
      flowCCW: 3,
      flowCW: 2,
      awakened: true,
      integrity: 46,
      maxIntegrity: 92,
      relayPower: 1,
      relayDirection: 'ccw',
      ability: { keyword: 'ancre', value: 2 },
    },
  ],
};

export function createBaseTransgression(demon: DemonProfile): TransgressionState {
  return {
    demonId: demon.id,
    name: demon.transgressionName,
    description: demon.transgressionSummary,
    invertedInteriorId: null,
    falsifiedLink: null,
    oblivionVertex: null,
    smotheredInteriorId: null,
    brittleVertex: null,
    titheInteriorId: null,
    clockworkVertex: null,
  };
}

/**
 * Computes the deterministic Transgression state for a given turn and demon.
 */
export function buildTransgressionForTurn(
  demon: DemonProfile,
  turn: number,
  slots: WheelSlot[]
): TransgressionState {
  const base = createBaseTransgression(demon);

  switch (demon.id) {
    case 'greffier':
      return base;

    case 'encenseur': {
      const targetId = (turn - 1) % 5;
      return {
        ...base,
        description: `Point ${INTERIOR_LABELS[targetId]} étouffé : poussée positive plafonnée à +1 (ignoré si alimenté par une relique Éveillée).`,
        smotheredInteriorId: targetId,
      };
    }

    case 'tisserande': {
      const active = turn % 2 === 0;
      const targetId = active ? (turn / 2 - 1) % 5 : null;
      return {
        ...base,
        description: active
          ? `Tour pair : affinités élémentaires inversées sur ${INTERIOR_LABELS[targetId!]} !`
          : 'Tour impair : aucune inversion active ce tour (prochaine inversion au tour pair).',
        invertedInteriorId: targetId,
      };
    }

    case 'verrier': {
      const targetVertex = ((turn - 1) * 2) % 5;
      return {
        ...base,
        description: `Sommet ${EXTERIOR_LABELS[targetVertex]} cristallisé : lourde usure sur relique Scellée, ou +1 Flux sur relique Éveillée / Or Philosophal.`,
        brittleVertex: targetVertex,
      };
    }

    case 'falsificateur': {
      const playerOccupied = slots.find((s) => s.playerRelic !== null);
      const targetVertex = playerOccupied
        ? playerOccupied.vertexId
        : (turn - 1) % 5;
      const direction: 'ccw' | 'cw' = turn % 2 === 1 ? 'ccw' : 'cw';
      const dirLabel = direction === 'ccw' ? 'Antihoraire' : 'Horaire';

      return {
        ...base,
        description: `Liaison ${EXTERIOR_LABELS[targetVertex]} (${dirLabel}) falsifiée : flux allié -2 sur ce lien.`,
        falsifiedLink: { vertexId: targetVertex, direction },
      };
    }

    case 'collecteur': {
      const targetId = (turn + 1) % 5;
      return {
        ...base,
        description: `Dîme sur ${INTERIOR_LABELS[targetId]} : dominez ce point ou envoyez-y ≥ 1 Flux allié, sinon subissez 1 dégât direct de Cohésion.`,
        titheInteriorId: targetId,
      };
    }

    case 'archiviste': {
      const targetVertex = (turn - 1) % 5;
      return {
        ...base,
        description: `Sommet ${EXTERIOR_LABELS[targetVertex]} frappé d’Oubli : -1 Flux et usure accrue sur la relique alliée active.`,
        oblivionVertex: targetVertex,
      };
    }

    case 'horloger': {
      const targetVertex = ((turn - 1) * 3) % 5;
      const surge = turn % 3 === 0;
      return {
        ...base,
        description: `Pendule en ${EXTERIOR_LABELS[targetVertex]} (+1 Horaire ennemi, -1 Antihoraire allié, usure accrue)${
          surge
            ? ' · SURTENSION (Tour 3×) : Relais Horaire +1 sur toutes les reliques ennemies !'
            : ` · Surtension horaire au tour ${turn + (3 - (turn % 3))}.`
        }`,
        clockworkVertex: targetVertex,
      };
    }
  }
}

/**
 * Deterministic enemy setup & turn planner.
 * At the start of every turn, the enemy locks and executes its deployment/reinforcement
 * on the board immediately so the player sees the exact board and 100% accurate preview
 * before taking their own actions.
 */
export function applyDeterministicEnemyTurnSetup(duel: DuelState): DuelState {
  const pact = getPactProfile(duel.pactLevel ?? 0);
  const roster = DEMON_ROSTERS[duel.demon.id];
  const slots = duel.slots.map((s) => ({ ...s }));
  const intents: TelegraphedEnemyAction[] = [];
  let reserveIdx = duel.enemyReserveIndex;

  const targetVerticesByTurn: Record<DemonId, number[]> = {
    greffier: [1, 3, 0, 2, 4],
    encenseur: [0, 2, 4, 1, 3],
    tisserande: [4, 2, 0, 3, 1],
    verrier: [1, 4, 2, 0, 3],
    falsificateur: [0, 2, 4, 1, 3],
    collecteur: [3, 1, 4, 2, 0],
    archiviste: [2, 0, 4, 1, 3],
    horloger: [0, 3, 1, 4, 2],
  };

  const preferredOrder = targetVerticesByTurn[duel.demon.id];
  const emptyVertices = preferredOrder.filter((v) => slots[v].enemyRelic === null);

  const activeEnemyCount = slots.filter((s) => s.enemyRelic !== null).length;
  const baseMaxActive = duel.circle >= 4 ? 4 : duel.circle === 1 ? 2 : 3;
  const maxActive =
    duel.circle === 1 && pact.circle1DoubleDeploy
      ? Math.max(3, baseMaxActive)
      : baseMaxActive;

  const deploymentsThisTurn =
    duel.turn === 1 && (duel.circle >= 2 || pact.circle1DoubleDeploy) ? 2 : 1;

  let deployed = 0;
  while (
    deployed < deploymentsThisTurn &&
    activeEnemyCount + deployed < maxActive &&
    emptyVertices.length > 0
  ) {
    const vertex = emptyVertices.shift()!;
    const template = roster[reserveIdx % roster.length];
    reserveIdx += 1;

    const forceAwaken =
      pact.firstEnemyAwakened && duel.turn === 1 && deployed === 0;

    const newEnemyRelic: EnemyRelic = {
      ...template,
      name: template.name.trim(),
      awakened: template.awakened || forceAwaken,
      id: `enemy-${duel.demon.id}-t${duel.turn}-${deployed}`,
    };

    slots[vertex] = {
      ...slots[vertex],
      enemyRelic: newEnemyRelic,
    };

    intents.push({
      kind: 'deploy',
      description: `Déploie ${newEnemyRelic.name}${forceAwaken && !template.awakened ? ' (Éveillée · Pacte III)' : ''} en ${EXTERIOR_LABELS[vertex]}`,
      targetVertex: vertex,
      relicName: newEnemyRelic.name,
      element: newEnemyRelic.element,
      flowCCW: newEnemyRelic.flowCCW,
      flowCW: newEnemyRelic.flowCW,
    });

    deployed += 1;
  }

  // Reinforce when no new deployment occurred OR when Pact V auto-exalt triggers from Turn 3+
  const shouldExalt =
    deployed === 0 || (pact.turn3AutoExalt && duel.turn >= 3);

  if (shouldExalt) {
    const occupied = slots.filter((s) => s.enemyRelic !== null);
    if (occupied.length > 0) {
      const pick = occupied[(duel.turn - 1) % occupied.length];
      const er = pick.enemyRelic!;
      const boosted: EnemyRelic = {
        ...er,
        awakened: true,
        flowCCW: er.flowCCW + (duel.turn % 2 === 1 ? 1 : 0),
        flowCW: er.flowCW + (duel.turn % 2 === 0 ? 1 : 0),
      };
      slots[pick.vertexId] = {
        ...slots[pick.vertexId],
        enemyRelic: boosted,
      };
      intents.push({
        kind: 'reinforce',
        description: `Exalte ${boosted.name} en ${EXTERIOR_LABELS[pick.vertexId]} (+1 Flux${deployed > 0 ? ' · Pacte V' : ''})`,
        targetVertex: pick.vertexId,
        relicName: boosted.name,
        element: boosted.element,
        flowCCW: boosted.flowCCW,
        flowCW: boosted.flowCW,
      });
    }
  }

  const transgression = buildTransgressionForTurn(duel.demon, duel.turn, slots);

  return {
    ...duel,
    slots,
    enemyReserveIndex: reserveIdx,
    enemyIntents: intents,
    transgression,
  };
}
