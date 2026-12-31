import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookMarked,
  Check,
  Compass,
  Flame,
  Lock,
  ShieldAlert,
  Skull,
  Trophy,
} from 'lucide-react';
import { DEMON_ART } from '../assets/artwork';
import {
  ALL_DEMONS_ORDERED,
  formatCircleName,
  getExpeditionDemons,
} from '../engine/demons';
import {
  getPactProfile,
  scaleDemonCohesionForPact,
  scaleRewardForPact,
} from '../engine/pacts';
import { RELIC_TEMPLATES } from '../engine/relics';
import {
  ACHIEVEMENTS,
  ALL_SEALS_ORDERED,
  DEMONOLOGIST_SEALS,
} from '../engine/seals';
import { MAX_SQUAD_SIZE } from '../engine/workshop';
import { getTutorialStep, isTutorialActionAllowed } from '../engine/tutorial';
import { useGame } from '../store/gameStore';
import { RelicCard } from './RelicCard';
import { ResourceAmount } from './ResourceIcon';
import { TutorialOverlay } from './TutorialOverlay';

type BinderTab = 'squad' | 'bestiary' | 'seals';

export const BinderScreen: React.FC = () => {
  const {
    campaign,
    setScreen,
    toggleSquadAction,
    setSealAction,
    startNewExpedition,
    finishTutorialAction,
  } = useGame();
  const [tab, setTab] = useState<BinderTab>('squad');

  const tutorialStep = getTutorialStep(campaign, { screen: 'binder' });

  const allRelics = Object.values(campaign.collection);
  const discoveredModelsCount = new Set(allRelics.map((r) => r.templateId))
    .size;
  const defeatedDemons = new Set(campaign.defeatedDemons ?? []);
  const unlockedSeals = new Set(campaign.unlockedSeals ?? []);
  const unlockedAchievements = new Set(campaign.unlockedAchievements ?? []);
  const activePact = getPactProfile(campaign.selectedPactLevel ?? 0);
  const nextRoute = new Set(
    getExpeditionDemons(campaign.nextExpeditionSeed ?? 0)
  );

  const readySquadCount = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  ).length;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1380px] flex-col gap-4 px-4 py-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/30 bg-obsidian-900/90 px-5 py-3.5 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('workshop')}
            className="flex items-center gap-1.5 rounded-lg border border-obsidian-700 bg-obsidian-850 px-3 py-2 text-xs font-semibold text-parchment-200 hover:border-gold-400/50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Sanctum
          </button>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
              Archives &amp; Registre Occulte · {discoveredModelsCount}/
              {RELIC_TEMPLATES.length} Modèles découverts
            </span>
            <h1 className="font-display text-xl font-bold text-parchment-50">
              Archives, Bestiaire &amp; Sceaux du Démonologiste
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 3-Tab Segmented View Switcher */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.07] bg-obsidian-950 p-1">
            <button
              type="button"
              onClick={() => setTab('squad')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-display text-xs font-bold transition cursor-pointer ${
                tab === 'squad'
                  ? 'bg-obsidian-800 text-gold-200 shadow'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Escouade ({readySquadCount}/{MAX_SQUAD_SIZE})
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-display text-xs font-bold transition cursor-pointer ${
                tab === 'bestiary'
                  ? 'bg-obsidian-800 text-rose-200 shadow'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              <Skull className="h-3.5 w-3.5 text-blood-400" />
              Bestiaire ({defeatedDemons.size}/{ALL_DEMONS_ORDERED.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('seals')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-display text-xs font-bold transition cursor-pointer ${
                tab === 'seals'
                  ? 'bg-obsidian-800 text-ether-200 shadow'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 text-gold-300" />
              Sceaux &amp; Hauts Faits ({unlockedAchievements.size}/
              {ACHIEVEMENTS.length})
            </button>
          </div>

          <button
            type="button"
            disabled={
              readySquadCount < 4 ||
              !isTutorialActionAllowed(tutorialStep, {
                kind: 'binder-command',
                command: 'expedition',
              })
            }
            onClick={startNewExpedition}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-400 px-4 py-2 font-display text-xs font-bold tracking-wider text-obsidian-950 shadow hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Compass className="h-4 w-4" />
            Descendre aux Enfers
            {activePact.level > 0 ? ` (Pacte ${activePact.roman})` : ''}
          </button>
        </div>
      </header>

      <TutorialOverlay
        step={tutorialStep}
        onFinishTutorial={finishTutorialAction}
      />

      {tab === 'squad' ? (
        <div key="tab-squad" className="flex flex-col gap-4 animate-tab-panel">
          {readySquadCount < 4 && (
            <div className="flex items-center gap-2 rounded-xl border border-blood-500/50 bg-blood-900/30 px-4 py-2.5 text-xs text-parchment-200">
              <ShieldAlert className="h-4 w-4 text-blood-400" />
              Sélectionnez au moins 4 reliques non brisées pour lancer une
              expédition (ou recomposez vos fragments sur l’Athanor du Sanctum).
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {allRelics.map((relic, idx) => {
              const inSquad = campaign.squadIds.includes(relic.instanceId);
              return (
                <div
                  key={relic.instanceId}
                  style={
                    {
                      '--stagger-idx': Math.min(idx, 10),
                    } as React.CSSProperties
                  }
                  className={`flex flex-col gap-2 rounded-xl border p-2.5 transition animate-card-cascade ${
                    inSquad
                      ? 'border-emerald-500/40 bg-emerald-950/15'
                      : 'border-white/[0.06] bg-obsidian-900/45'
                  }`}
                >
                  <RelicCard
                    relic={relic}
                    selected={inSquad}
                    staggerIndex={idx}
                    tutorialHighlight={
                      tutorialStep?.highlightTarget === 'binder:squad' &&
                      !inSquad &&
                      !relic.broken
                    }
                    onClick={() => {
                      if (
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'binder-toggle-squad',
                          relicId: relic.instanceId,
                          relic,
                        })
                      ) {
                        return;
                      }
                      toggleSquadAction(relic.instanceId);
                    }}
                  />

                  <div className="flex items-center justify-between px-1 text-xs">
                    <span className="font-mono text-[11px] text-parchment-400">
                      {relic.duelsSurvived} duel(s) · ✦ {relic.scars.length}
                    </span>
                    <button
                      type="button"
                      disabled={
                        relic.broken ||
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'binder-toggle-squad',
                          relicId: relic.instanceId,
                          relic,
                        })
                      }
                      onClick={() => toggleSquadAction(relic.instanceId)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        inSquad
                          ? 'border-emerald-500/60 bg-emerald-950/70 text-emerald-300'
                          : 'border-white/[0.08] bg-obsidian-850 text-parchment-300 hover:border-gold-400/50'
                      }`}
                    >
                      {inSquad ? (
                        <>
                          <Check className="w-3 h-3" /> Dans l’escouade
                        </>
                      ) : (
                        'Ajouter'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'bestiary' ? (
        /* Bestiary of the 8 Hell Guardians */
        <div
          key="tab-bestiary"
          className="grid grid-cols-1 gap-3.5 md:grid-cols-2 animate-tab-panel"
        >
          {ALL_DEMONS_ORDERED.map((demon, idx) => {
            const isDefeated = defeatedDemons.has(demon.id);
            const inNextPresage = nextRoute.has(demon.id);
            return (
              <div
                key={demon.id}
                style={
                  {
                    '--stagger-idx': Math.min(idx, 10),
                  } as React.CSSProperties
                }
                className={`flex gap-3.5 rounded-xl border p-4 transition animate-card-cascade ${
                  inNextPresage
                    ? 'border-blood-500/55 bg-obsidian-900/90 shadow-lg'
                    : 'border-white/[0.07] bg-obsidian-900/60'
                }`}
              >
                <img
                  src={DEMON_ART[demon.id]}
                  alt={demon.name}
                  className="h-24 w-24 shrink-0 rounded-xl border border-blood-500/45 object-cover shadow-md"
                />

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-blood-400">
                        <Flame className="h-3 w-3" /> {formatCircleName(demon.circle)}
                        {inNextPresage && (
                          <span className="ml-1 rounded border border-ether-400/50 bg-ether-900/60 px-1.5 py-0.5 text-[9px] font-bold text-ether-200">
                            PRÉSAGE ACTIF
                          </span>
                        )}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                          isDefeated
                            ? 'border-emerald-500/50 bg-emerald-950/80 text-emerald-300'
                            : 'border-white/10 bg-obsidian-950 text-parchment-400'
                        }`}
                      >
                        {isDefeated ? (
                          <>
                            <Award className="h-3 w-3 text-gold-300" /> Vaincu
                          </>
                        ) : (
                          'Invaincu'
                        )}
                      </span>
                    </div>

                    <h2 className="mt-0.5 font-display text-base font-bold text-parchment-50">
                      {demon.name}
                    </h2>
                    <p className="text-xs italic text-parchment-400">
                      {demon.title}
                    </p>
                  </div>

                  <p className="mt-2 text-xs leading-snug text-parchment-200">
                    <strong className="text-ether-300">
                      {demon.transgressionName} :
                    </strong>{' '}
                    {demon.transgressionSummary}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-parchment-300">
                    <span className="rounded bg-obsidian-950 px-2 py-0.5 border border-white/[0.06]">
                      Cohésion{' '}
                      <strong className="text-rose-200">
                        {scaleDemonCohesionForPact(
                          demon.maxCohesion,
                          activePact.level
                        )}
                      </strong>
                    </span>
                    <ResourceAmount
                      kind="essence"
                      amount={scaleRewardForPact(
                        demon.rewardEssence,
                        activePact.level
                      )}
                      prefix="+"
                      className="rounded bg-obsidian-950 px-2 py-0.5 border border-white/[0.06] text-ether-300"
                    />
                    <ResourceAmount
                      kind="goldPowder"
                      amount={scaleRewardForPact(
                        demon.rewardGold,
                        activePact.level
                      )}
                      prefix="+"
                      className="rounded bg-obsidian-950 px-2 py-0.5 border border-white/[0.06] text-gold-300"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Major Demonologist Seals + 10 Occult Achievements */
        <div key="tab-seals" className="flex flex-col gap-5 animate-tab-panel">
          {/* Seals Section */}
          <section className="rounded-xl border border-gold-500/30 bg-obsidian-900/75 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
                  Doctrine Passive d’Expédition ({unlockedSeals.size}/
                  {ALL_SEALS_ORDERED.length} débloqués)
                </span>
                <h2 className="font-display text-base font-bold text-parchment-50">
                  Les Sceaux Majeurs du Démonologiste
                </h2>
              </div>
              <span className="text-xs text-parchment-400">
                Choisissez 1 Sceau Majeur actif avant de descendre aux Enfers
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {ALL_SEALS_ORDERED.map((seal, idx) => {
                const isUnlocked = unlockedSeals.has(seal.id);
                const isEquipped = campaign.selectedSealId === seal.id;
                return (
                  <div
                    key={seal.id}
                    style={
                      {
                        '--stagger-idx': Math.min(idx, 10),
                      } as React.CSSProperties
                    }
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition animate-card-cascade ${
                      isEquipped
                        ? 'border-gold-400 bg-obsidian-850 shadow-[0_0_18px_rgba(242,207,108,0.18)]'
                        : isUnlocked
                          ? 'border-white/[0.09] bg-obsidian-950/75 hover:border-gold-500/45'
                          : 'border-white/[0.04] bg-obsidian-950/45 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                            isUnlocked
                              ? seal.accentClass
                              : 'border-white/10 bg-obsidian-900 text-parchment-500'
                          }`}
                        >
                          {isUnlocked ? (
                            <Award className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          {seal.epithet}
                        </span>

                        {isEquipped && (
                          <span className="rounded-full border border-emerald-500/50 bg-emerald-950/80 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-300">
                            ÉQUIPÉ
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 font-display text-sm font-bold text-parchment-50">
                        {seal.name}
                      </h3>
                      <p className="mt-1 text-xs leading-snug text-parchment-200">
                        {seal.summary}
                      </p>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        disabled={isEquipped}
                        onClick={() => setSealAction(seal.id)}
                        className={`w-full rounded-lg border py-1.5 font-display text-xs font-bold tracking-wider transition ${
                          isEquipped
                            ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 cursor-default'
                            : 'border-gold-500/45 bg-obsidian-900 text-gold-200 hover:bg-gold-500/20 cursor-pointer'
                        }`}
                      >
                        {isEquipped ? 'Sceau Actif' : 'Équiper ce Sceau'}
                      </button>
                    ) : (
                      <div className="rounded-lg border border-dashed border-white/10 bg-obsidian-900/60 px-2.5 py-1.5 font-mono text-[10px] text-parchment-400">
                        {seal.unlockRequirement}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Achievements Section */}
          <section className="rounded-xl border border-white/[0.08] bg-obsidian-900/65 p-4">
            <div className="mb-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ether-300">
                Mémoire du Sanctum ({unlockedAchievements.size}/
                {ACHIEVEMENTS.length} accomplis)
              </span>
              <h2 className="font-display text-base font-bold text-parchment-50">
                Hauts Faits Occultes
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {ACHIEVEMENTS.map((ach) => {
                const done = unlockedAchievements.has(ach.id);
                const rewardSeal = ach.rewardSealId
                  ? DEMONOLOGIST_SEALS[ach.rewardSealId]
                  : null;
                return (
                  <div
                    key={ach.id}
                    className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                      done
                        ? 'border-gold-500/45 bg-obsidian-950/90'
                        : 'border-white/[0.06] bg-obsidian-950/45 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <Trophy
                          className={`h-4 w-4 shrink-0 ${
                            done ? 'text-gold-300' : 'text-parchment-500'
                          }`}
                        />
                        <span
                          className={`font-mono text-[9px] font-bold uppercase ${
                            done ? 'text-emerald-300' : 'text-parchment-500'
                          }`}
                        >
                          {done ? 'Accompli' : 'Verrouillé'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-xs font-bold text-parchment-50">
                        {ach.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-snug text-parchment-300">
                        {ach.description}
                      </p>
                    </div>

                    {rewardSeal && (
                      <div className="mt-2 border-t border-white/[0.07] pt-1.5 font-mono text-[9.5px] text-gold-300">
                        Débloque : {rewardSeal.name}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
