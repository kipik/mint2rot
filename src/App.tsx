import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Flame,
  GraduationCap,
  Hammer,
  Lock,
  Music,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEMON_ART, WORKSHOP_BG } from './assets/artwork';
import { soundEngine } from './audio/soundEngine';
import { AmbientCanvas, type AmbientMood } from './components/AmbientCanvas';
import { BinderScreen } from './components/BinderScreen';
import { DuelScreen } from './components/DuelScreen';
import { ExtractionScreen } from './components/ExtractionScreen';
import {
  PlanarTravelOverlay,
  type PlanarTravelEvent,
} from './components/PlanarTravelOverlay';
import { RulesModal } from './components/RulesModal';
import { ScreenTransition } from './components/ScreenTransition';
import { WorkshopScreen } from './components/WorkshopScreen';
import {
  formatCircleName,
  getDemonByCircle,
  getExpeditionDemons,
} from './engine/demons';
import {
  deployRelic,
  moveRelic,
  recallRelic,
  resetDuelTurn,
  resolveTurn,
  scarifyRelic,
  toggleSleepRelic,
  undoDuelAction,
} from './engine/duel';
import { applyInterCircleChoice } from './engine/events';
import { ALL_PACT_PROFILES, getPactProfile } from './engine/pacts';
import { ACHIEVEMENTS, DEMONOLOGIST_SEALS } from './engine/seals';
import { acknowledgeTutorialIntro } from './engine/tutorial';
import {
  isAwakenedIntegrity,
  type CampaignState,
  type DemonologistSealId,
} from './engine/types';
import {
  chooseRelicDraft,
  cycleExpeditionSeed,
  descendToNextCircle,
  extractToWorkshop,
  forgeNextRelic,
  forgeRelicByTemplate,
  gildRelic,
  purifyRelic,
  reconstructRelic,
  setSelectedPactLevel,
  setSelectedSeal,
  sleeveRelic,
  startExpedition,
  toggleSquadMember,
  updateActiveDuel,
} from './engine/workshop';
import {
  GameContext,
  clearTutorialStash,
  createInitialCampaign,
  endTutorialSession,
  loadCampaign,
  saveCampaign,
  startTutorialSession,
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
  const [ambientOn, setAmbientOn] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [travelEvent, setTravelEvent] = useState<PlanarTravelEvent | null>(null);
  const travelTimerRef = useRef<number | null>(null);
  const campaignRef = useRef<CampaignState>(campaign);

  useEffect(() => {
    campaignRef.current = campaign;
  }, [campaign]);

  useEffect(() => {
    return () => {
      if (travelTimerRef.current !== null) {
        window.clearTimeout(travelTimerRef.current);
      }
    };
  }, []);

  const triggerPlanarTravel = useCallback(
    (payload: Omit<PlanarTravelEvent, 'key'>) => {
      if (travelTimerRef.current !== null) {
        window.clearTimeout(travelTimerRef.current);
      }
      setTravelEvent({ ...payload, key: Date.now() + Math.random() });
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      travelTimerRef.current = window.setTimeout(() => {
        travelTimerRef.current = null;
        setTravelEvent(null);
      }, reduced ? 280 : 1360);
    },
    []
  );

  const screen = deriveScreen(campaign, requestedScreen);

  useEffect(() => {
    saveCampaign(campaign);
  }, [campaign]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const toggleAmbient = useCallback(() => {
    setAmbientOn((prev) => {
      const next = !prev;
      soundEngine.setAmbientEnabled(next);
      return next;
    });
  }, []);

  const startNewExpedition = useCallback(() => {
    const cur = campaignRef.current;
    const validSquad = cur.squadIds.filter(
      (id) => cur.collection[id] && !cur.collection[id].broken
    );
    if (validSquad.length >= 4) {
      const route = getExpeditionDemons(cur.nextExpeditionSeed ?? 0);
      const firstDemon = getDemonByCircle(1, route[0]);
      soundEngine.play('descent');
      triggerPlanarTravel({
        direction: 'descent',
        fromLabel: 'Sanctum Hermétique',
        toLabel: formatCircleName(1),
        circleNumber: 1,
        demonName: firstDemon.name,
        demonTitle: firstDemon.title,
        demonArt: DEMON_ART[firstDemon.id],
        transgressionName: firstDemon.transgressionName,
      });
    } else {
      soundEngine.play('resolve');
    }
    setCampaign((prev) =>
      startExpedition({
        ...prev,
        tutorialActive: false,
        tutorialCompleted: true,
      })
    );
    setRequestedScreen('duel');
  }, [triggerPlanarTravel]);

  const startTutorialAction = useCallback(() => {
    soundEngine.play('resolve');
    setCampaign((prev) => startTutorialSession(prev));
    setRequestedScreen('duel');
  }, []);

  const dismissTutorialIntroAction = useCallback(() => {
    soundEngine.play('click');
    setCampaign((prev) => acknowledgeTutorialIntro(prev));
  }, []);

  const finishTutorialAction = useCallback(() => {
    soundEngine.play('victory');
    setCampaign((prev) => {
      const next = endTutorialSession(prev);
      if (!next.activeExpedition) {
        setRequestedScreen('workshop');
      }
      return next;
    });
  }, []);

  const setPactLevelAction = useCallback((level: number) => {
    soundEngine.play('click');
    setCampaign((prev) => setSelectedPactLevel(prev, level));
  }, []);

  const setSealAction = useCallback((sealId: DemonologistSealId) => {
    soundEngine.play('seal');
    setCampaign((prev) => setSelectedSeal(prev, sealId));
  }, []);

  const cyclePresageAction = useCallback(() => {
    soundEngine.play('click');
    setCampaign((prev) => cycleExpeditionSeed(prev));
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

  const undoTurnAction = useCallback(() => {
    soundEngine.play('undo');
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      return updateActiveDuel(prev, undoDuelAction(duel));
    });
  }, []);

  const resetTurnAction = useCallback(() => {
    soundEngine.play('undo');
    setCampaign((prev) => {
      const duel = prev.activeExpedition?.activeDuel;
      if (!duel) return prev;
      return updateActiveDuel(prev, resetDuelTurn(duel));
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
    const exp = campaignRef.current.activeExpedition;
    if (exp && exp.phase === 'extraction') {
      const nextCircle = exp.currentCircle + 1;
      const route = exp.circleDemons ?? getExpeditionDemons(exp.seed ?? 0);
      const nextDemon = getDemonByCircle(nextCircle, route[exp.currentCircle]);
      const pact = getPactProfile(exp.pactLevel ?? 0);
      soundEngine.play('descent');
      triggerPlanarTravel({
        direction: 'descent',
        fromLabel: formatCircleName(exp.currentCircle),
        toLabel: formatCircleName(nextCircle),
        circleNumber: nextCircle,
        demonName: nextDemon.name,
        demonTitle: nextDemon.title,
        demonArt: DEMON_ART[nextDemon.id],
        transgressionName: nextDemon.transgressionName,
        healAmount: pact.interCircleHeal,
      });
    } else {
      soundEngine.play('resolve');
    }
    setCampaign((prev) => descendToNextCircle(prev));
    setRequestedScreen('duel');
  }, [triggerPlanarTravel]);

  const extractAction = useCallback(() => {
    const exp = campaignRef.current.activeExpedition;
    if (exp) {
      const isDefeat = exp.phase === 'defeat';
      soundEngine.play('ascent');
      triggerPlanarTravel({
        direction: 'ascent',
        fromLabel: formatCircleName(exp.currentCircle),
        toLabel: 'Sanctum du Démonologiste',
        lootSummary: {
          essence: exp.unsecuredLoot.essence,
          goldPowder: exp.unsecuredLoot.goldPowder,
          fragments: isDefeat
            ? Math.max(1, exp.unsecuredLoot.fragments)
            : exp.unsecuredLoot.fragments,
          relicsCount: exp.unsecuredLoot.newRelicIds.length,
          isDefeat,
        },
      });
    } else {
      soundEngine.play('purify');
    }
    setCampaign((prev) => extractToWorkshop(prev));
    setRequestedScreen('workshop');
  }, [triggerPlanarTravel]);

  const chooseInterCircleEventAction = useCallback((choiceId: string) => {
    soundEngine.play('awaken');
    setCampaign((prev) => applyInterCircleChoice(prev, choiceId));
  }, []);

  const chooseRelicDraftAction = useCallback((templateIdOrTribute: string) => {
    soundEngine.play('gild');
    setCampaign((prev) => chooseRelicDraft(prev, templateIdOrTribute));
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

  const forgeRelicAction = useCallback((templateId?: string) => {
    soundEngine.play('gild');
    setCampaign((prev) =>
      templateId ? forgeRelicByTemplate(prev, templateId) : forgeNextRelic(prev)
    );
  }, []);

  const toggleSquadAction = useCallback((relicId: string) => {
    soundEngine.play('click');
    setCampaign((prev) => toggleSquadMember(prev, relicId));
  }, []);

  const resetSaveAction = useCallback(() => {
    clearTutorialStash();
    const fresh = createInitialCampaign();
    setCampaign(fresh);
    setRequestedScreen('title');
  }, []);

  const activePact = getPactProfile(campaign.selectedPactLevel ?? 0);
  const highestUnlockedPact = campaign.highestUnlockedPact ?? 0;
  const activeSeal =
    DEMONOLOGIST_SEALS[campaign.selectedSealId ?? 'sceau-pentacle'];

  const ambientMood: AmbientMood = (() => {
    if (screen === 'title') return 'title';
    if (screen === 'workshop' || screen === 'binder') return 'sanctum';
    if (screen === 'extraction') {
      if (campaign.activeExpedition?.phase === 'defeat') return 'defeat';
      if (campaign.activeExpedition?.phase === 'victory') return 'victory';
      return 'limbo';
    }
    const duel = campaign.activeExpedition?.activeDuel;
    if (duel) {
      if (duel.playerCohesion <= 3) return 'danger';
      const playerOwned = duel.interiorPoints.filter(
        (p) => p.gauge >= 2
      ).length;
      if (playerOwned >= 3) return 'resonance';
    }
    return 'duel';
  })();

  return (
    <GameContext.Provider
      value={{
        campaign,
        screen,
        muted,
        ambientOn,
        setScreen: setRequestedScreen,
        toggleMute,
        toggleAmbient,
        startNewExpedition,
        startTutorialAction,
        dismissTutorialIntroAction,
        finishTutorialAction,
        setPactLevelAction,
        setSealAction,
        cyclePresageAction,
        deployRelicAction,
        moveRelicAction,
        toggleSleepAction,
        scarifyRelicAction,
        recallRelicAction,
        undoTurnAction,
        resetTurnAction,
        resolveTurnAction,
        descendAction,
        extractAction,
        chooseInterCircleEventAction,
        chooseRelicDraftAction,
        purifyAction,
        sleeveAction,
        gildAction,
        reconstructAction,
        forgeRelicAction,
        toggleSquadAction,
        resetSaveAction,
      }}
    >
      <AmbientCanvas mood={ambientMood} />
      <PlanarTravelOverlay event={travelEvent} />
      <ScreenTransition screenKey={screen}>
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
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 h-[540px] w-[540px] rounded-full animate-title-halo"
                style={{
                  background:
                    'radial-gradient(circle, rgba(242,207,108,0.22) 0%, rgba(124,77,255,0.09) 45%, transparent 72%)',
                }}
              />
            </div>

          {/* Top-right utility buttons */}
          <div className="relative z-10 mb-4 flex items-center gap-2 self-end sm:absolute sm:top-4 sm:right-4 sm:mb-0">
            <button
              type="button"
              onClick={toggleAmbient}
              className={`rounded-lg border p-2 transition cursor-pointer ${
                ambientOn
                  ? 'border-gold-400/60 bg-gold-500/20 text-gold-200'
                  : 'border-obsidian-700 bg-obsidian-900/90 text-parchment-400 hover:text-gold-200'
              }`}
              title={
                ambientOn
                  ? 'Couper le bourdon rituel ambiant'
                  : 'Activer le bourdon rituel ambiant'
              }
            >
              <Music className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg border border-obsidian-700 bg-obsidian-900/90 p-2 text-parchment-300 hover:text-gold-200 cursor-pointer"
              title={muted ? 'Activer le son' : 'Couper le son'}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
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

          <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-gold-500/35 bg-obsidian-900/88 p-8 text-center shadow-[0_20px_70px_rgba(0,0,0,0.85)] backdrop-blur-md animate-modal-panel">
            <div
              className="mx-auto inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-obsidian-950 px-4 py-1 font-mono text-[11px] uppercase tracking-widest text-gold-300 animate-card-cascade"
              style={{ '--stagger-idx': 0 } as React.CSSProperties}
            >
              {!campaign.tutorialCompleted ? (
                <>
                  <GraduationCap className="h-3.5 w-3.5 text-gold-300" /> Initiation Guidée Recommandée
                </>
              ) : (
                <>
                  <Flame className="h-3.5 w-3.5 text-orange-400" /> Sanctum de Démonologie &amp; d’Alchimie
                </>
              )}
            </div>

            <h1 className="mt-5 font-display text-5xl font-extrabold tracking-wider text-parchment-50 sm:text-6xl">
              MINT <span className="text-gold-400">TO</span> ROT
            </h1>
            <p className="mt-2 font-display text-sm uppercase tracking-[0.22em] text-parchment-400">
              Le Paradoxe de la Relique Abîmée
            </p>

            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-parchment-200">
              Vos reliques les plus précieuses cachent leur vrai pouvoir sous la cire. Laissez le combat les fissurer sur le{' '}
              <strong className="text-gold-200">Pentacle</strong> pour réveiller leur magie interdite,
              repoussez les gardiens des Enfers, puis rapportez vos trésors meurtris dans le calme de votre{' '}
              <strong className="text-gold-200">Sanctum</strong>.
            </p>

            {/* Equipped Seal pill */}
            <div
              className="mx-auto mt-4 inline-flex items-center gap-2 rounded-lg border border-gold-500/30 bg-obsidian-950/80 px-3 py-1.5 text-xs text-parchment-200"
              title={activeSeal.summary}
            >
              <Award className="h-3.5 w-3.5 text-gold-300 shrink-0" />
              <span>
                Sceau équipé :{' '}
                <strong className="text-gold-200">{activeSeal.name}</strong>
              </span>
            </div>

            {/* Compact Pact Selector on Title when unlocked */}
            {highestUnlockedPact > 0 && (
              <div className="mx-auto mt-4 max-w-lg rounded-xl border border-blood-500/35 bg-obsidian-950/75 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold uppercase tracking-wider text-gold-200">
                    Serment d’Abîme : Pacte {activePact.roman}
                  </span>
                  <div className="flex items-center gap-1">
                    {ALL_PACT_PROFILES.map((p) => {
                      const unlocked = p.level <= highestUnlockedPact;
                      const selected = p.level === activePact.level;
                      return (
                        <button
                          key={p.level}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => setPactLevelAction(p.level)}
                          title={
                            unlocked
                              ? `Pacte ${p.roman} — ${p.name} : ${p.ruleSummary}`
                              : `Verrouillé (triompher du Quatrième Cercle au Pacte ${ALL_PACT_PROFILES[p.level - 1]?.roman})`
                          }
                          className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded border px-1.5 font-mono text-[10.5px] font-bold transition ${
                            selected
                              ? 'border-gold-300 bg-gold-500/25 text-gold-200'
                              : unlocked
                                ? 'border-white/10 bg-obsidian-900 text-parchment-300 hover:border-gold-400/50 cursor-pointer'
                                : 'border-white/5 bg-obsidian-950 text-parchment-500/50 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? p.roman : <Lock className="h-2.5 w-2.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-1.5 text-left text-[11px] text-parchment-300">
                  <strong className="text-rose-200">{activePact.name} :</strong>{' '}
                  {activePact.ruleSummary}
                  {activePact.lootBonusPercent > 0 && (
                    <span className="ml-1.5 font-mono text-gold-300">
                      (+{activePact.lootBonusPercent}% Butin)
                    </span>
                  )}
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
              {!campaign.tutorialCompleted ? (
                <>
                  <button
                    type="button"
                    onClick={startTutorialAction}
                    className="btn-sheen flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer"
                  >
                    <GraduationCap className="h-4 w-4" />
                    Commencer l’Initiation (Niveau 1 Guidé)
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestedScreen('workshop')}
                    className="flex items-center justify-center gap-2 rounded-xl border border-gold-500/45 bg-obsidian-850 px-5 py-3.5 font-display text-sm font-bold tracking-wider text-parchment-100 transition hover:border-gold-300 cursor-pointer"
                  >
                    <Hammer className="h-4 w-4 text-gold-300" />
                    Entrer au Sanctum
                  </button>

                  <button
                    type="button"
                    onClick={startNewExpedition}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-obsidian-950/80 px-4 py-3 font-display text-xs font-semibold tracking-wider text-parchment-300 transition hover:border-gold-400/50 hover:text-parchment-100 cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    Jeu Libre (Passer le tuto)
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startNewExpedition}
                    className="btn-sheen flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    Lancer une Expédition
                    {activePact.level > 0 ? ` (Pacte ${activePact.roman})` : ''}
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestedScreen('workshop')}
                    className="flex items-center justify-center gap-2 rounded-xl border border-gold-500/45 bg-obsidian-850 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-parchment-100 transition hover:border-gold-300 cursor-pointer"
                  >
                    <Hammer className="h-4 w-4 text-gold-300" />
                    Entrer au Sanctum
                  </button>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-parchment-400">
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="inline-flex items-center gap-1.5 text-gold-300 hover:underline cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" /> Lire le Codex des Règles
              </button>
              {campaign.tutorialCompleted && (
                <button
                  type="button"
                  onClick={startTutorialAction}
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:underline cursor-pointer"
                >
                  <GraduationCap className="h-3.5 w-3.5" /> Rejouer l’Initiation Guidée
                </button>
              )}
              <span className="inline-flex items-center gap-1 font-mono">
                <Sparkles className="h-3.5 w-3.5 text-ether-300" />
                {Object.keys(campaign.collection).length} Reliques ·{' '}
                {(campaign.defeatedDemons ?? []).length}/8 Démons ·{' '}
                {(campaign.unlockedAchievements ?? []).length}/{ACHIEVEMENTS.length} Hauts Faits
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
      </ScreenTransition>

      <RulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        onStartTutorial={
          !campaign.activeExpedition ? startTutorialAction : undefined
        }
      />
    </GameContext.Provider>
  );
}

export default App;
