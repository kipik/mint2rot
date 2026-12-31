import React, { useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Flame,
  Gift,
  Hammer,
  LogOut,
  ShieldAlert,
  Skull,
  Sparkles,
} from 'lucide-react';
import { DEMON_ART, INFERNAL_LIMBO_BG } from '../assets/artwork';
import {
  formatCircleName,
  formatCircleShort,
  getDemonByCircle,
  getExpeditionDemons,
} from '../engine/demons';
import { getInterCircleEvent, type InterCircleChoice } from '../engine/events';
import {
  MAX_PACT_LEVEL,
  getPactProfile,
  scaleDemonCohesionForPact,
  scaleRewardForPact,
} from '../engine/pacts';
import {
  RELIC_TEMPLATES,
  createRelicInstance,
  getRelicTemplateById,
} from '../engine/relics';
import { DRAFT_TRIBUTE_REWARD } from '../engine/workshop';
import { getTutorialStep, isTutorialActionAllowed } from '../engine/tutorial';
import { useGame } from '../store/gameStore';
import { AnimatedNumber } from './AnimatedUI';
import { RelicCard } from './RelicCard';
import { ResourceAmount, ResourceIcon } from './ResourceIcon';
import { TutorialOverlay } from './TutorialOverlay';

const DEPTH_ATMOSPHERE: Record<
  number,
  { name: string; tint: string; mistColor: string }
> = {
  1: {
    name: 'Faille de Soufre & de Vif-Argent',
    tint: 'radial-gradient(ellipse at 50% 88%, rgba(217, 119, 6, 0.22) 0%, rgba(124, 77, 255, 0.1) 42%, rgba(10, 9, 11, 0.72) 78%)',
    mistColor: 'rgba(245, 158, 11, 0.18)',
  },
  2: {
    name: 'Abîme d’Ivoire & d’Éther',
    tint: 'radial-gradient(ellipse at 50% 55%, rgba(124, 77, 255, 0.24) 0%, rgba(56, 189, 248, 0.08) 44%, rgba(10, 9, 11, 0.76) 80%)',
    mistColor: 'rgba(163, 116, 255, 0.22)',
  },
  3: {
    name: 'Seuil de l’Éclipse Noire',
    tint: 'radial-gradient(ellipse at 50% 82%, rgba(184, 43, 59, 0.28) 0%, rgba(197, 145, 36, 0.12) 42%, rgba(10, 9, 11, 0.8) 80%)',
    mistColor: 'rgba(224, 79, 95, 0.2)',
  },
};

const CHOICE_ACCENT_STYLES: Record<
  InterCircleChoice['accent'],
  {
    glow: string;
    squadBorder: string;
    card: string;
    pulseRing: string;
  }
> = {
  gold: {
    glow: 'radial-gradient(circle at 50% 50%, rgba(242, 207, 108, 0.22), transparent 68%)',
    squadBorder: 'ring-1 ring-gold-400/55 shadow-[0_0_24px_rgba(242,207,108,0.16)]',
    card: 'border-gold-500/55 bg-gold-600/12 hover:border-gold-300 hover:bg-gold-500/18',
    pulseRing: 'rgba(242, 207, 108, 0.75)',
  },
  emerald: {
    glow: 'radial-gradient(circle at 50% 50%, rgba(52, 211, 153, 0.2), transparent 68%)',
    squadBorder:
      'ring-1 ring-emerald-400/55 shadow-[0_0_24px_rgba(52,211,153,0.16)]',
    card: 'border-emerald-600/45 bg-emerald-950/35 hover:border-emerald-400 hover:bg-emerald-900/40',
    pulseRing: 'rgba(52, 211, 153, 0.75)',
  },
  blood: {
    glow: 'radial-gradient(circle at 50% 50%, rgba(224, 79, 95, 0.24), transparent 68%)',
    squadBorder:
      'ring-1 ring-blood-400/55 shadow-[0_0_24px_rgba(224,79,95,0.18)]',
    card: 'border-blood-500/50 bg-blood-900/30 hover:border-blood-400 hover:bg-blood-900/48',
    pulseRing: 'rgba(224, 79, 95, 0.8)',
  },
  ether: {
    glow: 'radial-gradient(circle at 50% 50%, rgba(163, 116, 255, 0.24), transparent 68%)',
    squadBorder:
      'ring-1 ring-ether-400/55 shadow-[0_0_24px_rgba(163,116,255,0.18)]',
    card: 'border-ether-500/45 bg-ether-900/30 hover:border-ether-300 hover:bg-ether-900/48',
    pulseRing: 'rgba(163, 116, 255, 0.8)',
  },
};

export const ExtractionScreen: React.FC = () => {
  const {
    campaign,
    descendAction,
    extractAction,
    chooseInterCircleEventAction,
    chooseRelicDraftAction,
    finishTutorialAction,
  } = useGame();

  const [hoveredAccent, setHoveredAccent] = useState<
    InterCircleChoice['accent'] | null
  >(null);
  const [altarPulse, setAltarPulse] = useState<{
    key: number;
    accent: InterCircleChoice['accent'];
  } | null>(null);
  const [lastChosenTitle, setLastChosenTitle] = useState<string | null>(null);
  const [draftFlashKey, setDraftFlashKey] = useState<number>(0);

  useEffect(() => {
    if (!altarPulse) return;
    const timer = window.setTimeout(() => setAltarPulse(null), 900);
    return () => window.clearTimeout(timer);
  }, [altarPulse]);

  useEffect(() => {
    if (draftFlashKey === 0) return;
    const timer = window.setTimeout(() => setDraftFlashKey(0), 750);
    return () => window.clearTimeout(timer);
  }, [draftFlashKey]);

  const exp = campaign.activeExpedition;
  if (!exp) return null;

  const tutorialStep = getTutorialStep(campaign, { screen: 'extraction' });

  const pactLevel = exp.pactLevel ?? 0;
  const pact = getPactProfile(pactLevel);
  const seed = exp.seed ?? 0;
  const route = exp.circleDemons ?? getExpeditionDemons(seed);

  const isFinalVictory = exp.phase === 'victory';
  const isDefeat = exp.phase === 'defeat';
  const nextDemon =
    !isFinalVictory && !isDefeat
      ? getDemonByCircle(exp.currentCircle + 1, route[exp.currentCircle])
      : null;
  const interEvent =
    !isFinalVictory && !isDefeat
      ? getInterCircleEvent(exp.currentCircle, seed)
      : null;
  const eventResolved = (exp.resolvedEventCircles ?? []).includes(
    exp.currentCircle
  );

  const depthInfo = isFinalVictory
    ? {
        name: 'Apothéose des Quatre Cercles',
        tint: 'radial-gradient(ellipse at 50% 42%, rgba(242, 207, 108, 0.28) 0%, rgba(16, 185, 129, 0.1) 46%, rgba(10, 9, 11, 0.78) 84%)',
        mistColor: 'rgba(242, 207, 108, 0.22)',
      }
    : isDefeat
      ? {
          name: 'Cendres de la Projection Brisée',
          tint: 'radial-gradient(ellipse at 50% 60%, rgba(135, 28, 41, 0.3) 0%, rgba(39, 39, 42, 0.22) 48%, rgba(8, 7, 10, 0.88) 82%)',
          mistColor: 'rgba(113, 113, 122, 0.18)',
        }
      : DEPTH_ATMOSPHERE[exp.currentCircle] ?? DEPTH_ATMOSPHERE[1];

  const ownedTemplateIds = new Set([
    ...Object.values(campaign.collection).map((r) => r.templateId),
    ...exp.unsecuredLoot.newRelicIds,
  ]);

  const draftTemplates = (exp.pendingRelicDraft ?? [])
    .map((id) => getRelicTemplateById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const tributeEssence = scaleRewardForPact(
    DRAFT_TRIBUTE_REWARD.essence,
    pactLevel
  );
  const tributeGold = scaleRewardForPact(
    DRAFT_TRIBUTE_REWARD.goldPowder,
    pactLevel
  );

  const unlocksNextPact =
    isFinalVictory &&
    pactLevel < MAX_PACT_LEVEL &&
    pactLevel >= (campaign.highestUnlockedPact ?? 0);
  const newlyUnlockedPact = unlocksNextPact
    ? getPactProfile(pactLevel + 1)
    : null;

  const relics = exp.squadIds
    .map((id) => exp.expeditionRelics[id])
    .filter(Boolean);
  const aliveCount = relics.filter((r) => !r.broken).length;

  const handleDraftChoice = (choiceId: string) => {
    setDraftFlashKey(Date.now());
    chooseRelicDraftAction(choiceId);
  };

  const handleAltarChoice = (choice: InterCircleChoice) => {
    setHoveredAccent(null);
    setLastChosenTitle(choice.title);
    setAltarPulse({ key: Date.now(), accent: choice.accent });
    chooseInterCircleEventAction(choice.id);
  };

  const activeAltarGlow = hoveredAccent
    ? CHOICE_ACCENT_STYLES[hoveredAccent].glow
    : undefined;
  const squadHighlightCls = hoveredAccent
    ? CHOICE_ACCENT_STYLES[hoveredAccent].squadBorder
    : 'border-white/[0.08]';

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Multi-Strata Infernal Limbo Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={INFERNAL_LIMBO_BG}
          alt=""
          aria-hidden="true"
          className={`h-full w-full object-cover object-center transition-all duration-700 ${
            isDefeat ? 'opacity-35 grayscale' : 'opacity-65'
          }`}
        />
        {/* Depth atmospheric tint */}
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{ background: depthInfo.tint }}
        />
        {/* Drifting Horizontal Limbo Mist */}
        <div
          className="absolute inset-x-[-10%] top-[32%] h-[36vh] rounded-full blur-3xl animate-limbo-mist"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${depthInfo.mistColor} 35%, rgba(163, 116, 255, 0.14) 68%, transparent 100%)`,
          }}
        />
        {/* Rotating Tilted Planar Orbits SVG */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full opacity-45"
        >
          <g transform="translate(720, 450) scale(1, 0.34)">
            <g className="animate-planar-orbit-cw">
              <circle
                r={520}
                fill="none"
                stroke={isDefeat ? '#71717a' : '#f2cf6c'}
                strokeWidth={1.6}
                strokeDasharray="18 26 4 26"
                opacity={0.42}
              />
            </g>
          </g>
          <g transform="translate(720, 420) scale(1, 0.28) rotate(-6)">
            <g className="animate-planar-orbit-ccw">
              <circle
                r={400}
                fill="none"
                stroke={isFinalVictory ? '#6ee7b7' : '#a374ff'}
                strokeWidth={1.4}
                strokeDasharray="10 22"
                opacity={0.5}
              />
            </g>
          </g>
          <g transform="translate(720, 505) scale(1, 0.38) rotate(5)">
            <g className="animate-planar-orbit-cw">
              <circle
                r={630}
                fill="none"
                stroke={isDefeat ? '#9f1239' : '#fb923c'}
                strokeWidth={1.2}
                strokeDasharray="24 38"
                opacity={0.34}
              />
            </g>
          </g>
        </svg>
        {/* Top & bottom abyssal vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-950/75 via-transparent to-obsidian-950/88" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1140px] flex-col justify-center gap-4 px-4 py-6">
        <TutorialOverlay
          step={tutorialStep}
          onFinishTutorial={finishTutorialAction}
        />

        {/* Cosmological Header & 5-Strata Descent Ribbon */}
        <header className="rounded-2xl border border-gold-500/35 bg-obsidian-950/76 px-5 py-5 shadow-[0_18px_60px_rgba(0,0,0,0.8)] backdrop-blur-md">
          <div className="text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-gold-500/35 bg-obsidian-900/90 px-3.5 py-1 font-mono text-[10.5px] uppercase tracking-widest text-gold-300">
              {isDefeat ? (
                <>
                  <Skull className="w-3.5 h-3.5 text-blood-400" /> Projection Brisée
                </>
              ) : isFinalVictory ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Expédition Triomphale
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-ether-300" /> Entre-Plans Infernal · {depthInfo.name}
                </>
              )}
              {pactLevel > 0 && (
                <span className="rounded-full border border-blood-500/50 bg-blood-900/50 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                  Pacte {pact.roman} (+{pact.lootBonusPercent}%)
                </span>
              )}
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-wide text-parchment-50 sm:text-3xl">
              {isDefeat
                ? 'Votre Cohésion astrale s’est effondrée'
                : isFinalVictory
                  ? 'Les Quatre Cercles ont plié devant vos Sceaux'
                  : 'Suspendu entre les Strates Infernales'}
            </h1>
            <p className="mx-auto mt-1 max-w-2xl text-xs text-parchment-300 sm:text-sm">
              {isDefeat
                ? 'Le butin en suspens se dissout dans le vide, mais les fragments de vos reliques brisées remontent jusqu’à l’Athanor.'
                : isFinalVictory
                  ? 'Le passage vers la surface s’illumine : scellez toutes vos prises dans votre Sanctum.'
                  : `${formatCircleName(exp.currentCircle)} franchi. Au-dessus brille le Fil d’Or du Sanctum ; en dessous s’ouvre la Faille du ${formatCircleName(exp.currentCircle + 1)}.`}
            </p>

            {newlyUnlockedPact && (
              <div className="mx-auto mt-3 inline-flex items-center gap-2 rounded-xl border border-gold-400/60 bg-gold-500/15 px-4 py-1.5 text-xs text-gold-200 shadow-lg animate-card-cascade">
                <Award className="h-4 w-4 text-gold-300 shrink-0" />
                <span>
                  Nouveau Serment d’Abîme débloqué :{' '}
                  <strong>
                    Pacte {newlyUnlockedPact.roman} — {newlyUnlockedPact.name}
                  </strong>{' '}
                  (+{newlyUnlockedPact.lootBonusPercent}% butin) !
                </span>
              </div>
            )}
          </div>

          {/* 5-Strata Cosmological Map */}
          <div className="mt-5 flex items-center justify-between gap-1 overflow-x-auto pb-1">
            {/* Sanctum Origin Node */}
            <div className="flex shrink-0 flex-col items-center gap-1 px-1.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-gold-400/80 bg-gold-500/15 shadow-[0_0_16px_rgba(242,207,108,0.3)]">
                <Hammer className="h-4 w-4 text-gold-200" />
              </div>
              <span className="font-display text-[10px] font-bold uppercase tracking-wider text-gold-200">
                Sanctum
              </span>
              <span className="font-mono text-[8.5px] text-parchment-400">
                Port d’or
              </span>
            </div>

            {([1, 2, 3, 4] as const).map((circleNum) => {
              const demon = getDemonByCircle(circleNum, route[circleNum - 1]);
              const isCleared = exp.completedCircles.includes(circleNum);
              const isNext =
                !isFinalVictory &&
                !isDefeat &&
                circleNum === exp.currentCircle + 1;
              const isDefeatedHere = isDefeat && circleNum === exp.currentCircle;
              const showRiftBefore =
                !isFinalVictory &&
                !isDefeat &&
                circleNum === exp.currentCircle + 1;

              return (
                <React.Fragment key={circleNum}>
                  {/* Connecting line / Limbo Rift Beacon */}
                  {showRiftBefore ? (
                    <div className="flex min-w-[92px] flex-1 items-center gap-1 px-1">
                      <div className="h-[2px] flex-1 bg-gradient-to-r from-gold-400/85 to-ether-400/80" />
                      <div className="flex shrink-0 flex-col items-center gap-0.5 rounded-full border border-ether-300/85 bg-ether-900/75 px-2.5 py-1 animate-rift-beacon">
                        <span className="font-mono text-[8.5px] font-extrabold tracking-wider text-parchment-50 whitespace-nowrap">
                          ◈ ENTRE-PLANS
                        </span>
                      </div>
                      <div className="h-[2px] flex-1 bg-gradient-to-r from-ether-400/80 to-blood-400/85" />
                    </div>
                  ) : (
                    <div
                      className={`h-[2px] min-w-[18px] flex-1 rounded-full ${
                        isCleared
                          ? 'bg-gradient-to-r from-gold-500/70 to-emerald-400/70'
                          : 'bg-white/12'
                      }`}
                    />
                  )}

                  {/* Circle Node */}
                  <div
                    title={`${formatCircleName(circleNum)} · ${demon.name}`}
                    className={`flex shrink-0 flex-col items-center gap-1 px-1.5 transition ${
                      isCleared || isNext || isDefeatedHere
                        ? 'opacity-100'
                        : 'opacity-45'
                    }`}
                  >
                    <div
                      className={`relative h-10 w-10 overflow-hidden rounded-full border-2 ${
                        isCleared
                          ? 'border-emerald-400/80 shadow-[0_0_12px_rgba(52,211,153,0.3)]'
                          : isNext
                            ? 'border-blood-400 shadow-[0_0_16px_rgba(224,79,95,0.5)]'
                            : isDefeatedHere
                              ? 'border-blood-500/80 grayscale'
                              : 'border-white/20 grayscale'
                      }`}
                    >
                      <img
                        src={DEMON_ART[demon.id]}
                        alt={demon.name}
                        className="h-full w-full object-cover"
                      />
                      {isCleared && (
                        <div className="absolute inset-0 flex items-center justify-center bg-emerald-950/60">
                          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                        </div>
                      )}
                    </div>
                    <span
                      className={`font-display text-[10px] font-bold uppercase tracking-wider ${
                        isCleared
                          ? 'text-emerald-300'
                          : isNext
                            ? 'text-rose-200'
                            : 'text-parchment-400'
                      }`}
                    >
                      {formatCircleShort(circleNum)}
                    </span>
                    <span className="font-mono text-[8.5px] text-parchment-400 whitespace-nowrap">
                      {isCleared
                        ? 'Banni ✓'
                        : isNext
                          ? 'Prochain'
                          : isDefeatedHere
                            ? 'Défaite'
                            : 'Profondeur'}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </header>

        {/* Reliquaire de Faille (Suspended Unsecured Loot) */}
        <section className="relative rounded-2xl border border-white/[0.09] bg-obsidian-950/76 p-4 shadow-xl backdrop-blur-md">
          {draftFlashKey > 0 && (
            <div
              key={draftFlashKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl animate-athanor-nova"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(242, 207, 108, 0.3), transparent 70%)',
              }}
            />
          )}

          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-display font-bold uppercase tracking-wider text-gold-200">
              Reliquaire de Faille · Butin en Suspens
            </span>
            <span className="font-mono text-[10px] italic text-parchment-400">
              {isDefeat
                ? 'Seuls les Fragments traversent la rupture astrale'
                : isFinalVictory
                  ? 'Prêt à être scellé définitivement au Sanctum'
                  : 'Suspendu dans l’Entre-Plans — scellé uniquement au retour au Sanctum'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-ether-500/25 bg-obsidian-900/75 p-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-parchment-400">
                <ResourceIcon kind="essence" /> Essence
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-bold ${
                  isDefeat ? 'text-zinc-500 line-through' : 'text-ether-300'
                }`}
              >
                <AnimatedNumber
                  value={exp.unsecuredLoot.essence}
                  prefix="+"
                  countFromZeroOnMount={!isDefeat}
                  showDelta={!isDefeat}
                />
              </div>
            </div>

            <div className="rounded-xl border border-gold-500/25 bg-obsidian-900/75 p-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-parchment-400">
                <ResourceIcon kind="goldPowder" /> Poudre d’Or
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-bold ${
                  isDefeat ? 'text-zinc-500 line-through' : 'text-gold-300'
                }`}
              >
                <AnimatedNumber
                  value={exp.unsecuredLoot.goldPowder}
                  prefix="+"
                  countFromZeroOnMount={!isDefeat}
                  showDelta={!isDefeat}
                />
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/25 bg-obsidian-900/75 p-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-parchment-400">
                <ResourceIcon kind="fragments" /> Fragments
              </div>
              <div className="mt-0.5 font-mono text-xl font-bold text-amber-300">
                <AnimatedNumber
                  value={
                    isDefeat
                      ? Math.max(1, exp.unsecuredLoot.fragments)
                      : exp.unsecuredLoot.fragments
                  }
                  prefix="+"
                  countFromZeroOnMount
                  showDelta
                />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-obsidian-900/75 p-2.5 text-center">
              <div className="text-[11px] text-parchment-400">
                Reliques choisies
              </div>
              <div
                className={`mt-0.5 font-mono text-xl font-bold ${
                  isDefeat ? 'text-zinc-500 line-through' : 'text-emerald-300'
                }`}
              >
                {exp.unsecuredLoot.newRelicIds.length}
              </div>
              {!isDefeat && exp.unsecuredLoot.newRelicIds.length > 0 && (
                <div className="mt-0.5 truncate text-[10.5px] text-parchment-300">
                  {exp.unsecuredLoot.newRelicIds
                    .map(
                      (id) =>
                        RELIC_TEMPLATES.find((t) => t.templateId === id)?.name ??
                        id
                    )
                    .join(', ')}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 1-of-3 Relic Draft */}
        {!isDefeat && draftTemplates.length > 0 && (
          <section
            className={`rounded-2xl border border-emerald-500/45 bg-obsidian-950/80 p-4 shadow-xl backdrop-blur-md ${
              tutorialStep?.highlightTarget === 'draft:any'
                ? 'tutorial-highlight border-gold-300'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-300">
                  <Gift className="h-3.5 w-3.5" /> Trophée du Gardien Banni · Choix 1 parmi {draftTemplates.length}
                </span>
                <h2 className="font-display text-base font-bold text-parchment-50">
                  Choisissez une Relique à extraire de la Faille
                </h2>
              </div>

              <button
                type="button"
                disabled={
                  !isTutorialActionAllowed(tutorialStep, { kind: 'draft-pick' })
                }
                onClick={() => handleDraftChoice('tribute')}
                className="inline-flex items-center gap-2 rounded-lg border border-gold-500/45 bg-obsidian-900/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-gold-200 transition hover:border-gold-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Renoncer à ces reliques pour recycler leurs sceaux en ressources"
              >
                <Coins className="h-3.5 w-3.5 text-gold-300" />
                <span>Tribut Alchimique :</span>
                <ResourceAmount
                  kind="essence"
                  amount={tributeEssence}
                  prefix="+"
                  className="text-ether-300"
                />
                <ResourceAmount
                  kind="goldPowder"
                  amount={tributeGold}
                  prefix="+"
                  className="text-gold-300"
                />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              {draftTemplates.map((tpl, idx) => {
                const isNew = !ownedTemplateIds.has(tpl.templateId);
                const previewInstance = createRelicInstance(
                  tpl,
                  `draft-preview-${tpl.templateId}`
                );
                return (
                  <div
                    key={tpl.templateId}
                    style={{ '--stagger-idx': idx } as React.CSSProperties}
                    className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-obsidian-900/80 p-2.5 animate-card-cascade"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                          isNew
                            ? 'border-emerald-500/50 bg-emerald-950/80 text-emerald-300'
                            : 'border-amber-500/40 bg-amber-950/60 text-amber-300'
                        }`}
                      >
                        {isNew ? 'INÉDITE' : 'DOUBLON VÉTÉRAN'}
                      </span>
                    </div>

                    <RelicCard
                      relic={previewInstance}
                      staggerIndex={idx}
                      onClick={() => {
                        if (
                          !isTutorialActionAllowed(tutorialStep, {
                            kind: 'draft-pick',
                          })
                        ) {
                          return;
                        }
                        handleDraftChoice(tpl.templateId);
                      }}
                    />

                    <button
                      type="button"
                      disabled={
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'draft-pick',
                        })
                      }
                      onClick={() => handleDraftChoice(tpl.templateId)}
                      className="btn-sheen mt-auto w-full rounded-lg border border-emerald-500/50 bg-emerald-900/45 py-1.5 font-display text-xs font-bold tracking-wider text-emerald-200 transition hover:bg-emerald-800/65 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Sceller {tpl.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Reactive Inter-Plane Altar (Sanctuary Event) */}
        {interEvent && (
          <section
            className={`relative overflow-hidden rounded-2xl border border-gold-500/40 bg-obsidian-950/80 p-4 shadow-xl backdrop-blur-md transition-colors duration-300 ${
              tutorialStep?.highlightTarget === 'sanctuary:any'
                ? 'tutorial-highlight border-gold-300'
                : ''
            }`}
          >
            {/* Dynamic Hover Resonance Halo */}
            {activeAltarGlow && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                style={{ background: activeAltarGlow }}
              />
            )}

            {/* Pact Shockwave Ring */}
            {altarPulse && (
              <div
                key={altarPulse.key}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl animate-card-state-flash"
                style={{
                  boxShadow: `inset 0 0 38px ${CHOICE_ACCENT_STYLES[altarPulse.accent].pulseRing}`,
                  background: CHOICE_ACCENT_STYLES[altarPulse.accent].glow,
                }}
              />
            )}

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-gold-300">
                  <Compass className="h-3 w-3" /> {interEvent.subtitle}
                </span>
                <h2 className="font-display text-base font-bold text-parchment-50">
                  {interEvent.title}
                </h2>
              </div>
              {eventResolved && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/45 bg-emerald-950/80 px-3 py-1 font-mono text-[10px] font-bold text-emerald-300 animate-card-cascade">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {lastChosenTitle
                    ? `Serment Gravé : ${lastChosenTitle}`
                    : 'Pacte accompli'}
                </span>
              )}
            </div>

            <p className="relative z-10 mt-1 text-xs italic text-parchment-300">
              {interEvent.lore}
            </p>

            {!eventResolved && (
              <div className="relative z-10 mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {interEvent.choices.map((choice) => {
                  const accent = CHOICE_ACCENT_STYLES[choice.accent];
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'sanctuary-pick',
                        })
                      }
                      onMouseEnter={() => setHoveredAccent(choice.accent)}
                      onMouseLeave={() => setHoveredAccent(null)}
                      onClick={() => handleAltarChoice(choice)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${accent.card}`}
                    >
                      <span className="font-display text-xs font-bold text-parchment-50">
                        {choice.title}
                      </span>
                      <p className="mt-1 text-[11px] leading-snug text-parchment-200">
                        {choice.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Squad State — Glows when hovering an Altar Pact */}
        <section
          className={`rounded-2xl border bg-obsidian-950/72 p-3.5 backdrop-blur-md transition-all duration-200 ${squadHighlightCls}`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-display font-bold uppercase tracking-wider text-parchment-200">
              État de l’Escouade ({aliveCount}/{relics.length} intactes · Cohésion{' '}
              <strong className="font-mono text-gold-200">
                {exp.playerCohesion}/{exp.playerMaxCohesion}
              </strong>
              )
            </span>
            {hoveredAccent && (
              <span className="font-mono text-[10px] text-parchment-300">
                ✦ Impacte l’escouade ci-dessous
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
            {relics.map((relic, idx) => (
              <RelicCard
                key={relic.instanceId}
                relic={relic}
                compact
                staggerIndex={idx}
              />
            ))}
          </div>
        </section>

        {/* La Bifurcation des Plans — Dual Planar Portals (Ascension vs Abyssal Breach) */}
        {nextDemon ? (
          <section className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            {/* Left Portal: Fil d'Or — Ascend to Sanctum */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gold-500/50 bg-gradient-to-b from-obsidian-900/90 via-obsidian-950/92 to-gold-600/10 p-5 shadow-2xl backdrop-blur-md md:col-span-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 h-44 w-64 -translate-x-1/2 rounded-full bg-gold-400/15 blur-3xl transition-opacity duration-300 group-hover:opacity-100 opacity-60"
              />

              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-gold-300">
                  <ArrowUpCircle className="h-3.5 w-3.5" /> Le Fil d’Or · Remonter
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-gold-100">
                  Ascension vers le Sanctum
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-parchment-300">
                  Mettez fin à l’expédition ici pour sceller définitivement toutes les ressources et reliques accumulées dans votre Athanor, hors d’atteinte des Enfers.
                </p>
              </div>

              <button
                type="button"
                disabled={
                  !isTutorialActionAllowed(tutorialStep, {
                    kind: 'extraction-command',
                    command: 'extract',
                  })
                }
                onClick={extractAction}
                className={`btn-sheen relative z-10 mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-gold-300/70 bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-5 py-3 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  tutorialStep?.highlightTarget === 'cta:extract'
                    ? 'tutorial-highlight'
                    : ''
                }`}
              >
                <LogOut className="h-4 w-4" />
                S’extraire &amp; Sécuriser le Butin
              </button>
            </div>

            {/* Right Portal: Brèche Abyssale — Descend Deeper */}
            <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-blood-500/60 bg-gradient-to-b from-obsidian-900/90 via-obsidian-950/92 to-blood-900/35 p-5 shadow-2xl backdrop-blur-md md:col-span-7">
              {/* Spinning Vortex Halo behind portal */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-[84%] h-56 w-56 rounded-full border border-dashed border-blood-400/35 animate-portal-vortex"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 right-8 h-40 w-56 rounded-full bg-blood-500/20 blur-3xl transition-opacity duration-300 group-hover:opacity-100 opacity-60"
              />

              <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative shrink-0 self-start">
                  <img
                    src={DEMON_ART[nextDemon.id]}
                    alt={nextDemon.name}
                    className="h-16 w-16 rounded-xl border border-blood-400/70 object-cover shadow-lg"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-rose-300">
                      <Flame className="h-3 w-3 text-orange-400" /> La Brèche Abyssale · {formatCircleName(nextDemon.circle)}
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-lg border border-blood-500/40 bg-obsidian-950/80 px-2.5 py-0.5 font-mono text-[11px] text-parchment-200">
                      <span>
                        Cohésion{' '}
                        {scaleDemonCohesionForPact(
                          nextDemon.maxCohesion,
                          pactLevel
                        )}
                      </span>
                      <span>·</span>
                      <ResourceAmount
                        kind="essence"
                        amount={scaleRewardForPact(
                          nextDemon.rewardEssence,
                          pactLevel
                        )}
                        prefix="+"
                        className="text-ether-300"
                      />
                      <span>·</span>
                      <ResourceAmount
                        kind="goldPowder"
                        amount={scaleRewardForPact(
                          nextDemon.rewardGold,
                          pactLevel
                        )}
                        prefix="+"
                        className="text-gold-300"
                      />
                    </span>
                  </div>

                  <h3 className="mt-0.5 font-display text-lg font-bold text-parchment-50">
                    {nextDemon.name}{' '}
                    <span className="text-sm font-normal italic text-parchment-300">
                      — {nextDemon.title}
                    </span>
                  </h3>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-parchment-300">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ether-300" />
                    <span>
                      <strong className="text-ether-200">
                        {nextDemon.transgressionName} :
                      </strong>{' '}
                      {nextDemon.transgressionSummary}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  aliveCount < 2 ||
                  !isTutorialActionAllowed(tutorialStep, {
                    kind: 'extraction-command',
                    command: 'descend',
                  })
                }
                onClick={descendAction}
                className="btn-sheen relative z-10 mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-blood-400/75 bg-gradient-to-r from-blood-600 via-blood-500 to-rose-700 px-5 py-3 font-display text-sm font-bold tracking-wider text-parchment-50 shadow-lg transition hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowDownCircle className="h-4 w-4 text-gold-200" />
                Franchir la Faille · Descendre au {formatCircleName(nextDemon.circle)} (+{pact.interCircleHeal} Cohésion)
              </button>
            </div>
          </section>
        ) : (
          /* Final Victory / Defeat Single Return Portal */
          <section className="flex justify-center">
            <button
              type="button"
              disabled={
                !isTutorialActionAllowed(tutorialStep, {
                  kind: 'extraction-command',
                  command: 'extract',
                })
              }
              onClick={extractAction}
              className={`btn-sheen flex items-center justify-center gap-2 rounded-xl border border-gold-300/75 bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-8 py-3.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-[0_14px_40px_rgba(0,0,0,0.75)] transition hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                tutorialStep?.highlightTarget === 'cta:extract'
                  ? 'tutorial-highlight'
                  : ''
              }`}
            >
              <LogOut className="h-4 w-4" />
              {isDefeat
                ? 'Remonter au Sanctum avec les Fragments'
                : 'Sceller le Butin & Remonter au Sanctum'}
            </button>
          </section>
        )}
      </div>
    </div>
  );
};
