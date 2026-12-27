import React from 'react';
import {
  ArrowDownCircle,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Flame,
  Gift,
  LogOut,
  Skull,
  Sparkles,
} from 'lucide-react';
import { DEMON_ART } from '../assets/artwork';
import { getDemonByCircle, getExpeditionDemons } from '../engine/demons';
import { getInterCircleEvent } from '../engine/events';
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
import { RelicCard } from './RelicCard';
import { ResourceAmount, ResourceIcon } from './ResourceIcon';
import { TutorialOverlay } from './TutorialOverlay';

export const ExtractionScreen: React.FC = () => {
  const {
    campaign,
    descendAction,
    extractAction,
    chooseInterCircleEventAction,
    chooseRelicDraftAction,
    finishTutorialAction,
  } = useGame();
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

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-4 px-4 py-6">
      <TutorialOverlay
        step={tutorialStep}
        onFinishTutorial={finishTutorialAction}
      />
      <div className="rounded-2xl border border-gold-500/35 bg-obsidian-900/95 p-6 shadow-2xl md:p-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-gold-500/30 bg-obsidian-950 px-3.5 py-1 font-mono text-xs uppercase tracking-widest text-gold-300">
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
                <Sparkles className="w-3.5 h-3.5 text-gold-300" /> Cercle {exp.currentCircle} Vaincu · Dilemme d’Extraction
              </>
            )}
            {pactLevel > 0 && (
              <span className="rounded-full border border-blood-500/50 bg-blood-900/50 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                Pacte {pact.roman} (+{pact.lootBonusPercent}%)
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-parchment-50">
            {isDefeat
              ? 'Votre Cohésion astrale s’est effondrée'
              : isFinalVictory
                ? 'Les Quatre Cercles ont plié devant vos Sceaux'
                : 'Extraire le Butin ou Plonger plus Bas ?'}
          </h1>

          <p className="mx-auto mt-2 max-w-2xl text-sm text-parchment-300">
            {isDefeat
              ? 'Le butin non sécurisé de cette descente est perdu, mais les fragments de vos reliques brisées reviennent à votre établi.'
              : isFinalVictory
                ? 'Toutes les récompenses des Enfers sont prêtes à être scellées dans votre Atelier d’Orfèvrerie.'
                : 'Vos reliques portent déjà les fissures du combat — plus puissantes que jamais, mais proches de la rupture.'}
          </p>

          {newlyUnlockedPact && (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-xl border border-gold-400/60 bg-gold-500/15 px-4 py-2 text-xs text-gold-200 shadow-lg">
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

        {/* Loot Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="essence" /> Essence
            </div>
            <div
              className={`mt-1 font-mono text-xl font-bold ${
                isDefeat ? 'text-zinc-500 line-through' : 'text-ether-300'
              }`}
            >
              +{exp.unsecuredLoot.essence}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="goldPowder" /> Poudre d’Or
            </div>
            <div
              className={`mt-1 font-mono text-xl font-bold ${
                isDefeat ? 'text-zinc-500 line-through' : 'text-gold-300'
              }`}
            >
              +{exp.unsecuredLoot.goldPowder}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="fragments" /> Fragments
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-amber-300">
              +
              {isDefeat
                ? Math.max(1, exp.unsecuredLoot.fragments)
                : exp.unsecuredLoot.fragments}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="text-xs text-parchment-400">Reliques choisies</div>
            <div
              className={`mt-1 font-mono text-xl font-bold ${
                isDefeat ? 'text-zinc-500 line-through' : 'text-emerald-300'
              }`}
            >
              {exp.unsecuredLoot.newRelicIds.length}
            </div>
            {!isDefeat && exp.unsecuredLoot.newRelicIds.length > 0 && (
              <div className="mt-0.5 text-[11px] text-parchment-300 truncate">
                {exp.unsecuredLoot.newRelicIds
                  .map(
                    (id) =>
                      RELIC_TEMPLATES.find((t) => t.templateId === id)?.name ?? id
                  )
                  .join(', ')}
              </div>
            )}
          </div>
        </div>

        {/* 1-of-3 Relic Draft */}
        {!isDefeat && draftTemplates.length > 0 && (
          <div
            className={`mt-6 rounded-xl border border-emerald-500/45 bg-emerald-950/20 p-4 ${
              tutorialStep?.highlightTarget === 'draft:any'
                ? 'tutorial-highlight border-gold-300'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-300">
                  <Gift className="h-3.5 w-3.5" /> Reliquaire Conquis · Choix 1 parmi {draftTemplates.length}
                </span>
                <h3 className="font-display text-base font-bold text-parchment-50">
                  Choisissez une Relique à ajouter au Butin
                </h3>
              </div>

              <button
                type="button"
                disabled={
                  !isTutorialActionAllowed(tutorialStep, { kind: 'draft-pick' })
                }
                onClick={() => chooseRelicDraftAction('tribute')}
                className="inline-flex items-center gap-2 rounded-lg border border-gold-500/45 bg-obsidian-950/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-gold-200 transition hover:border-gold-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Renoncer à ces reliques pour recycler leurs sceaux en ressources"
              >
                <Coins className="h-3.5 w-3.5 text-gold-300" />
                <span>Tribut d’Orfèvre :</span>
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
              {draftTemplates.map((tpl) => {
                const isNew = !ownedTemplateIds.has(tpl.templateId);
                const previewInstance = createRelicInstance(
                  tpl,
                  `draft-preview-${tpl.templateId}`
                );
                return (
                  <div
                    key={tpl.templateId}
                    className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-obsidian-950/80 p-2.5"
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
                      <span className="font-mono text-[10px] text-parchment-400">
                        Max {tpl.maxIntegrity}
                      </span>
                    </div>

                    <RelicCard
                      relic={previewInstance}
                      onClick={() => {
                        if (
                          !isTutorialActionAllowed(tutorialStep, {
                            kind: 'draft-pick',
                          })
                        ) {
                          return;
                        }
                        chooseRelicDraftAction(tpl.templateId);
                      }}
                    />

                    <button
                      type="button"
                      disabled={
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'draft-pick',
                        })
                      }
                      onClick={() => chooseRelicDraftAction(tpl.templateId)}
                      className="mt-auto w-full rounded-lg border border-emerald-500/50 bg-emerald-900/40 py-1.5 font-display text-xs font-bold tracking-wider text-emerald-200 transition hover:bg-emerald-800/60 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Sceller {tpl.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Squad State */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-display font-bold uppercase tracking-wider text-parchment-200">
              État de l’Escouade ({aliveCount}/{relics.length} intactes · Cohésion{' '}
              {exp.playerCohesion}/{exp.playerMaxCohesion})
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
            {relics.map((relic) => (
              <RelicCard key={relic.instanceId} relic={relic} compact />
            ))}
          </div>
        </div>

        {/* Inter-Circle Alchemical Event */}
        {interEvent && (
          <div
            className={`mt-6 rounded-xl border border-gold-500/35 bg-obsidian-950/75 p-4 ${
              tutorialStep?.highlightTarget === 'sanctuary:any'
                ? 'tutorial-highlight border-gold-300'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-gold-300">
                  <Compass className="h-3 w-3" /> {interEvent.subtitle}
                </span>
                <h3 className="font-display text-base font-bold text-parchment-50">
                  {interEvent.title}
                </h3>
              </div>
              {eventResolved && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/75 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Pacte accompli
                </span>
              )}
            </div>
            <p className="mt-1 text-xs italic text-parchment-300">
              {interEvent.lore}
            </p>

            {!eventResolved && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {interEvent.choices.map((choice) => {
                  const accentCls =
                    choice.accent === 'gold'
                      ? 'border-gold-500/50 bg-gold-600/10 hover:border-gold-300'
                      : choice.accent === 'emerald'
                        ? 'border-emerald-600/45 bg-emerald-950/30 hover:border-emerald-400'
                        : choice.accent === 'blood'
                          ? 'border-blood-500/50 bg-blood-900/25 hover:border-blood-400'
                          : 'border-ether-500/45 bg-ether-900/25 hover:border-ether-300';
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={
                        !isTutorialActionAllowed(tutorialStep, {
                          kind: 'sanctuary-pick',
                        })
                      }
                      onClick={() => chooseInterCircleEventAction(choice.id)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${accentCls}`}
                    >
                      <span className="font-display text-xs font-bold text-parchment-50">
                        {choice.title}
                      </span>
                      <p className="mt-1 text-[11px] leading-snug text-parchment-300">
                        {choice.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Next Circle Preview */}
        {nextDemon && (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-blood-500/40 bg-blood-900/20 p-4 sm:flex-row sm:items-center">
            <img
              src={DEMON_ART[nextDemon.id]}
              alt={nextDemon.name}
              className="h-16 w-16 shrink-0 rounded-xl border border-blood-500/50 object-cover shadow-md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-blood-400">
                    <Flame className="h-3 w-3" /> Cercle {nextDemon.circle} / {exp.maxCircles}
                  </span>
                  <h3 className="font-display text-lg font-bold text-parchment-100">
                    {nextDemon.name} —{' '}
                    <span className="italic font-normal text-parchment-300">
                      {nextDemon.title}
                    </span>
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-lg border border-blood-500/40 bg-obsidian-950/70 px-3 py-1 font-mono text-xs text-parchment-200">
                  <span>
                    Cohésion{' '}
                    {scaleDemonCohesionForPact(nextDemon.maxCohesion, pactLevel)}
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
                    amount={scaleRewardForPact(nextDemon.rewardGold, pactLevel)}
                    prefix="+"
                    className="text-gold-300"
                  />
                </span>
              </div>
              <p className="mt-1.5 text-xs text-parchment-300">
                <strong className="text-ether-300">
                  {nextDemon.transgressionName} :
                </strong>{' '}
                {nextDemon.transgressionSummary}
              </p>
            </div>
          </div>
        )}

        {/* Action Choices */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            disabled={
              !isTutorialActionAllowed(tutorialStep, {
                kind: 'extraction-command',
                command: 'extract',
              })
            }
            onClick={extractAction}
            className={`flex items-center justify-center gap-2 rounded-xl border border-gold-400/70 bg-gradient-to-r from-gold-600 to-gold-500 px-6 py-3 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              tutorialStep?.highlightTarget === 'cta:extract'
                ? 'tutorial-highlight'
                : ''
            }`}
          >
            <LogOut className="h-4 w-4" />
            {isDefeat
              ? 'Rentrer à l’Atelier avec les Fragments'
              : isFinalVictory
                ? 'Sceller le Butin & Rentrer à l’Atelier'
                : 'S’extraire & Sécuriser le Butin'}
          </button>

          {nextDemon && (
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
              className="flex items-center justify-center gap-2 rounded-xl border border-blood-500/70 bg-blood-900/60 px-6 py-3 font-display text-sm font-bold tracking-wider text-parchment-100 hover:bg-blood-900/90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowDownCircle className="h-4 w-4 text-blood-400" />
              Descendre au Cercle {nextDemon.circle} (+{pact.interCircleHeal} Cohésion)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
