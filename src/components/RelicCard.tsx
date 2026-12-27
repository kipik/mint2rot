import React from 'react';
import {
  Flame,
  Wind,
  Droplets,
  Mountain,
  Sparkles,
  Shield,
  Skull,
  Moon,
  Zap,
} from 'lucide-react';
import { ELEMENTS } from '../engine/elements';
import {
  getIntegrityState,
  isAwakenedFaceActive,
  isAwakenedIntegrity,
  isDoubleStateKintsugi,
  isMintFaceActive,
  type Element,
  type RelicInstance,
  type RelicWearPreview,
} from '../engine/types';
import { AbilityPill } from './ResourceIcon';
import { RelicArtwork } from './RelicArtwork';

export function ElementIcon({
  element,
  className = 'w-4 h-4',
}: {
  element: Element;
  className?: string;
}) {
  switch (element) {
    case 'feu':
      return <Flame className={className} />;
    case 'air':
      return <Wind className={className} />;
    case 'eau':
      return <Droplets className={className} />;
    case 'terre':
      return <Mountain className={className} />;
    case 'ether':
      return <Sparkles className={className} />;
  }
}

const STATE_LABELS = {
  stable: { text: 'Mint', cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/70' },
  fragilise: { text: 'Frag.', cls: 'text-amber-300 border-amber-500/40 bg-amber-950/70' },
  fissure: { text: 'Éveil', cls: 'text-orange-200 border-orange-500/60 bg-orange-950/80' },
  critique: { text: 'Crit.', cls: 'text-blood-400 border-blood-500/70 bg-blood-900/80' },
  rupture: { text: 'Brisée', cls: 'text-zinc-400 border-zinc-700 bg-zinc-900/90' },
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Procedural SVG cracks overlay seeded by instanceId so every copy develops
 * unique physical fractures as its integrity drops.
 */
function CrackOverlay({
  relic,
  elementColor,
}: {
  relic: RelicInstance;
  elementColor: string;
}) {
  const state = getIntegrityState(relic.integrity);
  if (state === 'stable' && !relic.gilded) return null;

  const seed = hashSeed(relic.instanceId);
  const ox = 25 + (seed % 50);
  const oy = 20 + ((seed >> 4) % 45);

  const crackPaths = [
    `M ${ox} 0 L ${ox - 8} ${oy} L ${ox + 12} ${oy + 24}`,
    `M ${ox - 8} ${oy} L ${Math.max(4, ox - 28)} ${oy + 18}`,
    `M ${ox + 12} ${oy + 24} L ${Math.min(96, ox + 30)} ${oy + 48} L ${ox + 16} 100`,
    `M ${100 - ox} 100 L ${88 - (seed % 25)} ${oy + 35} L ${ox + 12} ${oy + 24}`,
  ];

  const visibleCount =
    state === 'fragilise'
      ? 1
      : state === 'fissure'
        ? 3
        : state === 'critique' || state === 'rupture'
          ? 4
          : relic.gilded
            ? 2
            : 0;

  const strokeColor = relic.gilded
    ? '#f2cf6c'
    : state === 'critique'
      ? '#ff5a5f'
      : isAwakenedIntegrity(relic.integrity)
        ? elementColor
        : '#3c3024';

  const isGlowing = relic.gilded || isAwakenedIntegrity(relic.integrity);

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {crackPaths.slice(0, visibleCount).map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={relic.gilded ? 2.1 : isGlowing ? 1.6 : 1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={
            relic.gilded
              ? 'animate-gold-shimmer'
              : isGlowing
                ? 'animate-crack-pulse'
                : 'opacity-55'
          }
          style={{ color: strokeColor }}
        />
      ))}
    </svg>
  );
}

interface RelicCardProps {
  relic: RelicInstance;
  selected?: boolean;
  ready?: boolean;
  deployedAtLabel?: string;
  cooldownTurns?: number;
  lockedUntilTurn?: number;
  sleeping?: boolean;
  ultimateChanneling?: boolean;
  wearPreview?: RelicWearPreview;
  compact?: boolean;
  tutorialHighlight?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const RelicCard: React.FC<RelicCardProps> = ({
  relic,
  selected = false,
  ready = false,
  deployedAtLabel,
  cooldownTurns = 0,
  lockedUntilTurn,
  sleeping = false,
  ultimateChanneling = false,
  wearPreview,
  compact = false,
  tutorialHighlight = false,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const meta = ELEMENTS[relic.element];
  const state = getIntegrityState(relic.integrity);
  const awakened = isAwakenedIntegrity(relic.integrity);
  const mintActive = isMintFaceActive(relic);
  const awakenedAbilityActive = isAwakenedFaceActive(relic);
  const doubleState = isDoubleStateKintsugi(relic);
  const stateInfo = STATE_LABELS[state];

  const effCCW =
    relic.baseFlowCCW +
    (awakened ? relic.awakenedBonus.flowCCW : 0) +
    (relic.gilded && relic.baseFlowCCW > 0 ? 1 : 0);
  const effCW =
    relic.baseFlowCW +
    (awakened ? relic.awakenedBonus.flowCW : 0) +
    (relic.gilded && relic.baseFlowCW > 0 ? 1 : 0);

  const previewAfter = wearPreview?.integrityAfter ?? relic.integrity;
  const barColor =
    state === 'stable'
      ? 'bg-emerald-500'
      : state === 'fragilise'
        ? 'bg-amber-400'
        : state === 'fissure'
          ? 'bg-orange-500'
          : state === 'critique'
            ? 'bg-blood-400'
            : 'bg-zinc-600';

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      disabled={!onClick}
      className={`group relative flex flex-col rounded-lg border text-left transition-all duration-150 hover:z-30 ${
        compact ? 'p-2' : 'p-3'
      } ${
        tutorialHighlight
          ? 'tutorial-highlight border-gold-300 bg-obsidian-800 z-20'
          : relic.broken
            ? 'border-zinc-800/80 bg-obsidian-950/75 opacity-55 grayscale'
            : selected
              ? 'border-gold-300 bg-obsidian-800 shadow-[0_0_20px_rgba(242,207,108,0.28)] -translate-y-0.5'
              : ready
                ? 'border-emerald-500/45 bg-obsidian-850 hover:border-emerald-400 hover:-translate-y-0.5'
                : relic.gilded
                  ? 'border-gold-500/60 bg-gradient-to-b from-obsidian-850 to-obsidian-900 hover:border-gold-300'
                  : awakened
                    ? 'border-orange-500/55 bg-gradient-to-b from-obsidian-850 to-obsidian-900 hover:border-orange-400'
                    : 'border-white/[0.08] bg-obsidian-900/85 hover:border-parchment-400/40'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Tutorial beacon tag */}
      {tutorialHighlight && (
        <span className="pointer-events-none absolute -top-2 right-2 z-30 rounded bg-gold-400 px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-wider text-obsidian-950 shadow">
          À VOUS
        </span>
      )}
      {/* Ready top accent stripe */}
      {ready && !selected && !relic.broken && (
        <span className="pointer-events-none absolute top-0 left-3 right-3 h-[2px] rounded-full bg-emerald-400/75" />
      )}

      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
        {/* Atmospheric Artifact Art */}
        <div className="absolute inset-0 opacity-28 transition-opacity duration-200 group-hover:opacity-40">
          <RelicArtwork
            templateId={relic.templateId}
            element={relic.element}
            name={relic.name}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-950/60 via-obsidian-950/78 to-obsidian-950/95" />

        {/* Subtle parchment/metallic surface glow */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background: awakened
              ? `radial-gradient(circle at 50% 45%, ${meta.glowColor}, transparent 72%)`
              : `radial-gradient(circle at 50% 0%, ${meta.badgeBg}, transparent 65%)`,
          }}
        />

        {/* Sleeved wax-glass sheen */}
        {relic.sleeved && (
          <div className="absolute inset-0 rounded-lg ring-1 ring-inset ring-sky-300/45 shadow-[inset_0_0_12px_rgba(125,211,252,0.16)]" />
        )}

        {/* Procedural physical fractures */}
        <CrackOverlay relic={relic} elementColor={meta.color} />
      </div>

      {/* 1. Header row */}
      <div className="relative z-10 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10"
            style={{ backgroundColor: meta.badgeBg, color: meta.color }}
            title={meta.label}
          >
            <ElementIcon element={relic.element} className="w-3 h-3" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {ready && !relic.broken && (
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                  title="Prête à déployer (1 PA)"
                />
              )}
              <span className="truncate font-display text-xs font-bold tracking-wide text-parchment-50">
                {relic.name}
              </span>
            </div>
            {!compact && (
              <p className="truncate text-[10.5px] italic text-parchment-400">
                {relic.epithet}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {relic.sleeved && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-sky-950/90 px-1 py-0.5 font-mono text-[9.5px] font-semibold text-sky-300 border border-sky-500/40"
              title="Gaine protectrice active"
            >
              <Shield className="w-2.5 h-2.5" />
              {relic.sleeveShield}
            </span>
          )}
          {relic.taint > 0 && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-purple-950/90 px-1 py-0.5 font-mono text-[9.5px] font-semibold text-purple-300 border border-purple-500/40"
              title={`Souillure : +${relic.taint * 2} usure/tour`}
            >
              <Skull className="w-2.5 h-2.5" />
              {relic.taint}
            </span>
          )}
          {relic.gilded && (
            <span
              className="rounded bg-gold-500/20 px-1 py-0.5 font-mono text-[9.5px] font-bold text-gold-300 border border-gold-400/50"
              title={
                doubleState
                  ? 'Double État Kintsugi : +1 Flux et capacités Mint + Éveil actives simultanément'
                  : 'Sublimée par l’Or Kintsugi (+1 Flux, structure rigide)'
              }
            >
              {doubleState ? 'OR✦' : 'OR'}
            </span>
          )}
          {relic.scars.length > 0 && (
            <span
              className="font-mono text-[9.5px] text-gold-300/80"
              title={`${relic.scars.length} cicatrice(s)`}
            >
              ✦{relic.scars.length}
            </span>
          )}
        </div>
      </div>

      {/* 2. Hero Flux row */}
      <div
        className="relative z-10 mt-1.5 flex items-center justify-between gap-1 rounded bg-obsidian-950/80 px-2 py-1 border border-white/[0.06] font-mono"
        title={`À l’Éveil (≤ 50) : ${relic.awakenedBonus.description}`}
      >
        <span className="flex items-center gap-1 text-[11px] text-parchment-400" title="Flux Antihoraire">
          ◄ <strong className="text-sm font-bold text-parchment-50">{effCCW}</strong>
        </span>
        <span className="text-[9.5px] uppercase tracking-wider text-parchment-400">
          {awakened && relic.awakenedBonus.relayPower > 0 ? (
            <span className="rounded bg-orange-950/70 px-1.5 py-0.5 text-orange-200 border border-orange-500/40">
              R+{relic.awakenedBonus.relayPower}
            </span>
          ) : (
            'Flux'
          )}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-parchment-400" title="Flux Horaire">
          <strong className="text-sm font-bold text-parchment-50">{effCW}</strong> ►
        </span>
      </div>

      {/* 3. Merged Integrity Row */}
      <div className="relative z-10 mt-1.5">
        <div className="flex items-center justify-between gap-1 text-[10px] font-mono mb-1">
          <span className={`rounded border px-1 py-0.2 font-semibold leading-tight ${stateInfo.cls}`}>
            {stateInfo.text}
          </span>
          <span className="text-parchment-200 shrink-0">
            {wearPreview && previewAfter !== relic.integrity ? (
              <span>
                {relic.integrity}
                <span
                  className={
                    previewAfter < relic.integrity
                      ? 'text-blood-400 font-bold'
                      : 'text-emerald-300 font-bold'
                  }
                >
                  {' '}
                  → {previewAfter}
                </span>
              </span>
            ) : (
              <span>
                {relic.integrity}
                <span className="text-parchment-500">/{relic.maxIntegrity}</span>
              </span>
            )}
          </span>
        </div>

        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-obsidian-950">
          {/* 50% awakening threshold marker */}
          <div
            className="absolute top-0 bottom-0 z-20 w-px bg-gold-300/70"
            style={{ left: `${(50 / relic.maxIntegrity) * 100}%` }}
            title="Seuil d'Éveil (50)"
          />
          <div
            className={`h-full transition-all duration-300 ${barColor}`}
            style={{
              width: `${Math.max(0, Math.min(100, (relic.integrity / relic.maxIntegrity) * 100))}%`,
            }}
          />
        </div>
      </div>

      {/* 4. Keyword Ability Pills (hover-only explanations) */}
      {relic.abilities &&
        (relic.abilities.mint ||
          relic.abilities.awakened ||
          relic.abilities.rupture) && (
          <div className="relative z-20 mt-1.5 flex flex-wrap gap-1">
            {relic.abilities.mint && (
              <AbilityPill
                ability={relic.abilities.mint}
                phase="mint"
                active={mintActive}
                prefixLabel="M"
              />
            )}
            {relic.abilities.awakened && (
              <AbilityPill
                ability={relic.abilities.awakened}
                phase="awakened"
                active={awakenedAbilityActive}
                prefixLabel="É"
                doubleState={doubleState}
                extraNote={relic.awakenedBonus.description}
              />
            )}
            {relic.abilities.rupture && (
              <AbilityPill
                ability={relic.abilities.rupture}
                phase="rupture"
                prefixLabel="R"
              />
            )}
          </div>
        )}

      {/* 5. Non-default State Indicator (no redundant footer on ready cards) */}
      {(deployedAtLabel ||
        cooldownTurns > 0 ||
        lockedUntilTurn ||
        relic.broken) && (
        <div className="relative z-10 mt-1.5 flex items-center justify-between gap-1 text-[10px]">
          {deployedAtLabel ? (
            <span className="inline-flex items-center gap-1 rounded bg-gold-500/15 px-1.5 py-0.5 font-mono font-semibold text-gold-300 border border-gold-500/30">
              {sleeping ? (
                <>
                  <Moon className="w-2.5 h-2.5" /> Veille · {deployedAtLabel}
                </>
              ) : ultimateChanneling ? (
                <>
                  <Zap className="w-2.5 h-2.5 text-blood-400" /> Ultime · {deployedAtLabel}
                </>
              ) : (
                `En jeu · ${deployedAtLabel}`
              )}
            </span>
          ) : relic.broken ? (
            <span className="font-mono text-zinc-400">Fragments</span>
          ) : cooldownTurns > 0 ? (
            <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 font-mono text-parchment-300">
              Récup. {cooldownTurns}t
            </span>
          ) : (
            <span className="rounded bg-obsidian-950/80 px-1.5 py-0.5 font-mono text-parchment-400">
              Tour {lockedUntilTurn}
            </span>
          )}
        </div>
      )}
    </button>
  );
};
