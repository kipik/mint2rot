import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  Hammer,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { WORKSHOP_BG } from './assets/artwork';
import { soundEngine } from './audio/soundEngine';
import { BinderScreen } from './components/BinderScreen';
import { DuelScreen } from './components/DuelScreen';
import { ExtractionScreen } from './components/ExtractionScreen';
import { RulesModal } from './components/RulesModal';
import { WorkshopScreen } from './components/WorkshopScreen';
import {
  deployRelic,
  moveRelic,
  recallRelic,
  resolveTurn,
  scarifyRelic,
  toggleSleepRelic,
} from './engine/duel';
import { isAwakenedIntegrity, type CampaignState } from './engine/types';
import { applyInterCircleChoice } from './engine/events';
import {
  descendToNextCircle,
  extractToWorkshop,
  forgeNextRelic,
  gildRelic,
  purifyRelic,
  reconstructRelic,
  sleeveRelic,
  startExpedition,
  toggleSquadMember,
  updateActiveDuel,
} from './engine/workshop';
import {
  GameContext,
  createInitialCampaign,
  loadCampaign,
  saveCampaign,
  type ScreenId,
} from './store/gameStore';

function deriveScreen(campaign: CampaignState, requested: ScreenId): ScreenId {
  if (campaign.activeExpedition) {
    if (campaign.activeExpedition.phase === 'duel') return 'duel';
    return 'extraction';
  }
  if (requested === 'duel' || requested === 'extraction') {
    return 'workshop';
  }
  return requested;
}

export function App() {
  const [campaign, setCampaign] = useState<CampaignState>(() => loadCampaign());
  const [requestedScreen, setRequestedScreen] = useState<ScreenId>(() =>
    campaign.activeExpedition ? 'duel' : 'title'
  );
  const [muted, setMuted] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const screen = deriveScreen(campaign, requestedScreen);

  useEffect(() => {
    saveCampaign(campaign);
  }, [campaign]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      return next;
    });
  }, []);

  const startNewExpedition = useCallback(() => {
    soundEngine.play('resolve');
    setCampaign((prev) => startExpedition(prev));
    setRequestedScreen('duel');
  }, []);

  const deployRelicAction = useCallback((relicId: string, vertexId: number) => {
    soundEngine.play('deploy');
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      return updateActiveDuel(prev, deployRelic(duel, relicId, vertexId));
    });
  }, []);

  const moveRelicAction = useCallback(
    (fromVertex: number, toVertex: number) => {
      soundEngine.play('move');
      setCampaign((prev) => {
        const duel = prev.activeExpedition?.activeDuel;
        if (!duel) return prev;
        return updateActiveDuel(prev, moveRelic(duel, fromVertex, toVertex));
      });
    },
    []
  );

  const toggleSleepAction = useCallback((vertexId: number) => {
    soundEngine.play('click');
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      return updateActiveDuel(prev, toggleSleepRelic(duel, vertexId));
    });
  }, []);

  const scarifyRelicAction = useCallback((vertexId: number) => {
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      const slot = duel.slots[vertexId];
      const before = slot?.playerRelic
        ? duel.relics[slot.playerRelic.relicId]
        : null;
      const nextDuel = scarifyRelic(duel, vertexId);
      const after = slot?.playerRelic
        ? nextDuel.relics[slot.playerRelic.relicId]
        : null;
      if (
        before &&
        after &&
        !isAwakenedIntegrity(before.integrity) &&
        isAwakenedIntegrity(after.integrity)
      ) {
        soundEngine.play('awaken');
      } else {
        soundEngine.play('scarify');
      }
      return updateActiveDuel(prev, nextDuel);
    });
  }, []);

  const recallRelicAction = useCallback((vertexId: number) => {
    soundEngine.play('move');
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      return updateActiveDuel(prev, recallRelic(duel, vertexId));
    });
  }, []);

  const resolveTurnAction = useCallback(() => {
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      const resolved = resolveTurn(duel);
      if (resolved.status === 'victory') {
        soundEngine.play('victory');
      } else if (resolved.status === 'defeat') {
        soundEngine.play('defeat');
      } else {
        const anyBroke = Object.values(resolved.relics).some(
          (r) => r.broken && !duel.relics[r.instanceId]?.broken
        );
        const anyAwakened = Object.values(resolved.relics).some(
          (r) =>
            isAwakenedIntegrity(r.integrity) &&
            duel.relics[r.instanceId] &&
            !isAwakenedIntegrity(duel.relics[r.instanceId].integrity)
        );
        if (anyBroke) {
          soundEngine.play('scarify');
        } else if (anyAwakened) {
          soundEngine.play('awaken');
        } else {
          soundEngine.play('resolve');
        }
      }
      return updateActiveDuel(prev, resolved);
    });
  }, []);

  const descendAction = useCallback(() => {
    soundEngine.play('resolve');
    setCampaign((prev) => descendToNextCircle(prev));
    setRequestedScreen('duel');
  }, []);

  const extractAction = useCallback(() => {
    soundEngine.play('purify');
    setCampaign((prev) => extractToWorkshop(prev));
    setRequestedScreen('workshop');
  }, []);

  const chooseInterCircleEventAction = useCallback((choiceId: string) => {
    soundEngine.play('awaken');
    setCampaign((prev) => applyInterCircleChoice(prev, choiceId));
  }, []);

  const purifyAction = useCallback((relicId: string) => {
    soundEngine.play('purify');
    setCampaign((prev) => purifyRelic(prev, relicId));
  }, []);

  const sleeveAction = useCallback((relicId: string) => {
    soundEngine.play('deploy');
    setCampaign((prev) => sleeveRelic(prev, relicId));
  }, []);

  const gildAction = useCallback((relicId: string) => {
    soundEngine.play('gild');
    setCampaign((prev) => gildRelic(prev, relicId));
  }, []);

  const reconstructAction = useCallback((relicId: string) => {
    soundEngine.play('gild');
    setCampaign((prev) => reconstructRelic(prev, relicId));
  }, []);

  const forgeRelicAction = useCallback(() => {
    soundEngine.play('gild');
    setCampaign((prev) => forgeNextRelic(prev));
  }, []);

  const toggleSquadAction = useCallback((relicId: string) => {
    soundEngine.play('click');
    setCampaign((prev) => toggleSquadMember(prev, relicId));
  }, []);

  const resetSaveAction = useCallback(() => {
    const fresh = createInitialCampaign();
    setCampaign(fresh);
    setRequestedScreen('title');
  }, []);

  return (
    <GameContext.Provider
      value={{
        campaign,
        screen,
        muted,
        setScreen: setRequestedScreen,
        toggleMute,
        startNewExpedition,
        deployRelicAction,
        moveRelicAction,
        toggleSleepAction,
        scarifyRelicAction,
        recallRelicAction,
        resolveTurnAction,
        descendAction,
        extractAction,
        chooseInterCircleEventAction,
        purifyAction,
        sleeveAction,
        gildAction,
        reconstructAction,
        forgeRelicAction,
        toggleSquadAction,
        resetSaveAction,
      }}
    >
      {screen === 'title' && (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
          <div className="pointer-events-none absolute inset-0">
            <img
              src={WORKSHOP_BG}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(10,9,11,0.45)_0%,rgba(10,9,11,0.82)_65%,rgba(10,9,11,0.96)_100%)]" />
          </div>

          {/* Top-right utility buttons */}
          <div className="relative z-10 mb-4 flex items-center gap-2 self-end sm:absolute sm:top-4 sm:right-4 sm:mb-0">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg border border-obsidian-700 bg-obsidian-900/90 p-2 text-parchment-300 hover:text-gold-200 cursor-pointer"
              title={muted ? 'Activer le son' : 'Couper le son'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={resetSaveAction}
              className="flex items-center gap-1 rounded-lg border border-obsidian-700 bg-obsidian-900/90 px-2.5 py-2 font-mono text-[11px] text-parchment-400 hover:border-blood-500/60 hover:text-blood-400 cursor-pointer"
              title="Réinitialiser la progression"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Réinit.
            </button>
          </div>

          <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-gold-500/35 bg-obsidian-900/88 p-8 text-center shadow-[0_20px_70px_rgba(0,0,0,0.85)] backdrop-blur-md">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-obsidian-950 px-4 py-1 font-mono text-[11px] uppercase tracking-widest text-gold-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" /> Cabinet d’Archives Occultes
            </div>

            <h1 className="mt-5 font-display text-5xl font-extrabold tracking-wider text-parchment-50 sm:text-6xl">
              MINT <span className="text-gold-400">TO</span> ROT
            </h1>
            <p className="mt-2 font-display text-sm uppercase tracking-[0.22em] text-parchment-400">
              Le Paradoxe de la Relique Abîmée
            </p>

            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-parchment-200">
              Une carte neuve est une carte bridée. Fissurez vos talismans sur la{' '}
              <strong className="text-gold-200">Roue Rituelle</strong> pour libérer leur Éveil,
              anticipez chaque mouvement sans hasard caché, et sublimez vos cicatrices à l’or
              alchimique dans votre atelier.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={startNewExpedition}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                Lancer une Expédition
              </button>

              <button
                type="button"
                onClick={() => setRequestedScreen('workshop')}
                className="flex items-center justify-center gap-2 rounded-xl border border-gold-500/45 bg-obsidian-850 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-parchment-100 transition hover:border-gold-300 cursor-pointer"
              >
                <Hammer className="h-4 w-4 text-gold-300" />
                Atelier d’Orfèvrerie
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-parchment-400">
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="inline-flex items-center gap-1.5 text-gold-300 hover:underline cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" /> Lire le Codex des Règles
              </button>
              <span className="inline-flex items-center gap-1 font-mono">
                <Sparkles className="h-3.5 w-3.5 text-ether-300" />
                {Object.keys(campaign.collection).length} Reliques · {campaign.expeditionsCompleted} Expédition(s) réussie(s)
              </span>
            </div>
          </div>
        </div>
      )}

      {screen === 'workshop' && (
        <WorkshopScreen onOpenRules={() => setRulesOpen(true)} />
      )}
      {screen === 'binder' && <BinderScreen />}
      {screen === 'duel' && <DuelScreen onOpenRules={() => setRulesOpen(true)} />}
      {screen === 'extraction' && <ExtractionScreen />}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </GameContext.Provider>
  );
}

export default App;
