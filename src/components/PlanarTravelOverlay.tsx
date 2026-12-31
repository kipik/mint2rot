import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Gem,
  Puzzle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export interface PlanarTravelEvent {
  key: number;
  direction: 'descent' | 'ascent';
  fromLabel: string;
  toLabel: string;
  circleNumber?: number;
  demonName?: string;
  demonTitle?: string;
  demonArt?: string;
  transgressionName?: string;
  healAmount?: number;
  lootSummary?: {
    essence: number;
    goldPowder: number;
    fragments: number;
    relicsCount: number;
    isDefeat?: boolean;
  };
}

interface PlanarTravelOverlayProps {
  event: PlanarTravelEvent | null;
}

const STREAK_POSITIONS = [8, 17, 26, 35, 44, 56, 65, 74, 83, 92];

export const PlanarTravelOverlay: React.FC<PlanarTravelOverlayProps> = ({
  event,
}) => {
  if (!event) return null;

  const isDescent = event.direction === 'descent';
  const accentStroke = isDescent ? '#fb7185' : '#f2cf6c';
  const secondaryStroke = isDescent ? '#a374ff' : '#6ee7b7';

  return (
    <div
      key={event.key}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] flex items-center justify-center overflow-hidden animate-travel-overlay"
      style={{
        background: isDescent
          ? 'radial-gradient(circle at 50% 52%, rgba(56, 11, 17, 0.72) 0%, rgba(22, 12, 34, 0.86) 46%, rgba(8, 7, 10, 0.96) 100%)'
          : 'radial-gradient(circle at 50% 48%, rgba(74, 52, 12, 0.56) 0%, rgba(22, 16, 36, 0.82) 48%, rgba(8, 7, 10, 0.94) 100%)',
      }}
    >
      {/* 4 Expanding / Contracting Concentric Planar Rings */}
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        {[0, 1, 2, 3].map((idx) => {
          const r = 165 + idx * 42;
          return (
            <g
              key={idx}
              className={
                isDescent
                  ? 'animate-travel-ring-descent'
                  : 'animate-travel-ring-ascent'
              }
              style={{ animationDelay: `${idx * 125}ms` }}
            >
              <circle
                cx={500}
                cy={500}
                r={r}
                fill="none"
                stroke={idx % 2 === 0 ? accentStroke : secondaryStroke}
                strokeWidth={idx === 0 ? 3 : 1.6}
                strokeDasharray={idx % 2 === 0 ? '26 14 6 14' : '8 16'}
                opacity={0.78 - idx * 0.12}
              />
              <circle
                cx={500}
                cy={500}
                r={r - 12}
                fill="none"
                stroke={accentStroke}
                strokeWidth={0.8}
                opacity={0.35}
              />
            </g>
          );
        })}
      </svg>

      {/* Vertical Passing Streaks (Embers / Astral Light) */}
      <div className="absolute inset-0 overflow-hidden">
        {STREAK_POSITIONS.map((leftPct, idx) => (
          <span
            key={leftPct}
            className={`absolute top-1/2 h-28 w-[1.5px] rounded-full ${
              isDescent
                ? 'animate-travel-streak-up'
                : 'animate-travel-streak-down'
            }`}
            style={{
              left: `${leftPct}%`,
              animationDelay: `${(idx % 5) * 70}ms`,
              background: isDescent
                ? idx % 2 === 0
                  ? 'linear-gradient(to bottom, transparent, rgba(251, 146, 60, 0.85), transparent)'
                  : 'linear-gradient(to bottom, transparent, rgba(199, 166, 255, 0.72), transparent)'
                : idx % 2 === 0
                  ? 'linear-gradient(to bottom, transparent, rgba(250, 230, 168, 0.88), transparent)'
                  : 'linear-gradient(to bottom, transparent, rgba(110, 231, 183, 0.65), transparent)',
            }}
          />
        ))}
      </div>

      {/* Central Heraldic Transition Card */}
      <div
        className={`relative z-10 flex w-[92%] max-w-md flex-col items-center rounded-2xl border px-7 py-6 text-center shadow-[0_24px_90px_rgba(0,0,0,0.95)] backdrop-blur-md animate-travel-card ${
          isDescent
            ? 'border-blood-400/60 bg-obsidian-950/90'
            : 'border-gold-400/65 bg-obsidian-950/90'
        }`}
      >
        <div
          className={`font-mono text-[10px] font-bold uppercase tracking-[0.26em] ${
            isDescent ? 'text-rose-300' : 'text-gold-300'
          }`}
        >
          {isDescent
            ? 'Franchissement de Strate Infernale'
            : 'Ascension Astrale · Retour au Sanctum'}
        </div>

        {/* From -> To Plane Indicator */}
        <div className="mt-2.5 flex items-center justify-center gap-2 font-mono text-[11px] text-parchment-300">
          <span className="opacity-75">{event.fromLabel}</span>
          <span
            className={`inline-flex items-center gap-0.5 ${
              isDescent ? 'text-blood-400' : 'text-gold-300'
            }`}
          >
            ──
            {isDescent ? (
              <ArrowDown className="h-3.5 w-3.5" />
            ) : (
              <ArrowUp className="h-3.5 w-3.5" />
            )}
            ──
          </span>
          <strong className="text-parchment-50">{event.toLabel}</strong>
        </div>

        {isDescent ? (
          <div className="mt-4 flex flex-col items-center gap-2">
            {event.demonArt && (
              <div className="relative">
                <div className="absolute -inset-1.5 rounded-2xl bg-blood-500/25 blur-md" />
                <img
                  src={event.demonArt}
                  alt={event.demonName ?? ''}
                  className="relative h-20 w-20 rounded-xl border border-blood-400/70 object-cover shadow-2xl"
                />
              </div>
            )}
            {event.demonName && (
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-wide text-parchment-50">
                  {event.demonName}
                </h2>
                {event.demonTitle && (
                  <p className="text-xs italic text-parchment-300">
                    {event.demonTitle}
                  </p>
                )}
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              {event.transgressionName && (
                <span className="inline-flex items-center gap-1 rounded-full border border-ether-500/50 bg-ether-900/50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ether-200">
                  <ShieldAlert className="h-3 w-3" /> {event.transgressionName}
                </span>
              )}
              {event.healAmount && event.healAmount > 0 ? (
                <span className="rounded-full border border-emerald-500/50 bg-emerald-950/70 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  +{event.healAmount} Cohésion restaurée
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/70 bg-gold-500/15 shadow-[0_0_28px_rgba(242,207,108,0.35)]">
              <Sparkles className="h-7 w-7 text-gold-300" />
            </div>
            <h2 className="font-display text-xl font-bold tracking-wide text-gold-100">
              {event.lootSummary?.isDefeat
                ? 'Fragments Sauvés des Profondeurs'
                : 'Butin Scellé dans l’Athanor'}
            </h2>
            {event.lootSummary && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 font-mono text-xs">
                {!event.lootSummary.isDefeat &&
                  event.lootSummary.essence > 0 && (
                    <span className="inline-flex items-center gap-1 text-ether-300">
                      <Gem className="h-3.5 w-3.5" />+
                      {event.lootSummary.essence}
                    </span>
                  )}
                {!event.lootSummary.isDefeat &&
                  event.lootSummary.goldPowder > 0 && (
                    <span className="inline-flex items-center gap-1 text-gold-300">
                      <Coins className="h-3.5 w-3.5" />+
                      {event.lootSummary.goldPowder}
                    </span>
                  )}
                {event.lootSummary.fragments > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Puzzle className="h-3.5 w-3.5" />+
                    {event.lootSummary.fragments}
                  </span>
                )}
                {!event.lootSummary.isDefeat &&
                  event.lootSummary.relicsCount > 0 && (
                    <span className="rounded border border-emerald-500/45 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      +{event.lootSummary.relicsCount} relique
                      {event.lootSummary.relicsCount > 1 ? 's' : ''}
                    </span>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
