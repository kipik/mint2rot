import React, { useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Droplets,
  Hammer,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { WORKSHOP_BG } from '../assets/artwork';
import { ELEMENTS } from '../engine/elements';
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
  getNextForgeableTemplate,
} from '../engine/workshop';
import { useGame } from '../store/gameStore';
import { ElementIcon, RelicCard } from './RelicCard';
import { RelicArtwork } from './RelicArtwork';
import { AbilityPill, ResourceAmount, ResourceIcon } from './ResourceIcon';

export const WorkshopScreen: React.FC<{ onOpenRules: () => void }> = ({
  onOpenRules,
}) => {
  const {
    campaign,
    muted,
    toggleMute,
    setScreen,
    startNewExpedition,
    purifyAction,
    sleeveAction,
    gildAction,
    reconstructAction,
    forgeRelicAction,
  } = useGame();

  const nextForgeable = getNextForgeableTemplate(campaign);

  const allRelics = Object.values(campaign.collection);
  const [selectedId, setSelectedId] = useState<string>(
    allRelics[0]?.instanceId ?? ''
  );
  const [scarsOpen, setScarsOpen] = useState(false);

  const selectedRelic =
    campaign.collection[selectedId] ?? allRelics[0] ?? null;

  const readySquadCount = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  ).length;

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

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1380px] flex-col gap-4 px-4 py-4">
      {/* Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/30 bg-obsidian-900/90 px-5 py-3.5 shadow-lg">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-gold-300">
            Cabinet de Restauration d’Archives Occultes
          </span>
          <h1 className="font-display text-xl font-bold tracking-wide text-parchment-50">
            Atelier d’Orfèvrerie Alchimique
          </h1>
        </div>

        {/* Resources */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          <div className="flex items-center gap-1.5 rounded-lg border border-ether-500/30 bg-obsidian-950 px-3 py-1.5 text-ether-300">
            <ResourceIcon kind="essence" />
            <span>{campaign.resources.essence} Essence</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-gold-500/30 bg-obsidian-950 px-3 py-1.5 text-gold-300">
            <ResourceIcon kind="goldPowder" />
            <span>{campaign.resources.goldPowder} Poudre d’Or</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-obsidian-950 px-3 py-1.5 text-amber-300">
            <ResourceIcon kind="fragments" />
            <span>{campaign.resources.fragments} Fragments</span>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScreen('binder')}
            className="flex items-center gap-1.5 rounded-lg border border-obsidian-700 bg-obsidian-850 px-3.5 py-2 font-display text-xs font-semibold text-parchment-100 hover:border-gold-400/50 cursor-pointer"
          >
            <BookMarked className="h-4 w-4 text-gold-300" />
            Classeur &amp; Escouade ({readySquadCount}/6)
          </button>

          <button
            type="button"
            disabled={readySquadCount < 4}
            onClick={startNewExpedition}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-400 px-4 py-2 font-display text-xs font-bold tracking-wider text-obsidian-950 shadow hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Compass className="h-4 w-4" />
            Lancer une Expédition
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
            onClick={toggleMute}
            className="rounded-lg border border-obsidian-700 bg-obsidian-850 p-2 text-parchment-300 hover:text-gold-200 cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Split: Collection Grid + Candlelit Workbench */}
      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left: Relics on Shelf */}
        <section className="rounded-xl border border-white/[0.06] bg-obsidian-900/45 p-4 md:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-parchment-200">
              Vos Reliques ({allRelics.length})
            </h2>
            <span className="text-xs text-parchment-500">
              Cliquez sur un talisman pour le poser sur l’établi
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {allRelics.map((relic) => {
              const inSquad = campaign.squadIds.includes(relic.instanceId);
              return (
                <div key={relic.instanceId} className="relative flex flex-col">
                  <RelicCard
                    relic={relic}
                    selected={selectedRelic?.instanceId === relic.instanceId}
                    onClick={() => setSelectedId(relic.instanceId)}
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
              {/* Workbench Inspection Header (replaces duplicate RelicCard) */}
              <div className="rounded-xl border border-white/[0.08] bg-obsidian-950/75 p-3.5">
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
                          <ElementIcon element={selectedRelic.element} className="w-3 h-3" />
                        </span>
                        Sur l’Établi · {selectedMeta.label}
                      </span>
                      <h2 className="truncate font-display text-lg font-bold text-parchment-50">
                        {selectedRelic.name}
                      </h2>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {selectedRelic.sleeved && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-sky-500/40 bg-sky-950/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                        <Shield className="w-3 h-3" />
                        {selectedRelic.sleeveShield}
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
                        {selectedDouble ? 'OR · DOUBLE' : 'OR'}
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
                    title={`À l’Éveil (≤ 50) : ${selectedRelic.awakenedBonus.description}`}
                  >
                    <span className="text-parchment-400">
                      ◄ <strong className="text-parchment-50">{effCCW}</strong>
                    </span>
                    <span className="text-[9.5px] uppercase text-parchment-500">
                      {selectedAwakened && selectedRelic.awakenedBonus.relayPower > 0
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
                          : selectedAwakened
                            ? 'Éveillée'
                            : selectedIntState === 'fragilise'
                              ? 'Fragilisée'
                              : 'Mint'}
                      </span>
                      <span className="font-bold text-parchment-100">
                        {selectedRelic.integrity}/{selectedRelic.maxIntegrity}
                      </span>
                    </div>
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-obsidian-900">
                      <div
                        className="absolute top-0 bottom-0 z-20 w-px bg-gold-300/70"
                        style={{ left: `${(50 / selectedRelic.maxIntegrity) * 100}%` }}
                      />
                      <div
                        className={`h-full transition-all ${
                          selectedRelic.broken
                            ? 'bg-zinc-600'
                            : selectedAwakened
                              ? 'bg-orange-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{
                          width: `${Math.max(0, Math.min(100, (selectedRelic.integrity / selectedRelic.maxIntegrity) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Hoverable Ability Pills */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selectedRelic.abilities.mint && (
                    <AbilityPill
                      ability={selectedRelic.abilities.mint}
                      phase="mint"
                      active={isMintFaceActive(selectedRelic)}
                      prefixLabel="Mint"
                    />
                  )}
                  {selectedRelic.abilities.awakened && (
                    <AbilityPill
                      ability={selectedRelic.abilities.awakened}
                      phase="awakened"
                      active={isAwakenedFaceActive(selectedRelic)}
                      prefixLabel="Éveil"
                      doubleState={selectedDouble}
                      extraNote={selectedRelic.awakenedBonus.description}
                    />
                  )}
                  {selectedRelic.abilities.rupture && (
                    <AbilityPill
                      ability={selectedRelic.abilities.rupture}
                      phase="rupture"
                      prefixLabel="Rupture"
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
                    disabled={!canPurify(selectedRelic, campaign.resources.essence)}
                    onClick={() => purifyAction(selectedRelic.instanceId)}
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
                      -Souillure &amp; +25 Intégrité.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={!canSleeve(selectedRelic, campaign.resources.essence)}
                    onClick={() => sleeveAction(selectedRelic.instanceId)}
                    className="flex flex-col items-start rounded-xl border border-sky-700/50 bg-sky-950/35 p-2.5 text-left transition hover:border-sky-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                      Bouclier 15 pts d’usure.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={
                      !canReconstruct(
                        selectedRelic,
                        campaign.resources.essence,
                        campaign.resources.fragments
                      )
                    }
                    onClick={() => reconstructAction(selectedRelic.instanceId)}
                    className="flex flex-col items-start rounded-xl border border-amber-700/50 bg-amber-950/35 p-2.5 text-left transition hover:border-amber-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                      Restaure brisée (-10 max).
                    </p>
                  </button>
                </div>
              </div>

              {/* Group 2: Alchimie & Forge */}
              <div>
                <div className="mb-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-gold-300/90">
                  Alchimie &amp; Forge
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={!canGild(selectedRelic, campaign.resources.goldPowder)}
                    onClick={() => gildAction(selectedRelic.instanceId)}
                    className="flex flex-col items-start rounded-xl border border-gold-500/60 bg-gold-600/15 p-2.5 text-left transition hover:border-gold-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <div className="flex w-full items-center justify-between font-display text-xs font-bold text-gold-200">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Sublimer (Kintsugi)
                      </span>
                      <ResourceAmount
                        kind="goldPowder"
                        amount={COSTS.gildGold}
                        className="font-mono text-[11px] text-gold-300"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-parchment-300">
                      Requiert Intégrité ≤ 50. +1 Flux, <strong>Double État (Mint + Éveil)</strong>, +3 usure rigide.
                    </p>
                  </button>

                  {nextForgeable && (
                    <button
                      type="button"
                      disabled={!canForgeRelic(campaign)}
                      onClick={forgeRelicAction}
                      className="flex flex-col items-start rounded-xl border border-ether-500/45 bg-ether-900/20 p-2.5 text-left transition hover:border-ether-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <div className="flex w-full items-center justify-between gap-2 font-display text-xs font-bold text-ether-300">
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" /> Forger une Nouvelle Relique
                        </span>
                        <span className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[10.5px]">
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
                      <p className="mt-1 text-[11px] text-parchment-300">
                        Prochain artefact : <strong className="text-parchment-100">{nextForgeable.name}</strong> ({ELEMENTS[nextForgeable.element].label})
                      </p>
                    </button>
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
                    Mémoire du Parchemin · ✦ {selectedRelic.scars.length} cicatrice(s) · {selectedRelic.duelsSurvived} duel(s)
                  </span>
                  {scarsOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-parchment-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-parchment-400" />
                  )}
                </button>
                {scarsOpen && (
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
                            <p className="text-[11px] text-parchment-300">{scar.detail}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
      </div>
    </div>
  );
};
