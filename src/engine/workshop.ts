import { getExpeditionDemons } from './demons';
import { createDuelState } from './duel';
import {
  MAX_PACT_LEVEL,
  clampPactLevel,
  getPactProfile,
  scaleRewardForPact,
} from './pacts';
import {
  RELIC_TEMPLATES,
  cloneRelic,
  createRelicInstance,
  getRelicTemplateById,
  getUnlockableTemplates,
  type RelicTemplate,
} from './relics';
import { syncAchievementsAndSeals } from './seals';
import type {
  CampaignState,
  DemonologistSealId,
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

export const DRAFT_TRIBUTE_REWARD = {
  essence: 30,
  goldPowder: 20,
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

  return syncAchievementsAndSeals({
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.purifyEssence,
    },
  });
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

  return syncAchievementsAndSeals({
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      essence: campaign.resources.essence - COSTS.sleeveEssence,
    },
  });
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

  return syncAchievementsAndSeals({
    ...campaign,
    collection: {
      ...campaign.collection,
      [relicId]: updated,
    },
    resources: {
      ...campaign.resources,
      goldPowder: campaign.resources.goldPowder - COSTS.gildGold,
    },
  });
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

  return syncAchievementsAndSeals({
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
  });
}

function rotateArray<T>(items: T[], offset: number): T[] {
  if (items.length <= 1) return [...items];
  const idx = Math.abs(Math.floor(offset)) % items.length;
  return [...items.slice(idx), ...items.slice(0, idx)];
}

export function getForgeableChoices(campaign: CampaignState): RelicTemplate[] {
  const ownedTemplateIds = Object.values(campaign.collection).map(
    (r) => r.templateId
  );
  const unlockables = getUnlockableTemplates(ownedTemplateIds);
  const choices: RelicTemplate[] = [];

  for (const tpl of unlockables) {
    if (choices.length >= 3) break;
    choices.push(tpl);
  }

  if (choices.length < 3) {
    const offset =
      Object.keys(campaign.collection).length +
      (campaign.nextExpeditionSeed ?? 0);
    const pool = rotateArray(RELIC_TEMPLATES, offset);
    for (const tpl of pool) {
      if (choices.length >= 3) break;
      if (!choices.some((c) => c.templateId === tpl.templateId)) {
        choices.push(tpl);
      }
    }
  }

  return choices;
}

export function getNextForgeableTemplate(
  campaign: CampaignState
): RelicTemplate | null {
  return getForgeableChoices(campaign)[0] ?? null;
}

export function canForgeRelic(campaign: CampaignState): boolean {
  return (
    getForgeableChoices(campaign).length > 0 &&
    campaign.resources.essence >= COSTS.forgeEssence &&
    campaign.resources.goldPowder >= COSTS.forgeGold
  );
}

export function forgeRelicByTemplate(
  campaign: CampaignState,
  templateId: string
): CampaignState {
  if (!canForgeRelic(campaign)) return campaign;
  const choices = getForgeableChoices(campaign);
  const tpl =
    choices.find((c) => c.templateId === templateId) ??
    getRelicTemplateById(templateId);
  if (!tpl) return campaign;

  const instanceId = `relic-${tpl.templateId}-${Object.keys(campaign.collection).length + 1}`;
  const created = createRelicInstance(tpl, instanceId);

  return syncAchievementsAndSeals({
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
  });
}

export function forgeNextRelic(campaign: CampaignState): CampaignState {
  const tpl = getNextForgeableTemplate(campaign);
  if (!tpl) return campaign;
  return forgeRelicByTemplate(campaign, tpl.templateId);
}

export function setSelectedPactLevel(
  campaign: CampaignState,
  pactLevel: number
): CampaignState {
  const maxUnlocked = clampPactLevel(campaign.highestUnlockedPact ?? 0);
  const clamped = Math.max(0, Math.min(maxUnlocked, clampPactLevel(pactLevel)));
  return {
    ...campaign,
    selectedPactLevel: clamped,
  };
}

export function setSelectedSeal(
  campaign: CampaignState,
  sealId: DemonologistSealId
): CampaignState {
  const synced = syncAchievementsAndSeals(campaign);
  if (!synced.unlockedSeals.includes(sealId)) return synced;
  return {
    ...synced,
    selectedSealId: sealId,
  };
}

export function cycleExpeditionSeed(campaign: CampaignState): CampaignState {
  if (campaign.activeExpedition) return campaign;
  return {
    ...campaign,
    nextExpeditionSeed: (campaign.nextExpeditionSeed ?? 0) + 1,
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
    if (campaign.squadIds.length <= 4) return campaign;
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

export function buildRelicDraftChoices(
  campaign: CampaignState,
  alreadyClaimedTemplateIds: string[],
  seed: number,
  circle: number
): string[] {
  const ownedTemplates = [
    ...Object.values(campaign.collection).map((r) => r.templateId),
    ...alreadyClaimedTemplateIds,
  ];
  const unlockables = rotateArray(
    getUnlockableTemplates(ownedTemplates),
    seed === 0 ? 0 : seed * 3 + (circle - 1) * 2
  );

  const draft: string[] = [];
  for (const tpl of unlockables) {
    if (draft.length >= 3) break;
    draft.push(tpl.templateId);
  }

  if (draft.length < 3) {
    const veteranPool = rotateArray(
      RELIC_TEMPLATES,
      seed * 5 + circle * 3 + Object.keys(campaign.collection).length
    );
    for (const tpl of veteranPool) {
      if (draft.length >= 3) break;
      if (!draft.includes(tpl.templateId)) {
        draft.push(tpl.templateId);
      }
    }
  }

  return draft;
}

export function chooseRelicDraft(
  campaign: CampaignState,
  choiceTemplateIdOrTribute: string
): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp || !exp.pendingRelicDraft || exp.pendingRelicDraft.length === 0) {
    return campaign;
  }

  if (choiceTemplateIdOrTribute === 'tribute') {
    const bonusEssence = scaleRewardForPact(
      DRAFT_TRIBUTE_REWARD.essence,
      exp.pactLevel ?? 0
    );
    const bonusGold = scaleRewardForPact(
      DRAFT_TRIBUTE_REWARD.goldPowder,
      exp.pactLevel ?? 0
    );
    return {
      ...campaign,
      activeExpedition: {
        ...exp,
        unsecuredLoot: {
          ...exp.unsecuredLoot,
          essence: exp.unsecuredLoot.essence + bonusEssence,
          goldPowder: exp.unsecuredLoot.goldPowder + bonusGold,
        },
        pendingRelicDraft: null,
      },
    };
  }

  if (!exp.pendingRelicDraft.includes(choiceTemplateIdOrTribute)) {
    return campaign;
  }

  return {
    ...campaign,
    activeExpedition: {
      ...exp,
      unsecuredLoot: {
        ...exp.unsecuredLoot,
        newRelicIds: [...exp.unsecuredLoot.newRelicIds, choiceTemplateIdOrTribute],
      },
      pendingRelicDraft: null,
    },
  };
}

function autoResolvePendingDraft(campaign: CampaignState): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp || !exp.pendingRelicDraft || exp.pendingRelicDraft.length === 0) {
    return campaign;
  }
  const ownedSet = new Set([
    ...Object.values(campaign.collection).map((r) => r.templateId),
    ...exp.unsecuredLoot.newRelicIds,
  ]);
  const firstUnowned = exp.pendingRelicDraft.find((id) => !ownedSet.has(id));
  return chooseRelicDraft(campaign, firstUnowned ?? 'tribute');
}

export function startExpedition(rawCampaign: CampaignState): CampaignState {
  const campaign = syncAchievementsAndSeals(rawCampaign);
  const validSquad = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  );
  if (validSquad.length < 4) return campaign;

  const pactLevel = clampPactLevel(
    Math.min(
      campaign.selectedPactLevel ?? 0,
      campaign.highestUnlockedPact ?? 0
    )
  );
  const activeSealId = campaign.selectedSealId ?? 'sceau-pentacle';
  const pact = getPactProfile(pactLevel);
  const seed = campaign.nextExpeditionSeed ?? 0;
  const circleDemons = getExpeditionDemons(seed);
  const maxCohesion = Math.max(
    1,
    BASE_PLAYER_COHESION - pact.playerMaxCohesionPenalty
  );

  const expeditionRelics: Record<string, RelicInstance> = {};
  for (const id of validSquad) {
    expeditionRelics[id] = cloneRelic(campaign.collection[id]);
  }

  const duel = createDuelState(
    1,
    expeditionRelics,
    validSquad,
    maxCohesion,
    maxCohesion,
    {
      demonId: circleDemons[0],
      pactLevel,
      sealId: activeSealId,
    }
  );

  const expedition: ExpeditionState = {
    seed,
    pactLevel,
    activeSealId,
    circleDemons,
    currentCircle: 1,
    maxCircles: 4,
    squadIds: validSquad,
    expeditionRelics,
    playerCohesion: maxCohesion,
    playerMaxCohesion: maxCohesion,
    unsecuredLoot: {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
      newRelicIds: [],
    },
    pendingRelicDraft: null,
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

  if (nextDuel.status === 'victory') {
    const pactLevel = exp.pactLevel ?? 0;
    const updatedRelics = { ...exp.expeditionRelics };
    let brokenCount = 0;
    for (const [id, r] of Object.entries(nextDuel.relics)) {
      updatedRelics[id] = cloneRelic(r);
      if (r.broken) brokenCount += 1;
    }

    const pending = nextDuel.pendingLoot ?? {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
    };

    const scaledEssenceReward = scaleRewardForPact(
      nextDuel.demon.rewardEssence,
      pactLevel
    );
    const scaledGoldReward = scaleRewardForPact(
      nextDuel.demon.rewardGold,
      pactLevel
    );

    const draftChoices = buildRelicDraftChoices(
      campaign,
      exp.unsecuredLoot.newRelicIds,
      exp.seed ?? 0,
      exp.currentCircle
    );

    const updatedLoot = {
      essence:
        exp.unsecuredLoot.essence + scaledEssenceReward + pending.essence,
      goldPowder:
        exp.unsecuredLoot.goldPowder + scaledGoldReward + pending.goldPowder,
      fragments:
        exp.unsecuredLoot.fragments + brokenCount + pending.fragments,
      newRelicIds: [...exp.unsecuredLoot.newRelicIds],
    };

    const isFinalCircle = exp.currentCircle >= exp.maxCircles;
    const prevDefeated = campaign.defeatedDemons ?? [];
    const nextDefeated = prevDefeated.includes(nextDuel.demon.id)
      ? prevDefeated
      : [...prevDefeated, nextDuel.demon.id];

    return syncAchievementsAndSeals({
      ...campaign,
      defeatedDemons: nextDefeated,
      activeExpedition: {
        ...exp,
        expeditionRelics: updatedRelics,
        playerCohesion: nextDuel.playerCohesion,
        unsecuredLoot: updatedLoot,
        pendingRelicDraft: draftChoices.length > 0 ? draftChoices : null,
        completedCircles: [...exp.completedCircles, exp.currentCircle],
        activeDuel: nextDuel,
        phase: isFinalCircle ? 'victory' : 'extraction',
      },
    });
  }

  if (nextDuel.status === 'defeat') {
    const updatedRelics = { ...exp.expeditionRelics };
    let fragmentsRecovered = 0;
    for (const [id, r] of Object.entries(nextDuel.relics)) {
      updatedRelics[id] = cloneRelic(r);
      if (r.broken) fragmentsRecovered += 1;
    }

    const pendingFragments = nextDuel.pendingLoot?.fragments ?? 0;

    return syncAchievementsAndSeals({
      ...campaign,
      activeExpedition: {
        ...exp,
        expeditionRelics: updatedRelics,
        playerCohesion: 0,
        unsecuredLoot: {
          ...exp.unsecuredLoot,
          fragments: fragmentsRecovered + pendingFragments,
        },
        pendingRelicDraft: null,
        activeDuel: nextDuel,
        phase: 'defeat',
      },
    });
  }

  return syncAchievementsAndSeals({
    ...campaign,
    activeExpedition: {
      ...exp,
      activeDuel: nextDuel,
    },
  });
}

export function descendToNextCircle(rawCampaign: CampaignState): CampaignState {
  const campaign = autoResolvePendingDraft(rawCampaign);
  const exp = campaign.activeExpedition;
  if (!exp || exp.phase !== 'extraction') return campaign;

  const pactLevel = exp.pactLevel ?? 0;
  const activeSealId = exp.activeSealId ?? campaign.selectedSealId ?? 'sceau-pentacle';
  const pact = getPactProfile(pactLevel);
  const nextCircle = exp.currentCircle + 1;
  const carriedCohesion = Math.min(
    exp.playerMaxCohesion,
    exp.playerCohesion + pact.interCircleHeal
  );
  const route = exp.circleDemons ?? getExpeditionDemons(exp.seed ?? 0);
  const nextDemonId = route[Math.max(0, Math.min(route.length - 1, nextCircle - 1))];

  const nextDuel = createDuelState(
    nextCircle,
    exp.expeditionRelics,
    exp.squadIds,
    carriedCohesion,
    exp.playerMaxCohesion,
    {
      demonId: nextDemonId,
      pactLevel,
      sealId: activeSealId,
    }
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

export function extractToWorkshop(rawCampaign: CampaignState): CampaignState {
  const campaign =
    rawCampaign.activeExpedition?.phase === 'defeat'
      ? rawCampaign
      : autoResolvePendingDraft(rawCampaign);
  const exp = campaign.activeExpedition;
  if (!exp) return campaign;

  const nextCollection = { ...campaign.collection };
  for (const [id, r] of Object.entries(exp.expeditionRelics)) {
    nextCollection[id] = cloneRelic(r);
  }

  const isVictory = exp.phase === 'victory';
  const isDefeat = exp.phase === 'defeat';

  if (!isDefeat) {
    for (const tplId of exp.unsecuredLoot.newRelicIds) {
      const tpl = getRelicTemplateById(tplId);
      if (tpl) {
        let counter = Object.keys(nextCollection).length + 1;
        let instanceId = `relic-${tpl.templateId}-${counter}`;
        while (nextCollection[instanceId]) {
          counter += 1;
          instanceId = `relic-${tpl.templateId}-${counter}`;
        }
        nextCollection[instanceId] = createRelicInstance(tpl, instanceId);
      }
    }
  }

  const nextResources = isDefeat
    ? {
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

  const nextSquadIds = campaign.squadIds.filter(
    (id) => nextCollection[id] && !nextCollection[id].broken
  );

  const pactLevel = exp.pactLevel ?? 0;
  const prevHighestCleared = campaign.highestClearedPact ?? -1;
  const prevHighestUnlocked = campaign.highestUnlockedPact ?? 0;

  const nextHighestCleared = isVictory
    ? Math.max(prevHighestCleared, pactLevel)
    : prevHighestCleared;
  const nextHighestUnlocked = isVictory
    ? Math.min(MAX_PACT_LEVEL, Math.max(prevHighestUnlocked, pactLevel + 1))
    : prevHighestUnlocked;

  return syncAchievementsAndSeals({
    ...campaign,
    collection: nextCollection,
    squadIds: nextSquadIds,
    resources: nextResources,
    expeditionsCompleted:
      campaign.expeditionsCompleted +
      (isVictory || exp.phase === 'extraction' ? 1 : 0),
    expeditionsLost: campaign.expeditionsLost + (isDefeat ? 1 : 0),
    nextExpeditionSeed: (campaign.nextExpeditionSeed ?? 0) + 1,
    highestClearedPact: nextHighestCleared,
    highestUnlockedPact: nextHighestUnlocked,
    activeExpedition: null,
  });
}
