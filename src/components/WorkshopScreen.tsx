import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Droplets,
  Eye,
  Flame,
  Hammer,
  Lock,
  Music,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEMON_ART, WORKSHOP_BG } from '../assets/artwork';
import {
  DEMONS,
  formatCircleName,
  formatCircleShort,
  getExpeditionDemons,
} from '../engine/demons';
import { ELEMENTS } from '../engine/elements';
import {
  ALL_PACT_PROFILES,
  getPactProfile,
  scaleDemonCohesionForPact,
} from '../engine/pacts';
import { ALL_SEALS_ORDERED, DEMONOLOGIST_SEALS } from '../engine/seals';
import {
  getIntegrityState,
  isAwakenedFaceActive,
  isAwakenedIntegrity,
  isDoubleStateKintsugi,
  isMintFaceActive,
} from '../engine/types';
import {
  COSTS,
  canForgeRelic,
  canGild,
  canPurify,
  canReconstruct,
  canSleeve,
  getForgeableChoices,
} from '../engine/workshop';
import { getTutorialStep, isTutorialActionAllowed } from '../engine/tutorial';
import { useGame } from '../store/gameStore';
import { AnimatedNumber } from './AnimatedUI';
import { RelicArtwork } from './RelicArtwork';
import { ElementIcon, RelicCard } from './RelicCard';
import { AbilityPill, ResourceAmount, ResourceIcon } from './ResourceIcon';
import { TutorialOverlay } from './TutorialOverlay';

type AthanorFxKind = 'purify' | 'sleeve' | 'gild' | 'reconstruct' | 'forge';

interface AthanorFxState {
  kind: AthanorFxKind;
  key: number;
  label: string;
}

export const WorkshopScreen: React.FC<{ onOpenRules: () => void }> = ({
  onOpenRules,
}) => {
  const {
    campaign,
    muted,
    ambientOn,
    toggleMute,
    toggleAmbient,
    setScreen,
    startNewExpedition,
    setPactLevelAction,
    setSealAction,
    cyclePresageAction,
    purifyAction,
    sleeveAction,
    gildAction,
    reconstructAction,
    forgeRelicAction,
    finishTutorialAction,
  } = useGame();

  const forgeChoices = getForgeableChoices(campaign);
  const ownedTemplateIds = new Set(
    Object.values(campaign.collection).map((r) => r.templateId)
  );

  const allRelics = Object.values(campaign.collection);
  const [selectedId, setSelectedId] = useState<string>(
    allRelics[0]?.instanceId ?? ''
  );
  const [selectedForgeTplId, setSelectedForgeTplId] = useState<string>(
    forgeChoices[0]?.templateId ?? ''
  );
  const [scarsOpen, setScarsOpen] = useState(false);
  const [athanorFx, setAthanorFx] = useState<AthanorFxState | null>(null);
  const pendingForgeSelectRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!athanorFx) return;
    const timer = window.setTimeout(() => setAthanorFx(null), 1020);
    return () => window.clearTimeout(timer);
  }, [athanorFx]);

  // Auto-select newly forged relic on the Athanor workbench
  useEffect(() => {
    const before = pendingForgeSelectRef.current;
    if (!before) return;
    const added = Object.keys(campaign.collection).find((id) => !before.has(id));
    if (added) {
      pendingForgeSelectRef.current = null;
      setSelectedId(added);
    }
  }, [campaign.collection]);

  const triggerAthanorFx = (kind: AthanorFxKind, label: string) => {
    setAthanorFx({ kind, key: Date.now() + Math.random(), label });
  };

  const selectedForgeTemplate =
    forgeChoices.find((t) => t.templateId === selectedForgeTplId) ??
    forgeChoices[0] ??
    null;

  const selectedRelic =
    campaign.collection[selectedId] ?? allRelics[0] ?? null;

  const tutorialStep = getTutorialStep(campaign, {
    screen: 'workshop',
    workshopSelectedRelicId: selectedRelic?.instanceId ?? null,
  });

  const readySquadCount = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  ).length;

  const activePact = getPactProfile(campaign.selectedPactLevel ?? 0);
  const highestUnlockedPact = campaign.highestUnlockedPact ?? 0;
  const unlockedSeals = new Set(campaign.unlockedSeals ?? []);
  const activeSeal =
    DEMONOLOGIST_SEALS[campaign.selectedSealId ?? 'sceau-pentacle'];
  const presageDemons = getExpeditionDemons(campaign.nextExpeditionSeed ?? 0).map(
    (id) => DEMONS[id]
  );

  const selectedMeta = selectedRelic ? ELEMENTS[selectedRelic.element] : null;
  const selectedAwakened = selectedRelic
    ? isAwakenedIntegrity(selectedRelic.integrity)
    : false;
  const selectedIntState = selectedRelic
    ? getIntegrityState(selectedRelic.integrity)
    : 'stable';
  const selectedDouble = selectedRelic
    ? isDoubleStateKintsugi(selectedRelic)
    : false;
  const effCCW = selectedRelic
    ? selectedRelic.baseFlowCCW +
      (selectedAwakened ? selectedRelic.awakenedBonus.flowCCW : 0) +
      (selectedRelic.gilded && selectedRelic.baseFlowCCW > 0 ? 1 : 0)
    : 0;
  const effCW = selectedRelic
    ? selectedRelic.baseFlowCW +
      (selectedAwakened ? selectedRelic.awakenedBonus.flowCW : 0) +
      (selectedRelic.gilded && selectedRelic.baseFlowCW > 0 ? 1 : 0)
    : 0;

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={WORKSHOP_BG}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-22"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(10,9,11,0.55)_0%,rgba(10,9,11,0.88)_70%,rgba(10,9,11,0.98)_100%)]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1380px] flex-col gap-3.5 px-4 py-4">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/30 bg-obsidian-900/90 px-5 py-3.5 shadow-lg">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
              Demeure Hermétique &amp; Athanor des Sceaux
            </span>
            <h1 className="font-display text-xl font-bold tracking-wide text-parchment-50">
              Sanctum du Démonologiste
            </h1>
          </div>

          {/* Resources */}
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
            <div className="flex items-center gap-1.5 rounded-lg border border-ether-500/30 bg-obsidian-950 px-3 py-1.5 text-ether-300">
              <ResourceIcon kind="essence" />
              <AnimatedNumber value={campaign.resources.essence} showDelta />
              <span>Essence</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-gold-500/30 bg-obsidian-950 px-3 py-1.5 text-gold-300">
              <ResourceIcon kind="goldPowder" />
              <AnimatedNumber value={campaign.resources.goldPowder} showDelta />
              <span>Poudre d’Or</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-obsidian-950 px-3 py-1.5 text-amber-300">
              <ResourceIcon kind="fragments" />
              <AnimatedNumber value={campaign.resources.fragments} showDelta />
              <span>Fragments</span>
            </div>
          </div>

          {/* Navigation Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={
                !isTutorialActionAllowed(tutorialStep, {
                  kind: 'workshop-command',
                  command: 'binder',
                })
              }
              onClick={() => setScreen('binder')}
              className={`flex items-center gap-1.5 rounded-lg border border-obsidian-700 bg-obsidian-850 px-3.5 py-2 font-display text-xs font-semibold text-parchment-100 hover:border-gold-400/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                tutorialStep?.highlightTarget === 'nav:binder'
                  ? 'tutorial-highlight border-gold-300'
                  : ''
              }`}
            >
              <BookMarked className="h-4 w-4 text-gold-300" />
              Archives &amp; Sceaux ({readySquadCount}/6)
            </button>

            <button
              type="button"
              disabled={
                readySquadCount < 4 ||
                !isTutorialActionAllowed(tutorialStep, {
                  kind: 'workshop-command',
                  command: 'expedition',
                })
              }
              onClick={startNewExpedition}
              className="btn-sheen flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-400 px-4 py-2 font-display text-xs font-bold tracking-wider text-obsidian-950 shadow hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Compass className="h-4 w-4" />
              Lancer l’Expédition
              {activePact.level > 0 ? ` (${activePact.roman})` : ''}
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="rounded-lg border border-obsidian-700 bg-obsidian-850 p-2 text-parchment-300 hover:text-gold-200 cursor-pointer"
              title="Codex des règles"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleAmbient}
              className={`rounded-lg border p-2 transition cursor-pointer ${
                ambientOn
                  ? 'border-gold-400/60 bg-gold-500/20 text-gold-200'
                  : 'border-obsidian-700 bg-obsidian-850 text-parchment-400 hover:text-gold-200'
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
              className="rounded-lg border border-obsidian-700 bg-obsidian-850 p-2 text-parchment-300 hover:text-gold-200 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <TutorialOverlay
          step={tutorialStep}
          onFinishTutorial={finishTutorialAction}
        />

        {/* Roguelite Expedition Prep Bar: Route Presage + Demonologist Seal + Pact Ascension */}
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/[0.08] bg-obsidian-900/80 p-3 shadow-md lg:grid-cols-12">
          {/* Left: 4-Circle Route Presage */}
          <div className="flex flex-col justify-between gap-2 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-gold-200">
                <Eye className="h-3.5 w-3.5 text-ether-300" />
                Présage des 4 Cercles
              </span>
              <button
                type="button"
                disabled={
                  !isTutorialActionAllowed(tutorialStep, {
                    kind: 'workshop-command',
                    command: 'presage',
                  })
                }
                onClick={cyclePresageAction}
                className="inline-flex items-center gap-1 rounded-md border border-ether-500/35 bg-obsidian-950/85 px-2 py-1 font-mono text-[10px] font-semibold text-ether-300 transition hover:border-ether-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Scruter une autre constellation déterministe de Démons et de Sanctuaires"
              >
                <RefreshCw className="h-3 w-3" />
                Route #{(campaign.nextExpeditionSeed ?? 0) + 1}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {presageDemons.map((demon, idx) => {
                const defeated = (campaign.defeatedDemons ?? []).includes(
                  demon.id
                );
                return (
                  <div
                    key={`${campaign.nextExpeditionSeed ?? 0}-${demon.id}`}
                    style={
                      {
                        '--stagger-idx': idx,
                      } as React.CSSProperties
                    }
                    title={`${formatCircleName(demon.circle)} · ${demon.name} (Cohésion ${scaleDemonCohesionForPact(demon.maxCohesion, activePact.level)}) — ${demon.transgressionName} : ${demon.transgressionSummary}`}
                    className="group relative flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-obsidian-950/80 p-1.5 transition hover:border-blood-400/50 animate-card-cascade"
                  >
                    <img
                      src={DEMON_ART[demon.id]}
                      alt={demon.name}
                      className="h-8 w-8 shrink-0 rounded-md border border-blood-500/40 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 font-mono text-[9px] text-blood-400">
                        <span>{formatCircleShort(demon.circle)}</span>
                        {!defeated && (
                          <span className="rounded bg-ether-900/80 px-1 text-[7.5px] font-bold text-ether-200">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="truncate font-display text-[10.5px] font-bold text-parchment-100">
                        {demon.name.replace(/^(Le |La |L’)/, '')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center: Major Demonologist Seal Picker */}
          <div className="flex flex-col justify-between gap-1.5 rounded-lg border border-gold-500/25 bg-obsidian-950/70 p-2.5 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-gold-200">
                <Award className="h-3.5 w-3.5 text-gold-300" />
                Sceau du Démonologiste
              </span>
              <span className="font-mono text-[9.5px] text-parchment-400">
                {unlockedSeals.size}/{ALL_SEALS_ORDERED.length} débloqués
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {ALL_SEALS_ORDERED.map((seal) => {
                const isUnlocked = unlockedSeals.has(seal.id);
                const isSelected = seal.id === activeSeal.id;
                const shortName = seal.name.replace(/^Sceau (du |de l’|de |d’)/, '');
                return (
                  <button
                    key={seal.id}
                    type="button"
                    disabled={
                      !isUnlocked ||
                      !isTutorialActionAllowed(tutorialStep, {
                        kind: 'workshop-command',
                        command: 'seal',
                      })
                    }
                    onClick={() => setSealAction(seal.id)}
                    title={
                      isUnlocked
                        ? `${seal.name} — ${seal.summary}`
                        : `Verrouillé · ${seal.unlockRequirement}`
                    }
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9.5px] font-semibold transition ${
                      isSelected
                        ? seal.accentClass
                        : isUnlocked
                          ? 'border-white/10 bg-obsidian-900 text-parchment-300 hover:border-gold-400/50 cursor-pointer'
                          : 'border-white/5 bg-obsidian-950 text-parchment-500/45 cursor-not-allowed'
                    }`}
                  >
                    {!isUnlocked && <Lock className="h-2.5 w-2.5" />}
                    {shortName}
                  </button>
                );
              })}
            </div>

            <p className="text-[10.5px] leading-snug text-parchment-300">
              <strong className="text-gold-200">{activeSeal.name} :</strong>{' '}
              {activeSeal.summary}
            </p>
          </div>

          {/* Right: Pact of the Abyss (Ascension Levels 0..V) */}
          <div className="flex flex-col justify-between gap-1.5 rounded-lg border border-blood-500/25 bg-obsidian-950/70 p-2.5 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wider text-rose-200">
                <Flame className="h-3.5 w-3.5 text-blood-400" />
                Pactes
              </span>
              <div className="flex items-center gap-1">
                {ALL_PACT_PROFILES.map((p) => {
                  const unlocked = p.level <= highestUnlockedPact;
                  const selected = p.level === activePact.level;
                  return (
                    <button
                      key={p.level}
                      type="button"
                      disabled={
                        !unlocked ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'workshop-command',
                          command: 'pact',
                        })
                      }
                      onClick={() => setPactLevelAction(p.level)}
                      title={
                        unlocked
                          ? `Pacte ${p.roman} — ${p.name} (+${p.lootBonusPercent}% Butin) : ${p.ruleSummary}`
                          : `Verrouillé : triomphez des 4 Cercles au Pacte ${ALL_PACT_PROFILES[p.level - 1]?.roman} pour débloquer`
                      }
                      className={`inline-flex h-6 min-w-[23px] items-center justify-center rounded border px-1 font-mono text-[10px] font-bold transition ${
                        selected
                          ? 'border-gold-300 bg-gold-500/25 text-gold-200 shadow-[0_0_8px_rgba(242,207,108,0.25)]'
                          : unlocked
                            ? 'border-white/10 bg-obsidian-900 text-parchment-300 hover:border-gold-400/50 cursor-pointer'
                            : 'border-white/5 bg-obsidian-950 text-parchment-500/40 cursor-not-allowed'
                      }`}
                    >
                      {unlocked ? p.roman : <Lock className="h-2.5 w-2.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-[10.5px] leading-snug text-parchment-300">
              <div className="flex items-center justify-between gap-1">
                <strong className="truncate font-display text-[11px] text-parchment-100">
                  {activePact.name}
                </strong>
                {activePact.lootBonusPercent > 0 && (
                  <span className="shrink-0 rounded border border-gold-500/40 bg-gold-500/15 px-1 py-0.5 font-mono text-[9px] font-bold text-gold-300">
                    +{activePact.lootBonusPercent}%
                  </span>
                )}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[10px] text-parchment-400">
                {activePact.ruleSummary}
              </p>
            </div>
          </div>
        </section>

        {/* Main Split: Collection Grid + Candlelit Workbench */}
        <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Relics on Shelf */}
          <section className="rounded-xl border border-white/[0.06] bg-obsidian-900/45 p-4 md:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-parchment-200">
                Vos Reliques ({allRelics.length})
              </h2>
              <span className="text-xs text-parchment-500">
                Cliquez sur un talisman pour le déposer sur l’Athanor
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {allRelics.map((relic, idx) => {
                const inSquad = campaign.squadIds.includes(relic.instanceId);
                return (
                  <div key={relic.instanceId} className="relative flex flex-col">
                    <RelicCard
                      relic={relic}
                      staggerIndex={idx}
                      selected={selectedRelic?.instanceId === relic.instanceId}
                      tutorialHighlight={
                        tutorialStep?.highlightTarget ===
                        `shelf:${relic.instanceId}`
                      }
                      onClick={() => {
                        if (
                          !isTutorialActionAllowed(tutorialStep, {
                            kind: 'workshop-select',
                            relicId: relic.instanceId,
                          })
                        ) {
                          return;
                        }
                        setSelectedId(relic.instanceId);
                      }}
                    />
                    {inSquad && !relic.broken && (
                      <span className="pointer-events-none mt-1 self-end font-mono text-[9px] font-bold tracking-wider text-emerald-400/90">
                        ● ESCOUADE
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Elevated Workbench Actions */}
          <aside className="rounded-xl border border-gold-500/35 bg-obsidian-900/95 p-4 shadow-xl md:col-span-5">
            {selectedRelic && selectedMeta ? (
              <div className="flex h-full flex-col gap-3.5">
                {/* Workbench Inspection Header */}
                <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-obsidian-950/75 p-3.5">
                  {/* Athanor Ritual Overlay FX */}
                  {athanorFx && (
                    <div
                      key={athanorFx.key}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-xl"
                    >
                      {athanorFx.kind === 'purify' && (
                        <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-emerald-500/35 via-emerald-400/18 to-transparent animate-athanor-wave" />
                      )}
                      {athanorFx.kind === 'sleeve' && (
                        <div
                          className="absolute inset-0 rounded-xl ring-2 ring-inset ring-sky-300/80 animate-athanor-nova"
                          style={{
                            background:
                              'radial-gradient(circle at 50% 50%, rgba(125,211,252,0.32), transparent 72%)',
                          }}
                        />
                      )}
                      {(athanorFx.kind === 'gild' ||
                        athanorFx.kind === 'forge') && (
                        <>
                          <div
                            className="absolute inset-0 animate-athanor-nova"
                            style={{
                              background:
                                athanorFx.kind === 'gild'
                                  ? 'radial-gradient(circle at 50% 50%, rgba(250,230,168,0.48), rgba(242,207,108,0.18) 45%, transparent 75%)'
                                  : 'radial-gradient(circle at 50% 50%, rgba(199,166,255,0.46), rgba(242,207,108,0.16) 45%, transparent 75%)',
                            }}
                          />
                          <div
                            className={`absolute top-1/2 left-1/2 h-36 w-36 rounded-full border-2 border-dashed animate-athanor-ring ${
                              athanorFx.kind === 'gild'
                                ? 'border-gold-300/90'
                                : 'border-ether-300/90'
                            }`}
                          />
                        </>
                      )}
                      {athanorFx.kind === 'reconstruct' && (
                        <div
                          className="absolute inset-0 animate-athanor-nova"
                          style={{
                            background:
                              'radial-gradient(circle at 50% 50%, rgba(251,191,36,0.45), rgba(245,158,11,0.15) 45%, transparent 75%)',
                          }}
                        />
                      )}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-300/70 bg-obsidian-950/90 px-3.5 py-1 font-mono text-[11px] font-extrabold tracking-wider text-gold-200 shadow-2xl animate-svg-fx-label whitespace-nowrap">
                        {athanorFx.label}
                      </div>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border bg-obsidian-950 shadow-md"
                        style={{ borderColor: selectedMeta.color }}
                      >
                        <RelicArtwork
                          templateId={selectedRelic.templateId}
                          element={selectedRelic.element}
                          name={selectedRelic.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-widest text-gold-300">
                          <span style={{ color: selectedMeta.color }}>
                            <ElementIcon
                              element={selectedRelic.element}
                              className="w-3 h-3"
                            />
                          </span>
                          Sur l’Athanor · {selectedMeta.label}
                        </span>
                        <h2 className="truncate font-display text-lg font-bold text-parchment-50">
                          {selectedRelic.name}
                        </h2>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {selectedRelic.sleeved && (
                        <span
                          className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-950/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300"
                          title="Gaine protectrice active : absorbe la prochaine usure"
                        >
                          <Shield className="w-3 h-3" />
                          Gaine
                        </span>
                      )}
                      {selectedRelic.taint > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded border border-purple-500/40 bg-purple-950/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-purple-300">
                          <Skull className="w-3 h-3" />
                          {selectedRelic.taint}
                        </span>
                      )}
                      {selectedRelic.gilded && (
                        <span className="rounded border border-gold-400/50 bg-gold-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                          {selectedDouble ? 'OR PHILOSOPHAL✦' : 'OR PHILOSOPHAL'}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 text-xs italic text-parchment-400">
                    « {selectedRelic.lore} »
                  </p>

                  {/* Flux + Integrity strip */}
                  <div className="mt-2.5 grid grid-cols-12 items-center gap-2.5">
                    <div
                      className="col-span-5 flex items-center justify-between rounded bg-obsidian-900 px-2.5 py-1 border border-white/[0.06] font-mono text-xs"
                      title={`À l’Éveil : ${selectedRelic.awakenedBonus.description}`}
                    >
                      <span className="text-parchment-400">
                        ◄ <strong className="text-parchment-50">{effCCW}</strong>
                      </span>
                      <span className="text-[9.5px] uppercase text-parchment-500">
                        {selectedAwakened &&
                        selectedRelic.awakenedBonus.relayPower > 0
                          ? `R+${selectedRelic.awakenedBonus.relayPower}`
                          : 'Flux'}
                      </span>
                      <span className="text-parchment-400">
                        <strong className="text-parchment-50">{effCW}</strong> ►
                      </span>
                    </div>

                    <div className="col-span-7">
                      <div className="mb-1 flex items-center justify-between font-mono text-[10.5px]">
                        <span className="uppercase text-parchment-400">
                          {selectedIntState === 'rupture'
                            ? 'Brisée'
                            : selectedIntState === 'critique'
                              ? 'Critique'
                              : selectedAwakened
                                ? 'Éveillée'
                                : selectedIntState === 'fragilise'
                                  ? 'Fragilisée'
                                  : 'Scellée'}
                        </span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-obsidian-900 border border-white/[0.06]">
                        <div
                          className="absolute top-0 bottom-0 z-20 w-0.5 bg-orange-300/90"
                          style={{
                            left: `${Math.max(2, Math.min(98, (50 / Math.max(1, selectedRelic.maxIntegrity)) * 100))}%`,
                          }}
                          title="Seuil d’Éveil"
                        />
                        <div
                          className={`h-full transition-all ${
                            selectedRelic.broken
                              ? 'bg-zinc-600'
                              : selectedIntState === 'critique'
                                ? 'bg-blood-400'
                                : selectedAwakened
                                  ? 'bg-orange-500'
                                  : selectedIntState === 'fragilise'
                                    ? 'bg-amber-400'
                                    : 'bg-emerald-500'
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                (selectedRelic.integrity /
                                  selectedRelic.maxIntegrity) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Visual Relic Lifecycle Strip */}
                  <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-lg border border-white/[0.06] bg-obsidian-900/90 p-1 font-mono text-[9px] text-center">
                    <div
                      className={`rounded px-1 py-1 transition ${
                        !selectedRelic.broken && !selectedAwakened && !selectedDouble
                          ? 'border border-emerald-500/50 bg-emerald-950/80 font-bold text-emerald-200'
                          : 'text-parchment-500'
                      }`}
                      title="Sceau de cire intact : seule la face Scellée est active"
                    >
                      1. Scellée
                    </div>
                    <div
                      className={`rounded px-1 py-1 transition ${
                        !selectedRelic.broken && selectedAwakened && !selectedRelic.gilded
                          ? 'border border-orange-500/60 bg-orange-950/80 font-bold text-orange-200'
                          : 'text-parchment-500'
                      }`}
                      title="Sceau fissuré : bonus de Flux, Relais et face Éveillée actifs (prête pour la Chrysopée !)"
                    >
                      2. Éveillée
                    </div>
                    <div
                      className={`rounded px-1 py-1 transition ${
                        selectedRelic.gilded && !selectedRelic.broken
                          ? 'border border-gold-400/60 bg-gold-500/20 font-bold text-gold-200'
                          : 'text-parchment-500'
                      }`}
                      title="Chrysopée (Or Philosophal) : +1 Flux et les 2 états (Scellée + Éveil) actifs ensemble !"
                    >
                      ✦ Chrysopée
                    </div>
                    <div
                      className={`rounded px-1 py-1 transition ${
                        selectedRelic.broken
                          ? 'border border-blood-500/60 bg-blood-900/60 font-bold text-rose-200'
                          : 'text-parchment-500'
                      }`}
                      title="Brisée au combat : déclenche sa Rupture et laisse 1 Fragment pour être recomposée ici"
                    >
                      Brisée
                    </div>
                  </div>

                  {/* Readable Expanded Ability Rows */}
                  <div className="mt-2.5 flex flex-col gap-1">
                    {selectedRelic.abilities.mint && (
                      <AbilityPill
                        ability={selectedRelic.abilities.mint}
                        phase="mint"
                        active={isMintFaceActive(selectedRelic)}
                        expanded
                      />
                    )}
                    {selectedRelic.abilities.awakened && (
                      <AbilityPill
                        ability={selectedRelic.abilities.awakened}
                        phase="awakened"
                        active={isAwakenedFaceActive(selectedRelic)}
                        doubleState={selectedDouble}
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
                  </div>
                </div>

                {/* Group 1: Entretien & Protection */}
                <div>
                  <div className="mb-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-parchment-400">
                    Entretien &amp; Protection
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      disabled={
                        !canPurify(selectedRelic, campaign.resources.essence) ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'workshop-command',
                          command: 'purify',
                        })
                      }
                      onClick={() => {
                        triggerAthanorFx('purify', '✦ Souillure Dissipée');
                        purifyAction(selectedRelic.instanceId);
                      }}
                      className="flex flex-col items-start rounded-xl border border-emerald-700/50 bg-emerald-950/35 p-2.5 text-left transition hover:border-emerald-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <div className="flex w-full items-center justify-between font-display text-xs font-bold text-emerald-200">
                        <span className="flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5" /> Purifier
                        </span>
                        <ResourceAmount
                          kind="essence"
                          amount={COSTS.purifyEssence}
                          className="font-mono text-[11px] text-ether-300"
                        />
                      </div>
                      <p className="mt-1 text-[10.5px] text-parchment-300">
                        Dissipe la Souillure &amp; referme les fissures.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canSleeve(selectedRelic, campaign.resources.essence) ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'workshop-command',
                          command: 'sleeve',
                        })
                      }
                      onClick={() => {
                        triggerAthanorFx('sleeve', '🛡 Gaine Scellée');
                        sleeveAction(selectedRelic.instanceId);
                      }}
                      className={`flex flex-col items-start rounded-xl border border-sky-700/50 bg-sky-950/35 p-2.5 text-left transition hover:border-sky-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        tutorialStep?.highlightTarget === 'bench:sleeve'
                          ? 'tutorial-highlight border-gold-300'
                          : ''
                      }`}
                    >
                      <div className="flex w-full items-center justify-between font-display text-xs font-bold text-sky-200">
                        <span className="flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5" /> Gainer
                        </span>
                        <ResourceAmount
                          kind="essence"
                          amount={COSTS.sleeveEssence}
                          className="font-mono text-[11px] text-ether-300"
                        />
                      </div>
                      <p className="mt-1 text-[10.5px] text-parchment-300">
                        Enveloppe d’une Gaine protectrice.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canReconstruct(
                          selectedRelic,
                          campaign.resources.essence,
                          campaign.resources.fragments
                        ) ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'workshop-command',
                          command: 'reconstruct',
                        })
                      }
                      onClick={() => {
                        triggerAthanorFx('reconstruct', '⚒ Relique Recomposée');
                        reconstructAction(selectedRelic.instanceId);
                      }}
                      className={`flex flex-col items-start rounded-xl border border-amber-700/50 bg-amber-950/35 p-2.5 text-left transition hover:border-amber-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        tutorialStep?.highlightTarget === 'bench:reconstruct'
                          ? 'tutorial-highlight border-gold-300'
                          : ''
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1 font-display text-xs font-bold text-amber-200">
                        <span className="flex items-center gap-1">
                          <Hammer className="w-3.5 h-3.5 shrink-0" /> Réparer
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                          <ResourceAmount
                            kind="essence"
                            amount={COSTS.reconstructEssence}
                            className="text-ether-300"
                          />
                          <ResourceAmount
                            kind="fragments"
                            amount={COSTS.reconstructFragments}
                            className="text-amber-300"
                          />
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] text-parchment-300">
                        Recompose une brisée (fragilisée).
                      </p>
                    </button>
                  </div>
                </div>

                {/* Group 2: Chrysopée & Athanor (with 1-of-3 Formula Selection) */}
                <div>
                  <div className="mb-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-gold-300/90">
                    Chrysopée &amp; Athanor
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={
                        !canGild(selectedRelic, campaign.resources.goldPowder) ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'workshop-command',
                          command: 'gild',
                        })
                      }
                      onClick={() => {
                        triggerAthanorFx('gild', '✦ CHRYSOPÉE ACCOMPLIE');
                        gildAction(selectedRelic.instanceId);
                      }}
                      className={`flex flex-col items-start rounded-xl border border-gold-500/60 bg-gold-600/15 p-2.5 text-left transition hover:border-gold-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        tutorialStep?.highlightTarget === 'bench:gild'
                          ? 'tutorial-highlight border-gold-300'
                          : ''
                      }`}
                    >
                      <div className="flex w-full items-center justify-between font-display text-xs font-bold text-gold-200">
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" /> Sublimer à l’Or Philosophal
                        </span>
                        <ResourceAmount
                          kind="goldPowder"
                          amount={COSTS.gildGold}
                          className="font-mono text-[11px] text-gold-300"
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-parchment-300">
                        Chrysopée sur relique <strong>Éveillée</strong> : restaure, +1 Flux permanent et{' '}
                        <strong className="text-gold-200">active Scellée + Éveil ensemble</strong> (structure rigidifiée).
                      </p>
                    </button>

                    {forgeChoices.length > 0 && selectedForgeTemplate && (
                      <div className="rounded-xl border border-ether-500/40 bg-ether-900/15 p-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-display font-bold text-ether-300">
                            Formules d’Athanor (1 parmi {forgeChoices.length})
                          </span>
                          <span className="flex items-center gap-2 font-mono text-[10.5px]">
                            <ResourceAmount
                              kind="essence"
                              amount={COSTS.forgeEssence}
                              className="text-ether-300"
                            />
                            <ResourceAmount
                              kind="goldPowder"
                              amount={COSTS.forgeGold}
                              className="text-gold-300"
                            />
                          </span>
                        </div>

                        <div className="mt-2 grid grid-cols-3 gap-1.5">
                          {forgeChoices.map((tpl) => {
                            const isPicked =
                              tpl.templateId ===
                              selectedForgeTemplate.templateId;
                            const isNew = !ownedTemplateIds.has(tpl.templateId);
                            return (
                              <button
                                key={tpl.templateId}
                                type="button"
                                onClick={() =>
                                  setSelectedForgeTplId(tpl.templateId)
                                }
                                className={`flex flex-col items-start rounded-lg border p-1.5 text-left transition cursor-pointer ${
                                  isPicked
                                    ? 'border-ether-300 bg-ether-900/45 shadow-sm'
                                    : 'border-white/[0.08] bg-obsidian-950/70 hover:border-ether-400/50'
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-1">
                                  <span
                                    style={{
                                      color: ELEMENTS[tpl.element].color,
                                    }}
                                  >
                                    <ElementIcon
                                      element={tpl.element}
                                      className="w-3 h-3"
                                    />
                                  </span>
                                  <span className="font-mono text-[8.5px] text-parchment-400">
                                    ◄{tpl.baseFlowCCW}·{tpl.baseFlowCW}►
                                  </span>
                                </div>
                                <span className="mt-0.5 w-full truncate font-display text-[10.5px] font-bold text-parchment-100">
                                  {tpl.name}
                                </span>
                                <span
                                  className={`mt-0.5 font-mono text-[8px] font-bold ${
                                    isNew
                                      ? 'text-emerald-300'
                                      : 'text-amber-300/80'
                                  }`}
                                >
                                  {isNew ? 'INÉDITE' : 'DOUBLON'}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-2 flex flex-col gap-1">
                          {selectedForgeTemplate.abilities.mint && (
                            <AbilityPill
                              ability={selectedForgeTemplate.abilities.mint}
                              phase="mint"
                              expanded
                            />
                          )}
                          {selectedForgeTemplate.abilities.awakened && (
                            <AbilityPill
                              ability={selectedForgeTemplate.abilities.awakened}
                              phase="awakened"
                              extraNote={
                                selectedForgeTemplate.awakenedBonus.description
                              }
                              expanded
                            />
                          )}
                          {selectedForgeTemplate.abilities.rupture && (
                            <AbilityPill
                              ability={selectedForgeTemplate.abilities.rupture}
                              phase="rupture"
                              expanded
                            />
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={
                            !canForgeRelic(campaign) ||
                            !isTutorialActionAllowed(tutorialStep, {
                              kind: 'workshop-command',
                              command: 'forge',
                            })
                          }
                          onClick={() => {
                            pendingForgeSelectRef.current = new Set(
                              Object.keys(campaign.collection)
                            );
                            triggerAthanorFx(
                              'forge',
                              `✦ ${selectedForgeTemplate.name} Forgée`
                            );
                            forgeRelicAction(selectedForgeTemplate.templateId);
                          }}
                          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-ether-400/60 bg-ether-900/45 py-1.5 font-display text-xs font-bold tracking-wider text-ether-200 transition hover:bg-ether-800/60 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Transmuter {selectedForgeTemplate.name}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Collapsible Scars History */}
                <div className="mt-auto rounded-xl border border-white/[0.06] bg-obsidian-950/70">
                  <button
                    type="button"
                    onClick={() => setScarsOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left cursor-pointer hover:text-gold-200"
                  >
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-parchment-300">
                      Mémoire du Parchemin · ✦ {selectedRelic.scars.length}{' '}
                      cicatrice(s) · {selectedRelic.duelsSurvived} duel(s)
                    </span>
                    {scarsOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-parchment-400 transition-transform" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-parchment-400 transition-transform" />
                    )}
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-250 ease-out ${
                      scarsOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-white/[0.06] px-3 pb-3 pt-2">
                        {selectedRelic.scars.length === 0 ? (
                          <p className="text-xs italic text-parchment-500">
                            Cette relique est encore vierge de toute cicatrice.
                          </p>
                        ) : (
                          <ul className="max-h-28 space-y-1.5 overflow-y-auto pr-1 text-xs">
                            {selectedRelic.scars.map((scar) => (
                              <li
                                key={scar.id}
                                className="rounded border border-white/5 bg-obsidian-900 px-2.5 py-1.5"
                              >
                                <div className="flex items-center justify-between font-semibold text-gold-200">
                                  <span>{scar.label}</span>
                                  <span className="font-mono text-[10px] text-parchment-400">
                                    {scar.turnOrContext}
                                  </span>
                                </div>
                                <p className="text-[11px] text-parchment-300">
                                  {scar.detail}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
};
