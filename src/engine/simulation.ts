import { evaluateResonance } from './elements';
import { formatAbilityLabel } from './keywords';
import { getPactProfile } from './pacts';
import {
  EXTERIOR_LABELS,
  INTERIOR_LABELS,
  getConnectedInteriorIds,
  getRelayTarget,
} from './topology';
import {
  isAwakenedFaceActive,
  isAwakenedIntegrity,
  isMintFaceActive,
  type AbilityKeyword,
  type AbilityPhase,
  type AbilityTriggerPreview,
  type DuelBonusLoot,
  type DuelState,
  type InteriorPointPreview,
  type LinkPreview,
  type Owner,
  type RelayPreview,
  type RelicAbility,
  type RelicInstance,
  type RelicWearPreview,
  type TurnPreview,
  type WearReason,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function ownerFromGauge(gauge: number): Owner {
  if (gauge >= 2) return 'player';
  if (gauge <= -2) return 'enemy';
  return 'neutral';
}

export function getAdjacentVertexIds(vertexId: number): [number, number] {
  return [(vertexId + 4) % 5, (vertexId + 1) % 5];
}

interface ActiveAbilityEntry {
  phase: AbilityPhase;
  ability: RelicAbility;
}

function getActivePlayerAbilities(
  relic: RelicInstance | null,
  sleeping: boolean
): ActiveAbilityEntry[] {
  if (!relic || relic.broken || sleeping) return [];
  const list: ActiveAbilityEntry[] = [];
  if (isMintFaceActive(relic) && relic.abilities.mint) {
    list.push({ phase: 'mint', ability: relic.abilities.mint });
  }
  if (isAwakenedFaceActive(relic) && relic.abilities.awakened) {
    list.push({ phase: 'awakened', ability: relic.abilities.awakened });
  }
  return list;
}

/**
 * 100% deterministic simulation of the current DuelState.
 * Both the live UI hover preview and `resolveTurn()` execute this exact function,
 * guaranteeing zero divergence between preview and actual outcome.
 */
export function simulateTurn(duel: DuelState): TurnPreview {
  const pact = getPactProfile(duel.pactLevel ?? 0);
  const sealId = duel.activeSealId ?? null;
  const softKintsugi = sealId === 'sceau-kintsugi';
  const triggeredAbilities: AbilityTriggerPreview[] = [];
  const triggeredKeys = new Set<string>();
  const pushTrigger = (entry: AbilityTriggerPreview) => {
    if (triggeredKeys.has(entry.id)) return;
    triggeredKeys.add(entry.id);
    triggeredAbilities.push(entry);
  };

  // =========================================================================
  // 1. Collect Active Abilities (Mint / Éveil / Double État Kintsugi / Enemy)
  // =========================================================================
  const playerRelicByVertex: Array<RelicInstance | null> = [0, 1, 2, 3, 4].map(
    (v) => {
      const deployed = duel.slots[v]?.playerRelic;
      if (!deployed) return null;
      const r = duel.relics[deployed.relicId];
      return r && !r.broken ? r : null;
    }
  );

  const activePlayerAbilities: ActiveAbilityEntry[][] = [0, 1, 2, 3, 4].map(
    (v) => {
      const deployed = duel.slots[v]?.playerRelic;
      return getActivePlayerAbilities(
        playerRelicByVertex[v],
        Boolean(deployed?.sleeping)
      );
    }
  );

  const hasPlayerKeyword = (vertexId: number, kw: AbilityKeyword): boolean =>
    activePlayerAbilities[vertexId].some((e) => e.ability.keyword === kw);

  const sumPlayerKeyword = (vertexId: number, kw: AbilityKeyword): number =>
    activePlayerAbilities[vertexId]
      .filter((e) => e.ability.keyword === kw)
      .reduce((acc, e) => acc + (e.ability.value ?? 1), 0);

  const getPlayerKeywordEntry = (
    vertexId: number,
    kw: AbilityKeyword
  ): ActiveAbilityEntry | undefined =>
    activePlayerAbilities[vertexId].find((e) => e.ability.keyword === kw);

  // =========================================================================
  // 2. Compute E -> I Links (Pass 2a pre-Miroir, Pass 2b Miroir) & Relays
  // =========================================================================
  interface PreLink {
    vertexId: number;
    direction: 'ccw' | 'cw';
    interiorId: number;
    prePlayerFlux: number;
    preEnemyFlux: number;
    playerResonance: LinkPreview['playerResonance'];
    enemyResonance: LinkPreview['enemyResonance'];
    falsified: boolean;
    invertedPoint: boolean;
  }

  const preLinks: PreLink[] = [];
  const invertedId = duel.transgression.invertedInteriorId;
  const falsified = duel.transgression.falsifiedLink;
  const oblivionVertex = duel.transgression.oblivionVertex ?? null;
  const smotheredId = duel.transgression.smotheredInteriorId ?? null;
  const brittleVertex = duel.transgression.brittleVertex ?? null;
  const titheId = duel.transgression.titheInteriorId ?? null;
  const clockworkVertex = duel.transgression.clockworkVertex ?? null;
  const horlogerSurge =
    duel.demon.id === 'horloger' && duel.turn % 3 === 0;

  for (const slot of duel.slots) {
    const v = slot.vertexId;
    const adj = getAdjacentVertexIds(v);
    const { ccw, cw } = getConnectedInteriorIds(v);
    const directions: Array<{ dir: 'ccw' | 'cw'; interiorId: number }> = [
      { dir: 'ccw', interiorId: ccw },
      { dir: 'cw', interiorId: cw },
    ];

    const deployed = slot.playerRelic;
    const playerRelic =
      deployed && !deployed.sleeping ? playerRelicByVertex[v] : null;
    const playerAwakened = playerRelic
      ? isAwakenedIntegrity(playerRelic.integrity)
      : false;
    const playerAwakenedFace = playerRelic
      ? isAwakenedFaceActive(playerRelic)
      : false;

    const pTransmutation = getPlayerKeywordEntry(v, 'transmutation');
    const pPerceSceau = getPlayerKeywordEntry(v, 'perce_sceau');
    const pFiel = getPlayerKeywordEntry(v, 'fiel');

    let symbioseBonus = 0;
    for (const adjV of adj) {
      const symEntry = getPlayerKeywordEntry(adjV, 'symbiose');
      if (symEntry && playerRelic) {
        const val = symEntry.ability.value ?? 1;
        symbioseBonus += val;
        const adjRelic = playerRelicByVertex[adjV];
        if (adjRelic) {
          pushTrigger({
            id: `symbiose-p-${adjV}-to-${v}`,
            sourceName: adjRelic.name,
            vertexId: adjV,
            side: 'player',
            phase: symEntry.phase,
            keyword: 'symbiose',
            label: formatAbilityLabel(symEntry.ability),
            detail: `+${val} Flux offert à ${playerRelic.name} (${EXTERIOR_LABELS[v]})`,
          });
        }
      }
    }

    let fielBonus = 0;
    if (pFiel && playerRelic) {
      let taintSum = playerRelic.taint;
      for (const adjV of adj) {
        const adjDeployed = duel.slots[adjV]?.playerRelic;
        const adjRelic = playerRelicByVertex[adjV];
        if (adjDeployed && !adjDeployed.sleeping && adjRelic) {
          taintSum += adjRelic.taint;
        }
      }
      if (taintSum > 0) {
        fielBonus = taintSum * (pFiel.ability.value ?? 1);
        pushTrigger({
          id: `fiel-p-${v}`,
          sourceName: playerRelic.name,
          vertexId: v,
          side: 'player',
          phase: pFiel.phase,
          keyword: 'fiel',
          label: formatAbilityLabel(pFiel.ability),
          detail: `+${fielBonus} Flux grâce à ${taintSum} pile(s) de Souillure`,
        });
      }
    }

    const crystalBonus =
      brittleVertex === v && playerRelic && playerAwakenedFace ? 1 : 0;
    if (crystalBonus > 0 && playerRelic) {
      pushTrigger({
        id: `crystal-flux-${v}`,
        sourceName: playerRelic.name,
        vertexId: v,
        side: 'player',
        phase: 'awakened',
        keyword: 'transmutation',
        label: 'Résonance Cristalline',
        detail: `+1 Flux d’Éveil amplifié en ${EXTERIOR_LABELS[v]}`,
      });
    }

    const enemyRelic = slot.enemyRelic;
    let enemySymbioseBonus = 0;
    if (enemyRelic) {
      for (const adjV of adj) {
        const adjEnemy = duel.slots[adjV]?.enemyRelic;
        if (adjEnemy?.ability?.keyword === 'symbiose') {
          const val = adjEnemy.ability.value ?? 1;
          enemySymbioseBonus += val;
          pushTrigger({
            id: `symbiose-e-${adjV}-to-${v}`,
            sourceName: adjEnemy.name,
            vertexId: adjV,
            side: 'enemy',
            phase: 'enemy',
            keyword: 'symbiose',
            label: formatAbilityLabel(adjEnemy.ability),
            detail: `+${val} Flux ennemi offert à ${enemyRelic.name} (${EXTERIOR_LABELS[v]})`,
          });
        }
      }
    }

    for (const { dir, interiorId } of directions) {
      const point = duel.interiorPoints[interiorId];
      const isInverted = invertedId === interiorId;
      const isFalsified =
        falsified !== null &&
        falsified.vertexId === v &&
        falsified.direction === dir;

      let prePFlux = 0;
      let pResKind: LinkPreview['playerResonance'] = 'neutral';

      if (playerRelic && deployed && !playerRelic.broken) {
        const base =
          dir === 'ccw' ? playerRelic.baseFlowCCW : playerRelic.baseFlowCW;
        const awakenedAdd = playerAwakened
          ? dir === 'ccw'
            ? playerRelic.awakenedBonus.flowCCW
            : playerRelic.awakenedBonus.flowCW
          : 0;
        const gildedAdd = playerRelic.gilded && base > 0 ? 1 : 0;
        const ultAdd = deployed.ultimateChanneling ? 3 : 0;
        const coreFlux = base + awakenedAdd + ultAdd;

        if (coreFlux > 0) {
          const rawFlux =
            coreFlux + gildedAdd + symbioseBonus + fielBonus + crystalBonus;
          let res = evaluateResonance(
            playerRelic.element,
            point.element,
            playerAwakened,
            pTransmutation ? false : isInverted
          );

          if (pTransmutation && res.kind === 'opposed') {
            res = { kind: 'friendly', fluxDelta: 1, wearDelta: 0 };
            pushTrigger({
              id: `transmutation-p-${v}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase: pTransmutation.phase,
              keyword: 'transmutation',
              label: formatAbilityLabel(pTransmutation.ability),
              detail: `Opposition convertie en Affinité (+1 Flux) sur ${INTERIOR_LABELS[interiorId]}`,
            });
          } else if (pTransmutation && isInverted) {
            pushTrigger({
              id: `transmutation-inv-p-${v}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase: pTransmutation.phase,
              keyword: 'transmutation',
              label: formatAbilityLabel(pTransmutation.ability),
              detail: `Inversion de Flux ignorée sur ${INTERIOR_LABELS[interiorId]}`,
            });
          } else if (pPerceSceau && res.kind === 'opposed') {
            res = { kind: 'neutral', fluxDelta: 0, wearDelta: 0 };
            pushTrigger({
              id: `perce-sceau-opp-p-${v}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase: pPerceSceau.phase,
              keyword: 'perce_sceau',
              label: formatAbilityLabel(pPerceSceau.ability),
              detail: `Opposition ignorée sur ${INTERIOR_LABELS[interiorId]}`,
            });
          }

          pResKind = res.kind;
          prePFlux = Math.max(0, rawFlux + res.fluxDelta);

          if (isFalsified) {
            if (pPerceSceau) {
              pushTrigger({
                id: `perce-sceau-faux-p-${v}`,
                sourceName: playerRelic.name,
                vertexId: v,
                side: 'player',
                phase: pPerceSceau.phase,
                keyword: 'perce_sceau',
                label: formatAbilityLabel(pPerceSceau.ability),
                detail: `Sceau Falsifié percé sur ${EXTERIOR_LABELS[v]} → ${INTERIOR_LABELS[interiorId]}`,
              });
            } else {
              prePFlux = Math.max(0, prePFlux - 2);
            }
          }

          if (oblivionVertex === v && !pPerceSceau && !pTransmutation && prePFlux > 0) {
            prePFlux = Math.max(0, prePFlux - 1);
          }

          if (
            clockworkVertex === v &&
            dir === 'ccw' &&
            !pPerceSceau &&
            !pTransmutation &&
            prePFlux > 0
          ) {
            prePFlux = Math.max(0, prePFlux - 1);
          }
        }
      }

      let preEFlux = 0;
      let eResKind: LinkPreview['enemyResonance'] = 'neutral';
      if (enemyRelic) {
        const eBase = dir === 'ccw' ? enemyRelic.flowCCW : enemyRelic.flowCW;
        if (eBase > 0) {
          let res = evaluateResonance(
            enemyRelic.element,
            point.element,
            enemyRelic.awakened,
            isInverted
          );
          if (enemyRelic.ability?.keyword === 'perce_sceau' && res.kind === 'opposed') {
            res = { kind: 'neutral', fluxDelta: 0, wearDelta: 0 };
            pushTrigger({
              id: `perce-sceau-e-${v}`,
              sourceName: enemyRelic.name,
              vertexId: v,
              side: 'enemy',
              phase: 'enemy',
              keyword: 'perce_sceau',
              label: formatAbilityLabel(enemyRelic.ability),
              detail: `Ignore l’opposition sur ${INTERIOR_LABELS[interiorId]}`,
            });
          }
          const clockworkEnemyBonus =
            clockworkVertex === v && dir === 'cw' ? 1 : 0;
          eResKind = res.kind;
          preEFlux = Math.max(
            0,
            eBase + enemySymbioseBonus + clockworkEnemyBonus + res.fluxDelta
          );
        }
      }

      preLinks.push({
        vertexId: v,
        direction: dir,
        interiorId,
        prePlayerFlux: prePFlux,
        preEnemyFlux: preEFlux,
        playerResonance: pResKind,
        enemyResonance: eResKind,
        falsified: isFalsified && !pPerceSceau,
        invertedPoint: isInverted && !pTransmutation,
      });
    }
  }

  // Pass 2b: Miroir + Relays
  const links: LinkPreview[] = [];
  const relays: RelayPreview[] = [];
  const incomingPlayerFlux = [0, 0, 0, 0, 0];
  const incomingEnemyFlux = [0, 0, 0, 0, 0];

  for (const pl of preLinks) {
    const slot = duel.slots[pl.vertexId];
    const deployed = slot.playerRelic;
    const playerRelic =
      deployed && !deployed.sleeping ? playerRelicByVertex[pl.vertexId] : null;
    const enemyRelic = slot.enemyRelic;

    let pFlux = pl.prePlayerFlux;
    let eFlux = pl.preEnemyFlux;

    const pMiroir = getPlayerKeywordEntry(pl.vertexId, 'miroir');
    if (
      pMiroir &&
      playerRelic &&
      enemyRelic &&
      pl.prePlayerFlux > 0 &&
      pl.preEnemyFlux > 0
    ) {
      const copied = Math.min(pMiroir.ability.value ?? 1, pl.preEnemyFlux);
      pFlux += copied;
      pushTrigger({
        id: `miroir-p-${pl.vertexId}`,
        sourceName: playerRelic.name,
        vertexId: pl.vertexId,
        side: 'player',
        phase: pMiroir.phase,
        keyword: 'miroir',
        label: formatAbilityLabel(pMiroir.ability),
        detail: `Copie +${copied} Flux face à ${enemyRelic.name}`,
      });
    }

    if (
      enemyRelic?.ability?.keyword === 'miroir' &&
      playerRelic &&
      pl.preEnemyFlux > 0 &&
      pl.prePlayerFlux > 0
    ) {
      const copied = Math.min(enemyRelic.ability.value ?? 1, pl.prePlayerFlux);
      eFlux += copied;
      pushTrigger({
        id: `miroir-e-${pl.vertexId}`,
        sourceName: enemyRelic.name,
        vertexId: pl.vertexId,
        side: 'enemy',
        phase: 'enemy',
        keyword: 'miroir',
        label: formatAbilityLabel(enemyRelic.ability),
        detail: `Copie +${copied} de votre flux en Friction`,
      });
    }

    incomingPlayerFlux[pl.interiorId] += pFlux;
    incomingEnemyFlux[pl.interiorId] += eFlux;

    links.push({
      vertexId: pl.vertexId,
      direction: pl.direction,
      interiorId: pl.interiorId,
      playerFlux: pFlux,
      enemyFlux: eFlux,
      netFlux: pFlux - eFlux,
      playerResonance: pl.playerResonance,
      enemyResonance: pl.enemyResonance,
      falsified: pl.falsified,
      invertedPoint: pl.invertedPoint,
    });

    const playerAwakened = playerRelic
      ? isAwakenedIntegrity(playerRelic.integrity)
      : false;
    if (
      playerRelic &&
      !playerRelic.broken &&
      playerAwakened &&
      pFlux > 0 &&
      playerRelic.awakenedBonus.relayPower > 0
    ) {
      const rDir = playerRelic.awakenedBonus.relayDirection;
      if (rDir === pl.direction || rDir === 'both') {
        const toInteriorId = getRelayTarget(pl.interiorId, pl.direction);
        const power = playerRelic.awakenedBonus.relayPower;
        incomingPlayerFlux[toInteriorId] += power;
        relays.push({
          fromInteriorId: pl.interiorId,
          toInteriorId,
          direction: pl.direction,
          side: 'player',
          power,
        });
      }
    }

    if (enemyRelic && eFlux > 0) {
      const rDir = enemyRelic.relayDirection;
      const baseRelay =
        enemyRelic.awakened &&
        enemyRelic.relayPower > 0 &&
        (rDir === pl.direction || rDir === 'both')
          ? enemyRelic.relayPower
          : 0;
      const surgeRelay = horlogerSurge && pl.direction === 'cw' ? 1 : 0;
      const totalRelayPower = baseRelay + surgeRelay;

      if (totalRelayPower > 0) {
        const toInteriorId = getRelayTarget(pl.interiorId, pl.direction);
        incomingEnemyFlux[toInteriorId] += totalRelayPower;
        relays.push({
          fromInteriorId: pl.interiorId,
          toInteriorId,
          direction: pl.direction,
          side: 'enemy',
          power: totalRelayPower,
        });
      }
    }
  }

  // =========================================================================
  // 3. Update Interior Point Gauges (with Ancre, Encens, Dîme) & Ownership
  // =========================================================================
  const interiorPoints: InteriorPointPreview[] = duel.interiorPoints.map(
    (pt) => {
      const pIn = incomingPlayerFlux[pt.id];
      const eIn = incomingEnemyFlux[pt.id];
      const net = pIn - eIn;
      let shift = clamp(net, -3, 3);

      let playerAnchor = 0;
      let enemyAnchor = 0;
      let fedByAwakenedPlayerRelic = false;
      const connectedLinks = links.filter((l) => l.interiorId === pt.id);

      for (const l of connectedLinks) {
        if (l.playerFlux > 0) {
          const pr = playerRelicByVertex[l.vertexId];
          if (pr && isAwakenedFaceActive(pr)) {
            fedByAwakenedPlayerRelic = true;
          }
          const ancre = getPlayerKeywordEntry(l.vertexId, 'ancre');
          if (ancre) {
            playerAnchor += sumPlayerKeyword(l.vertexId, 'ancre');
          }
        }
        if (l.enemyFlux > 0) {
          const er = duel.slots[l.vertexId]?.enemyRelic;
          if (er?.ability?.keyword === 'ancre') {
            enemyAnchor += er.ability.value ?? 1;
          }
        }
      }

      if (shift < 0 && playerAnchor > 0) {
        const prevShift = shift;
        shift = Math.min(0, shift + playerAnchor);
        const reduced = shift - prevShift;
        if (reduced > 0) {
          for (const l of connectedLinks) {
            const ancre = getPlayerKeywordEntry(l.vertexId, 'ancre');
            const pr = playerRelicByVertex[l.vertexId];
            if (l.playerFlux > 0 && ancre && pr) {
              pushTrigger({
                id: `ancre-p-${l.vertexId}-${pt.id}`,
                sourceName: pr.name,
                vertexId: l.vertexId,
                side: 'player',
                phase: ancre.phase,
                keyword: 'ancre',
                label: formatAbilityLabel(ancre.ability),
                detail: `Freine le recul de ${INTERIOR_LABELS[pt.id]} (-${reduced})`,
              });
            }
          }
        }
      } else if (shift > 0 && enemyAnchor > 0) {
        const prevShift = shift;
        shift = Math.max(0, shift - enemyAnchor);
        const reduced = prevShift - shift;
        if (reduced > 0) {
          for (const l of connectedLinks) {
            const er = duel.slots[l.vertexId]?.enemyRelic;
            if (l.enemyFlux > 0 && er?.ability?.keyword === 'ancre') {
              pushTrigger({
                id: `ancre-e-${l.vertexId}-${pt.id}`,
                sourceName: er.name,
                vertexId: l.vertexId,
                side: 'enemy',
                phase: 'enemy',
                keyword: 'ancre',
                label: formatAbilityLabel(er.ability),
                detail: `Freine votre poussée sur ${INTERIOR_LABELS[pt.id]} (-${reduced})`,
              });
            }
          }
        }
      }

      const isSmothered = smotheredId === pt.id;
      if (isSmothered && shift > 1 && !fedByAwakenedPlayerRelic) {
        shift = 1;
        pushTrigger({
          id: `smothered-${pt.id}`,
          sourceName: duel.demon.name,
          vertexId: 0,
          side: 'enemy',
          phase: 'enemy',
          keyword: 'ancre',
          label: 'Encens Suffocant',
          detail: `Poussée alliée bridée à +1 sur ${INTERIOR_LABELS[pt.id]}`,
        });
      }

      const gaugeAfter = clamp(pt.gauge + shift, -3, 3);
      const ownerAfter = ownerFromGauge(gaugeAfter);
      const titheMarked = titheId === pt.id;
      const titheTriggered = titheMarked && ownerAfter !== 'player' && pIn === 0;

      return {
        id: pt.id,
        element: pt.element,
        gaugeBefore: pt.gauge,
        gaugeAfter,
        ownerBefore: pt.owner,
        ownerAfter,
        incomingPlayerFlux: pIn,
        incomingEnemyFlux: eIn,
        netFlux: net,
        invertedAffinities: invertedId === pt.id,
        smothered: isSmothered && !fedByAwakenedPlayerRelic,
        titheMarked,
        titheTriggered,
      };
    }
  );

  const playerControlledBefore = duel.interiorPoints.filter(
    (p) => p.owner === 'player'
  ).length;
  const enemyControlledBefore = duel.interiorPoints.filter(
    (p) => p.owner === 'enemy'
  ).length;

  const playerControlledAfter = interiorPoints.filter(
    (p) => p.ownerAfter === 'player'
  ).length;
  const enemyControlledAfter = interiorPoints.filter(
    (p) => p.ownerAfter === 'enemy'
  ).length;

  const playerPentacleResonance = playerControlledAfter >= 3;
  const enemyPentacleResonance = enemyControlledAfter >= 3;
  const playerPentacleBonusDamage = playerPentacleResonance
    ? sealId === 'sceau-pentacle'
      ? 2
      : 1
    : 0;

  if (playerPentacleResonance && sealId === 'sceau-pentacle') {
    pushTrigger({
      id: 'seal-pentacle-bonus',
      sourceName: 'Sceau du Pentacle',
      vertexId: 0,
      side: 'player',
      phase: 'awakened',
      keyword: 'siphon',
      label: 'Pentacle Souverain',
      detail: 'Résonance amplifiée (+2 dégâts au lieu de +1)',
    });
  }

  // =========================================================================
  // 4. Material Wear, Égide, Sceaux, Enemy Fiel, Purge, Osmose & Héritage
  // =========================================================================
  const relicWear: RelicWearPreview[] = [];
  const maintenanceByVertex = new Map<number, boolean>();
  const frictionByVertex = new Map<number, boolean>();

  for (const slot of duel.slots) {
    const v = slot.vertexId;
    const deployed = slot.playerRelic;
    if (!deployed) continue;
    const relic = duel.relics[deployed.relicId];
    if (!relic || relic.broken) continue;

    const reasons: WearReason[] = [];
    let rawWear = 0;
    let taintAdded = 0;
    const hasFriction = slot.enemyRelic !== null;
    frictionByVertex.set(v, hasFriction);

    if (deployed.sleeping) {
      maintenanceByVertex.set(v, false);
      reasons.push({ label: 'Mise en veille (protégée)', delta: 0 });
    } else if (deployed.ultimateChanneling) {
      maintenanceByVertex.set(v, false);
      rawWear = relic.integrity + relic.sleeveShield;
      reasons.push({
        label: 'Ultime Canalisation (rupture fatale)',
        delta: -rawWear,
      });
    } else {
      const { ccw, cw } = getConnectedInteriorIds(v);
      const slotLinks = links.filter((l) => l.vertexId === v);
      const pTransmutation = hasPlayerKeyword(v, 'transmutation');
      const pPerceSceau = hasPlayerKeyword(v, 'perce_sceau');

      const activeTargets = [
        {
          id: ccw,
          pFlux: slotLinks.find((l) => l.direction === 'ccw')?.playerFlux ?? 0,
        },
        {
          id: cw,
          pFlux: slotLinks.find((l) => l.direction === 'cw')?.playerFlux ?? 0,
        },
      ].filter((t) => t.pFlux > 0);

      const isPureMaintenance =
        !hasFriction &&
        activeTargets.length > 0 &&
        activeTargets.every(
          (t) =>
            duel.interiorPoints[t.id].owner === 'player' &&
            incomingEnemyFlux[t.id] === 0
        );
      maintenanceByVertex.set(v, isPureMaintenance);

      const gildedRigidPenalty = relic.gilded && !softKintsugi ? 3 : 0;

      if (isPureMaintenance) {
        reasons.push({
          label: 'Maintien de territoire (non contesté)',
          delta: 0,
        });
      } else {
        const pressureWear = 8 + gildedRigidPenalty + pact.extraPressureWear;
        rawWear += pressureWear;
        const pressureLabel =
          pact.extraPressureWear > 0
            ? relic.gilded
              ? softKintsugi
                ? `Pression active (Or souple · Pacte ${pact.roman})`
                : `Pression active (Or · Pacte ${pact.roman})`
              : `Pression active (Pacte ${pact.roman})`
            : relic.gilded
              ? softKintsugi
                ? 'Pression active (Or souple)'
                : 'Pression active (Or rigide)'
              : 'Pression active';
        reasons.push({
          label: pressureLabel,
          delta: -pressureWear,
        });
      }

      if (hasFriction) {
        const frictionWear = 10 + gildedRigidPenalty + pact.extraFrictionWear;
        rawWear += frictionWear;
        const frictionLabel =
          pact.extraFrictionWear > 0
            ? relic.gilded
              ? softKintsugi
                ? `Friction face-à-face (Or souple · Pacte ${pact.roman})`
                : `Friction face-à-face (Or · Pacte ${pact.roman})`
              : `Friction face-à-face (Pacte ${pact.roman})`
            : relic.gilded
              ? softKintsugi
                ? 'Friction face-à-face (Or souple)'
                : 'Friction face-à-face (Or rigide)'
              : 'Friction face-à-face';
        reasons.push({
          label: frictionLabel,
          delta: -frictionWear,
        });

        if (duel.demon.id === 'greffier') {
          taintAdded += 1;
          reasons.push({
            label: 'Encre Corrosive (+1 Souillure)',
            delta: 0,
          });
        }

        if (slot.enemyRelic?.ability?.keyword === 'fiel') {
          const eFiel = slot.enemyRelic.ability.value ?? 1;
          taintAdded += eFiel;
          reasons.push({
            label: `${slot.enemyRelic.name} · Fiel (+${eFiel} Souillure)`,
            delta: 0,
          });
          pushTrigger({
            id: `fiel-e-${v}`,
            sourceName: slot.enemyRelic.name,
            vertexId: v,
            side: 'enemy',
            phase: 'enemy',
            keyword: 'fiel',
            label: formatAbilityLabel(slot.enemyRelic.ability),
            detail: `Inflige +${eFiel} Souillure à ${relic.name}`,
          });
        }
      }

      let resonanceWearSum = 0;
      for (const link of slotLinks) {
        if (link.playerFlux <= 0) continue;
        const point = duel.interiorPoints[link.interiorId];
        let res = evaluateResonance(
          relic.element,
          point.element,
          isAwakenedIntegrity(relic.integrity),
          pTransmutation ? false : invertedId === link.interiorId
        );
        if (res.kind === 'opposed') {
          if (pTransmutation) {
            res = { kind: 'friendly', fluxDelta: 1, wearDelta: 0 };
          } else if (pPerceSceau) {
            res = { kind: 'neutral', fluxDelta: 0, wearDelta: 0 };
          }
        }
        resonanceWearSum += res.wearDelta;
      }

      if (resonanceWearSum < 0) {
        const mitigation = Math.min(rawWear, Math.abs(resonanceWearSum));
        rawWear -= mitigation;
        if (mitigation > 0) {
          reasons.push({
            label: 'Affinité élémentaire exacte',
            delta: mitigation,
          });
        }
      } else if (resonanceWearSum > 0) {
        rawWear += resonanceWearSum;
        reasons.push({
          label: 'Opposition élémentaire',
          delta: -resonanceWearSum,
        });
      }

      if (relic.taint > 0) {
        const taintWear = relic.taint * 2;
        rawWear += taintWear;
        reasons.push({
          label: `Souillure (${relic.taint}×2)`,
          delta: -taintWear,
        });
      }

      if (oblivionVertex === v && !pPerceSceau && !pTransmutation) {
        rawWear += 4;
        reasons.push({
          label: 'Décret d’Oubli',
          delta: -4,
        });
      }

      if (brittleVertex === v && !isAwakenedFaceActive(relic)) {
        rawWear += 6;
        reasons.push({
          label: 'Résonance Cristalline (Scellée)',
          delta: -6,
        });
      }

      if (clockworkVertex === v && !pPerceSceau && !pTransmutation) {
        rawWear += 3;
        reasons.push({
          label: 'Engrenage Céleste',
          delta: -3,
        });
      }

      // Sceau de Cendre Ardente: -2 wear on Awakened relics (<= 50)
      if (
        sealId === 'sceau-braise' &&
        isAwakenedIntegrity(relic.integrity) &&
        rawWear > 0
      ) {
        const braiseMit = Math.min(rawWear, 2);
        rawWear -= braiseMit;
        if (braiseMit > 0) {
          reasons.push({
            label: 'Sceau de Cendre (-2)',
            delta: braiseMit,
          });
        }
      }

      // Égide mitigation (self + adjacent active relics)
      if (rawWear > 0) {
        let egideTotal = sumPlayerKeyword(v, 'egide');
        for (const adjV of getAdjacentVertexIds(v)) {
          egideTotal += sumPlayerKeyword(adjV, 'egide');
        }
        if (egideTotal > 0) {
          const egideMit = Math.min(rawWear, egideTotal);
          rawWear -= egideMit;
          if (egideMit > 0) {
            reasons.push({
              label: `Égide (-${egideTotal})`,
              delta: egideMit,
            });
            for (const sourceV of [v, ...getAdjacentVertexIds(v)]) {
              const entry = getPlayerKeywordEntry(sourceV, 'egide');
              const srcRelic = playerRelicByVertex[sourceV];
              if (entry && srcRelic) {
                pushTrigger({
                  id: `egide-p-${sourceV}-on-${v}`,
                  sourceName: srcRelic.name,
                  vertexId: sourceV,
                  side: 'player',
                  phase: entry.phase,
                  keyword: 'egide',
                  label: formatAbilityLabel(entry.ability),
                  detail: `Protège ${relic.name} (${EXTERIOR_LABELS[v]})`,
                });
              }
            }
          }
        }
      }
    }

    let shieldAbsorbed = 0;
    let sleeveRemainingAfter = relic.sleeveShield;
    let integrityDamage = rawWear;

    if (!deployed.ultimateChanneling && relic.sleeveShield > 0 && rawWear > 0) {
      shieldAbsorbed = Math.min(relic.sleeveShield, rawWear);
      sleeveRemainingAfter = relic.sleeveShield - shieldAbsorbed;
      integrityDamage = rawWear - shieldAbsorbed;
      reasons.push({
        label: 'Gaine protectrice (absorbée)',
        delta: shieldAbsorbed,
      });
    }

    const integrityAfter = Math.max(0, relic.integrity - integrityDamage);

    relicWear.push({
      relicId: relic.instanceId,
      relicName: relic.name,
      vertexId: v,
      integrityBefore: relic.integrity,
      integrityAfter,
      totalWear: integrityDamage,
      shieldAbsorbed,
      sleeveRemainingAfter,
      taintAdded,
      integrityHealed: 0,
      shieldGranted: 0,
      taintRemoved: 0,
      willAwaken:
        !isAwakenedIntegrity(relic.integrity) &&
        isAwakenedIntegrity(integrityAfter),
      willBreak: integrityAfter <= 0,
      reasons,
    });
  }

  const wearByVertex = new Map<number, RelicWearPreview>();
  for (const w of relicWear) {
    wearByVertex.set(w.vertexId, w);
  }

  // Post-wear Purge (self + adjacent deployed relics)
  for (const v of [0, 1, 2, 3, 4]) {
    const purgeEntry = getPlayerKeywordEntry(v, 'purge');
    const srcRelic = playerRelicByVertex[v];
    if (!purgeEntry || !srcRelic) continue;
    const purgeVal = purgeEntry.ability.value ?? 1;

    for (const targetV of [v, ...getAdjacentVertexIds(v)]) {
      const targetWear = wearByVertex.get(targetV);
      if (!targetWear || targetWear.willBreak) continue;
      const targetRelic = duel.relics[targetWear.relicId];
      if (!targetRelic) continue;
      const availableTaint =
        targetRelic.taint + targetWear.taintAdded - targetWear.taintRemoved;
      if (availableTaint > 0) {
        const purged = Math.min(availableTaint, purgeVal);
        targetWear.taintRemoved += purged;
        targetWear.reasons.push({
          label: `Purge (-${purged} Souillure)`,
          delta: 0,
        });
        pushTrigger({
          id: `purge-p-${v}-on-${targetV}`,
          sourceName: srcRelic.name,
          vertexId: v,
          side: 'player',
          phase: purgeEntry.phase,
          keyword: 'purge',
          label: formatAbilityLabel(purgeEntry.ability),
          detail: `Retire ${purged} Souillure sur ${targetRelic.name}`,
        });
      }
    }
  }

  // Post-wear Osmose (heal adjacent active surviving relics)
  for (const v of [0, 1, 2, 3, 4]) {
    const osmoseEntry = getPlayerKeywordEntry(v, 'osmose');
    const srcRelic = playerRelicByVertex[v];
    if (!osmoseEntry || !srcRelic) continue;
    const healVal = osmoseEntry.ability.value ?? 5;

    for (const adjV of getAdjacentVertexIds(v)) {
      const adjDeployed = duel.slots[adjV]?.playerRelic;
      const adjWear = wearByVertex.get(adjV);
      if (!adjDeployed || adjDeployed.sleeping || !adjWear || adjWear.willBreak) {
        continue;
      }
      const adjRelic = duel.relics[adjWear.relicId];
      if (!adjRelic) continue;
      const room = Math.max(0, adjRelic.maxIntegrity - adjWear.integrityAfter);
      const healed = Math.min(room, healVal);
      if (healed > 0) {
        adjWear.integrityAfter += healed;
        adjWear.integrityHealed += healed;
        adjWear.reasons.push({
          label: `Osmose (${srcRelic.name})`,
          delta: healed,
        });
        pushTrigger({
          id: `osmose-p-${v}-on-${adjV}`,
          sourceName: srcRelic.name,
          vertexId: v,
          side: 'player',
          phase: osmoseEntry.phase,
          keyword: 'osmose',
          label: formatAbilityLabel(osmoseEntry.ability),
          detail: `Restaure +${healed} Intégrité à ${adjRelic.name}`,
        });
      }
    }
  }

  // Rupture-phase board sustain effects (Héritage & Ostensoir Purge)
  for (const w of relicWear) {
    if (!w.willBreak) continue;
    const breakingRelic = duel.relics[w.relicId];
    const rupture = breakingRelic?.abilities.rupture;
    if (!breakingRelic || !rupture) continue;

    if (rupture.keyword === 'heritage') {
      const healVal = rupture.value ?? 15;
      let affected = 0;
      for (const other of relicWear) {
        if (other.relicId === w.relicId || other.willBreak) continue;
        const otherRelic = duel.relics[other.relicId];
        if (!otherRelic) continue;
        const healed = Math.min(
          Math.max(0, otherRelic.maxIntegrity - other.integrityAfter),
          healVal
        );
        if (healed > 0) {
          other.integrityAfter += healed;
          other.integrityHealed += healed;
          other.reasons.push({
            label: `Héritage (${breakingRelic.name})`,
            delta: healed,
          });
        }
        other.shieldGranted += 10;
        other.sleeveRemainingAfter += 10;
        other.reasons.push({
          label: 'Gaine d’Héritage (+10)',
          delta: 10,
        });
        affected += 1;
      }
      pushTrigger({
        id: `rupture-heritage-${w.vertexId}`,
        sourceName: breakingRelic.name,
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'heritage',
        label: formatAbilityLabel(rupture),
        detail:
          affected > 0
            ? `+${healVal} Intégrité & +10 Gaine à ${affected} relique(s)`
            : 'Rupture : aucune autre relique déployée à protéger',
      });
    }

    if (rupture.keyword === 'baume' && rupture.purgeSquadOnBreak) {
      for (const other of relicWear) {
        if (other.relicId === w.relicId || other.willBreak) continue;
        const otherRelic = duel.relics[other.relicId];
        if (!otherRelic) continue;
        const rem =
          otherRelic.taint + other.taintAdded - other.taintRemoved;
        if (rem > 0) {
          other.taintRemoved += 1;
          other.reasons.push({
            label: 'Purge de Rupture (-1 Souillure)',
            delta: 0,
          });
        }
      }
    }
  }

  // Recompute willAwaken after Osmose / Héritage adjustments
  for (const w of relicWear) {
    const relic = duel.relics[w.relicId];
    if (!relic) continue;
    w.willAwaken =
      !isAwakenedIntegrity(relic.integrity) &&
      isAwakenedIntegrity(w.integrityAfter);
  }

  // =========================================================================
  // 5. End-of-Turn Effects (Siphon, Baume, Alchimie, Dîme, Ruptures) & Cohesion
  // =========================================================================
  let bonusDamageToEnemy = 0;
  let bonusDamageToPlayer = 0;
  let playerCohesionHealed = 0;
  let bonusPaNextTurn = 0;
  let resetGrimoireCooldowns = false;
  const bonusLoot: DuelBonusLoot = { essence: 0, goldPowder: 0, fragments: 0 };

  for (const slot of duel.slots) {
    const v = slot.vertexId;
    const deployed = slot.playerRelic;
    const playerRelic =
      deployed && !deployed.sleeping ? playerRelicByVertex[v] : null;
    const hasFriction = frictionByVertex.get(v) ?? slot.enemyRelic !== null;
    const isMaintenance = maintenanceByVertex.get(v) ?? false;

    if (playerRelic) {
      for (const { phase, ability } of activePlayerAbilities[v]) {
        if (ability.keyword === 'siphon') {
          const val = ability.value ?? 1;
          const cond = ability.condition ?? 'friction';
          const met =
            cond === 'control'
              ? links.some(
                  (l) =>
                    l.vertexId === v &&
                    l.playerFlux > 0 &&
                    interiorPoints[l.interiorId].ownerAfter === 'player'
                )
              : hasFriction;

          if (met) {
            bonusDamageToEnemy += val;
            pushTrigger({
              id: `siphon-p-${v}-${phase}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase,
              keyword: 'siphon',
              label: formatAbilityLabel(ability),
              detail: `Inflige ${val} dégât direct au démon`,
            });
          }
        }

        if (ability.keyword === 'baume' && phase === 'mint') {
          const val = ability.value ?? 1;
          const maxUses = ability.maxUsesPerDuel ?? 1;
          const useKey = `${playerRelic.instanceId}:mint:baume`;
          const used = duel.abilityUses[useKey] ?? 0;
          if (isMaintenance && used < maxUses) {
            playerCohesionHealed += val;
            pushTrigger({
              id: `baume-p-${v}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase,
              keyword: 'baume',
              label: formatAbilityLabel(ability),
              detail: `+${val} Cohésion astrale (${used + 1}/${maxUses} ce duel)`,
              useKey,
            });
          }
        }

        if (ability.keyword === 'alchimie') {
          const val = ability.value ?? 10;
          const res = ability.resource ?? 'essence';
          const cond = ability.condition ?? 'pressure';
          const maxUses = ability.maxUsesPerDuel ?? 2;
          const useKey = `${playerRelic.instanceId}:${phase}:alchimie`;
          const used = duel.abilityUses[useKey] ?? 0;
          const condMet =
            cond === 'friction' ? hasFriction : !isMaintenance;

          if (condMet && used < maxUses) {
            bonusLoot[res] += val;
            pushTrigger({
              id: `alchimie-p-${v}-${phase}`,
              sourceName: playerRelic.name,
              vertexId: v,
              side: 'player',
              phase,
              keyword: 'alchimie',
              label: formatAbilityLabel(ability),
              detail: `+${val} ${res === 'goldPowder' ? 'Poudre d’Or' : 'Essence'} (${used + 1}/${maxUses} ce duel)`,
              useKey,
            });
          }
        }
      }
    }

    if (
      slot.enemyRelic?.ability?.keyword === 'siphon' &&
      playerRelic !== null
    ) {
      const val = slot.enemyRelic.ability.value ?? 1;
      bonusDamageToPlayer += val;
      pushTrigger({
        id: `siphon-e-${v}`,
        sourceName: slot.enemyRelic.name,
        vertexId: v,
        side: 'enemy',
        phase: 'enemy',
        keyword: 'siphon',
        label: formatAbilityLabel(slot.enemyRelic.ability),
        detail: `Inflige ${val} dégât direct à votre Cohésion`,
      });
    }
  }

  for (const pt of interiorPoints) {
    if (pt.titheTriggered) {
      bonusDamageToPlayer += 1;
      pushTrigger({
        id: `tithe-e-${pt.id}`,
        sourceName: duel.demon.name,
        vertexId: 0,
        side: 'enemy',
        phase: 'enemy',
        keyword: 'siphon',
        label: 'Dîme Sanglante',
        detail: `+1 dégât direct (aucun tribut sur ${INTERIOR_LABELS[pt.id]})`,
      });
    }
  }

  // Rupture end-of-turn triggers (+ Sceau du Martyre bonus)
  for (const w of relicWear) {
    if (!w.willBreak) continue;
    const breakingRelic = duel.relics[w.relicId];
    if (!breakingRelic) continue;

    if (sealId === 'sceau-martyr') {
      bonusDamageToEnemy += 2;
      bonusLoot.essence += 15;
      pushTrigger({
        id: `seal-martyr-${w.vertexId}`,
        sourceName: 'Sceau du Martyre',
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'martyre',
        label: 'Éclats Vengeurs',
        detail: `${breakingRelic.name} : +2 dégâts directs & +15 Essence`,
      });
    }

    const rupture = breakingRelic.abilities.rupture;
    if (!rupture) continue;

    if (rupture.keyword === 'martyre') {
      const val = rupture.value ?? 2;
      bonusDamageToEnemy += val;
      pushTrigger({
        id: `rupture-martyre-${w.vertexId}`,
        sourceName: breakingRelic.name,
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'martyre',
        label: formatAbilityLabel(rupture),
        detail: `Rupture : inflige ${val} dégâts directs au démon`,
      });
    } else if (rupture.keyword === 'baume') {
      const val = rupture.value ?? 2;
      playerCohesionHealed += val;
      pushTrigger({
        id: `rupture-baume-${w.vertexId}`,
        sourceName: breakingRelic.name,
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'baume',
        label: formatAbilityLabel(rupture),
        detail: rupture.purgeSquadOnBreak
          ? `Rupture : +${val} Cohésion et -1 Souillure sur l’escouade`
          : `Rupture : +${val} Cohésion astrale`,
      });
    } else if (rupture.keyword === 'elan') {
      const val = rupture.value ?? 1;
      bonusPaNextTurn += val;
      resetGrimoireCooldowns = true;
      pushTrigger({
        id: `rupture-elan-${w.vertexId}`,
        sourceName: breakingRelic.name,
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'elan',
        label: formatAbilityLabel(rupture),
        detail: `Rupture : +${val} ${val > 1 ? 'Rites' : 'Rite'} au prochain tour & Reliquaire prêt`,
      });
    } else if (rupture.keyword === 'recolte') {
      const val = rupture.value ?? 25;
      const res = rupture.resource ?? 'goldPowder';
      bonusLoot[res] += val;
      if (rupture.extraFragment) {
        bonusLoot.fragments += 1;
      }
      pushTrigger({
        id: `rupture-recolte-${w.vertexId}`,
        sourceName: breakingRelic.name,
        vertexId: w.vertexId,
        side: 'player',
        phase: 'rupture',
        keyword: 'recolte',
        label: formatAbilityLabel(rupture),
        detail: `Rupture : +${val} ${res === 'goldPowder' ? 'Poudre d’Or' : 'Essence'}${rupture.extraFragment ? ' et +1 Fragment' : ''}`,
      });
    }
  }

  const damageToEnemy =
    playerControlledAfter + playerPentacleBonusDamage + bonusDamageToEnemy;
  const damageToPlayer =
    enemyControlledAfter +
    (enemyPentacleResonance ? 1 : 0) +
    bonusDamageToPlayer;

  const enemyCohesionAfter = Math.max(0, duel.enemyCohesion - damageToEnemy);
  const playerCohesionAfter = clamp(
    duel.playerCohesion - damageToPlayer + playerCohesionHealed,
    0,
    duel.playerMaxCohesion
  );

  return {
    links,
    relays,
    interiorPoints,
    playerControlledBefore,
    playerControlledAfter,
    enemyControlledBefore,
    enemyControlledAfter,
    playerPentacleResonance,
    enemyPentacleResonance,
    playerPentacleBonusDamage,
    damageToEnemy,
    damageToPlayer,
    bonusDamageToEnemy,
    bonusDamageToPlayer,
    playerCohesionHealed,
    bonusPaNextTurn,
    resetGrimoireCooldowns,
    bonusLoot,
    triggeredAbilities,
    enemyCohesionAfter,
    playerCohesionAfter,
    relicWear,
    willWin: enemyCohesionAfter <= 0,
    willLose: playerCohesionAfter <= 0 && enemyCohesionAfter > 0,
  };
}
