import React from 'react';
import { ArrowLeft, Check, Compass, ShieldAlert } from 'lucide-react';
import { MAX_SQUAD_SIZE } from '../engine/workshop';
import { useGame } from '../store/gameStore';
import { RelicCard } from './RelicCard';

export const BinderScreen: React.FC = () => {
  const { campaign, setScreen, toggleSquadAction, startNewExpedition } =
    useGame();

  const allRelics = Object.values(campaign.collection);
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
            <ArrowLeft className="h-4 w-4" /> Atelier
          </button>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
              Musée des Reliques Vétérans
            </span>
            <h1 className="font-display text-xl font-bold text-parchment-50">
              Le Classeur &amp; Composition d’Escouade
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-1.5 font-mono text-xs text-parchment-200">
            Escouade : <strong className="text-gold-300">{readySquadCount}</strong> / {MAX_SQUAD_SIZE} (min. 4)
          </span>

          <button
            type="button"
            disabled={readySquadCount < 4}
            onClick={startNewExpedition}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-400 px-4 py-2 font-display text-xs font-bold tracking-wider text-obsidian-950 shadow hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Compass className="h-4 w-4" />
            Descendre aux Enfers
          </button>
        </div>
      </header>

      {readySquadCount < 4 && (
        <div className="flex items-center gap-2 rounded-xl border border-blood-500/50 bg-blood-900/30 px-4 py-2.5 text-xs text-parchment-200">
          <ShieldAlert className="h-4 w-4 text-blood-400" />
          Sélectionnez au moins 4 reliques non brisées pour lancer une expédition (ou reconstruisez vos fragments à l’Atelier).
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allRelics.map((relic) => {
          const inSquad = campaign.squadIds.includes(relic.instanceId);
          return (
            <div
              key={relic.instanceId}
              className={`flex flex-col gap-2 rounded-xl border p-2.5 transition ${
                inSquad
                  ? 'border-emerald-500/40 bg-emerald-950/15'
                  : 'border-white/[0.06] bg-obsidian-900/45'
              }`}
            >
              <RelicCard
                relic={relic}
                selected={inSquad}
                onClick={() => toggleSquadAction(relic.instanceId)}
              />

              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-mono text-[11px] text-parchment-400">
                  {relic.duelsSurvived} duel(s) · ✦ {relic.scars.length}
                </span>
                <button
                  type="button"
                  disabled={relic.broken}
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
  );
};
