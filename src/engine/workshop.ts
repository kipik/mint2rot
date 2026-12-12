import { createDuelState } from './duel';
import {
  cloneRelic,
  createRelicInstance,
  getUnlockableTemplates,
  type RelicTemplate,
} from './relics';
import type {
  CampaignState,
  DuelState,
  ExpeditionState,
  RelicInstance,
} from './types';

export const COSTS = {
  purifyEssence: 20,
  sleeveEssence: 25,
  gildGold: 30,
  reconstructEssence: 35,
  reconstructFragments: 1,
  forgeEssence: 55,
  forgeGold: 30,
} as const;

export const MAX_SQUAD_SIZE = 6;
export const BASE_PLAYER_COHESION = 10;

export function canPurify(
  relic: RelicInstance,
  essence: number
): boolean {
  return (
    !relic.broken &&
    (relic.taint > 0 || relic.integrity < relic.maxIntegrity) &&
    essence >= COSTS.purifyEssence
  );
}

export function purifyRelic(
  campaign: CampaignState,
  relicId: string
): CampaignState {
  const relic = campaign.collection[relicId];
  if (!relic || !canPurify(relic, campaign.resources.essence)) return campaign;

  const updated = cloneRelic(relic);
  updated.taint = 0;
  updated.integrity = Math.min(updated.maxIntegrity, updated.integrity + 25);

  return {
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.purifyEssence,
    },
  };
}

export function canSleeve(
  relic: RelicInstance,
  essence: number
): boolean {
  return !relic.broken && !relic.sleeved && essence >= COSTS.sleeveEssence;
}

export function sleeveRelic(
  campaign: CampaignState,
  relicId: string
): CampaignState {
  const relic = campaign.collection[relicId];
  if (!relic || !canSleeve(relic, campaign.resources.essence)) return campaign;

  const updated = cloneRelic(relic);
  updated.sleeved = true;
  updated.sleeveShield = 15;

  return {
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.sleeveEssence,
    },
  };
}

export function canGild(
  relic: RelicInstance,
  goldPowder: number
): boolean {
  return (
    !relic.broken &&
    !relic.gilded &&
    relic.integrity <= 50 &&
    goldPowder >= COSTS.gildGold
  );
}

/**
 * Kintsugi Alchemical Sublimation:
 * Pours molten gold into a cracked (<= 50) relic's fissures.
 * Permanently boosts Flux (+1 on active links), locks maxIntegrity to min(max, 85)
 * and restores integrity to maxIntegrity, while adding Kintsugi rigidity (+3 wear on pressure/friction).
 */
export function gildRelic(
  campaign: CampaignState,
  relicId: string
): CampaignState {
  const relic = campaign.collection[relicId];
  if (!relic || !canGild(relic, campaign.resources.goldPowder)) return campaign;

  const updated = cloneRelic(relic);
  updated.gilded = true;
  updated.maxIntegrity = Math.min(updated.maxIntegrity, 85);
  updated.integrity = updated.maxIntegrity;
  updated.scars.push({
    id: `kintsugi-${relicId}-${Date.now()}`,
    label: 'Sublimation Kintsugi',
    detail:
      'Or alchimique coulé dans les fissures : +1 Flux permanent, Double État (Mint + Éveil actifs > 50), structure rigidifiée.',
    turnOrContext: 'Atelier d’Orfèvrerie',
    kind: 'kintsugi',
  });

  return {
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      goldPowder: campaign.resources.goldPowder - COSTS.gildGold,
    },
  };
}

export function canReconstruct(
  relic: RelicInstance,
  essence: number,
  fragments: number
): boolean {
  return (
    relic.broken &&
    essence >= COSTS.reconstructEssence &&
    fragments >= COSTS.reconstructFragments
  );
}

export function reconstructRelic(
  campaign: CampaignState,
  relicId: string
): CampaignState {
  const relic = campaign.collection[relicId];
  if (
    !relic ||
    !canReconstruct(
      relic,
      campaign.resources.essence,
      campaign.resources.fragments
    )
  ) {
    return campaign;
  }

  const updated = cloneRelic(relic);
  updated.broken = false;
  updated.maxIntegrity = Math.max(60, updated.maxIntegrity - 10);
  updated.integrity = updated.maxIntegrity;
  updated.taint = 0;
  updated.scars.push({
    id: `recon-${relicId}-${Date.now()}`,
    label: 'Reconstruction de Fragments',
    detail: `Réassemblée à l’établi (Intégrité max réduite à ${updated.maxIntegrity}).`,
    turnOrContext: 'Atelier d’Orfèvrerie',
    kind: 'reconstruction',
  });

  return {
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.reconstructEssence,
      fragments: campaign.resources.fragments - COSTS.reconstructFragments,
    },
  };
}

export function getNextForgeableTemplate(
  campaign: CampaignState
): RelicTemplate | null {
  const ownedTemplateIds = Object.values(campaign.collection).map(
    (r) => r.templateId
  );
  const unlockables = getUnlockableTemplates(ownedTemplateIds);
  return unlockables[0] ?? null;
}

export function canForgeRelic(campaign: CampaignState): boolean {
  return (
    getNextForgeableTemplate(campaign) !== null &&
    campaign.resources.essence >= COSTS.forgeEssence &&
    campaign.resources.goldPowder >= COSTS.forgeGold
  );
}

export function forgeNextRelic(campaign: CampaignState): CampaignState {
  const tpl = getNextForgeableTemplate(campaign);
  if (!tpl || !canForgeRelic(campaign)) return campaign;

  const instanceId = `relic-${tpl.templateId}-${Object.keys(campaign.collection).length + 1}`;
  const created = createRelicInstance(tpl, instanceId);

  return {
    ...campaign,
    collection: {
      ...campaign.collection,
      [instanceId]: created,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.forgeEssence,
      goldPowder: campaign.resources.goldPowder - COSTS.forgeGold,
    },
  };
}

export function toggleSquadMember(
  campaign: CampaignState,
  relicId: string
): CampaignState {
  const relic = campaign.collection[relicId];
  if (!relic) return campaign;

  const exists = campaign.squadIds.includes(relicId);
  if (exists) {
    if (campaign.squadIds.length <= 4) return campaign; // keep minimum 4 relics
    return {
      ...campaign,
      squadIds: campaign.squadIds.filter((id) => id !== relicId),
    };
  }

  if (relic.broken || campaign.squadIds.length >= MAX_SQUAD_SIZE) {
    return campaign;
  }

  return {
    ...campaign,
    squadIds: [...campaign.squadIds, relicId],
  };
}

export function startExpedition(campaign: CampaignState): CampaignState {
  const validSquad = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  );
  if (validSquad.length < 4) return campaign;

  const expeditionRelics: Record<string, RelicInstance> = {};
  for (const id of validSquad) {
    expeditionRelics[id] = cloneRelic(campaign.collection[id]);
  }

  const duel = createDuelState(
    1,
    expeditionRelics,
    validSquad,
    BASE_PLAYER_COHESION,
    BASE_PLAYER_COHESION
  );

  const expedition: ExpeditionState = {
    currentCircle: 1,
    maxCircles: 4,
    squadIds: validSquad,
    expeditionRelics,
    playerCohesion: BASE_PLAYER_COHESION,
    playerMaxCohesion: BASE_PLAYER_COHESION,
    unsecuredLoot: {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
      newRelicIds: [],
    },
    completedCircles: [],
    resolvedEventCircles: [],
    activeDuel: duel,
    phase: 'duel',
  };

  return {
    ...campaign,
    activeExpedition: expedition,
  };
}

export function updateActiveDuel(
  campaign: CampaignState,
  nextDuel: DuelState
): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp) return campaign;

  // If duel just ended in victory or defeat, transition expedition phase
  if (nextDuel.status === 'victory') {
    const updatedRelics = { ...exp.expeditionRelics };
    let brokenCount = 0;
    for (const [id, r] of Object.entries(nextDuel.relics)) {
      updatedRelics[id] = cloneRelic(r);
      if (r.broken) brokenCount += 1;
    }

    // Unlock a new relic template deterministically if available
    const ownedTemplates = [
      ...Object.values(campaign.collection).map((r) => r.templateId),
      ...exp.unsecuredLoot.newRelicIds,
    ];
    const unlockables = getUnlockableTemplates(ownedTemplates);
    const unlockedIds = [...exp.unsecuredLoot.newRelicIds];
    if (unlockables.length > 0) {
      unlockedIds.push(unlockables[0].templateId);
    }

    const pending = nextDuel.pendingLoot ?? {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
    };

    const updatedLoot = {
      essence:
        exp.unsecuredLoot.essence +
        nextDuel.demon.rewardEssence +
        pending.essence,
      goldPowder:
        exp.unsecuredLoot.goldPowder +
        nextDuel.demon.rewardGold +
        pending.goldPowder,
      fragments:
        exp.unsecuredLoot.fragments + brokenCount + pending.fragments,
      newRelicIds: unlockedIds,
    };

    const isFinalCircle = exp.currentCircle >= exp.maxCircles;

    return {
      ...campaign,
      activeExpedition: {
        ...exp,
        expeditionRelics: updatedRelics,
        playerCohesion: nextDuel.playerCohesion,
        unsecuredLoot: updatedLoot,
        completedCircles: [...exp.completedCircles, exp.currentCircle],
        activeDuel: nextDuel,
        phase: isFinalCircle ? 'victory' : 'extraction',
      },
    };
  }

  if (nextDuel.status === 'defeat') {
    const updatedRelics = { ...exp.expeditionRelics };
    let fragmentsRecovered = 0;
    for (const [id, r] of Object.entries(nextDuel.relics)) {
      updatedRelics[id] = cloneRelic(r);
      if (r.broken) fragmentsRecovered += 1;
    }

    const pendingFragments = nextDuel.pendingLoot?.fragments ?? 0;

    return {
      ...campaign,
      activeExpedition: {
        ...exp,
        expeditionRelics: updatedRelics,
        playerCohesion: 0,
        unsecuredLoot: {
          ...exp.unsecuredLoot,
          fragments: fragmentsRecovered + pendingFragments,
        },
        activeDuel: nextDuel,
        phase: 'defeat',
      },
    };
  }

  return {
    ...campaign,
    activeExpedition: {
      ...exp,
      activeDuel: nextDuel,
    },
  };
}

export function descendToNextCircle(campaign: CampaignState): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp || exp.phase !== 'extraction') return campaign;

  const nextCircle = exp.currentCircle + 1;
  // Recover +2 Cohesion between circles (up to max) as a brief astral respite
  const carriedCohesion = Math.min(exp.playerMaxCohesion, exp.playerCohesion + 2);
  const nextDuel = createDuelState(
    nextCircle,
    exp.expeditionRelics,
    exp.squadIds,
    carriedCohesion,
    exp.playerMaxCohesion
  );

  return {
    ...campaign,
    activeExpedition: {
      ...exp,
      currentCircle: nextCircle,
      playerCohesion: carriedCohesion,
      activeDuel: nextDuel,
      phase: 'duel',
    },
  };
}

/**
 * Extracts safely back to the Workshop, banking all unsecured loot, unlocked relics,
 * and persisting all relic wear/scars/breaks back into the collection.
 */
export function extractToWorkshop(campaign: CampaignState): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp) return campaign;

  const nextCollection = { ...campaign.collection };
  for (const [id, r] of Object.entries(exp.expeditionRelics)) {
    nextCollection[id] = cloneRelic(r);
  }

  const isVictory = exp.phase === 'victory';
  const isDefeat = exp.phase === 'defeat';

  if (!isDefeat) {
    // Bank unlocked relics
    const allUnlockables = getUnlockableTemplates([]);
    for (const tplId of exp.unsecuredLoot.newRelicIds) {
      const tpl = allUnlockables.find((t) => t.templateId === tplId);
      if (tpl) {
        const instanceId = `relic-${tpl.templateId}-${Object.keys(nextCollection).length + 1}`;
        nextCollection[instanceId] = createRelicInstance(tpl, instanceId);
      }
    }
  }

  const nextResources = isDefeat
    ? {
        // On defeat, unsecured Essence/Gold are lost, but Fragments of broken cards return
        essence: campaign.resources.essence,
        goldPowder: campaign.resources.goldPowder,
        fragments:
          campaign.resources.fragments +
          Math.max(1, exp.unsecuredLoot.fragments),
      }
    : {
        essence: campaign.resources.essence + exp.unsecuredLoot.essence,
        goldPowder:
          campaign.resources.goldPowder + exp.unsecuredLoot.goldPowder,
        fragments:
          campaign.resources.fragments + exp.unsecuredLoot.fragments,
      };

  // Remove broken relics from active squadIds automatically
  const nextSquadIds = campaign.squadIds.filter(
    (id) => nextCollection[id] && !nextCollection[id].broken
  );

  return {
    ...campaign,
    collection: nextCollection,
    squadIds: nextSquadIds,
    resources: nextResources,
    expeditionsCompleted:
      campaign.expeditionsCompleted + (isVictory || exp.phase === 'extraction' ? 1 : 0),
    expeditionsLost: campaign.expeditionsLost + (isDefeat ? 1 : 0),
    activeExpedition: null,
  };
}
