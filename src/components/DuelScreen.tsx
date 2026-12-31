import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Award,
  BookOpen,
  Compass,
  Flame,
  Heart,
  Info,
  Moon,
  Music,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DEMON_ART, RITUAL_ARENA_BG } from '../assets/artwork';
import { soundEngine } from '../audio/soundEngine';
import { formatCircleName } from '../engine/demons';
import { ELEMENTS } from '../engine/elements';
import {
  canUndoDuelAction,
  deployRelic,
  isNextScarifyFree,
  isRelicReadyInGrimoire,
  moveRelic,
  recallRelic,
  scarifyRelic,
  toggleSleepRelic,
} from '../engine/duel';
import { getPactProfile } from '../engine/pacts';
import { DEMONOLOGIST_SEALS } from '../engine/seals';
import { simulateTurn } from '../engine/simulation';
import { getTutorialStep, isTutorialActionAllowed } from '../engine/tutorial';
import { EXTERIOR_LABELS } from '../engine/topology';
import {
  formatIntegrityState,
  getIntegrityState,
  isAwakenedFaceActive,
  isDoubleStateKintsugi,
  isMintFaceActive,
  type DuelState,
} from '../engine/types';

function formatQualitativeWearReason(label: string): string {
  return label
    .replace(/\s*\(\s*-\d+\s*\)/g, '')
    .replace(/\s*\(\s*\+\d+\s*\)/g, '')
    .replace(/\s*\(\d+×\d+\)/g, '')
    .replace(/\s*\(\+\d+\s+Souillure\)/g, '')
    .replace(/\s*\(-\d+\s+Souillure\)/g, '')
    .trim();
}
import { useGame } from '../store/gameStore';
import { AnimatedCohesionBar } from './AnimatedUI';
import { RelicArtwork } from './RelicArtwork';
import { ElementIcon, RelicCard } from './RelicCard';
import { AbilityPill, KeywordIcon, ResourceAmount } from './ResourceIcon';
import { RitualWheel, type WheelBoardFx } from './RitualWheel';
import { TutorialOverlay } from './TutorialOverlay';

type HoverAction = 'sleep' | 'scarify' | 'recall' | null;
type InspectorTab = 'summary' | 'wear' | 'log';

interface TurnFxSnapshot {
  key: number;
  damageToEnemy: number;
  damageToPlayer: number;
  playerHealed: number;
  awakenedNames: string[];
  brokenNames: string[];
  bonusPa: number;
  bonusLoot: { essence: number; goldPowder: number; fragments: number };
}

interface FinisherState {
  outcome: 'victory' | 'defeat';
  demonCohesionAfter: number;
  playerCohesionAfter: number;
}

interface CircleHeraldState {
  key: string;
  circleLabel: string;
  demonName: string;
  demonTitle: string;
  transgressionName: string;
}

export const DuelScreen: React.FC<{ onOpenRules: () => void }> = ({
  onOpenRules,
}) => {
  const {
    campaign,
    muted,
    ambientOn,
    toggleMute,
    toggleAmbient,
    deployRelicAction,
    moveRelicAction,
    toggleSleepAction,
    scarifyRelicAction,
    recallRelicAction,
    undoTurnAction,
    resetTurnAction,
    resolveTurnAction,
    dismissTutorialIntroAction,
    finishTutorialAction,
  } = useGame();

  const duel = campaign.activeExpedition?.activeDuel;
  const [selectedGrimoireRelicId, setSelectedGrimoireRelicId] = useState<
    string | null
  >(null);
  const [selectedDeployedVertex, setSelectedDeployedVertex] = useState<
    number | null
  >(null);
  const [movingFromVertex, setMovingFromVertex] = useState<number | null>(null);
  const [hoveredVertex, setHoveredVertex] = useState<number | null>(null);
  const [hoverAction, setHoverAction] = useState<HoverAction>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('summary');
  const [turnFx, setTurnFx] = useState<TurnFxSnapshot | null>(null);
  const [boardFx, setBoardFx] = useState<WheelBoardFx[]>([]);
  const [arenaShake, setArenaShake] = useState<{
    key: number;
    level: 'light' | 'heavy';
  } | null>(null);
  const [herald, setHerald] = useState<CircleHeraldState | null>(null);
  const [finisherState, setFinisherState] = useState<FinisherState | null>(null);
  const fxTimersRef = useRef<number[]>([]);
  const finisherTimerRef = useRef<number | null>(null);
  const shownHeraldKeyRef = useRef<string | null>(null);
  const fxSeqRef = useRef<number>(0);

  const emitBoardFx = useCallback((items: Omit<WheelBoardFx, 'id'>[]) => {
    if (items.length === 0) return;
    const stamped = items.map((item) => {
      fxSeqRef.current += 1;
      return { ...item, id: `fx-${fxSeqRef.current}` };
    });
    const ids = new Set(stamped.map((s) => s.id));
    setBoardFx((prev) => [...prev, ...stamped]);
    const timer = window.setTimeout(() => {
      setBoardFx((prev) => prev.filter((item) => !ids.has(item.id)));
      fxTimersRef.current = fxTimersRef.current.filter((t) => t !== timer);
    }, 980);
    fxTimersRef.current.push(timer);
  }, []);

  const triggerArenaShake = useCallback((level: 'light' | 'heavy') => {
    setArenaShake({ key: Date.now() + Math.random(), level });
  }, []);

  useEffect(() => {
    return () => {
      for (const t of fxTimersRef.current) {
        window.clearTimeout(t);
      }
      fxTimersRef.current = [];
      if (finisherTimerRef.current !== null) {
        window.clearTimeout(finisherTimerRef.current);
        finisherTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!arenaShake) return;
    const timer = window.setTimeout(
      () => setArenaShake(null),
      arenaShake.level === 'heavy' ? 460 : 300
    );
    return () => window.clearTimeout(timer);
  }, [arenaShake]);

  // Heraldic Circle Entry Banner when starting a new duel (Turn 1)
  useEffect(() => {
    if (!duel || duel.turn !== 1) return;
    // Wait until tutorial intro modal is dismissed so banner is visible on the board
    if (campaign.tutorialActive && !campaign.tutorialIntroSeen) return;
    const key = `${duel.circle}-${duel.demon.id}`;
    if (shownHeraldKeyRef.current === key) return;
    shownHeraldKeyRef.current = key;
    setHerald({
      key,
      circleLabel: formatCircleName(duel.circle),
      demonName: duel.demon.name,
      demonTitle: duel.demon.title,
      transgressionName: duel.transgression.name,
    });
    const timer = window.setTimeout(() => setHerald(null), 1900);
    return () => window.clearTimeout(timer);
  }, [duel, campaign.tutorialActive, campaign.tutorialIntroSeen]);

  useEffect(() => {
    if (!turnFx) return;
    const timer = window.setTimeout(() => setTurnFx(null), 1550);
    return () => window.clearTimeout(timer);
  }, [turnFx]);

  const tutorialStep = useMemo(
    () =>
      getTutorialStep(campaign, {
        screen: 'duel',
        selectedGrimoireRelicId,
        selectedDeployedVertex,
      }),
    [campaign, selectedGrimoireRelicId, selectedDeployedVertex]
  );

  const tutorialTargetVertex =
    tutorialStep?.highlightTarget === 'vertex:0'
      ? 0
      : tutorialStep?.highlightTarget === 'vertex:1'
        ? 1
        : tutorialStep?.highlightTarget === 'vertex:2'
          ? 2
          : null;

  const handleSelectGrimoireCard = useCallback(
    (relicId: string) => {
      if (!duel) return;
      if (
        !isTutorialActionAllowed(tutorialStep, {
          kind: 'grimoire-select',
          relicId,
        })
      ) {
        return;
      }
      const deployedSlot = duel.slots.find(
        (s) => s.playerRelic?.relicId === relicId
      );
      if (deployedSlot) {
        setSelectedGrimoireRelicId(null);
        setMovingFromVertex(null);
        setSelectedDeployedVertex(deployedSlot.vertexId);
        return;
      }

      if (!isRelicReadyInGrimoire(duel, relicId)) return;
      setSelectedDeployedVertex(null);
      setMovingFromVertex(null);
      setSelectedGrimoireRelicId((prev) => (prev === relicId ? null : relicId));
    },
    [duel, tutorialStep]
  );

  const handleUndo = useCallback(() => {
    if (!duel || !canUndoDuelAction(duel)) return;
    if (
      !isTutorialActionAllowed(tutorialStep, {
        kind: 'duel-command',
        command: 'undo',
      })
    ) {
      return;
    }
    setSelectedGrimoireRelicId(null);
    setSelectedDeployedVertex(null);
    setMovingFromVertex(null);
    setHoverAction(null);
    undoTurnAction();
  }, [duel, tutorialStep, undoTurnAction]);

  const handleResetTurn = useCallback(() => {
    if (!duel || !canUndoDuelAction(duel)) return;
    if (
      !isTutorialActionAllowed(tutorialStep, {
        kind: 'duel-command',
        command: 'reset',
      })
    ) {
      return;
    }
    setSelectedGrimoireRelicId(null);
    setSelectedDeployedVertex(null);
    setMovingFromVertex(null);
    setHoverAction(null);
    resetTurnAction();
  }, [duel, tutorialStep, resetTurnAction]);

  // Tactical keyboard shortcuts: 1-6 select Grimoire card, Escape clears selection, Ctrl+Z / Z undoes last PA action
  useEffect(() => {
    if (!duel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setSelectedGrimoireRelicId(null);
        setSelectedDeployedVertex(null);
        setMovingFromVertex(null);
        setHoverAction(null);
        return;
      }
      if (
        (e.key === 'z' || e.key === 'Z') &&
        (e.ctrlKey || e.metaKey || !e.altKey)
      ) {
        if (canUndoDuelAction(duel)) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const entry = duel.grimoire[idx];
        if (entry) {
          handleSelectGrimoireCard(entry.relicId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [duel, handleSelectGrimoireCard, handleUndo]);

  const previewDuel: DuelState | null = useMemo(() => {
    if (!duel) return null;

    if (
      hoveredVertex !== null &&
      duel.pa > 0 &&
      duel.slots[hoveredVertex]?.playerRelic === null
    ) {
      if (selectedGrimoireRelicId) {
        return deployRelic(duel, selectedGrimoireRelicId, hoveredVertex);
      }
      if (movingFromVertex !== null) {
        return moveRelic(duel, movingFromVertex, hoveredVertex);
      }
    }

    if (selectedDeployedVertex !== null && hoverAction) {
      if (hoverAction === 'sleep' && duel.pa > 0) {
        return toggleSleepRelic(duel, selectedDeployedVertex);
      }
      if (
        hoverAction === 'scarify' &&
        (duel.pa > 0 || isNextScarifyFree(duel))
      ) {
        return scarifyRelic(duel, selectedDeployedVertex);
      }
      if (hoverAction === 'recall' && duel.pa > 0) {
        return recallRelic(duel, selectedDeployedVertex);
      }
    }

    return duel;
  }, [
    duel,
    hoveredVertex,
    selectedGrimoireRelicId,
    movingFromVertex,
    selectedDeployedVertex,
    hoverAction,
  ]);

  const preview = useMemo(
    () => (previewDuel ? simulateTurn(previewDuel) : null),
    [previewDuel]
  );

  if (!duel || !preview) return null;

  const isPreviewingHypothetical = previewDuel !== duel;
  const selectedSlot =
    selectedDeployedVertex !== null ? duel.slots[selectedDeployedVertex] : null;
  const selectedDeployed = selectedSlot?.playerRelic ?? null;
  const selectedRelic = selectedDeployed
    ? duel.relics[selectedDeployed.relicId]
    : null;

  const freeScarify = isNextScarifyFree(duel);
  const scarifyCost = freeScarify ? 0 : 1;
  const canUndo = canUndoDuelAction(duel);
  const undoCount = duel.undoStack?.length ?? 0;
  const lastUndoLabel =
    undoCount > 0 ? duel.undoStack[undoCount - 1].label : '';
  const activeSeal = duel.activeSealId
    ? DEMONOLOGIST_SEALS[duel.activeSealId]
    : null;

  const breakingRelics = preview.relicWear.filter((w) => w.willBreak);
  const awakeningRelics = preview.relicWear.filter((w) => w.willAwaken);
  const hasPendingLoot =
    duel.pendingLoot.essence > 0 ||
    duel.pendingLoot.goldPowder > 0 ||
    duel.pendingLoot.fragments > 0;
  const totalPaOrbs = Math.max(duel.pa, duel.maxPa);

  const handleSelectVertex = (vertexId: number) => {
    if (finisherState) return;
    if (
      !isTutorialActionAllowed(tutorialStep, {
        kind: 'vertex-select',
        vertexId,
      })
    ) {
      return;
    }
    const slot = duel.slots[vertexId];

    if (movingFromVertex !== null) {
      if (slot.playerRelic === null && duel.pa > 0) {
        const movingRelicId = duel.slots[movingFromVertex]?.playerRelic?.relicId;
        const movingRelic = movingRelicId ? duel.relics[movingRelicId] : null;
        emitBoardFx([
          {
            kind: 'move',
            vertexId: movingFromVertex,
            toVertexId: vertexId,
            color: movingRelic ? ELEMENTS[movingRelic.element].color : '#f2cf6c',
          },
        ]);
        moveRelicAction(movingFromVertex, vertexId);
        setSelectedDeployedVertex(vertexId);
        setMovingFromVertex(null);
        return;
      }
      if (movingFromVertex === vertexId) {
        setMovingFromVertex(null);
        return;
      }
    }

    if (selectedGrimoireRelicId && slot.playerRelic === null && duel.pa > 0) {
      const placed = duel.relics[selectedGrimoireRelicId];
      emitBoardFx([
        {
          kind: 'deploy',
          vertexId,
          color: placed ? ELEMENTS[placed.element].color : '#f2cf6c',
        },
      ]);
      triggerArenaShake('light');
      deployRelicAction(selectedGrimoireRelicId, vertexId);
      setSelectedGrimoireRelicId(null);
      setSelectedDeployedVertex(vertexId);
      return;
    }

    if (slot.playerRelic) {
      setSelectedGrimoireRelicId(null);
      setMovingFromVertex(null);
      setSelectedDeployedVertex((prev) =>
        prev === vertexId ? null : vertexId
      );
    } else {
      setSelectedDeployedVertex(null);
    }
  };

  const handleResolveTurn = () => {
    if (finisherState) return;
    if (
      !isTutorialActionAllowed(tutorialStep, {
        kind: 'duel-command',
        command: 'resolve',
      })
    ) {
      return;
    }
    const currentPreview = simulateTurn(duel);
    const fxBatch: Omit<WheelBoardFx, 'id'>[] = [];

    for (const pt of currentPreview.interiorPoints) {
      if (pt.ownerAfter === 'player') {
        fxBatch.push({
          kind: 'bolt-enemy',
          interiorId: pt.id,
          color: ELEMENTS[pt.element].color,
        });
      } else if (pt.ownerAfter === 'enemy') {
        fxBatch.push({
          kind: 'bolt-player',
          interiorId: pt.id,
          color: '#fb7185',
        });
      }
    }

    if (currentPreview.playerPentacleResonance) {
      fxBatch.push({
        kind: 'pentacle-nova',
        color: '#f2cf6c',
        label: `PENTACLE +${currentPreview.playerPentacleBonusDamage}`,
      });
    }

    let anyBreak = false;
    for (const w of currentPreview.relicWear) {
      if (w.willBreak) {
        anyBreak = true;
        fxBatch.push({
          kind: 'rupture',
          vertexId: w.vertexId,
          label: 'RUPTURE !',
        });
      } else if (w.willAwaken) {
        fxBatch.push({
          kind: 'awaken',
          vertexId: w.vertexId,
          label: 'ÉVEIL !',
        });
      }
    }

    if (anyBreak) {
      soundEngine.play('shatter');
    }

    emitBoardFx(fxBatch);

    const heavyHit =
      currentPreview.damageToEnemy >= 3 ||
      currentPreview.damageToPlayer >= 2 ||
      currentPreview.playerPentacleResonance ||
      anyBreak ||
      currentPreview.willWin ||
      currentPreview.playerCohesionAfter <= 0;
    triggerArenaShake(heavyHit ? 'heavy' : 'light');

    setTurnFx({
      key: Date.now(),
      damageToEnemy: currentPreview.damageToEnemy,
      damageToPlayer: currentPreview.damageToPlayer,
      playerHealed: currentPreview.playerCohesionHealed,
      awakenedNames: currentPreview.relicWear
        .filter((w) => w.willAwaken)
        .map((w) => w.relicName),
      brokenNames: currentPreview.relicWear
        .filter((w) => w.willBreak)
        .map((w) => w.relicName),
      bonusPa: currentPreview.bonusPaNextTurn,
      bonusLoot: { ...currentPreview.bonusLoot },
    });
    setSelectedGrimoireRelicId(null);
    setSelectedDeployedVertex(null);
    setMovingFromVertex(null);
    setHoverAction(null);

    const isLethal =
      currentPreview.willWin || currentPreview.playerCohesionAfter <= 0;
    if (isLethal) {
      soundEngine.play('finisher');
      setFinisherState({
        outcome: currentPreview.willWin ? 'victory' : 'defeat',
        demonCohesionAfter: currentPreview.enemyCohesionAfter,
        playerCohesionAfter: currentPreview.playerCohesionAfter,
      });
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      finisherTimerRef.current = window.setTimeout(() => {
        finisherTimerRef.current = null;
        resolveTurnAction();
      }, reduced ? 220 : 880);
      return;
    }

    resolveTurnAction();
  };

  const displayedPlayerCohesion = finisherState
    ? finisherState.playerCohesionAfter
    : duel.playerCohesion;
  const displayedEnemyCohesion = finisherState
    ? finisherState.demonCohesionAfter
    : duel.enemyCohesion;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-1.5 px-3 py-1.5">
      {/* Slim Tactical Top HUD */}
      <header className="relative z-30 grid grid-cols-1 gap-2 rounded-xl border border-white/[0.08] bg-obsidian-900/90 px-3.5 py-2 shadow-lg md:grid-cols-[1fr_auto_1.15fr] md:items-center md:gap-3">
        {/* Player Cohesion */}
        <div
          key={`p-coh-${turnFx?.key ?? 0}`}
          className={`min-w-0 ${
            turnFx && turnFx.damageToPlayer > 0 ? 'animate-hit-shake' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 font-display font-bold tracking-wide text-gold-200"
                title="Votre Cohésion astrale (vos points de Vie). Si elle tombe à 0, l’expédition échoue."
              >
                <Heart className="h-3.5 w-3.5 text-gold-300 fill-gold-400/30" />
                Cohésion <span className="font-sans text-[10.5px] font-normal text-parchment-400">(Vie)</span>
              </span>
              <span className="rounded bg-obsidian-950/80 px-1.5 py-0.5 font-mono text-[10px] text-parchment-400 border border-white/[0.06]">
                {formatCircleName(duel.circle)}
              </span>
              {(duel.pactLevel ?? 0) > 0 &&
                (() => {
                  const pact = getPactProfile(duel.pactLevel);
                  return (
                    <span
                      className="rounded border border-blood-500/50 bg-blood-900/50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-200 cursor-help"
                      title={pact.cumulativeRules.join(' · ')}
                    >
                      Pacte {pact.roman}
                    </span>
                  );
                })()}
              {activeSeal && (
                <span
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold cursor-help ${activeSeal.accentClass}`}
                  title={`${activeSeal.name} : ${activeSeal.summary}`}
                >
                  <Award className="h-2.5 w-2.5" />
                  {activeSeal.name.replace(/^Sceau (du |de l’|de |d’)/, '')}
                </span>
              )}
            </div>
            <span className="shrink-0 font-mono text-sm font-bold text-parchment-50">
              {duel.playerCohesion}
              {(preview.damageToPlayer > 0 ||
                preview.playerCohesionHealed > 0) && (
                <span
                  className={
                    preview.playerCohesionAfter >= duel.playerCohesion
                      ? 'text-emerald-300'
                      : 'text-blood-400'
                  }
                >
                  {' '}
                  → {preview.playerCohesionAfter}
                </span>
              )}
              <span className="text-xs text-parchment-500">
                /{duel.playerMaxCohesion}
              </span>
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <AnimatedCohesionBar
              current={displayedPlayerCohesion}
              max={duel.playerMaxCohesion}
              projectedAfter={
                finisherState ? undefined : preview.playerCohesionAfter
              }
              variant="player"
              className="h-2 flex-1"
            />
            {hasPendingLoot && (
              <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                {duel.pendingLoot.essence > 0 && (
                  <ResourceAmount
                    kind="essence"
                    amount={duel.pendingLoot.essence}
                    prefix="+"
                    className="text-ether-300"
                  />
                )}
                {duel.pendingLoot.goldPowder > 0 && (
                  <ResourceAmount
                    kind="goldPowder"
                    amount={duel.pendingLoot.goldPowder}
                    prefix="+"
                    className="text-gold-300"
                  />
                )}
                {duel.pendingLoot.fragments > 0 && (
                  <ResourceAmount
                    kind="fragments"
                    amount={duel.pendingLoot.fragments}
                    prefix="+"
                    className="text-amber-300"
                  />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Compact Transgression Badge + Instant Visual Cheat-Sheet Popover */}
        <div className="flex flex-wrap items-center justify-center gap-1 md:flex-col lg:flex-row lg:gap-1.5">
          <div
            className="group/trans relative inline-flex max-w-full cursor-help items-center gap-1.5 rounded-lg border border-ether-500/45 bg-ether-900/25 px-2.5 py-1.5 text-xs transition hover:border-ether-400/75"
            title={duel.transgression.description}
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-ether-300" />
            <span className="truncate font-display text-[10.5px] font-bold uppercase tracking-wider text-ether-200">
              {duel.transgression.name}
            </span>
            <Info className="h-3 w-3 shrink-0 text-ether-300/75" />

            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-2 w-80 -translate-x-1/2 rounded-xl border border-ether-500/50 bg-obsidian-950/98 p-3 text-left opacity-0 shadow-2xl transition-opacity duration-150 group-hover/trans:visible group-hover/trans:opacity-100">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-ether-300">
                Pouvoir du Démon (Transgression) · {duel.transgression.name}
              </div>
              <p className="mt-1 text-xs leading-snug text-parchment-100">
                {duel.transgression.description}
              </p>
            </div>
          </div>

          {/* Instant Elemental & Lexicon Aide-Mémoire */}
          <div className="group/guide relative inline-flex cursor-help items-center gap-1 rounded-lg border border-gold-500/35 bg-obsidian-950/85 px-2 py-1.5 font-mono text-[10px] font-semibold text-gold-200 transition hover:border-gold-300">
            <Compass className="h-3.5 w-3.5 text-gold-300" />
            <span>Affinités &amp; Lexique</span>

            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-2 w-[340px] -translate-x-1/2 rounded-xl border border-gold-500/50 bg-obsidian-950/98 p-3 text-left font-sans opacity-0 shadow-2xl transition-opacity duration-150 group-hover/guide:visible group-hover/guide:opacity-100">
              <div className="font-display text-[10.5px] font-bold uppercase tracking-wider text-gold-300">
                Table des Affinités du Pentacle
              </div>
              <div className="mt-1.5 space-y-1 text-[11px]">
                <div className="flex items-center justify-between rounded bg-emerald-950/45 px-2 py-1 border border-emerald-500/25">
                  <span className="inline-flex items-center gap-1 font-semibold text-parchment-100">
                    <span style={{ color: ELEMENTS.feu.color }}><ElementIcon element="feu" className="w-3.5 h-3.5" /></span> Feu ↔{' '}
                    <span style={{ color: ELEMENTS.air.color }}><ElementIcon element="air" className="w-3.5 h-3.5" /></span> Air
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300">Alliés : +1 Flux</span>
                </div>
                <div className="flex items-center justify-between rounded bg-emerald-950/45 px-2 py-1 border border-emerald-500/25">
                  <span className="inline-flex items-center gap-1 font-semibold text-parchment-100">
                    <span style={{ color: ELEMENTS.eau.color }}><ElementIcon element="eau" className="w-3.5 h-3.5" /></span> Eau ↔{' '}
                    <span style={{ color: ELEMENTS.terre.color }}><ElementIcon element="terre" className="w-3.5 h-3.5" /></span> Terre
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300">Alliés : +1 Flux</span>
                </div>
                <div className="text-[10px] text-emerald-200/85 px-1">
                  ✦ Même élément exact (ex. Feu sur Feu) : <strong>+1 Flux &amp; allège l’usure</strong>.
                </div>
                <div className="flex items-center justify-between rounded bg-blood-900/35 px-2 py-1 border border-blood-500/30">
                  <span className="text-rose-200">Feu ⚡ Eau &nbsp;·&nbsp; Air ⚡ Terre</span>
                  <span className="font-mono text-[10px] text-rose-300">Opposés : -1 Flux · use davantage</span>
                </div>
                <div className="flex items-center justify-between rounded bg-ether-900/35 px-2 py-1 border border-ether-500/30">
                  <span className="inline-flex items-center gap-1 text-ether-200">
                    <ElementIcon element="ether" className="w-3.5 h-3.5" /> Éther
                  </span>
                  <span className="font-mono text-[10px] text-ether-300">Neutre partout · +1 à l’Éveil</span>
                </div>
              </div>

              <div className="mt-2.5 border-t border-white/10 pt-2 font-display text-[10.5px] font-bold uppercase tracking-wider text-gold-300">
                Lexique Rapide
              </div>
              <div className="mt-1 grid grid-cols-2 gap-1.5 text-[10.5px] text-parchment-200">
                <div className="flex items-center gap-1.5 rounded bg-obsidian-900 px-2 py-1">
                  <Heart className="w-3 h-3 shrink-0 text-gold-300" />
                  <span><strong>Cohésion</strong> = Vie</span>
                </div>
                <div className="flex items-center gap-1.5 rounded bg-obsidian-900 px-2 py-1">
                  <Shield className="w-3 h-3 shrink-0 text-sky-300" />
                  <span><strong>Gaine</strong> = Bouclier</span>
                </div>
                <div className="flex items-center gap-1.5 rounded bg-obsidian-900 px-2 py-1">
                  <Skull className="w-3 h-3 shrink-0 text-purple-300" />
                  <span><strong>Souillure</strong> = Poison</span>
                </div>
                <div className="flex items-center gap-1.5 rounded bg-obsidian-900 px-2 py-1">
                  <Flame className="w-3 h-3 shrink-0 text-orange-300" />
                  <span><strong>Éveil</strong> = Sceau fissuré</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5 rounded bg-obsidian-900 px-2 py-1">
                  <Swords className="w-3 h-3 shrink-0 text-blood-400" />
                  <span><strong>Friction</strong> = Choc face-à-face (lourde usure)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Demon Cohesion + Avatar + Utility Buttons */}
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={DEMON_ART[duel.demon.id]}
            alt={duel.demon.name}
            title={`${duel.demon.name} — ${duel.demon.title}`}
            className={`h-10 w-10 shrink-0 rounded-lg border border-blood-500/50 object-cover shadow-md ${
              turnFx && turnFx.damageToEnemy > 0 ? 'animate-hit-shake' : ''
            }`}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className="inline-flex min-w-0 items-center gap-1 truncate font-display font-bold tracking-wide text-blood-400"
                title={`Cohésion (Vie) de ${duel.demon.name}. Réduisez-la à 0 pour vaincre ce Cercle !`}
              >
                <Heart className="h-3.5 w-3.5 shrink-0 text-blood-400 fill-blood-500/35" />
                <span className="truncate">{duel.demon.name}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap font-mono text-sm font-bold text-parchment-50">
                {duel.enemyCohesion}
                {preview.damageToEnemy > 0 && (
                  <span className="text-emerald-400">
                    {' '}
                    → {preview.enemyCohesionAfter}
                  </span>
                )}
                <span className="text-xs text-parchment-500">
                  /{duel.enemyMaxCohesion}
                </span>
              </span>
            </div>
            <AnimatedCohesionBar
              current={displayedEnemyCohesion}
              max={duel.enemyMaxCohesion}
              projectedAfter={
                finisherState ? undefined : preview.enemyCohesionAfter
              }
              variant="enemy"
              className="mt-1 h-2 w-full"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenRules}
              className="rounded-lg border border-white/[0.08] bg-obsidian-850 p-1.5 text-parchment-300 hover:border-gold-400/50 hover:text-gold-200 cursor-pointer"
              title="Codex des règles"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleAmbient}
              className={`rounded-lg border p-1.5 transition cursor-pointer ${
                ambientOn
                  ? 'border-gold-400/60 bg-gold-500/20 text-gold-200'
                  : 'border-white/[0.08] bg-obsidian-850 text-parchment-400 hover:border-gold-400/50 hover:text-gold-200'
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
              className="rounded-lg border border-white/[0.08] bg-obsidian-850 p-1.5 text-parchment-300 hover:border-gold-400/50 hover:text-gold-200 cursor-pointer"
              title={muted ? 'Activer le son' : 'Couper le son'}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <TutorialOverlay
        step={tutorialStep}
        onDismissIntro={dismissTutorialIntroAction}
        onFinishTutorial={finishTutorialAction}
      />

      {/* Main Arena: Ritual Wheel Stage + 3-Tab Command Sidebar */}
      <main className="grid flex-1 grid-cols-1 gap-2.5 md:grid-cols-12">
        {/* Left: Sanctuary Wheel Stage */}
        <section
          key={arenaShake ? `arena-${arenaShake.key}` : 'arena-stable'}
          className={`relative flex flex-col items-center justify-between overflow-hidden rounded-xl border border-gold-500/20 bg-obsidian-950 p-2 shadow-inner md:col-span-7 xl:col-span-8 ${
            arenaShake
              ? arenaShake.level === 'heavy'
                ? 'animate-arena-shake-heavy'
                : 'animate-arena-shake-light'
              : ''
          }`}
        >
          <div className="pointer-events-none absolute inset-0">
            <img
              src={RITUAL_ARENA_BG}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center opacity-60"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(10,9,11,0.28)_0%,rgba(10,9,11,0.62)_72%,rgba(10,9,11,0.88)_100%)]" />
          </div>

          {/* Heraldic Circle Entry Banner */}
          {herald && !finisherState && (
            <div
              key={herald.key}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-30 w-[86%] max-w-md rounded-xl border border-gold-400/55 bg-obsidian-950/90 px-6 py-4 text-center shadow-[0_18px_60px_rgba(0,0,0,0.9)] backdrop-blur-md animate-circle-herald"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-gold-300">
                {herald.circleLabel}
              </div>
              <div className="mt-1 font-display text-2xl font-extrabold tracking-wider text-parchment-50">
                {herald.demonName}
              </div>
              <div className="text-xs italic text-parchment-300">
                {herald.demonTitle}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-ether-500/45 bg-ether-900/40 px-3 py-0.5 font-mono text-[10px] font-semibold text-ether-200">
                <ShieldAlert className="h-3 w-3" /> {herald.transgressionName}
              </div>
            </div>
          )}

          {/* Finisher Climax Banner (Victory / Defeat) */}
          {finisherState && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 left-1/2 z-40 w-[92%] max-w-lg rounded-2xl border px-7 py-5 text-center shadow-[0_24px_80px_rgba(0,0,0,0.95)] backdrop-blur-md animate-finisher-banner ${
                finisherState.outcome === 'victory'
                  ? 'border-gold-300/80 bg-gradient-to-b from-obsidian-900/95 via-obsidian-950/95 to-emerald-950/90'
                  : 'border-blood-400/80 bg-gradient-to-b from-obsidian-950/95 to-blood-900/90'
              }`}
            >
              <div
                className={`font-display text-xl font-extrabold uppercase sm:text-2xl ${
                  finisherState.outcome === 'victory'
                    ? 'text-gold-200 drop-shadow-[0_0_18px_rgba(242,207,108,0.65)]'
                    : 'text-rose-200 drop-shadow-[0_0_18px_rgba(224,79,95,0.65)]'
                }`}
              >
                {finisherState.outcome === 'victory'
                  ? 'Sceau Brisé — Gardien Banni'
                  : 'Cohésion Astrale Effondrée'}
              </div>
            </div>
          )}

          {/* Turn Resolution Floating FX */}
          {turnFx && (
            <div
              key={turnFx.key}
              className="pointer-events-none absolute top-11 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 animate-fx-pop-up"
            >
              {turnFx.damageToEnemy > 0 && (
                <span className="rounded-full border border-emerald-400/60 bg-emerald-950/90 px-2.5 py-1 font-mono text-xs font-bold text-emerald-200 shadow-lg">
                  -{turnFx.damageToEnemy} Cohésion Démon
                </span>
              )}
              {turnFx.damageToPlayer > 0 && (
                <span className="rounded-full border border-blood-500/70 bg-blood-900/90 px-2.5 py-1 font-mono text-xs font-bold text-rose-200 shadow-lg">
                  -{turnFx.damageToPlayer} Cohésion
                </span>
              )}
              {turnFx.playerHealed > 0 && (
                <span className="rounded-full border border-emerald-400/60 bg-emerald-950/90 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 shadow-lg">
                  +{turnFx.playerHealed} Soin
                </span>
              )}
              {turnFx.awakenedNames.map((n) => (
                <span
                  key={`fx-awk-${n}`}
                  className="inline-flex items-center gap-1 rounded-full border border-orange-400/70 bg-orange-950/90 px-2.5 py-1 font-mono text-xs font-bold text-orange-200 shadow-lg"
                >
                  <Flame className="h-3 w-3" /> Éveil : {n}
                </span>
              ))}
              {turnFx.brokenNames.map((n) => (
                <span
                  key={`fx-brk-${n}`}
                  className="inline-flex items-center gap-1 rounded-full border border-blood-400/80 bg-blood-900/95 px-2.5 py-1 font-mono text-xs font-bold text-rose-100 shadow-lg"
                >
                  <AlertTriangle className="h-3 w-3" /> Rupture : {n}
                </span>
              ))}
              {turnFx.bonusPa > 0 && (
                <span className="rounded-full border border-amber-400/70 bg-amber-950/90 px-2.5 py-1 font-mono text-xs font-bold text-amber-200 shadow-lg">
                  +{turnFx.bonusPa} {turnFx.bonusPa > 1 ? 'Rites' : 'Rite'}
                </span>
              )}
              {turnFx.bonusLoot.essence > 0 && (
                <ResourceAmount
                  kind="essence"
                  amount={turnFx.bonusLoot.essence}
                  prefix="+"
                  className="rounded-full border border-ether-400/70 bg-ether-900/90 px-2.5 py-1 font-mono text-xs font-bold text-ether-200 shadow-lg"
                />
              )}
              {turnFx.bonusLoot.goldPowder > 0 && (
                <ResourceAmount
                  kind="goldPowder"
                  amount={turnFx.bonusLoot.goldPowder}
                  prefix="+"
                  className="rounded-full border border-gold-400/70 bg-obsidian-950/90 px-2.5 py-1 font-mono text-xs font-bold text-gold-200 shadow-lg"
                />
              )}
              {turnFx.bonusLoot.fragments > 0 && (
                <ResourceAmount
                  kind="fragments"
                  amount={turnFx.bonusLoot.fragments}
                  prefix="+"
                  className="rounded-full border border-amber-400/70 bg-obsidian-950/90 px-2.5 py-1 font-mono text-xs font-bold text-amber-200 shadow-lg"
                />
              )}
            </div>
          )}

          <div className="relative z-10 mb-0.5 flex min-h-[26px] items-center justify-center text-xs">
            {selectedGrimoireRelicId ? (
              <span className="rounded-full border border-emerald-500/50 bg-emerald-950/85 px-3 py-0.5 font-medium text-emerald-200 backdrop-blur-sm">
                Cliquez sur une pointe libre du Pentacle (E1–E5) pour poser{' '}
                <strong>{duel.relics[selectedGrimoireRelicId]?.name}</strong> (1 Rite · Échap pour annuler)
              </span>
            ) : movingFromVertex !== null ? (
              <span className="rounded-full border border-gold-400/60 bg-gold-500/20 px-3 py-0.5 font-medium text-gold-200 backdrop-blur-sm">
                Choisissez une pointe libre du Pentacle pour déplacer depuis{' '}
                {EXTERIOR_LABELS[movingFromVertex]} (1 Rite)
              </span>
            ) : (
              <span className="rounded-full bg-obsidian-950/65 px-3 py-0.5 text-[11px] text-parchment-300/80 backdrop-blur-xs">
                Touches 1–6 : Reliquaire · Z : Annuler action · Survol : résultat exact
              </span>
            )}
          </div>

          <div className="relative z-10 flex w-full flex-1 items-center justify-center">
            <RitualWheel
              duel={previewDuel ?? duel}
              preview={preview}
              selectedGrimoireRelicId={selectedGrimoireRelicId}
              selectedDeployedVertex={selectedDeployedVertex}
              movingFromVertex={movingFromVertex}
              hoveredVertex={hoveredVertex}
              tutorialTargetVertex={tutorialTargetVertex}
              boardFx={boardFx}
              onSelectVertex={handleSelectVertex}
              onHoverVertex={setHoveredVertex}
            />
          </div>
        </section>

        {/* Right: Contextual Actions + 3-Tab Forecast/Log + Pinned CTA */}
        <aside className="flex flex-col gap-2 md:col-span-5 xl:col-span-4">
          {selectedRelic && selectedDeployed && selectedDeployedVertex !== null ? (
            <div className="rounded-xl border border-gold-500/45 bg-obsidian-900/95 p-3 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-gold-500/40 bg-obsidian-950">
                    <RelicArtwork
                      templateId={selectedRelic.templateId}
                      element={selectedRelic.element}
                      name={selectedRelic.name}
                    />
                  </div>
                  <span className="rounded bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300 border border-gold-500/30">
                    {EXTERIOR_LABELS[selectedDeployedVertex]}
                  </span>
                  <h3 className="truncate font-display text-sm font-bold text-parchment-50">
                    {selectedRelic.name}
                  </h3>
                  {isDoubleStateKintsugi(selectedRelic) && (
                    <span className="shrink-0 rounded border border-gold-400/60 bg-gold-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-gold-200">
                      CHRYSOPÉE✦
                    </span>
                  )}
                </div>
                {(() => {
                  const selState = getIntegrityState(selectedRelic.integrity);
                  const selLabel = formatIntegrityState(
                    selectedRelic.integrity,
                    selectedRelic.broken
                  );
                  const safeMax = Math.max(1, selectedRelic.maxIntegrity);
                  const selPct = Math.max(
                    0,
                    Math.min(100, (selectedRelic.integrity / safeMax) * 100)
                  );
                  const notchPct = Math.max(
                    2,
                    Math.min(98, (50 / safeMax) * 100)
                  );
                  const badgeCls =
                    selState === 'rupture'
                      ? 'border-zinc-700 bg-zinc-900/90 text-zinc-400'
                      : selState === 'critique'
                        ? 'border-blood-500/70 bg-blood-900/80 text-blood-400'
                        : selState === 'fissure'
                          ? 'border-orange-500/60 bg-orange-950/80 text-orange-200'
                          : selState === 'fragilise'
                            ? 'border-amber-500/40 bg-amber-950/70 text-amber-300'
                            : 'border-emerald-500/40 bg-emerald-950/70 text-emerald-300';
                  const barCls =
                    selState === 'rupture'
                      ? 'bg-zinc-600'
                      : selState === 'critique'
                        ? 'bg-blood-400'
                        : selState === 'fissure'
                          ? 'bg-orange-500'
                          : selState === 'fragilise'
                            ? 'bg-amber-400'
                            : 'bg-emerald-500';
                  return (
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${badgeCls}`}
                      >
                        {selLabel}
                      </span>
                      <div className="relative h-1.5 w-16 overflow-hidden rounded-full bg-obsidian-950 border border-white/[0.08]">
                        <div
                          className="absolute top-0 bottom-0 z-20 w-0.5 bg-orange-300/90"
                          style={{ left: `${notchPct}%` }}
                          title="Seuil d’Éveil"
                        />
                        <div
                          className={`h-full transition-all ${barCls}`}
                          style={{ width: `${selPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-2 flex flex-col gap-1">
                {selectedRelic.abilities.mint && (
                  <AbilityPill
                    ability={selectedRelic.abilities.mint}
                    phase="mint"
                    active={
                      isMintFaceActive(selectedRelic) && !selectedDeployed.sleeping
                    }
                    expanded
                  />
                )}
                {selectedRelic.abilities.awakened && (
                  <AbilityPill
                    ability={selectedRelic.abilities.awakened}
                    phase="awakened"
                    active={
                      isAwakenedFaceActive(selectedRelic) &&
                      !selectedDeployed.sleeping
                    }
                    doubleState={isDoubleStateKintsugi(selectedRelic)}
                    extraNote={selectedRelic.awakenedBonus.description}
                    expanded
                  />
                )}
                {selectedRelic.abilities.rupture && (
                  <AbilityPill
                    ability={selectedRelic.abilities.rupture}
                    phase="rupture"
                    expanded
                  />
                )}
                {selectedSlot?.enemyRelic?.ability && (
                  <AbilityPill
                    ability={selectedSlot.enemyRelic.ability}
                    phase="enemy"
                    prefixLabel={`Ennemi · ${selectedSlot.enemyRelic.name}`}
                    expanded
                  />
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={
                    duel.pa < 1 ||
                    !isTutorialActionAllowed(tutorialStep, {
                      kind: 'duel-command',
                      command: 'move',
                    })
                  }
                  onClick={() =>
                    setMovingFromVertex((prev) =>
                      prev === selectedDeployedVertex
                        ? null
                        : selectedDeployedVertex
                    )
                  }
                  className={`flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    movingFromVertex === selectedDeployedVertex
                      ? 'border-gold-300 bg-gold-500/20 text-gold-200'
                      : 'border-white/[0.08] bg-obsidian-850 text-parchment-200 hover:border-gold-400/50'
                  }`}
                >
                  <span className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <ArrowRightLeft className="w-3 h-3" />
                      Déplacer
                    </span>
                    <span className="font-mono text-[9.5px] text-parchment-400">1 Rite</span>
                  </span>
                  <span className="text-[9.5px] text-parchment-400">
                    Vers un autre emplacement
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    duel.pa < 1 ||
                    selectedDeployed.ultimateChanneling ||
                    !isTutorialActionAllowed(tutorialStep, {
                      kind: 'duel-command',
                      command: 'sleep',
                    })
                  }
                  onMouseEnter={() => setHoverAction('sleep')}
                  onMouseLeave={() => setHoverAction(null)}
                  onClick={() => {
                    setHoverAction(null);
                    soundEngine.play('sleep');
                    emitBoardFx([
                      {
                        kind: 'sleep',
                        vertexId: selectedDeployedVertex,
                        label: selectedDeployed.sleeping
                          ? 'RÉVEILLÉE'
                          : 'EN VEILLE',
                      },
                    ]);
                    toggleSleepAction(selectedDeployedVertex);
                  }}
                  className="flex flex-col items-start rounded-lg border border-sky-700/50 bg-sky-950/50 px-2.5 py-1.5 text-left text-sky-200 hover:border-sky-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Moon className="w-3 h-3" />
                      {selectedDeployed.sleeping ? 'Réveiller' : 'Mettre en Veille'}
                    </span>
                    <span className="font-mono text-[9.5px] text-sky-300/80">1 Rite</span>
                  </span>
                  <span className="text-[9.5px] text-sky-200/75">
                    {selectedDeployed.sleeping
                      ? 'Réactive Flux & effets'
                      : 'Protège : 0 Flux, 0 Usure'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    duel.pa < scarifyCost ||
                    selectedDeployed.ultimateChanneling ||
                    !isTutorialActionAllowed(tutorialStep, {
                      kind: 'duel-command',
                      command: 'scarify',
                    })
                  }
                  onMouseEnter={() => setHoverAction('scarify')}
                  onMouseLeave={() => setHoverAction(null)}
                  onClick={() => {
                    setHoverAction(null);
                    const wasAboveThreshold = selectedRelic.integrity > 50;
                    emitBoardFx([
                      { kind: 'scarify', vertexId: selectedDeployedVertex },
                      wasAboveThreshold
                        ? {
                            kind: 'awaken',
                            vertexId: selectedDeployedVertex,
                            label: 'ÉVEIL !',
                          }
                        : {
                            kind: 'ultime',
                            vertexId: selectedDeployedVertex,
                            label: 'ULTIME +3 !',
                          },
                    ]);
                    triggerArenaShake(wasAboveThreshold ? 'light' : 'heavy');
                    scarifyRelicAction(selectedDeployedVertex);
                  }}
                  className={`flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    tutorialStep?.highlightTarget === 'action:scarify'
                      ? 'tutorial-highlight border-gold-300 bg-blood-900/80 text-gold-100'
                      : freeScarify
                        ? 'border-orange-400 bg-orange-900/70 text-orange-100 hover:border-orange-300'
                        : 'border-blood-500/60 bg-blood-900/60 text-rose-200 hover:border-blood-400'
                  }`}
                  title={
                    selectedRelic.integrity > 50
                      ? `Entaille le sceau pour provoquer l’Éveil immédiat (${scarifyCost} Rite)`
                      : `Ultime Canalisation : +3 Flux sur chaque lien actif ce tour, puis se brise en Rupture (${scarifyCost} Rite)`
                  }
                >
                  <span className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3 h-3 text-orange-300" />
                      {selectedRelic.integrity > 50
                        ? 'Scarifier (Éveil)'
                        : 'Ultime (Sacrifice)'}
                    </span>
                    <span className="font-mono text-[9.5px] text-gold-200">
                      {freeScarify ? '0 Rite' : '1 Rite'}
                    </span>
                  </span>
                  <span className="text-[9.5px] opacity-85">
                    {selectedRelic.integrity > 50
                      ? 'Entaille le sceau → Éveil'
                      : '+3 Flux ce tour puis Bris !'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    duel.pa < 1 ||
                    !isTutorialActionAllowed(tutorialStep, {
                      kind: 'duel-command',
                      command: 'recall',
                    })
                  }
                  onMouseEnter={() => setHoverAction('recall')}
                  onMouseLeave={() => setHoverAction(null)}
                  onClick={() => {
                    setHoverAction(null);
                    emitBoardFx([
                      { kind: 'recall', vertexId: selectedDeployedVertex },
                    ]);
                    setSelectedDeployedVertex(null);
                    recallRelicAction(selectedDeployedVertex);
                  }}
                  className="flex flex-col items-start rounded-lg border border-white/[0.08] bg-obsidian-850 px-2.5 py-1.5 text-left text-parchment-200 hover:border-amber-400/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <RotateCcw className="w-3 h-3" />
                      Replier
                    </span>
                    <span className="font-mono text-[9.5px] text-parchment-400">1 Rite</span>
                  </span>
                  <span className="text-[9.5px] text-parchment-400">
                    Ranger au Reliquaire (1t récup.)
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.07] bg-obsidian-900/75 px-3 py-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-display text-[10px] font-bold uppercase tracking-wider text-blood-400">
                  Mouvements du Démon · Tour {duel.turn}
                </span>
                <span className="font-mono text-[9.5px] text-parchment-400">
                  100 % visible
                </span>
              </div>
              <p className="mt-1 text-parchment-200 leading-snug">
                {duel.enemyIntents.map((i) => i.description).join(' · ')}
              </p>
              <p className="mt-1.5 border-t border-white/[0.06] pt-1.5 text-[10.5px] text-parchment-400">
                Astuce : cliquez sur une relique prête du <strong>Reliquaire</strong> pour la poser, ou sur une relique déjà en jeu pour la <strong>Scarifier, Déplacer, Mettre en Veille ou Replier</strong>.
              </p>
            </div>
          )}

          {/* Middle 3-Tab Forecast & Log Panel */}
          <div className="flex flex-1 flex-col rounded-xl border border-white/[0.08] bg-obsidian-900/90 p-3 shadow-lg">
            {/* Segmented Tab Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-2">
              <div className="flex items-center gap-1 rounded-lg bg-obsidian-950/90 p-0.5 border border-white/[0.05]">
                <button
                  type="button"
                  onClick={() => setInspectorTab('summary')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 font-display text-[10.5px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    inspectorTab === 'summary'
                      ? 'bg-obsidian-800 text-gold-200 shadow-sm'
                      : 'text-parchment-400 hover:text-parchment-200'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-gold-300" />
                  Résumé
                  {preview.triggeredAbilities.length > 0 && (
                    <span className="rounded bg-gold-500/20 px-1 font-mono text-[9px] text-gold-200">
                      {preview.triggeredAbilities.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('wear')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 font-display text-[10.5px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    inspectorTab === 'wear'
                      ? 'bg-obsidian-800 text-gold-200 shadow-sm'
                      : 'text-parchment-400 hover:text-parchment-200'
                  }`}
                >
                  Usure ({preview.relicWear.length})
                  {breakingRelics.length > 0 ? (
                    <span
                      className="h-2 w-2 rounded-full bg-blood-400"
                      title="Rupture prévue"
                    />
                  ) : awakeningRelics.length > 0 ? (
                    <span
                      className="h-2 w-2 rounded-full bg-orange-400"
                      title="Éveil prévu"
                    />
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('log')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 font-display text-[10.5px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    inspectorTab === 'log'
                      ? 'bg-obsidian-800 text-gold-200 shadow-sm'
                      : 'text-parchment-400 hover:text-parchment-200'
                  }`}
                >
                  <ScrollText className="h-3 w-3" />
                  Journal
                </button>
              </div>

              {isPreviewingHypothetical && (
                <span className="rounded bg-emerald-950/90 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-300 border border-emerald-500/40">
                  SURVOL
                </span>
              )}
            </div>

            {inspectorTab === 'summary' ? (
              <div
                key="tab-summary"
                className="mt-2.5 flex flex-1 flex-col gap-2.5 animate-tab-panel"
              >
                {/* 3 Outcome KPIs with explicit formula breakdown */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div
                    className="rounded-lg border border-white/[0.06] bg-obsidian-950/75 p-2"
                    title="Chaque territoire à jauge ≥ +2 est conquis et inflige 1 dégât au Démon. Dès 3 territoires conquis, le Pentacle s’active !"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-parchment-400">
                      Territoires ★
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-gold-200">
                      {preview.playerControlledBefore} →{' '}
                      {preview.playerControlledAfter}
                      <span className="text-parchment-500">/5</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-parchment-400">
                      {preview.playerPentacleResonance
                        ? `Pentacle +${preview.playerPentacleBonusDamage} actif !`
                        : '3 requis → Pentacle'}
                    </div>
                  </div>

                  <div
                    className="rounded-lg border border-white/[0.06] bg-obsidian-950/75 p-2"
                    title="Dégâts infligés à la Cohésion (Vie) du Démon en résolvant ce tour"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-parchment-400">
                      Vie Démon
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
                      -{preview.damageToEnemy}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[9px] text-emerald-200/80">
                      {[
                        `${preview.playerControlledAfter}★`,
                        preview.playerPentacleBonusDamage > 0
                          ? `+${preview.playerPentacleBonusDamage} Pent.`
                          : null,
                        preview.bonusDamageToEnemy > 0
                          ? `+${preview.bonusDamageToEnemy} Effet`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    </div>
                  </div>

                  <div
                    className="rounded-lg border border-white/[0.06] bg-obsidian-950/75 p-2"
                    title="Dégâts subis sur votre Cohésion (Vie) et soins éventuels en fin de tour"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-parchment-400">
                      Votre Vie
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-blood-400">
                      -{preview.damageToPlayer}
                      {preview.playerCohesionHealed > 0 && (
                        <span className="ml-1 text-xs text-emerald-300">
                          +{preview.playerCohesionHealed}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[9px] text-parchment-400">
                      {preview.damageToPlayer === 0 && preview.playerCohesionHealed === 0
                        ? 'Aucun dégât'
                        : [
                            preview.enemyControlledAfter > 0
                              ? `${preview.enemyControlledAfter}☠ terr.`
                              : null,
                            preview.enemyPentacleResonance ? '+1 Pent.' : null,
                            preview.bonusDamageToPlayer > 0
                              ? `+${preview.bonusDamageToPlayer} direct`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                    </div>
                  </div>
                </div>

                {(breakingRelics.length > 0 ||
                  awakeningRelics.length > 0 ||
                  preview.bonusPaNextTurn > 0 ||
                  preview.bonusLoot.essence > 0 ||
                  preview.bonusLoot.goldPowder > 0 ||
                  preview.bonusLoot.fragments > 0) && (
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                    {breakingRelics.map((w) => (
                      <span
                        key={`brk-${w.relicId}`}
                        className="inline-flex items-center gap-1 rounded border border-blood-500/60 bg-blood-900/50 px-2 py-0.5 font-bold text-rose-200"
                      >
                        <AlertTriangle className="h-3 w-3 text-blood-400" />
                        Rupture : {w.relicName}
                      </span>
                    ))}
                    {awakeningRelics.map((w) => (
                      <span
                        key={`awk-${w.relicId}`}
                        className="inline-flex items-center gap-1 rounded border border-orange-500/50 bg-orange-950/60 px-2 py-0.5 font-bold text-orange-200"
                      >
                        <Flame className="h-3 w-3 text-orange-300" />
                        Éveil : {w.relicName}
                      </span>
                    ))}
                    {preview.bonusPaNextTurn > 0 && (
                      <span className="rounded border border-amber-500/40 bg-amber-950/80 px-2 py-0.5 text-amber-200">
                        +{preview.bonusPaNextTurn} {preview.bonusPaNextTurn > 1 ? 'Rites' : 'Rite'} tour suiv.
                      </span>
                    )}
                    {preview.bonusLoot.essence > 0 && (
                      <ResourceAmount
                        kind="essence"
                        amount={preview.bonusLoot.essence}
                        prefix="+"
                        className="rounded border border-ether-500/40 bg-ether-900/60 px-2 py-0.5 text-ether-300"
                      />
                    )}
                    {preview.bonusLoot.goldPowder > 0 && (
                      <ResourceAmount
                        kind="goldPowder"
                        amount={preview.bonusLoot.goldPowder}
                        prefix="+"
                        className="rounded border border-gold-500/40 bg-gold-600/20 px-2 py-0.5 text-gold-200"
                      />
                    )}
                    {preview.bonusLoot.fragments > 0 && (
                      <ResourceAmount
                        kind="fragments"
                        amount={preview.bonusLoot.fragments}
                        prefix="+"
                        className="rounded border border-amber-500/40 bg-amber-950/80 px-2 py-0.5 text-amber-300"
                      />
                    )}
                  </div>
                )}

                <div className="flex-1 space-y-1 overflow-y-auto max-h-[168px] pr-1">
                  {preview.triggeredAbilities.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-white/[0.08] p-3 text-center text-xs italic text-parchment-500">
                      Aucun effet spécial déclenché ce tour.
                    </p>
                  ) : (
                    preview.triggeredAbilities.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[11px] border ${
                          t.side === 'enemy'
                            ? 'border-blood-500/35 bg-blood-900/25 text-rose-200'
                            : t.phase === 'rupture'
                              ? 'border-rose-500/45 bg-rose-950/40 text-rose-100'
                              : 'border-emerald-600/30 bg-emerald-950/25 text-parchment-200'
                        }`}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                          <KeywordIcon
                            keyword={t.keyword}
                            className="w-3.5 h-3.5 shrink-0 opacity-90"
                          />
                          <span className="truncate">
                            <strong className="font-display">{t.sourceName}</strong>{' '}
                            ·{' '}
                            <span className="font-mono text-[10px]">
                              {t.label}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] text-parchment-200">
                          {t.detail}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {selectedRelic && (
                  <div className="border-t border-white/[0.06] pt-1.5 text-[11px] text-parchment-400">
                    <span className="font-display font-semibold uppercase tracking-wider text-blood-400">
                      Démon :{' '}
                    </span>
                    {duel.enemyIntents.map((i) => i.description).join(' · ')}
                  </div>
                )}
              </div>
            ) : inspectorTab === 'wear' ? (
              <div
                key="tab-wear"
                className="mt-2.5 flex-1 space-y-2 overflow-y-auto max-h-[240px] pr-1 animate-tab-panel"
              >
                <div className="rounded-md border border-white/[0.06] bg-obsidian-950/80 px-2 py-1 font-mono text-[9.5px] text-parchment-400">
                  <strong className="text-emerald-300">Maintien</strong> = préservée · <strong className="text-amber-300">Pression</strong> = s’use · <strong className="text-blood-400">Friction</strong> = choc brutal · <strong className="text-orange-300">Fissurée</strong> = Éveil
                </div>
                {preview.relicWear.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-white/[0.08] p-3 text-center text-xs italic text-parchment-500">
                    Aucune relique déployée sur le Pentacle.
                  </p>
                ) : (
                  preview.relicWear.map((w) => {
                    const srcRelic = duel.relics[w.relicId];
                    const safeMax = Math.max(1, srcRelic?.maxIntegrity ?? 100);
                    const curPct = Math.max(0, Math.min(100, (w.integrityBefore / safeMax) * 100));
                    const afterPct = Math.max(0, Math.min(100, (w.integrityAfter / safeMax) * 100));
                    const basePct = Math.min(curPct, afterPct);
                    const deltaPct = Math.abs(curPct - afterPct);
                    const notchPct = Math.max(2, Math.min(98, (50 / safeMax) * 100));
                    const stateBefore = formatIntegrityState(w.integrityBefore);
                    const stateAfter = w.willBreak
                      ? 'Brisée'
                      : formatIntegrityState(w.integrityAfter);
                    const afterKind = w.willBreak
                      ? 'rupture'
                      : getIntegrityState(w.integrityAfter);
                    const barCls =
                      afterKind === 'rupture'
                        ? 'bg-zinc-600'
                        : afterKind === 'critique'
                          ? 'bg-blood-400'
                          : afterKind === 'fissure'
                            ? 'bg-orange-500'
                            : afterKind === 'fragilise'
                              ? 'bg-amber-400'
                              : 'bg-emerald-500';

                    return (
                      <div
                        key={w.relicId}
                        className={`rounded-lg border p-2.5 text-xs ${
                          w.willBreak
                            ? 'border-blood-500/70 bg-blood-900/35'
                            : w.willAwaken
                              ? 'border-orange-500/60 bg-orange-950/35'
                              : 'border-white/[0.07] bg-obsidian-950/65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-display font-bold text-parchment-100">
                            {EXTERIOR_LABELS[w.vertexId]} · {w.relicName}
                          </span>
                          <span className="shrink-0 font-mono text-[10.5px] font-bold">
                            {stateBefore === stateAfter ? (
                              <span
                                className={
                                  w.integrityAfter < w.integrityBefore
                                    ? 'text-amber-300'
                                    : w.integrityAfter > w.integrityBefore
                                      ? 'text-emerald-300'
                                      : 'text-parchment-300'
                                }
                              >
                                {stateBefore}
                                {w.integrityAfter < w.integrityBefore
                                  ? ' · s’use'
                                  : w.integrityAfter > w.integrityBefore
                                    ? ' · apaisée'
                                    : ''}
                              </span>
                            ) : (
                              <span>
                                <span className="text-parchment-300">{stateBefore}</span>
                                {' → '}
                                <span
                                  className={
                                    w.willBreak
                                      ? 'text-blood-400'
                                      : w.willAwaken
                                        ? 'text-orange-300'
                                        : w.integrityAfter < w.integrityBefore
                                          ? 'text-amber-300'
                                          : 'text-emerald-300'
                                  }
                                >
                                  {stateAfter}
                                </span>
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="relative mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-900 border border-white/[0.06]">
                          <div
                            className="absolute top-0 bottom-0 z-20 w-0.5 bg-orange-300/90"
                            style={{ left: `${notchPct}%` }}
                            title="Seuil d’Éveil"
                          />
                          <div
                            className={`absolute top-0 bottom-0 left-0 ${barCls}`}
                            style={{ width: `${basePct}%` }}
                          />
                          {deltaPct > 0 && (
                            <div
                              className={`absolute top-0 bottom-0 ${
                                w.integrityAfter < w.integrityBefore
                                  ? 'bg-blood-400/80 animate-pulse'
                                  : 'bg-emerald-400/85'
                              }`}
                              style={{ left: `${basePct}%`, width: `${deltaPct}%` }}
                            />
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {w.reasons.map((r, idx) => (
                            <span
                              key={idx}
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] border ${
                                r.delta < 0
                                  ? 'border-blood-500/35 bg-blood-900/25 text-rose-200'
                                  : r.delta > 0
                                    ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-200'
                                    : 'border-white/10 bg-obsidian-900 text-parchment-300'
                              }`}
                            >
                              {formatQualitativeWearReason(r.label)}
                            </span>
                          ))}
                        </div>

                        {(w.willAwaken || w.willBreak) && (
                          <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] font-bold">
                            {w.willAwaken && (
                              <span className="inline-flex items-center gap-1 text-orange-300">
                                <Flame className="w-3 h-3" /> ÉVEIL À LA RÉSOLUTION
                              </span>
                            )}
                            {w.willBreak && (
                              <span className="inline-flex items-center gap-1 text-blood-400">
                                <AlertTriangle className="w-3 h-3" /> RUPTURE FATALE
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* Full Battle History Log Tab */
              <div
                key="tab-log"
                className="mt-2.5 flex-1 space-y-1.5 overflow-y-auto max-h-[240px] pr-1 text-xs animate-tab-panel"
              >
                {duel.log.map((entry, idx) => (
                  <div
                    key={`${entry.turn}-${idx}`}
                    className="rounded-lg border border-white/[0.06] bg-obsidian-950/75 px-2.5 py-2"
                  >
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-gold-300">
                      Tour {entry.turn}
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-parchment-200">
                      {entry.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Pinned Primary Action CTA */}
            <div className="mt-2.5 border-t border-white/[0.07] pt-2.5">
              <button
                type="button"
                disabled={
                  Boolean(finisherState) ||
                  !isTutorialActionAllowed(tutorialStep, {
                    kind: 'duel-command',
                    command: 'resolve',
                  })
                }
                onClick={handleResolveTurn}
                className={`btn-sheen flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-4 py-2.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  tutorialStep?.highlightTarget === 'cta:resolve'
                    ? 'tutorial-highlight'
                    : ''
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                {preview.willWin
                  ? 'Porter le Coup Final (Victoire)'
                  : `Résoudre le Tour ${duel.turn}`}
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Tray: Visual PA Orbs + Undo/Reset Turn + Streamlined Grimoire */}
      <footer className="rounded-xl border border-white/[0.08] bg-obsidian-900/80 p-2 shadow-lg">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-parchment-200">
              Reliquaire
            </h2>
            <div
              className="flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-obsidian-950/90 px-2.5 py-0.5"
              title="Rites disponibles ce tour (chaque pose ou manipulation sur le Pentacle consomme 1 Rite)"
            >
              <Flame className="h-3 w-3 text-gold-300" />
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPaOrbs }).map((_, idx) => {
                  const filled = idx < duel.pa;
                  const isBonus = idx >= duel.maxPa;
                  return (
                    <span
                      key={idx}
                      className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                        filled
                          ? isBonus
                            ? 'scale-110 bg-amber-300 shadow-[0_0_9px_rgba(252,211,77,0.95)]'
                            : 'scale-100 bg-gold-300 shadow-[0_0_7px_rgba(242,207,108,0.8)]'
                          : 'scale-75 bg-obsidian-800 border border-white/10 opacity-50'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-[11px] font-bold text-gold-200">
                {duel.pa}/{duel.maxPa} Rites
              </span>
            </div>

            {/* Tactical Undo / Reset Turn Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={
                  !canUndo ||
                  !isTutorialActionAllowed(tutorialStep, {
                    kind: 'duel-command',
                    command: 'undo',
                  })
                }
                onClick={handleUndo}
                title={
                  canUndo
                    ? `Annuler : ${lastUndoLabel} (Raccourci : Z)`
                    : 'Aucune action à annuler ce tour'
                }
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-obsidian-950/85 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-parchment-200 transition hover:border-gold-400/50 hover:text-gold-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Undo2 className="h-3 w-3" />
                Annuler{undoCount > 0 ? ` (${undoCount})` : ''}
              </button>

              {undoCount >= 2 &&
                isTutorialActionAllowed(tutorialStep, {
                  kind: 'duel-command',
                  command: 'reset',
                }) && (
                <button
                  type="button"
                  onClick={handleResetTurn}
                  title="Réinitialiser toutes les actions de ce tour"
                  className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-obsidian-950/85 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-200 transition hover:border-amber-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Réinit. tour
                </button>
              )}
            </div>
          </div>

          {duel.log[0] && (
            <button
              type="button"
              onClick={() => setInspectorTab('log')}
              className="hidden max-w-md truncate text-left text-[11px] italic text-parchment-400 hover:text-gold-200 md:inline cursor-pointer"
              title="Ouvrir le journal complet du duel"
            >
              Dernier tour : {duel.log[0].summary}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {duel.grimoire.map((entry, idx) => {
            const relic = duel.relics[entry.relicId];
            if (!relic) return null;
            const deployedSlot = duel.slots.find(
              (s) => s.playerRelic?.relicId === entry.relicId
            );
            const ready = isRelicReadyInGrimoire(duel, entry.relicId);
            const isSelected =
              selectedGrimoireRelicId === entry.relicId ||
              (deployedSlot !== undefined &&
                selectedDeployedVertex === deployedSlot.vertexId);
            const wear = preview.relicWear.find(
              (w) => w.relicId === entry.relicId
            );

            return (
              <RelicCard
                key={entry.relicId}
                relic={relic}
                compact
                staggerIndex={idx}
                selected={isSelected}
                ready={ready}
                deployedAtLabel={
                  deployedSlot
                    ? EXTERIOR_LABELS[deployedSlot.vertexId]
                    : undefined
                }
                cooldownTurns={entry.cooldownTurns}
                lockedUntilTurn={
                  duel.turn < entry.cycleReadyTurn
                    ? entry.cycleReadyTurn
                    : undefined
                }
                sleeping={deployedSlot?.playerRelic?.sleeping}
                ultimateChanneling={
                  deployedSlot?.playerRelic?.ultimateChanneling
                }
                wearPreview={wear}
                tutorialHighlight={
                  tutorialStep?.highlightTarget === `grimoire:${entry.relicId}`
                }
                onClick={() => handleSelectGrimoireCard(entry.relicId)}
              />
            );
          })}
        </div>
      </footer>
    </div>
  );
};
