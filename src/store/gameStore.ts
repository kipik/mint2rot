import { createContext, useContext } from 'react';
import { getExpeditionDemons } from '../engine/demons';
import { clampPactLevel } from '../engine/pacts';
import {
  cloneAbilities,
  createStarterCollection,
  getRelicTemplateById,
} from '../engine/relics';
import { STARTER_SEAL_IDS, syncAchievementsAndSeals } from '../engine/seals';
import { completeTutorial, createTutorialCampaign } from '../engine/tutorial';
import type {
  CampaignState,
  DemonologistSealId,
  DuelState,
  RelicInstance,
} from '../engine/types';

export type ScreenId = 'title' | 'workshop' | 'binder' | 'duel' | 'extraction';

export const SAVE_STORAGE_KEY = 'mint-to-rot-save-v1';
export const TUTORIAL_STASH_STORAGE_KEY = 'mint-to-rot-tutorial-stash-v1';

export function createInitialCampaign(): CampaignState {
  const { collection, squadIds } = createStarterCollection();
  return {
    collection,
    squadIds,
    resources: {
      essence: 45,
      goldPowder: 35,
      fragments: 0,
    },
    expeditionsCompleted: 0,
    expeditionsLost: 0,
    nextExpeditionSeed: 0,
    highestUnlockedPact: 0,
    highestClearedPact: -1,
    selectedPactLevel: 0,
    unlockedSeals: [...STARTER_SEAL_IDS],
    selectedSealId: 'sceau-pentacle',
    unlockedAchievements: [],
    defeatedDemons: [],
    tutorialActive: false,
    tutorialCompleted: false,
    tutorialIntroSeen: false,
    activeExpedition: null,
  };
}

function hydrateRelicAbilities(relic: RelicInstance): RelicInstance {
  if (relic.abilities) return relic;
  const tpl = getRelicTemplateById(relic.templateId);
  return {
    ...relic,
    abilities: tpl ? cloneAbilities(tpl.abilities) : {},
  };
}

function hydrateRelicMap(
  map: Record<string, RelicInstance>
): Record<string, RelicInstance> {
  const next: Record<string, RelicInstance> = {};
  for (const [id, relic] of Object.entries(map)) {
    next[id] = hydrateRelicAbilities(relic);
  }
  return next;
}

function hydrateDuelState(
  duel: DuelState,
  fallbackPact = 0,
  fallbackSeal: DemonologistSealId | null = null
): DuelState {
  return {
    ...duel,
    pactLevel: clampPactLevel(duel.pactLevel ?? fallbackPact),
    activeSealId: duel.activeSealId ?? fallbackSeal,
    freeScarifyUsed: Boolean(duel.freeScarifyUsed),
    undoStack: Array.isArray(duel.undoStack) ? duel.undoStack : [],
    relics: hydrateRelicMap(duel.relics),
    abilityUses: duel.abilityUses ?? {},
    pendingLoot: duel.pendingLoot ?? {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
    },
    transgression: {
      ...duel.transgression,
      invertedInteriorId: duel.transgression.invertedInteriorId ?? null,
      falsifiedLink: duel.transgression.falsifiedLink ?? null,
      oblivionVertex: duel.transgression.oblivionVertex ?? null,
      smotheredInteriorId: duel.transgression.smotheredInteriorId ?? null,
      brittleVertex: duel.transgression.brittleVertex ?? null,
      titheInteriorId: duel.transgression.titheInteriorId ?? null,
      clockworkVertex: duel.transgression.clockworkVertex ?? null,
    },
  };
}

export function migrateCampaignState(raw: CampaignState): CampaignState {
  const collection = hydrateRelicMap(raw.collection);
  const highestUnlockedPact = clampPactLevel(raw.highestUnlockedPact ?? 0);
  const highestClearedPact =
    typeof raw.highestClearedPact === 'number' ? raw.highestClearedPact : -1;
  const selectedPactLevel = Math.min(
    highestUnlockedPact,
    clampPactLevel(raw.selectedPactLevel ?? 0)
  );
  const nextExpeditionSeed =
    typeof raw.nextExpeditionSeed === 'number'
      ? raw.nextExpeditionSeed
      : (raw.expeditionsCompleted ?? 0) + (raw.expeditionsLost ?? 0);

  const selectedSealId: DemonologistSealId =
    raw.selectedSealId ?? 'sceau-pentacle';

  const activeExpedition = raw.activeExpedition
    ? (() => {
        const expSeed = raw.activeExpedition.seed ?? 0;
        const expPact = clampPactLevel(raw.activeExpedition.pactLevel ?? 0);
        const expSeal: DemonologistSealId =
          raw.activeExpedition.activeSealId ?? selectedSealId;
        return {
          ...raw.activeExpedition,
          seed: expSeed,
          pactLevel: expPact,
          activeSealId: expSeal,
          circleDemons:
            raw.activeExpedition.circleDemons ?? getExpeditionDemons(expSeed),
          pendingRelicDraft: raw.activeExpedition.pendingRelicDraft ?? null,
          resolvedEventCircles:
            raw.activeExpedition.resolvedEventCircles ?? [],
          expeditionRelics: hydrateRelicMap(
            raw.activeExpedition.expeditionRelics
          ),
          activeDuel: raw.activeExpedition.activeDuel
            ? hydrateDuelState(
                raw.activeExpedition.activeDuel,
                expPact,
                expSeal
              )
            : null,
        };
      })()
    : null;

  const isVeteranSave =
    (raw.expeditionsCompleted ?? 0) > 0 ||
    (raw.expeditionsLost ?? 0) > 0 ||
    Object.keys(raw.collection).length > 6;

  return syncAchievementsAndSeals({
    ...raw,
    collection,
    nextExpeditionSeed,
    highestUnlockedPact,
    highestClearedPact,
    selectedPactLevel,
    unlockedSeals: Array.isArray(raw.unlockedSeals)
      ? raw.unlockedSeals
      : [...STARTER_SEAL_IDS],
    selectedSealId,
    unlockedAchievements: Array.isArray(raw.unlockedAchievements)
      ? raw.unlockedAchievements
      : [],
    defeatedDemons: Array.isArray(raw.defeatedDemons) ? raw.defeatedDemons : [],
    tutorialCompleted: raw.tutorialCompleted ?? isVeteranSave,
    tutorialActive: Boolean(raw.tutorialActive),
    tutorialIntroSeen: Boolean(raw.tutorialIntroSeen),
    activeExpedition,
  });
}

export function clearTutorialStash(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TUTORIAL_STASH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function startTutorialSession(current: CampaignState): CampaignState {
  const isFresh =
    (current.expeditionsCompleted ?? 0) === 0 &&
    (current.expeditionsLost ?? 0) === 0 &&
    Object.keys(current.collection).length <= 6 &&
    !current.activeExpedition;

  if (!isFresh && typeof window !== 'undefined') {
    try {
      const toStash: CampaignState = {
        ...current,
        tutorialActive: false,
        tutorialCompleted: true,
      };
      window.localStorage.setItem(
        TUTORIAL_STASH_STORAGE_KEY,
        JSON.stringify(toStash)
      );
    } catch {
      // Ignore quota errors
    }
  }

  return createTutorialCampaign();
}

export function endTutorialSession(current: CampaignState): CampaignState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(TUTORIAL_STASH_STORAGE_KEY);
      if (raw) {
        window.localStorage.removeItem(TUTORIAL_STASH_STORAGE_KEY);
        const parsed = JSON.parse(raw) as CampaignState;
        if (parsed && parsed.collection && Array.isArray(parsed.squadIds)) {
          return migrateCampaignState({
            ...parsed,
            tutorialActive: false,
            tutorialCompleted: true,
          });
        }
      }
    } catch {
      // Ignore parse/storage errors and fall back to keeping current campaign
    }
  }
  return completeTutorial(current);
}

export function loadCampaign(): CampaignState {
  if (typeof window === 'undefined') return createInitialCampaign();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialCampaign();
    const parsed = JSON.parse(raw) as CampaignState;
    if (!parsed || !parsed.collection || !Array.isArray(parsed.squadIds)) {
      return createInitialCampaign();
    }
    return migrateCampaignState(parsed);
  } catch {
    return createInitialCampaign();
  }
}

export function saveCampaign(state: CampaignState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export interface GameContextValue {
  campaign: CampaignState;
  screen: ScreenId;
  muted: boolean;
  ambientOn: boolean;
  setScreen: (screen: ScreenId) => void;
  toggleMute: () => void;
  toggleAmbient: () => void;
  startNewExpedition: () => void;
  startTutorialAction: () => void;
  dismissTutorialIntroAction: () => void;
  finishTutorialAction: () => void;
  setPactLevelAction: (level: number) => void;
  setSealAction: (sealId: DemonologistSealId) => void;
  cyclePresageAction: () => void;
  deployRelicAction: (relicId: string, vertexId: number) => void;
  moveRelicAction: (fromVertex: number, toVertex: number) => void;
  toggleSleepAction: (vertexId: number) => void;
  scarifyRelicAction: (vertexId: number) => void;
  recallRelicAction: (vertexId: number) => void;
  undoTurnAction: () => void;
  resetTurnAction: () => void;
  resolveTurnAction: () => void;
  descendAction: () => void;
  extractAction: () => void;
  chooseInterCircleEventAction: (choiceId: string) => void;
  chooseRelicDraftAction: (templateIdOrTribute: string) => void;
  purifyAction: (relicId: string) => void;
  sleeveAction: (relicId: string) => void;
  gildAction: (relicId: string) => void;
  reconstructAction: (relicId: string) => void;
  forgeRelicAction: (templateId?: string) => void;
  toggleSquadAction: (relicId: string) => void;
  resetSaveAction: () => void;
}

export const GameContext = createContext<GameContextValue | null>(null);

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameContext.Provider');
  }
  return ctx;
}
