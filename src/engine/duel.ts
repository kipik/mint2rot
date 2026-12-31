import {
  applyDeterministicEnemyTurnSetup,
  createBaseTransgression,
  formatCircleName,
  getDemonByCircle,
} from './demons';
import { clampPactLevel, scaleDemonCohesionForPact } from './pacts';
import { cloneRelic } from './relics';
import { simulateTurn } from './simulation';
import {
  createInitialInteriorPoints,
  createInitialWheelSlots,
  EXTERIOR_LABELS,
} from './topology';
import {
  isAwakenedIntegrity,
  type DemonId,
  type DemonologistSealId,
  type DuelActionSnapshot,
  type DuelState,
  type GrimoireEntry,
  type RelicInstance,
  type WheelSlot,
} from './types';

export const DUEL_MAX_PA = 3;

export interface CreateDuelOptions {
  demonId?: DemonId;
  pactLevel?: number;
  sealId?: DemonologistSealId | null;
}

function cloneSlots(slots: WheelSlot[]): WheelSlot[] {
  return slots.map((s) => ({
    ...s,
    playerRelic: s.playerRelic ? { ...s.playerRelic } : null,
    enemyRelic: s.enemyRelic
      ? {
          ...s.enemyRelic,
          ability: s.enemyRelic.ability ? { ...s.enemyRelic.ability } : undefined,
        }
      : null,
  }));
}

function cloneRelicRecord(
  relics: Record<string, RelicInstance>
): Record<string, RelicInstance> {
  const next: Record<string, RelicInstance> = {};
  for (const [id, r] of Object.entries(relics)) {
    next[id] = cloneRelic(r);
  }
  return next;
}

function captureActionSnapshot(
  duel: DuelState,
  label: string
): DuelActionSnapshot {
  return {
    label,
    pa: duel.pa,
    relics: cloneRelicRecord(duel.relics),
    grimoire: duel.grimoire.map((g) => ({ ...g })),
    slots: cloneSlots(duel.slots),
    freeScarifyUsed: Boolean(duel.freeScarifyUsed),
  };
}

export function isRelicDeployed(duel: DuelState, relicId: string): boolean {
  return duel.slots.some((s) => s.playerRelic?.relicId === relicId);
}

export function isRelicReadyInGrimoire(
  duel: DuelState,
  relicId: string
): boolean {
  const relic = duel.relics[relicId];
  if (!relic || relic.broken) return false;
  if (isRelicDeployed(duel, relicId)) return false;
  const entry = duel.grimoire.find((g) => g.relicId === relicId);
  if (!entry) return false;
  return entry.cooldownTurns === 0 && duel.turn >= entry.cycleReadyTurn;
}

export function isNextScarifyFree(duel: DuelState): boolean {
  return duel.activeSealId === 'sceau-braise' && !duel.freeScarifyUsed;
}

export function canUndoDuelAction(duel: DuelState): boolean {
  return duel.status === 'ongoing' && (duel.undoStack?.length ?? 0) > 0;
}

/**
 * Undoes the most recent PA action taken during the current turn (before resolveTurn).
 */
export function undoDuelAction(duel: DuelState): DuelState {
  if (!canUndoDuelAction(duel)) return duel;
  const stack = duel.undoStack ?? [];
  const snapshot = stack[stack.length - 1];
  return {
    ...duel,
    pa: snapshot.pa,
    relics: cloneRelicRecord(snapshot.relics),
    grimoire: snapshot.grimoire.map((g) => ({ ...g })),
    slots: cloneSlots(snapshot.slots),
    freeScarifyUsed: snapshot.freeScarifyUsed,
    undoStack: stack.slice(0, -1),
  };
}

/**
 * Resets all player actions taken during the current turn back to the start of the turn.
 */
export function resetDuelTurn(duel: DuelState): DuelState {
  if (!canUndoDuelAction(duel)) return duel;
  const first = duel.undoStack[0];
  return {
    ...duel,
    pa: first.pa,
    relics: cloneRelicRecord(first.relics),
    grimoire: first.grimoire.map((g) => ({ ...g })),
    slots: cloneSlots(first.slots),
    freeScarifyUsed: first.freeScarifyUsed,
    undoStack: [],
  };
}

/**
 * Initializes a duel for a given Hell Circle using the expedition's squad relics.
 * Hybrid deterministic Grimoire cycle:
 * - First 4 non-broken relics are ready immediately on Turn 1 (or ALL with Sceau de l'Archiviste).
 * - Remaining relics unlock deterministically on Turn 2.
 */
export function createDuelState(
  circle: number,
  squadRelics: Record<string, RelicInstance>,
  squadIds: string[],
  playerCohesion: number,
  playerMaxCohesion: number,
  options?: CreateDuelOptions
): DuelState {
  const pactLevel = clampPactLevel(options?.pactLevel ?? 0);
  const activeSealId = options?.sealId ?? null;
  const demon = getDemonByCircle(circle, options?.demonId);
  const scaledEnemyMax = scaleDemonCohesionForPact(demon.maxCohesion, pactLevel);
  const relics: Record<string, RelicInstance> = {};
  const grimoire: GrimoireEntry[] = [];

  const allReadyTurn1 = activeSealId === 'sceau-archiviste';
  const grantOrfevreShield = activeSealId === 'sceau-orfevre';

  let readyCounter = 0;
  for (const id of squadIds) {
    const src = squadRelics[id];
    if (!src) continue;
    const copy = cloneRelic(src);
    if (grantOrfevreShield && !copy.broken) {
      copy.sleeved = true;
      copy.sleeveShield = Math.min(20, copy.sleeveShield + 5);
    }
    relics[id] = copy;

    const cycleReadyTurn = copy.broken
      ? 999
      : allReadyTurn1 || readyCounter < 4
        ? 1
        : 2;
    if (!copy.broken) {
      readyCounter += 1;
    }
    grimoire.push({
      relicId: id,
      cooldownTurns: 0,
      cycleReadyTurn,
    });
  }

  const startingPa =
    activeSealId === 'sceau-archiviste' ? DUEL_MAX_PA + 1 : DUEL_MAX_PA;

  const baseState: DuelState = {
    circle,
    pactLevel,
    activeSealId,
    freeScarifyUsed: false,
    demon,
    turn: 1,
    pa: startingPa,
    maxPa: DUEL_MAX_PA,
    playerCohesion,
    playerMaxCohesion,
    enemyCohesion: scaledEnemyMax,
    enemyMaxCohesion: scaledEnemyMax,
    relics,
    grimoire,
    slots: createInitialWheelSlots(),
    interiorPoints: createInitialInteriorPoints(),
    transgression: createBaseTransgression(demon),
    enemyIntents: [],
    enemyReserveIndex: 0,
    abilityUses: {},
    pendingLoot: { essence: 0, goldPowder: 0, fragments: 0 },
    undoStack: [],
    status: 'ongoing',
    log: [
      {
        turn: 1,
        summary: `Le duel s’ouvre face à ${demon.name} (${demon.transgressionName})${pactLevel > 0 ? ` · Pacte ${pactLevel}` : ''}.`,
      },
    ],
  };

  return applyDeterministicEnemyTurnSetup(baseState);
}

/**
 * Deploy a ready relic from the Grimoire onto an empty exterior vertex (cost: 1 PA).
 */
export function deployRelic(
  duel: DuelState,
  relicId: string,
  vertexId: number
): DuelState {
  if (duel.status !== 'ongoing' || duel.pa < 1) return duel;
  if (!isRelicReadyInGrimoire(duel, relicId)) return duel;
  const slot = duel.slots[vertexId];
  if (!slot || slot.playerRelic !== null) return duel;

  const snap = captureActionSnapshot(
    duel,
    `Pose ${duel.relics[relicId]?.name ?? relicId}`
  );

  const slots = duel.slots.map((s) =>
    s.vertexId === vertexId
      ? {
          ...s,
          playerRelic: {
            relicId,
            sleeping: false,
            ultimateChanneling: false,
            deployedAtTurn: duel.turn,
          },
        }
      : s
  );

  return {
    ...duel,
    pa: duel.pa - 1,
    slots,
    undoStack: [...(duel.undoStack ?? []), snap],
  };
}

/**
 * Move a deployed player relic to an empty exterior vertex (cost: 1 PA).
 */
export function moveRelic(
  duel: DuelState,
  fromVertexId: number,
  toVertexId: number
): DuelState {
  if (duel.status !== 'ongoing' || duel.pa < 1) return duel;
  if (fromVertexId === toVertexId) return duel;
  const fromSlot = duel.slots[fromVertexId];
  const toSlot = duel.slots[toVertexId];
  if (!fromSlot?.playerRelic || toSlot?.playerRelic !== null) return duel;

  const snap = captureActionSnapshot(
    duel,
    `Déplacement ${EXTERIOR_LABELS[fromVertexId]}→${EXTERIOR_LABELS[toVertexId]}`
  );

  const moving = fromSlot.playerRelic;
  const slots = duel.slots.map((s) => {
    if (s.vertexId === fromVertexId) return { ...s, playerRelic: null };
    if (s.vertexId === toVertexId) return { ...s, playerRelic: moving };
    return s;
  });

  return {
    ...duel,
    pa: duel.pa - 1,
    slots,
    undoStack: [...(duel.undoStack ?? []), snap],
  };
}

/**
 * Put a deployed relic into standby (Veille) or wake it up (cost: 1 PA).
 */
export function toggleSleepRelic(
  duel: DuelState,
  vertexId: number
): DuelState {
  if (duel.status !== 'ongoing' || duel.pa < 1) return duel;
  const slot = duel.slots[vertexId];
  if (!slot?.playerRelic) return duel;
  if (slot.playerRelic.ultimateChanneling) return duel;

  const snap = captureActionSnapshot(
    duel,
    `Veille ${EXTERIOR_LABELS[vertexId]}`
  );

  const slots = duel.slots.map((s) =>
    s.vertexId === vertexId && s.playerRelic
      ? {
          ...s,
          playerRelic: {
            ...s.playerRelic,
            sleeping: !s.playerRelic.sleeping,
          },
        }
      : s
  );

  return {
    ...duel,
    pa: duel.pa - 1,
    slots,
    undoStack: [...(duel.undoStack ?? []), snap],
  };
}

/**
 * Recall a deployed relic back to the Grimoire to save it from destruction (cost: 1 PA).
 * Puts it on a deterministic 1-turn recovery cooldown.
 */
export function recallRelic(duel: DuelState, vertexId: number): DuelState {
  if (duel.status !== 'ongoing' || duel.pa < 1) return duel;
  const slot = duel.slots[vertexId];
  if (!slot?.playerRelic) return duel;
  const relicId = slot.playerRelic.relicId;

  const snap = captureActionSnapshot(
    duel,
    `Repli ${EXTERIOR_LABELS[vertexId]}`
  );

  const slots = duel.slots.map((s) =>
    s.vertexId === vertexId ? { ...s, playerRelic: null } : s
  );
  const grimoire = duel.grimoire.map((g) =>
    g.relicId === relicId ? { ...g, cooldownTurns: 1 } : g
  );

  return {
    ...duel,
    pa: duel.pa - 1,
    slots,
    grimoire,
    undoStack: [...(duel.undoStack ?? []), snap],
  };
}

/**
 * Scarify a deployed relic (cost: 1 PA, or 0 PA on the 1st Scarification with Sceau de Cendre Ardente):
 * - If Integrity > 50: forces immediate Awakening by dropping Integrity to 50.
 * - If Integrity <= 50: enables Ultime Canalisation (+3 Flux this turn, guaranteed break after resolving).
 */
export function scarifyRelic(duel: DuelState, vertexId: number): DuelState {
  if (duel.status !== 'ongoing') return duel;
  const cost = isNextScarifyFree(duel) ? 0 : 1;
  if (duel.pa < cost) return duel;

  const slot = duel.slots[vertexId];
  if (!slot?.playerRelic) return duel;
  const deployed = slot.playerRelic;
  if (deployed.ultimateChanneling) return duel;

  const relic = duel.relics[deployed.relicId];
  if (!relic || relic.broken) return duel;

  const snap = captureActionSnapshot(
    duel,
    `Scarification ${EXTERIOR_LABELS[vertexId]}`
  );

  const updatedRelic = cloneRelic(relic);
  let nextUltimate = false;

  if (updatedRelic.integrity > 50) {
    updatedRelic.integrity = 50;
    updatedRelic.scars.push({
      id: `scar-t${duel.turn}-${updatedRelic.instanceId}`,
      label: 'Scarification d’Éveil',
      detail: `Entaille rituelle en ${EXTERIOR_LABELS[vertexId]} pour briser le sceau.`,
      turnOrContext: `${formatCircleName(duel.circle)} · Tour ${duel.turn}`,
      kind: 'scarification',
    });
  } else {
    nextUltimate = true;
    updatedRelic.scars.push({
      id: `ult-t${duel.turn}-${updatedRelic.instanceId}`,
      label: 'Ultime Canalisation',
      detail: `Surcharge finale en ${EXTERIOR_LABELS[vertexId]} (+3 Flux bilatéral).`,
      turnOrContext: `${formatCircleName(duel.circle)} · Tour ${duel.turn}`,
      kind: 'scarification',
    });
  }

  const slots = duel.slots.map((s) =>
    s.vertexId === vertexId && s.playerRelic
      ? {
          ...s,
          playerRelic: {
            ...s.playerRelic,
            sleeping: false,
            ultimateChanneling: nextUltimate,
          },
        }
      : s
  );

  return {
    ...duel,
    pa: duel.pa - cost,
    freeScarifyUsed: cost === 0 ? true : duel.freeScarifyUsed,
    relics: {
      ...duel.relics,
      [updatedRelic.instanceId]: updatedRelic,
    },
    slots,
    undoStack: [...(duel.undoStack ?? []), snap],
  };
}

/**
 * Resolves the current turn using `simulateTurn()`, mutating gauges, Cohesion,
 * relic integrity/scars/breaks, checking win/loss, and advancing to the next turn.
 */
export function resolveTurn(duel: DuelState): DuelState {
  if (duel.status !== 'ongoing') return duel;

  const preview = simulateTurn(duel);
  const nextRelics: Record<string, RelicInstance> = {};
  for (const [id, r] of Object.entries(duel.relics)) {
    nextRelics[id] = cloneRelic(r);
  }

  const brokenIds = new Set<string>();
  const turnSummaryParts: string[] = [];

  for (const wear of preview.relicWear) {
    const relic = nextRelics[wear.relicId];
    if (!relic) continue;

    const wasAwakened = isAwakenedIntegrity(relic.integrity);
    relic.integrity = wear.integrityAfter;
    relic.sleeveShield = wear.sleeveRemainingAfter;
    if (relic.sleeveShield > 0) {
      relic.sleeved = true;
    } else {
      relic.sleeved = false;
    }
    relic.taint = Math.max(0, relic.taint + wear.taintAdded - wear.taintRemoved);

    if (!wasAwakened && wear.willAwaken) {
      relic.scars.push({
        id: `awakening-c${duel.circle}-t${duel.turn}-${relic.instanceId}`,
        label: 'Éveil au Combat',
        detail: `Sceau fissuré face à ${duel.demon.name}.`,
        turnOrContext: `${formatCircleName(duel.circle)} · Tour ${duel.turn}`,
        kind: 'awakening',
      });
      turnSummaryParts.push(`${relic.name} s’Éveille`);
    }

    if (wear.willBreak) {
      relic.integrity = 0;
      relic.broken = true;
      brokenIds.add(relic.instanceId);
      relic.scars.push({
        id: `rupture-c${duel.circle}-t${duel.turn}-${relic.instanceId}`,
        label: 'Rupture Fatale',
        detail: `Brisée au tour ${duel.turn} face à ${duel.demon.name}.`,
        turnOrContext: `${formatCircleName(duel.circle)} · Tour ${duel.turn}`,
        kind: 'fracture',
      });
      turnSummaryParts.push(`${relic.name} se Brise`);
    }
  }

  const nextAbilityUses = { ...duel.abilityUses };
  for (const trigger of preview.triggeredAbilities) {
    if (trigger.useKey) {
      nextAbilityUses[trigger.useKey] = (nextAbilityUses[trigger.useKey] ?? 0) + 1;
    }
  }

  const nextPendingLoot = {
    essence: duel.pendingLoot.essence + preview.bonusLoot.essence,
    goldPowder: duel.pendingLoot.goldPowder + preview.bonusLoot.goldPowder,
    fragments: duel.pendingLoot.fragments + preview.bonusLoot.fragments,
  };

  const nextSlots = duel.slots.map((slot) => {
    if (slot.playerRelic && brokenIds.has(slot.playerRelic.relicId)) {
      return { ...slot, playerRelic: null };
    }
    return { ...slot };
  });

  const nextInterior = preview.interiorPoints.map((pt) => ({
    id: pt.id,
    element: pt.element,
    gauge: pt.gaugeAfter,
    owner: pt.ownerAfter,
  }));

  const nextEnemyCohesion = preview.enemyCohesionAfter;
  const nextPlayerCohesion = preview.playerCohesionAfter;

  const status: DuelState['status'] = preview.willWin
    ? 'victory'
    : preview.willLose
      ? 'defeat'
      : 'ongoing';

  if (status === 'victory') {
    for (const r of Object.values(nextRelics)) {
      if (!r.broken) {
        r.duelsSurvived += 1;
      }
    }
  }

  const abilityNotes = preview.triggeredAbilities
    .filter(
      (t) =>
        t.phase === 'rupture' ||
        t.keyword === 'siphon' ||
        t.keyword === 'alchimie' ||
        t.keyword === 'baume'
    )
    .slice(0, 3)
    .map((t) => `${t.sourceName} (${t.label})`);
  turnSummaryParts.push(...abilityNotes);

  const dmgSummary = `Vous infligez ${preview.damageToEnemy} dégât(s) · Démon inflige ${preview.damageToPlayer} dégât(s)`;
  const logEntry = {
    turn: duel.turn,
    summary:
      turnSummaryParts.length > 0
        ? `${dmgSummary} · ${turnSummaryParts.join(', ')}`
        : dmgSummary,
  };

  if (status !== 'ongoing') {
    return {
      ...duel,
      relics: nextRelics,
      slots: nextSlots,
      interiorPoints: nextInterior,
      enemyCohesion: nextEnemyCohesion,
      playerCohesion: nextPlayerCohesion,
      abilityUses: nextAbilityUses,
      pendingLoot: nextPendingLoot,
      undoStack: [],
      status,
      log: [logEntry, ...duel.log],
    };
  }

  const nextTurn = duel.turn + 1;
  const nextGrimoire = duel.grimoire.map((g) => ({
    ...g,
    cooldownTurns: preview.resetGrimoireCooldowns
      ? 0
      : Math.max(0, g.cooldownTurns - 1),
  }));

  const nextState: DuelState = {
    ...duel,
    turn: nextTurn,
    pa: duel.maxPa + preview.bonusPaNextTurn,
    relics: nextRelics,
    grimoire: nextGrimoire,
    slots: nextSlots,
    interiorPoints: nextInterior,
    enemyCohesion: nextEnemyCohesion,
    playerCohesion: nextPlayerCohesion,
    abilityUses: nextAbilityUses,
    pendingLoot: nextPendingLoot,
    undoStack: [],
    status: 'ongoing',
    log: [logEntry, ...duel.log],
  };

  return applyDeterministicEnemyTurnSetup(nextState);
}
