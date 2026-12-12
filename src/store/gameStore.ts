import { createContext, useContext } from 'react';
import {
  cloneAbilities,
  createStarterCollection,
  getRelicTemplateById,
} from '../engine/relics';
import type { CampaignState, DuelState, RelicInstance } from '../engine/types';

export type ScreenId = 'title' | 'workshop' | 'binder' | 'duel' | 'extraction';

export const SAVE_STORAGE_KEY = 'mint-to-rot-save-v1';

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

function hydrateDuelState(duel: DuelState): DuelState {
  return {
    ...duel,
    relics: hydrateRelicMap(duel.relics),
    abilityUses: duel.abilityUses ?? {},
    pendingLoot: duel.pendingLoot ?? {
      essence: 0,
      goldPowder: 0,
      fragments: 0,
    },
    transgression: {
      ...duel.transgression,
      oblivionVertex: duel.transgression.oblivionVertex ?? null,
    },
  };
}

export function migrateCampaignState(raw: CampaignState): CampaignState {
  const collection = hydrateRelicMap(raw.collection);
  const activeExpedition = raw.activeExpedition
    ? {
        ...raw.activeExpedition,
        resolvedEventCircles: raw.activeExpedition.resolvedEventCircles ?? [],
        expeditionRelics: hydrateRelicMap(raw.activeExpedition.expeditionRelics),
        activeDuel: raw.activeExpedition.activeDuel
          ? hydrateDuelState(raw.activeExpedition.activeDuel)
          : null,
      }
    : null;

  return {
    ...raw,
    collection,
    activeExpedition,
  };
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
  setScreen: (screen: ScreenId) => void;
  toggleMute: () => void;
  startNewExpedition: () => void;
  deployRelicAction: (relicId: string, vertexId: number) => void;
  moveRelicAction: (fromVertex: number, toVertex: number) => void;
  toggleSleepAction: (vertexId: number) => void;
  scarifyRelicAction: (vertexId: number) => void;
  recallRelicAction: (vertexId: number) => void;
  resolveTurnAction: () => void;
  descendAction: () => void;
  extractAction: () => void;
  chooseInterCircleEventAction: (choiceId: string) => void;
  purifyAction: (relicId: string) => void;
  sleeveAction: (relicId: string) => void;
  gildAction: (relicId: string) => void;
  reconstructAction: (relicId: string) => void;
  forgeRelicAction: () => void;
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
