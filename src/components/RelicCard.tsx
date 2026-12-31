import React, { useEffect, useRef, useState } from 'react';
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
import { formatAbilityMicroSummary } from '../engine/keywords';
import {
  getIntegrityState,
  isAwakenedFaceActive,
  isAwakenedIntegrity,
  isDoubleStateKintsugi,
  isMintFaceActive,
  type AwakenedBonus,
  type Element,
  type RelicInstance,
  type RelicWearPreview,
} from '../engine/types';
import { AbilityPill, KeywordIcon } from './ResourceIcon';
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
  stable: {
    text: 'Scellée',
    compactText: 'Scellée',
    hint: 'Sceau de cire intact : face Scellée active. S’Éveille une fois fissurée.',
    cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/70',
  },
  fragilise: {
    text: 'Fragilisée',
    compactText: 'Fragilisée',
    hint: 'Sceau entamé : proche du seuil d’Éveil.',
    cls: 'text-amber-300 border-amber-500/40 bg-amber-950/70',
  },
  fissure: {
    text: 'Éveillée',
    compactText: 'Éveillée ⚡',
    hint: 'Sceau fissuré : bonus de Flux et capacité d’Éveil actifs !',
    cls: 'text-orange-200 border-orange-500/60 bg-orange-950/80',
  },
  critique: {
    text: 'Critique',
    compactText: 'Critique !',
    hint: 'Éveillée mais au bord de la Rupture : repliez-la, mettez-la en veille ou sacrifiez-la !',
    cls: 'text-blood-400 border-blood-500/70 bg-blood-900/80',
  },
  rupture: {
    text: 'Brisée',
    compactText: 'Brisée',
    hint: 'Brisée au combat : doit être recomposée sur l’Athanor du Sanctum avec 1 Fragment.',
    cls: 'text-zinc-400 border-zinc-700 bg-zinc-900/90',
  },
};

function formatRelayBadge(bonus: AwakenedBonus): string {
  if (bonus.relayPower <= 0 || bonus.relayDirection === 'none') return '';
  if (bonus.relayDirection === 'ccw') return `◄ Relais +${bonus.relayPower}`;
  if (bonus.relayDirection === 'cw') return `Relais +${bonus.relayPower} ►`;
  return `◄ Relais +${bonus.relayPower} ►`;
}

function formatPendingAwakenGain(bonus: AwakenedBonus): string {
  const parts: string[] = [];
  if (bonus.flowCCW > 0 && bonus.flowCW > 0 && bonus.flowCCW === bonus.flowCW) {
    parts.push(`+${bonus.flowCCW}◄►`);
  } else {
    if (bonus.flowCCW > 0) parts.push(`+${bonus.flowCCW}◄`);
    if (bonus.flowCW > 0) parts.push(`+${bonus.flowCW}►`);
  }
  if (bonus.relayPower > 0 && bonus.relayDirection !== 'none') {
    parts.push(`Relais +${bonus.relayPower}`);
  }
  return parts.join(' ');
}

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
          pathLength={100}
          fill="none"
          stroke={strokeColor}
          strokeWidth={relic.gilded ? 2.1 : isGlowing ? 1.6 : 1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={
            relic.gilded
              ? 'animate-crack-draw animate-gold-shimmer'
              : isGlowing
                ? 'animate-crack-draw animate-crack-pulse'
                : 'animate-crack-draw opacity-55'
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
  staggerIndex?: number;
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
  staggerIndex,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const meta = ELEMENTS[relic.element];
  const state = getIntegrityState(relic.integrity);
  const awakened = isAwakenedIntegrity(relic.integrity);
  const mintActive = isMintFaceActive(relic);
  const awakenedAbilityActive = isAwakenedFaceActive(relic);
  const doubleState = isDoubleStateKintsugi(relic);
  const stateInfo = STATE_LABELS[state];

  // State-change visual flash (Awaken, Gild, Sleeve, Purify, Break)
  const [stateFlash, setStateFlash] = useState<{
    key: number;
    color: string;
  } | null>(null);
  const prevSnapRef = useRef({
    awakened,
    gilded: relic.gilded,
    sleeved: relic.sleeved,
    broken: relic.broken,
    integrity: relic.integrity,
  });

  useEffect(() => {
    const prev = prevSnapRef.current;
    prevSnapRef.current = {
      awakened,
      gilded: relic.gilded,
      sleeved: relic.sleeved,
      broken: relic.broken,
      integrity: relic.integrity,
    };

    let color: string | null = null;
    if (!prev.gilded && relic.gilded) {
      color = 'rgba(242, 207, 108, 0.72)'; // Chrysopée gold
    } else if (!prev.broken && relic.broken) {
      color = 'rgba(224, 79, 95, 0.75)'; // Rupture blood
    } else if (!prev.awakened && awakened && !relic.broken) {
      color = 'rgba(251, 146, 60, 0.7)'; // Awakening ember
    } else if (!prev.sleeved && relic.sleeved) {
      color = 'rgba(125, 211, 252, 0.65)'; // Sleeve crystal
    } else if (relic.integrity > prev.integrity + 5 && !relic.gilded) {
      color = 'rgba(52, 211, 153, 0.62)'; // Purify emerald
    }

    if (color) {
      setStateFlash({ key: Date.now() + Math.random(), color });
    }
  }, [awakened, relic.gilded, relic.sleeved, relic.broken, relic.integrity]);

  useEffect(() => {
    if (!stateFlash) return;
    const timer = window.setTimeout(() => setStateFlash(null), 680);
    return () => window.clearTimeout(timer);
  }, [stateFlash]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (relic.broken || e.pointerType === 'touch') return;
    const el = buttonRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const node = buttonRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const maxDeg = compact ? 7 : 10;
      const rx = (0.5 - py) * maxDeg;
      const ry = (px - 0.5) * maxDeg;
      node.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      node.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      node.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      node.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      node.style.setProperty('--glare-op', '1');
      node.style.setProperty('--lift', '-2px');
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = buttonRef.current;
    if (el) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--glare-op', '0');
      el.style.setProperty('--lift', '0px');
    }
    onMouseLeave?.();
  };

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
      ref={buttonRef}
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      disabled={!onClick}
      style={
        staggerIndex !== undefined
          ? ({
              '--stagger-idx': Math.min(staggerIndex, 10),
            } as React.CSSProperties)
          : undefined
      }
      className={`group relic-card-tilt relative flex flex-col rounded-lg border text-left hover:z-40 ${
        staggerIndex !== undefined ? 'animate-card-cascade' : ''
      } ${
        state === 'critique' && !relic.broken && !selected
          ? 'animate-critical-tremor'
          : ''
      } ${
        compact ? 'p-2' : 'p-3'
      } ${
        tutorialHighlight
          ? 'tutorial-highlight border-gold-300 bg-obsidian-800 z-20'
          : relic.broken
            ? 'border-zinc-800/80 bg-obsidian-950/75 opacity-55 grayscale'
            : selected
              ? 'border-gold-300 bg-obsidian-800 shadow-[0_0_22px_rgba(242,207,108,0.32)]'
              : ready
                ? 'border-emerald-500/45 bg-obsidian-850 hover:border-emerald-400 hover:shadow-[0_6px_18px_rgba(16,185,129,0.16)]'
                : relic.gilded
                  ? 'border-gold-500/60 bg-gradient-to-b from-obsidian-850 to-obsidian-900 hover:border-gold-300 hover:shadow-[0_6px_20px_rgba(242,207,108,0.22)]'
                  : awakened
                    ? 'border-orange-500/55 bg-gradient-to-b from-obsidian-850 to-obsidian-900 hover:border-orange-400 hover:shadow-[0_6px_20px_rgba(251,146,60,0.2)]'
                    : 'border-white/[0.08] bg-obsidian-900/85 hover:border-parchment-400/40 hover:shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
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
          className={`absolute inset-0 ${
            awakened && !relic.broken
              ? 'animate-awakened-breathe'
              : 'opacity-20'
          }`}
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

        {/* Dynamic pointer-tracked specular / foil / wax glare */}
        {!relic.broken && (
          <div
            className={`absolute inset-0 ${
              relic.gilded
                ? 'relic-glare-foil'
                : relic.sleeved
                  ? 'relic-glare-wax'
                  : 'relic-glare-soft'
            }`}
          />
        )}

        {/* State transition flash burst (Awaken, Gild, Sleeve, Purify, Break) */}
        {stateFlash && (
          <div
            key={stateFlash.key}
            className="absolute inset-0 rounded-lg animate-card-state-flash"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${stateFlash.color}, transparent 72%)`,
              boxShadow: `inset 0 0 24px ${stateFlash.color}`,
            }}
          />
        )}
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
                  title="Prête à déployer (1 Rite)"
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
              title="Gaine protectrice active : absorbe la prochaine usure"
            >
              <Shield className="w-2.5 h-2.5" />
              {!compact && <span>Gaine</span>}
            </span>
          )}
          {relic.taint > 0 && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-purple-950/90 px-1 py-0.5 font-mono text-[9.5px] font-semibold text-purple-300 border border-purple-500/40"
              title="Souillure : ronge la relique à chaque tour actif"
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
                  ? 'Chrysopée (Or Philosophal) : +1 Flux et capacités Scellée + Éveil actives en même temps !'
                  : 'Or Philosophal : +1 Flux permanent (structure rigide)'
              }
            >
              {doubleState ? 'OR✦' : 'OR'}
            </span>
          )}
          {relic.scars.length > 0 && !compact && (
            <span
              className="font-mono text-[9.5px] text-gold-300/80"
              title={`${relic.scars.length} cicatrice(s) gravée(s)`}
            >
              ✦{relic.scars.length}
            </span>
          )}
        </div>
      </div>

      {/* 2. Hero Flux row + Awakening gain preview */}
      <div
        className="relative z-10 mt-1.5 flex items-center justify-between gap-1 rounded bg-obsidian-950/85 px-2 py-1 border border-white/[0.07] font-mono"
        title={`Flux projeté vers les 2 foyers liés · À l’Éveil : ${relic.awakenedBonus.description}`}
      >
        <span
          className="flex items-center gap-1 text-[11px] text-parchment-300"
          title="Flux Antihoraire (côté ◄)"
        >
          ◄ <strong className="text-sm font-bold text-parchment-50">{effCCW}</strong>
        </span>

        <span className="flex items-center justify-center text-[9px] tracking-wide">
          {awakened && relic.awakenedBonus.relayPower > 0 ? (
            <span
              className="rounded bg-orange-950/80 px-1.5 py-0.5 font-bold text-orange-200 border border-orange-500/45"
              title="Relais actif : propage du Flux vers le foyer intérieur suivant"
            >
              {formatRelayBadge(relic.awakenedBonus)}
            </span>
          ) : !awakened && !relic.broken && formatPendingAwakenGain(relic.awakenedBonus) ? (
            <span
              className="rounded bg-obsidian-900/90 px-1.5 py-0.5 text-parchment-400 border border-white/[0.06]"
              title={`Gain débloqué à l’Éveil : ${relic.awakenedBonus.description}`}
            >
              Éveil : <span className="text-orange-300 font-semibold">{formatPendingAwakenGain(relic.awakenedBonus)}</span>
            </span>
          ) : (
            <span className="uppercase text-parchment-400">Flux</span>
          )}
        </span>

        <span
          className="flex items-center gap-1 text-[11px] text-parchment-300"
          title="Flux Horaire (côté ►)"
        >
          <strong className="text-sm font-bold text-parchment-50">{effCW}</strong> ►
        </span>
      </div>

      {/* 3. Merged Qualitative State Row with Visual Gauge & Erosion Preview */}
      {(() => {
        const safeMax = Math.max(1, relic.maxIntegrity);
        const curPct = Math.max(0, Math.min(100, (relic.integrity / safeMax) * 100));
        const afterPct = Math.max(0, Math.min(100, (previewAfter / safeMax) * 100));
        const basePct = Math.min(curPct, afterPct);
        const deltaPct = Math.abs(curPct - afterPct);
        const thresholdPct = Math.max(2, Math.min(98, (50 / safeMax) * 100));
        const nextState = getIntegrityState(previewAfter);
        const stateChanged =
          Boolean(wearPreview) &&
          (nextState !== state || Boolean(wearPreview?.willAwaken) || Boolean(wearPreview?.willBreak));
        const nextStateText = wearPreview?.willBreak
          ? 'Brisée !'
          : wearPreview?.willAwaken
            ? 'Éveillée !'
            : STATE_LABELS[nextState].compactText;

        return (
          <div className="relative z-10 mt-1.5" title={stateInfo.hint}>
            <div className="flex items-center justify-between gap-1 text-[10px] font-mono mb-1">
              <div className="flex items-center gap-1 min-w-0">
                <span className={`rounded border px-1.5 py-0.2 font-semibold leading-tight ${stateInfo.cls}`}>
                  {doubleState
                    ? compact
                      ? 'Scellée + Éveil✦'
                      : 'Or Philosophal✦'
                    : compact
                      ? stateInfo.compactText
                      : stateInfo.text}
                </span>
              </div>

              {wearPreview && (
                <span className="shrink-0">
                  {stateChanged ? (
                    <span
                      className={`rounded border px-1 py-0.2 text-[9px] font-bold ${
                        wearPreview.willBreak
                          ? 'bg-blood-500/25 text-rose-200 border-blood-400/60'
                          : wearPreview.willAwaken
                            ? 'bg-orange-500/20 text-orange-300 border-orange-400/50'
                            : previewAfter < relic.integrity
                              ? 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                              : 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      → {nextStateText}
                    </span>
                  ) : previewAfter < relic.integrity ? (
                    <span className="rounded bg-amber-950/70 px-1 py-0.2 text-[9px] font-semibold text-amber-300 border border-amber-500/35">
                      S’use
                    </span>
                  ) : previewAfter > relic.integrity ? (
                    <span className="rounded bg-emerald-950/70 px-1 py-0.2 text-[9px] font-semibold text-emerald-300 border border-emerald-500/35">
                      Apaisée
                    </span>
                  ) : null}
                </span>
              )}
            </div>

            <div className="relative h-2 w-full overflow-hidden rounded-full bg-obsidian-950 border border-white/[0.06]">
              {/* Awakening threshold marker */}
              <div
                className="absolute top-0 bottom-0 z-20 w-0.5 bg-orange-300/90 shadow-[0_0_4px_rgba(253,186,116,0.9)]"
                style={{ left: `${thresholdPct}%` }}
                title="Seuil d’Éveil — la relique s’Éveille une fois ce repère franchi"
              />
              {/* Remaining / intact fill */}
              <div
                className={`absolute top-0 bottom-0 left-0 transition-all duration-300 ${barColor}`}
                style={{ width: `${basePct}%` }}
              />
              {/* Projected erosion or healing segment */}
              {deltaPct > 0 && (
                <div
                  className={`absolute top-0 bottom-0 transition-all duration-300 ${
                    previewAfter < relic.integrity
                      ? 'bg-blood-400/80 animate-pulse'
                      : 'bg-emerald-400/85'
                  }`}
                  style={{ left: `${basePct}%`, width: `${deltaPct}%` }}
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* 4. Abilities: Full readable rows on standard cards, icons + active summary on compact Grimoire cards */}
      {relic.abilities &&
        (relic.abilities.mint ||
          relic.abilities.awakened ||
          relic.abilities.rupture) &&
        (!compact ? (
          <div className="relative z-20 mt-2 flex flex-col gap-1">
            {relic.abilities.mint && (
              <AbilityPill
                ability={relic.abilities.mint}
                phase="mint"
                active={mintActive}
                expanded
              />
            )}
            {relic.abilities.awakened && (
              <AbilityPill
                ability={relic.abilities.awakened}
                phase="awakened"
                active={awakenedAbilityActive}
                doubleState={doubleState}
                extraNote={relic.awakenedBonus.description}
                expanded
              />
            )}
            {relic.abilities.rupture && (
              <AbilityPill
                ability={relic.abilities.rupture}
                phase="rupture"
                expanded
              />
            )}
          </div>
        ) : (
          <div className="relative z-20 mt-1.5 flex flex-col gap-1">
            <div className="flex flex-wrap gap-1">
              {relic.abilities.mint && (
                <AbilityPill
                  ability={relic.abilities.mint}
                  phase="mint"
                  active={mintActive}
                  prefixLabel="Scellée"
                />
              )}
              {relic.abilities.awakened && (
                <AbilityPill
                  ability={relic.abilities.awakened}
                  phase="awakened"
                  active={awakenedAbilityActive}
                  prefixLabel="Éveil"
                  doubleState={doubleState}
                  extraNote={relic.awakenedBonus.description}
                />
              )}
              {relic.abilities.rupture && (
                <AbilityPill
                  ability={relic.abilities.rupture}
                  phase="rupture"
                  prefixLabel="Bris"
                />
              )}
            </div>

            {/* Instant plain-French readout of the currently active power */}
            {!relic.broken && (
              <div className="flex items-center gap-1 truncate rounded bg-obsidian-950/75 px-1.5 py-0.5 text-[10px] text-parchment-200 border border-white/[0.05]">
                {doubleState ? (
                  <>
                    <Sparkles className="w-2.5 h-2.5 shrink-0 text-gold-300" />
                    <span className="truncate text-gold-200">
                      {[
                        relic.abilities.mint
                          ? formatAbilityMicroSummary(relic.abilities.mint, 'mint')
                          : null,
                        relic.abilities.awakened
                          ? formatAbilityMicroSummary(relic.abilities.awakened, 'awakened')
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' + ')}
                    </span>
                  </>
                ) : awakenedAbilityActive && relic.abilities.awakened ? (
                  <>
                    <KeywordIcon
                      keyword={relic.abilities.awakened.keyword}
                      className="w-2.5 h-2.5 shrink-0 text-orange-300"
                    />
                    <span className="truncate text-orange-100">
                      {formatAbilityMicroSummary(relic.abilities.awakened, 'awakened')}
                    </span>
                  </>
                ) : mintActive && relic.abilities.mint ? (
                  <>
                    <KeywordIcon
                      keyword={relic.abilities.mint.keyword}
                      className="w-2.5 h-2.5 shrink-0 text-emerald-300"
                    />
                    <span className="truncate text-emerald-100">
                      {formatAbilityMicroSummary(relic.abilities.mint, 'mint')}
                    </span>
                  </>
                ) : relic.abilities.rupture ? (
                  <>
                    <KeywordIcon
                      keyword={relic.abilities.rupture.keyword}
                      className="w-2.5 h-2.5 shrink-0 text-rose-300"
                    />
                    <span className="truncate text-rose-200">
                      {formatAbilityMicroSummary(relic.abilities.rupture, 'rupture')}
                    </span>
                  </>
                ) : null}
              </div>
            )}
          </div>
        ))}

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
