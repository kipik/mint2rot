import React from 'react';
import {
  ArrowDownCircle,
  CheckCircle2,
  Compass,
  LogOut,
  Skull,
  Sparkles,
} from 'lucide-react';
import { DEMON_ART } from '../assets/artwork';
import { getDemonByCircle } from '../engine/demons';
import { getInterCircleEvent } from '../engine/events';
import { RELIC_TEMPLATES } from '../engine/relics';
import { useGame } from '../store/gameStore';
import { RelicCard } from './RelicCard';
import { ResourceAmount, ResourceIcon } from './ResourceIcon';

export const ExtractionScreen: React.FC = () => {
  const {
    campaign,
    descendAction,
    extractAction,
    chooseInterCircleEventAction,
  } = useGame();
  const exp = campaign.activeExpedition;
  if (!exp) return null;

  const isFinalVictory = exp.phase === 'victory';
  const isDefeat = exp.phase === 'defeat';
  const nextDemon = !isFinalVictory && !isDefeat ? getDemonByCircle(exp.currentCircle + 1) : null;
  const interEvent =
    !isFinalVictory && !isDefeat ? getInterCircleEvent(exp.currentCircle) : null;
  const eventResolved = (exp.resolvedEventCircles ?? []).includes(exp.currentCircle);

  const relics = exp.squadIds
    .map((id) => exp.expeditionRelics[id])
    .filter(Boolean);
  const aliveCount = relics.filter((r) => !r.broken).length;

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-gold-500/35 bg-obsidian-900/95 p-6 shadow-2xl md:p-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-obsidian-950 px-3.5 py-1 font-mono text-xs uppercase tracking-widest text-gold-300">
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
        </div>

        {/* Loot Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="essence" /> Essence
            </div>
            <div className={`mt-1 font-mono text-xl font-bold ${isDefeat ? 'text-zinc-500 line-through' : 'text-ether-300'}`}>
              +{exp.unsecuredLoot.essence}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="goldPowder" /> Poudre d’Or
            </div>
            <div className={`mt-1 font-mono text-xl font-bold ${isDefeat ? 'text-zinc-500 line-through' : 'text-gold-300'}`}>
              +{exp.unsecuredLoot.goldPowder}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-parchment-400">
              <ResourceIcon kind="fragments" /> Fragments
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-amber-300">
              +{isDefeat ? Math.max(1, exp.unsecuredLoot.fragments) : exp.unsecuredLoot.fragments}
            </div>
          </div>

          <div className="rounded-xl border border-obsidian-700 bg-obsidian-950/75 p-3 text-center">
            <div className="text-xs text-parchment-400">Reliques découvertes</div>
            <div className={`mt-1 font-mono text-xl font-bold ${isDefeat ? 'text-zinc-500 line-through' : 'text-emerald-300'}`}>
              {exp.unsecuredLoot.newRelicIds.length}
            </div>
            {!isDefeat && exp.unsecuredLoot.newRelicIds.length > 0 && (
              <div className="mt-0.5 text-[11px] text-parchment-300 truncate">
                {exp.unsecuredLoot.newRelicIds
                  .map((id) => RELIC_TEMPLATES.find((t) => t.templateId === id)?.name ?? id)
                  .join(', ')}
              </div>
            )}
          </div>
        </div>

        {/* Squad State */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-display font-bold uppercase tracking-wider text-parchment-200">
              État de l’Escouade ({aliveCount}/{relics.length} intactes · Cohésion {exp.playerCohesion}/{exp.playerMaxCohesion})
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
          <div className="mt-6 rounded-xl border border-gold-500/35 bg-obsidian-950/75 p-4">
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
                      onClick={() => chooseInterCircleEventAction(choice.id)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${accentCls}`}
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
                  <span className="font-mono text-[11px] uppercase tracking-wider text-blood-400">
                    Cercle {nextDemon.circle} / {exp.maxCircles}
                  </span>
                  <h3 className="font-display text-lg font-bold text-parchment-100">
                    {nextDemon.name} — <span className="italic font-normal text-parchment-300">{nextDemon.title}</span>
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-lg border border-blood-500/40 bg-obsidian-950/70 px-3 py-1 font-mono text-xs text-parchment-200">
                  <span>Cohésion {nextDemon.maxCohesion}</span>
                  <span>·</span>
                  <ResourceAmount
                    kind="essence"
                    amount={nextDemon.rewardEssence}
                    prefix="+"
                    className="text-ether-300"
                  />
                  <span>·</span>
                  <ResourceAmount
                    kind="goldPowder"
                    amount={nextDemon.rewardGold}
                    prefix="+"
                    className="text-gold-300"
                  />
                </span>
              </div>
              <p className="mt-1.5 text-xs text-parchment-300">
                <strong className="text-ether-300">{nextDemon.transgressionName} :</strong>{' '}
                {nextDemon.transgressionSummary}
              </p>
            </div>
          </div>
        )}

        {/* Action Choices */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={extractAction}
            className="flex items-center justify-center gap-2 rounded-xl border border-gold-400/70 bg-gradient-to-r from-gold-600 to-gold-500 px-6 py-3 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg hover:brightness-110 cursor-pointer"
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
              disabled={aliveCount < 2}
              onClick={descendAction}
              className="flex items-center justify-center gap-2 rounded-xl border border-blood-500/70 bg-blood-900/60 px-6 py-3 font-display text-sm font-bold tracking-wider text-parchment-100 hover:bg-blood-900/90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowDownCircle className="h-4 w-4 text-blood-400" />
              Descendre au Cercle {nextDemon.circle} (+2 Cohésion)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
