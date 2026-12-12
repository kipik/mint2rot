import type { AbilityKeyword, AbilityPhase, RelicAbility } from './types';

export interface KeywordMeta {
  id: AbilityKeyword;
  name: string;
  shortSummary: string;
  codexDescription: string;
  enemyShared: boolean;
  accentClass: string;
}

export const KEYWORD_META: Record<AbilityKeyword, KeywordMeta> = {
  egide: {
    id: 'egide',
    name: 'Égide',
    shortSummary: 'Réduit l’usure de la relique et de ses voisines adjacentes.',
    codexDescription:
      'Réduit l’usure brute subie par cette relique et par les reliques alliées actives sur les sommets adjacents de la valeur indiquée (avant la Gaine).',
    enemyShared: false,
    accentClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/60',
  },
  ancre: {
    id: 'ancre',
    name: 'Ancre',
    shortSummary: 'Freine le recul des jauges intérieures alimentées.',
    codexDescription:
      'Sur chaque point intérieur où cette relique envoie du flux, réduit la poussée nette adverse qui tenterait de faire reculer la jauge (jusqu’à 0).',
    enemyShared: true,
    accentClass: 'text-amber-300 border-amber-500/40 bg-amber-950/60',
  },
  perce_sceau: {
    id: 'perce_sceau',
    name: 'Perce-Sceau',
    shortSummary: 'Ignore l’Opposition élémentaire et Sceau Falsifié.',
    codexDescription:
      'Annule les pénalités d’Opposition élémentaire (-1 Flux et +3 Usure) et immunise les liens de cette relique contre la Transgression Sceau Falsifié.',
    enemyShared: true,
    accentClass: 'text-orange-300 border-orange-500/40 bg-orange-950/60',
  },
  transmutation: {
    id: 'transmutation',
    name: 'Transmutation',
    shortSummary: 'Convertit ses Oppositions en Affinités et ignore l’Inversion.',
    codexDescription:
      'Transforme toute Opposition élémentaire en Affinité amicale (+1 Flux, 0 sur-usure) et ignore la Transgression Inversion de Flux de la Tisserande.',
    enemyShared: false,
    accentClass: 'text-ether-300 border-ether-500/40 bg-ether-900/50',
  },
  symbiose: {
    id: 'symbiose',
    name: 'Symbiose',
    shortSummary: 'Renforce le flux actif des reliques alliées adjacentes.',
    codexDescription:
      'Octroie un bonus de Flux sur chaque lien actif des reliques alliées (ou démoniaques si portée par un ennemi) posées sur les deux sommets adjacents.',
    enemyShared: true,
    accentClass: 'text-sky-300 border-sky-500/40 bg-sky-950/60',
  },
  miroir: {
    id: 'miroir',
    name: 'Miroir',
    shortSummary: 'En Friction, copie une partie du flux adverse sur ses liens.',
    codexDescription:
      'Face à une relique adverse sur le même sommet, copie jusqu’à X points du flux adverse (calculé avant Miroir pour éviter toute boucle) sur chaque lien actif.',
    enemyShared: true,
    accentClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/60',
  },
  osmose: {
    id: 'osmose',
    name: 'Osmose',
    shortSummary: 'Restaure de l’Intégrité aux reliques alliées adjacentes.',
    codexDescription:
      'À la résolution du tour, répare les reliques alliées actives et survivantes sur les sommets adjacents (jusqu’à leur Intégrité maximale).',
    enemyShared: false,
    accentClass: 'text-teal-300 border-teal-500/40 bg-teal-950/60',
  },
  purge: {
    id: 'purge',
    name: 'Purge',
    shortSummary: 'Retire la Souillure sur soi et ses voisines adjacentes.',
    codexDescription:
      'À la résolution, dissipe la Souillure accumulée sur cette relique et ses voisines adjacentes.',
    enemyShared: false,
    accentClass: 'text-lime-300 border-lime-500/40 bg-lime-950/60',
  },
  fiel: {
    id: 'fiel',
    name: 'Fiel',
    shortSummary: 'Convertit la Souillure en Flux (ou inflige Souillure côté Démon).',
    codexDescription:
      'Côté joueur : gagne +X Flux sur ses liens actifs par pile de Souillure portée par elle-même ou ses voisines adjacentes. Côté Démon : en Friction, inflige +X Souillure.',
    enemyShared: true,
    accentClass: 'text-purple-300 border-purple-500/40 bg-purple-950/60',
  },
  siphon: {
    id: 'siphon',
    name: 'Siphon',
    shortSummary: 'Inflige des dégâts directs de Cohésion sous condition.',
    codexDescription:
      'Inflige des dégâts directs à la Cohésion adverse (1×/tour/relique) en Friction ou sous contrôle d’un point alimenté. Côté Démon : frappe en Friction face à une relique active.',
    enemyShared: true,
    accentClass: 'text-blood-400 border-blood-500/50 bg-blood-900/50',
  },
  baume: {
    id: 'baume',
    name: 'Baume',
    shortSummary: 'Restaure de la Cohésion astrale au Démonologiste.',
    codexDescription:
      'Soigne la Cohésion du joueur (jusqu’au maximum). En phase Scellée (Mint), requiert un Maintien pur et est limité à 1×/duel ; en Rupture, est inconditionnel.',
    enemyShared: false,
    accentClass: 'text-emerald-200 border-emerald-400/50 bg-emerald-950/70',
  },
  alchimie: {
    id: 'alchimie',
    name: 'Alchimie',
    shortSummary: 'Distille de l’Essence ou de la Poudre d’Or pendant le duel.',
    codexDescription:
      'Ajoute de l’Essence ou de la Poudre d’Or au butin d’expédition si la relique est active en Pression ou en Friction (limité à 2×/duel par relique).',
    enemyShared: false,
    accentClass: 'text-gold-300 border-gold-500/50 bg-gold-600/20',
  },
  martyre: {
    id: 'martyre',
    name: 'Martyre',
    shortSummary: 'À la Rupture, frappe directement la Cohésion du Démon.',
    codexDescription:
      'Effet de Rupture : lorsque la relique se brise, inflige immédiatement des dégâts directs à la Cohésion ennemie.',
    enemyShared: false,
    accentClass: 'text-rose-300 border-rose-500/50 bg-rose-950/60',
  },
  elan: {
    id: 'elan',
    name: 'Élan',
    shortSummary: 'À la Rupture, octroie +PA et réinitialise le Grimoire.',
    codexDescription:
      'Effet de Rupture : lorsque la relique se brise, accorde des PA bonus au tour suivant et annule la récupération des cartes repliées.',
    enemyShared: false,
    accentClass: 'text-amber-200 border-amber-400/50 bg-amber-950/60',
  },
  heritage: {
    id: 'heritage',
    name: 'Héritage',
    shortSummary: 'À la Rupture, soigne et gaine les autres reliques déployées.',
    codexDescription:
      'Effet de Rupture : lorsque la relique se brise, restaure de l’Intégrité et ajoute une Gaine (+10 bouclier) à toutes les autres reliques déployées.',
    enemyShared: false,
    accentClass: 'text-gold-200 border-gold-400/50 bg-obsidian-850',
  },
  recolte: {
    id: 'recolte',
    name: 'Récolte',
    shortSummary: 'À la Rupture, libère un trésor de ressources d’Atelier.',
    codexDescription:
      'Effet de Rupture : lorsque la relique se brise, ajoute immédiatement de la Poudre d’Or ou de l’Essence (et parfois +1 Fragment) au butin de l’expédition.',
    enemyShared: false,
    accentClass: 'text-yellow-300 border-yellow-500/50 bg-yellow-950/50',
  },
};

export function getOrderedKeywords(): KeywordMeta[] {
  return Object.values(KEYWORD_META);
}

export function formatAbilityLabel(ability: RelicAbility): string {
  const meta = KEYWORD_META[ability.keyword];
  const val = ability.value;
  switch (ability.keyword) {
    case 'perce_sceau':
    case 'transmutation':
      return meta.name;
    case 'alchimie': {
      const resLabel = ability.resource === 'goldPowder' ? 'Or' : 'Ess.';
      return `${meta.name} +${val ?? 0} ${resLabel}`;
    }
    case 'recolte': {
      const resLabel = ability.resource === 'goldPowder' ? 'Or' : 'Ess.';
      const frag = ability.extraFragment ? ' +1 Frg' : '';
      return `${meta.name} +${val ?? 0} ${resLabel}${frag}`;
    }
    default:
      return val !== undefined ? `${meta.name} ${val}` : meta.name;
  }
}

export function formatAbilityDescription(
  ability: RelicAbility,
  phase: AbilityPhase | 'enemy' = 'mint'
): string {
  const val = ability.value ?? 0;
  const isEnemy = phase === 'enemy';

  switch (ability.keyword) {
    case 'egide':
      return `Réduit l’usure subie par cette relique et ses voisines adjacentes de -${val}.`;
    case 'ancre':
      return `Sur chaque point intérieur alimenté, réduit le recul de jauge adverse de ${val}.`;
    case 'perce_sceau':
      return isEnemy
        ? 'Ignore les pénalités d’Opposition élémentaire (-1 Flux, +3 Usure).'
        : 'Ignore les pénalités d’Opposition élémentaire et Sceau Falsifié.';
    case 'transmutation':
      return 'Convertit ses Oppositions en Affinités (+1 Flux, 0 sur-usure) et ignore Inversion de Flux.';
    case 'symbiose':
      return isEnemy
        ? `Octroie +${val} Flux aux reliques démoniaques sur les sommets adjacents.`
        : `Octroie +${val} Flux aux reliques alliées sur les sommets adjacents.`;
    case 'miroir':
      return `En Friction, copie jusqu’à +${val} du flux adverse sur chaque lien actif.`;
    case 'osmose':
      return `À la résolution, restaure +${val} Intégrité aux reliques alliées actives adjacentes.`;
    case 'purge':
      return `À la résolution, retire ${val} pile(s) de Souillure sur soi et ses voisines adjacentes.`;
    case 'fiel':
      return isEnemy
        ? `En Friction, inflige +${val} Souillure à la relique alliée active.`
        : `+${val} Flux sur ses liens actifs par pile de Souillure sur soi ou ses voisines adjacentes.`;
    case 'siphon':
      if (isEnemy) {
        return `En Friction face à une relique alliée active, inflige ${val} dégât direct à votre Cohésion.`;
      }
      return ability.condition === 'control'
        ? `Si elle contrôle au moins un point alimenté, inflige ${val} dégât direct au démon.`
        : `En Friction, inflige ${val} dégât direct à la Cohésion du démon.`;
    case 'baume':
      if (phase === 'rupture') {
        return ability.purgeSquadOnBreak
          ? `Rupture : restaure +${val} Cohésion astrale et retire 1 Souillure aux autres reliques déployées.`
          : `Rupture : restaure +${val} Cohésion astrale.`;
      }
      return `En Maintien pur, restaure +${val} Cohésion astrale (max ${ability.maxUsesPerDuel ?? 1}×/duel).`;
    case 'alchimie': {
      const resLabel = ability.resource === 'goldPowder' ? 'Poudre d’Or' : 'Essence';
      const condLabel =
        ability.condition === 'friction'
          ? 'en Friction'
          : 'en Pression ou Friction';
      return `Distille +${val} ${resLabel} ${condLabel} (max ${ability.maxUsesPerDuel ?? 2}×/duel).`;
    }
    case 'martyre':
      return `Rupture : inflige immédiatement ${val} dégâts directs à la Cohésion du démon.`;
    case 'elan':
      return `Rupture : octroie +${val} PA au tour suivant et réinitialise les récupérations du Grimoire.`;
    case 'heritage':
      return `Rupture : restaure +${val} Intégrité et ajoute une Gaine (+10) aux autres reliques déployées.`;
    case 'recolte': {
      const resLabel = ability.resource === 'goldPowder' ? 'Poudre d’Or' : 'Essence';
      const frag = ability.extraFragment ? ' et +1 Fragment' : '';
      return `Rupture : ajoute +${val} ${resLabel}${frag} au butin de l’expédition.`;
    }
  }
}
