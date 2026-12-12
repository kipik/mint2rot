import React from 'react';
import { Coins, Gem, Puzzle } from 'lucide-react';
import {
  KEYWORD_META,
  formatAbilityDescription,
  formatAbilityLabel,
} from '../engine/keywords';
import type { AbilityPhase, RelicAbility } from '../engine/types';

export type ResourceKind = 'essence' | 'goldPowder' | 'fragments';

const RESOURCE_META: Record<
  ResourceKind,
  { label: string; colorClass: string }
> = {
  essence: { label: 'Essence', colorClass: 'text-ether-300' },
  goldPowder: { label: 'Poudre d’Or', colorClass: 'text-gold-300' },
  fragments: { label: 'Fragments', colorClass: 'text-amber-300' },
};

export const ResourceIcon: React.FC<{
  kind: ResourceKind;
  className?: string;
}> = ({ kind, className = 'w-3.5 h-3.5' }) => {
  const meta = RESOURCE_META[kind];
  const cls = `${className} ${meta.colorClass} shrink-0`;
  switch (kind) {
    case 'essence':
      return (
        <span className="inline-flex items-center" title={meta.label}>
          <Gem className={cls} />
        </span>
      );
    case 'goldPowder':
      return (
        <span className="inline-flex items-center" title={meta.label}>
          <Coins className={cls} />
        </span>
      );
    case 'fragments':
      return (
        <span className="inline-flex items-center" title={meta.label}>
          <Puzzle className={cls} />
        </span>
      );
  }
};

export const ResourceAmount: React.FC<{
  kind: ResourceKind;
  amount: number | string;
  prefix?: string;
  showLabel?: boolean;
  className?: string;
  iconClassName?: string;
}> = ({
  kind,
  amount,
  prefix = '',
  showLabel = false,
  className = '',
  iconClassName = 'w-3 h-3',
}) => {
  const meta = RESOURCE_META[kind];
  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`}
      title={`${prefix}${amount} ${meta.label}`}
    >
      <span>
        {prefix}
        {amount}
      </span>
      <ResourceIcon kind={kind} className={iconClassName} />
      {showLabel && <span>{meta.label}</span>}
    </span>
  );
};

export const AbilityLabelContent: React.FC<{ ability: RelicAbility }> = ({
  ability,
}) => {
  const meta = KEYWORD_META[ability.keyword];
  if (ability.keyword === 'alchimie') {
    const kind: ResourceKind =
      ability.resource === 'goldPowder' ? 'goldPowder' : 'essence';
    return (
      <span className="inline-flex items-center gap-0.5">
        <span>
          {meta.name} +{ability.value ?? 0}
        </span>
        <ResourceIcon kind={kind} className="w-2.5 h-2.5" />
      </span>
    );
  }

  if (ability.keyword === 'recolte') {
    const kind: ResourceKind =
      ability.resource === 'goldPowder' ? 'goldPowder' : 'essence';
    return (
      <span className="inline-flex items-center gap-0.5">
        <span>
          {meta.name} +{ability.value ?? 0}
        </span>
        <ResourceIcon kind={kind} className="w-2.5 h-2.5" />
        {ability.extraFragment && (
          <>
            <span>+1</span>
            <ResourceIcon kind="fragments" className="w-2.5 h-2.5" />
          </>
        )}
      </span>
    );
  }

  return <span>{formatAbilityLabel(ability)}</span>;
};

interface AbilityPillProps {
  ability: RelicAbility;
  phase: AbilityPhase | 'enemy';
  active?: boolean;
  prefixLabel?: string;
  extraNote?: string;
  doubleState?: boolean;
}

export const AbilityPill: React.FC<AbilityPillProps> = ({
  ability,
  phase,
  active = true,
  prefixLabel,
  extraNote,
  doubleState = false,
}) => {
  const desc = formatAbilityDescription(ability, phase);

  const phaseTitle =
    phase === 'mint'
      ? 'Face Scellée (Mint > 50)'
      : phase === 'awakened'
        ? doubleState
          ? 'Face Éveillée (Double État Or)'
          : 'Face Éveillée (≤ 50)'
        : phase === 'rupture'
          ? 'Effet de Rupture (sur bris)'
          : 'Capacité Démoniaque';

  const pillColors =
    phase === 'mint'
      ? active
        ? 'border-emerald-500/50 bg-emerald-950/80 text-emerald-200'
        : 'border-obsidian-700 bg-obsidian-950/60 text-parchment-500 opacity-65'
      : phase === 'awakened'
        ? active
          ? 'border-orange-500/60 bg-orange-950/80 text-orange-200'
          : 'border-obsidian-700 bg-obsidian-950/60 text-parchment-500 opacity-65'
        : phase === 'rupture'
          ? 'border-blood-500/50 bg-blood-900/55 text-rose-200'
          : 'border-blood-500/50 bg-blood-900/70 text-rose-200';

  const headerColor =
    phase === 'mint'
      ? 'text-emerald-300'
      : phase === 'awakened'
        ? 'text-orange-300'
        : 'text-blood-400';

  return (
    <span
      className={`group/pill relative inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold transition ${pillColors}`}
      title={`${phaseTitle} : ${desc}${extraNote ? ` · ${extraNote}` : ''}`}
    >
      {prefixLabel && <span>{prefixLabel} ·</span>}
      <AbilityLabelContent ability={ability} />

      <span className="pointer-events-none invisible absolute bottom-full left-0 z-50 mb-1.5 w-56 rounded-lg border border-gold-500/45 bg-obsidian-950/95 p-2.5 text-left font-sans text-[11px] font-normal leading-snug text-parchment-200 opacity-0 shadow-2xl transition-opacity duration-150 group-hover/pill:visible group-hover/pill:opacity-100">
        <span className={`block font-mono text-[10px] font-bold ${headerColor}`}>
          {phaseTitle}
          {phase !== 'rupture' && phase !== 'enemy' && (
            <span className="ml-1.5 text-parchment-400">
              [{active ? 'ACTIF' : 'INACTIF'}]
            </span>
          )}
        </span>
        <span className="mt-1 block text-parchment-100">{desc}</span>
        {extraNote && (
          <span className="mt-1 block border-t border-white/10 pt-1 text-[10px] text-gold-200">
            Éveil : {extraNote}
          </span>
        )}
      </span>
    </span>
  );
};
