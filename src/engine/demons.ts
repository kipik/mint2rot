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
  archiviste: {
    id: 'archiviste',
    circle: 4,
    name: 'L’Archiviste du Néant',
    title: 'Gardien des Reliques Oubliées',
    maxCohesion: 22,
    transgressionName: 'Décret d’Oubli',
    transgressionSummary:
      'Chaque tour, un sommet extérieur télégraphié subit l’Oubli : la relique alliée active y subit -1 Flux et +4 usure (ignoré par Perce-Sceau / Transmutation).',
    rewardEssence: 130,
    rewardGold: 80,
  },
};

export const EXPEDITION_DEMON_ORDER: DemonId[] = [
  'greffier',
  'tisserande',
  'falsificateur',
  'archiviste',
];

export function getDemonByCircle(circle: number): DemonProfile {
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
};

/**
 * Computes the deterministic Transgression state for a given turn and demon.
 */
export function buildTransgressionForTurn(
  demon: DemonProfile,
  turn: number,
  slots: WheelSlot[]
): TransgressionState {
  if (demon.id === 'greffier') {
    return {
      demonId: 'greffier',
      name: demon.transgressionName,
      description: demon.transgressionSummary,
      invertedInteriorId: null,
      falsifiedLink: null,
      oblivionVertex: null,
    };
  }

  if (demon.id === 'tisserande') {
    const active = turn % 2 === 0;
    const targetId = active ? (turn / 2 - 1) % 5 : null;
    return {
      demonId: 'tisserande',
      name: demon.transgressionName,
      description: active
        ? `Tour pair : affinités élémentaires inversées sur ${INTERIOR_LABELS[targetId!]} !`
        : 'Tour impair : aucune inversion active ce tour (prochaine inversion au tour pair).',
      invertedInteriorId: targetId,
      falsifiedLink: null,
      oblivionVertex: null,
    };
  }

  if (demon.id === 'archiviste') {
    const targetVertex = (turn - 1) % 5;
    return {
      demonId: 'archiviste',
      name: demon.transgressionName,
      description: `Sommet ${EXTERIOR_LABELS[targetVertex]} frappé d’Oubli : -1 Flux et +4 usure sur la relique alliée active.`,
      invertedInteriorId: null,
      falsifiedLink: null,
      oblivionVertex: targetVertex,
    };
  }

  // Le Falsificateur: targets a link connected to a vertex occupied by the player if possible,
  // or deterministic rotating vertex based on turn.
  const playerOccupied = slots.find((s) => s.playerRelic !== null);
  const targetVertex = playerOccupied
    ? playerOccupied.vertexId
    : (turn - 1) % 5;
  const direction: 'ccw' | 'cw' = turn % 2 === 1 ? 'ccw' : 'cw';
  const dirLabel = direction === 'ccw' ? 'Antihoraire' : 'Horaire';

  return {
    demonId: 'falsificateur',
    name: demon.transgressionName,
    description: `Liaison ${EXTERIOR_LABELS[targetVertex]} (${dirLabel}) falsifiée : flux allié -2 sur ce lien.`,
    invertedInteriorId: null,
    falsifiedLink: { vertexId: targetVertex, direction },
    oblivionVertex: null,
  };
}

/**
 * Deterministic enemy setup & turn planner.
 * At the start of every turn, the enemy locks and executes its deployment/reinforcement
 * on the board immediately so the player sees the exact board and 100% accurate preview
 * before taking their own actions.
 */
export function applyDeterministicEnemyTurnSetup(duel: DuelState): DuelState {
  const roster = DEMON_ROSTERS[duel.demon.id];
  const slots = duel.slots.map((s) => ({ ...s }));
  const intents: TelegraphedEnemyAction[] = [];
  let reserveIdx = duel.enemyReserveIndex;

  // Deterministic placement order per circle
  const targetVerticesByTurn: Record<DemonId, number[]> = {
    greffier: [1, 3, 0, 2, 4],
    tisserande: [4, 2, 0, 3, 1],
    falsificateur: [0, 2, 4, 1, 3],
    archiviste: [2, 0, 4, 1, 3],
  };

  const preferredOrder = targetVerticesByTurn[duel.demon.id];
  const emptyVertices = preferredOrder.filter((v) => slots[v].enemyRelic === null);

  // Deploy 1 enemy relic per turn (or 2 on turn 1 for circle >= 2) up to 2/3/4 active enemy relics
  const activeEnemyCount = slots.filter((s) => s.enemyRelic !== null).length;
  const maxActive = duel.circle >= 4 ? 4 : duel.circle === 1 ? 2 : 3;
  const deploymentsThisTurn =
    duel.turn === 1 && duel.circle >= 2 ? 2 : 1;

  let deployed = 0;
  while (
    deployed < deploymentsThisTurn &&
    activeEnemyCount + deployed < maxActive &&
    emptyVertices.length > 0
  ) {
    const vertex = emptyVertices.shift()!;
    const template = roster[reserveIdx % roster.length];
    reserveIdx += 1;

    const newEnemyRelic: EnemyRelic = {
      ...template,
      id: `enemy-${duel.demon.id}-t${duel.turn}-${deployed}`,
    };

    slots[vertex] = {
      ...slots[vertex],
      enemyRelic: newEnemyRelic,
    };

    intents.push({
      kind: 'deploy',
      description: `Déploie ${newEnemyRelic.name} en ${EXTERIOR_LABELS[vertex]}`,
      targetVertex: vertex,
      relicName: newEnemyRelic.name,
      element: newEnemyRelic.element,
      flowCCW: newEnemyRelic.flowCCW,
      flowCW: newEnemyRelic.flowCW,
    });

    deployed += 1;
  }

  // If no new deployment occurred, enemy reinforces an existing relic (+1 pressure) or shifts
  if (deployed === 0) {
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
        description: `Exalte ${boosted.name} en ${EXTERIOR_LABELS[pick.vertexId]} (+1 Flux)`,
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
