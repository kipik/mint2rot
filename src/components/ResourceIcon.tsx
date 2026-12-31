import React from 'react';
import {
  Anchor,
  Coins,
  Copy,
  Crosshair,
  Droplets,
  Flame,
  FlaskConical,
  Gem,
  Gift,
  Heart,
  HeartPulse,
  Link2,
  Lock,
  Puzzle,
  RefreshCw,
  Shield,
  ShieldPlus,
  Skull,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  KEYWORD_META,
  formatAbilityDescription,
  formatAbilityLabel,
  formatAbilityMicroSummary,
} from '../engine/keywords';
import type { AbilityKeyword, AbilityPhase, RelicAbility } from '../engine/types';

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

/**
 * Distinct visual icon for every ability keyword so players recognize
 * defense, neighbor synergies, direct attacks, healing, loot, and break effects instantly.
 */
export const KeywordIcon: React.FC<{
  keyword: AbilityKeyword;
  className?: string;
}> = ({ keyword, className = 'w-3 h-3' }) => {
  switch (keyword) {
    case 'egide':
      return <Shield className={className} />;
    case 'ancre':
      return <Anchor className={className} />;
    case 'perce_sceau':
      return <Crosshair className={className} />;
    case 'transmutation':
      return <RefreshCw className={className} />;
    case 'symbiose':
      return <Link2 className={className} />;
    case 'miroir':
      return <Copy className={className} />;
    case 'osmose':
      return <HeartPulse className={className} />;
    case 'purge':
      return <Droplets className={className} />;
    case 'fiel':
      return <Skull className={className} />;
    case 'siphon':
      return <Swords className={className} />;
    case 'baume':
      return <Heart className={className} />;
    case 'alchimie':
      return <FlaskConical className={className} />;
    case 'martyre':
      return <Flame className={className} />;
    case 'elan':
      return <Zap className={className} />;
    case 'heritage':
      return <ShieldPlus className={className} />;
    case 'recolte':
      return <Gift className={className} />;
  }
};

export const PhaseIcon: React.FC<{
  phase: AbilityPhase | 'enemy';
  className?: string;
}> = ({ phase, className = 'w-2.5 h-2.5' }) => {
  switch (phase) {
    case 'mint':
      return <Lock className={className} />;
    case 'awakened':
      return <Flame className={className} />;
    case 'rupture':
      return <Zap className={className} />;
    case 'enemy':
      return <Skull className={className} />;
  }
};

export const AbilityLabelContent: React.FC<{
  ability: RelicAbility;
  showIcon?: boolean;
}> = ({ ability, showIcon = true }) => {
  const meta = KEYWORD_META[ability.keyword];
  if (ability.keyword === 'alchimie') {
    const kind: ResourceKind =
      ability.resource === 'goldPowder' ? 'goldPowder' : 'essence';
    return (
      <span className="inline-flex items-center gap-1">
        {showIcon && <KeywordIcon keyword={ability.keyword} className="w-3 h-3 shrink-0" />}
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
      <span className="inline-flex items-center gap-1">
        {showIcon && <KeywordIcon keyword={ability.keyword} className="w-3 h-3 shrink-0" />}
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

  return (
    <span className="inline-flex items-center gap-1">
      {showIcon && <KeywordIcon keyword={ability.keyword} className="w-3 h-3 shrink-0" />}
      <span>{formatAbilityLabel(ability)}</span>
    </span>
  );
};

interface AbilityPillProps {
  ability: RelicAbility;
  phase: AbilityPhase | 'enemy';
  active?: boolean;
  prefixLabel?: string;
  extraNote?: string;
  doubleState?: boolean;
  /** When true, renders a readable full-width row with the plain-French micro-summary visible immediately */
  expanded?: boolean;
}

export const AbilityPill: React.FC<AbilityPillProps> = ({
  ability,
  phase,
  active = true,
  prefixLabel,
  extraNote,
  doubleState = false,
  expanded = false,
}) => {
  const desc = formatAbilityDescription(ability, phase);
  const micro = formatAbilityMicroSummary(ability, phase);

  const phaseTitle =
    phase === 'mint'
      ? 'Face Scellée'
      : phase === 'awakened'
        ? doubleState
          ? 'Face Éveillée (Double État Philosophal)'
          : 'Face Éveillée'
        : phase === 'rupture'
          ? 'Rupture (au bris)'
          : 'Pouvoir de la Relique Démoniaque';

  const shortPhaseBadge =
    prefixLabel ??
    (phase === 'mint'
      ? 'Scellée'
      : phase === 'awakened'
        ? doubleState
          ? 'Éveil✦'
          : 'Éveil'
        : phase === 'rupture'
          ? 'Rupture'
          : 'Démon');

  const pillColors =
    phase === 'mint'
      ? active
        ? 'border-emerald-500/55 bg-emerald-950/85 text-emerald-200'
        : 'border-white/[0.07] bg-obsidian-950/65 text-parchment-500 opacity-70'
      : phase === 'awakened'
        ? active
          ? 'border-orange-500/65 bg-orange-950/85 text-orange-200'
          : 'border-white/[0.07] bg-obsidian-950/65 text-parchment-500 opacity-70'
        : phase === 'rupture'
          ? 'border-blood-500/50 bg-blood-900/55 text-rose-200'
          : 'border-blood-500/55 bg-blood-900/75 text-rose-200';

  const headerColor =
    phase === 'mint'
      ? 'text-emerald-300'
      : phase === 'awakened'
        ? 'text-orange-300'
        : 'text-blood-400';

  const tooltipPopover = (
    <span className="pointer-events-none invisible absolute bottom-full left-0 z-50 mb-1.5 w-64 rounded-lg border border-gold-500/50 bg-obsidian-950/98 p-2.5 text-left font-sans text-[11px] font-normal leading-snug text-parchment-200 opacity-0 shadow-2xl transition-opacity duration-150 group-hover/pill:visible group-hover/pill:opacity-100">
      <span className={`flex items-center justify-between gap-1 font-mono text-[10px] font-bold ${headerColor}`}>
        <span className="inline-flex items-center gap-1">
          <PhaseIcon phase={phase} className="w-3 h-3" />
          {phaseTitle}
        </span>
        {phase !== 'rupture' && phase !== 'enemy' && (
          <span
            className={`rounded px-1 py-0.2 text-[9px] ${
              active
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-obsidian-800 text-parchment-400'
            }`}
          >
            {active ? 'ACTIF' : 'VERROUILLÉ'}
          </span>
        )}
      </span>
      <span className="mt-1.5 block text-parchment-100">{desc}</span>
      {extraNote && (
        <span className="mt-1.5 flex items-center gap-1 border-t border-white/10 pt-1 text-[10px] text-gold-200">
          <Sparkles className="w-3 h-3 shrink-0 text-orange-300" />
          <span>Bonus de Flux à l’Éveil : {extraNote}</span>
        </span>
      )}
    </span>
  );

  if (expanded) {
    return (
      <div
        className={`group/pill relative flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-md border px-2 py-1 text-[10.5px] transition ${pillColors}`}
        title={`${phaseTitle} : ${desc}${extraNote ? ` · ${extraNote}` : ''}`}
      >
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-black/35 px-1 py-0.5 font-mono text-[8.5px] uppercase tracking-wider opacity-90">
            <PhaseIcon phase={phase} className="w-2.5 h-2.5" />
            {shortPhaseBadge}
          </span>
          <span className="shrink-0 whitespace-nowrap font-mono font-bold">
            <AbilityLabelContent ability={ability} />
          </span>
        </div>
        <span className="min-w-0 truncate text-right font-sans text-[10px] opacity-90">
          {micro}
        </span>
        {tooltipPopover}
      </div>
    );
  }

  return (
    <span
      className={`group/pill relative inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold transition ${pillColors}`}
      title={`${phaseTitle} : ${desc}${extraNote ? ` · ${extraNote}` : ''}`}
    >
      {prefixLabel && (
        <span className="inline-flex items-center gap-0.5 opacity-85">
          <PhaseIcon phase={phase} className="w-2.5 h-2.5" />
          {prefixLabel} ·
        </span>
      )}
      <AbilityLabelContent ability={ability} />
      {tooltipPopover}
    </span>
  );
};
