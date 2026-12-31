import type { AbilityKeyword, AbilityPhase, RelicAbility } from './types';

export interface KeywordMeta {
  id: AbilityKeyword;
  name: string;
  /** Ultra-concise plain-French formula shown directly on cards & tooltips */
  plainHint: string;
  shortSummary: string;
  codexDescription: string;
  /** Category for visual grouping and board interaction cues */
  category: 'synergy' | 'flux' | 'combat' | 'sustain' | 'rupture';
  /** Whether this ability interacts with adjacent allies on the exterior ring */
  affectsNeighbors?: boolean;
  enemyShared: boolean;
  accentClass: string;
}

export const KEYWORD_META: Record<AbilityKeyword, KeywordMeta> = {
  egide: {
    id: 'egide',
    name: 'Égide',
    plainHint: 'Bouclier voisin : atténue l’usure (soi & voisins)',
    shortSummary: 'Atténue l’usure subie par cette relique et ses 2 voisines.',
    codexDescription:
      'Protection de groupe : atténue l’usure subie chaque tour par cette relique et par vos reliques actives posées sur les 2 emplacements voisins (avant la Gaine).',
    category: 'synergy',
    affectsNeighbors: true,
    enemyShared: false,
    accentClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/60',
  },
  ancre: {
    id: 'ancre',
    name: 'Ancre',
    plainHint: 'Anti-recul : empêche la jauge de reculer',
    shortSummary: 'Freine le recul des jauges intérieures alimentées.',
    codexDescription:
      'Défense de territoire : sur chaque territoire où cette relique envoie du Flux, réduit la poussée ennemie qui ferait reculer la jauge.',
    category: 'flux',
    enemyShared: true,
    accentClass: 'text-amber-300 border-amber-500/40 bg-amber-950/60',
  },
  perce_sceau: {
    id: 'perce_sceau',
    name: 'Perce-Sceau',
    plainHint: 'Ignore les malus d’élément opposé et les pièges',
    shortSummary: 'Ignore l’Opposition élémentaire (-1 Flux) et les pièges.',
    codexDescription:
      'Passe-partout : annule les malus d’Opposition élémentaire et immunise contre Sceau Falsifié, Oubli et Pendule.',
    category: 'flux',
    enemyShared: true,
    accentClass: 'text-orange-300 border-orange-500/40 bg-orange-950/60',
  },
  transmutation: {
    id: 'transmutation',
    name: 'Transmutation',
    plainHint: 'Transforme un élément opposé en bonus (+1 Flux)',
    shortSummary: 'Convertit ses Oppositions en Affinités (+1 Flux) et ignore l’Inversion.',
    codexDescription:
      'Alchimie élémentaire : transforme toute Opposition élémentaire en Affinité favorable (+1 Flux, aucune sur-usure) et ignore l’Inversion de Flux.',
    category: 'flux',
    enemyShared: false,
    accentClass: 'text-ether-300 border-ether-500/40 bg-ether-900/50',
  },
  symbiose: {
    id: 'symbiose',
    name: 'Symbiose',
    plainHint: 'Boost voisin : donne +Flux aux reliques voisines',
    shortSummary: 'Augmente la puissance (Flux) des reliques alliées adjacentes.',
    codexDescription:
      'Synergie de position : octroie un bonus de Flux sur chaque lien actif des reliques alliées (ou ennemies côté démon) posées sur les 2 emplacements adjacents.',
    category: 'synergy',
    affectsNeighbors: true,
    enemyShared: true,
    accentClass: 'text-sky-300 border-sky-500/40 bg-sky-950/60',
  },
  miroir: {
    id: 'miroir',
    name: 'Miroir',
    plainHint: 'En Choc face-à-face : copie le Flux de l’ennemi',
    shortSummary: 'En Friction (face à un ennemi), copie une partie de son Flux.',
    codexDescription:
      'Riposte : face à une relique adverse sur le même emplacement (Friction), copie jusqu’à X points du Flux ennemi sur chacun de ses liens actifs.',
    category: 'combat',
    enemyShared: true,
    accentClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/60',
  },
  osmose: {
    id: 'osmose',
    name: 'Osmose',
    plainHint: 'Soin voisin : referme les fissures des voisines',
    shortSummary: 'Referme les fissures des reliques alliées adjacentes en fin de tour.',
    codexDescription:
      'Soin de proximité : en fin de tour, referme partiellement les fissures de vos reliques actives sur les 2 emplacements voisins.',
    category: 'synergy',
    affectsNeighbors: true,
    enemyShared: false,
    accentClass: 'text-teal-300 border-teal-500/40 bg-teal-950/60',
  },
  purge: {
    id: 'purge',
    name: 'Purge',
    plainHint: 'Nettoyage : retire la Souillure (soi & voisins)',
    shortSummary: 'Retire la Souillure (poison) sur soi et ses voisines adjacentes.',
    codexDescription:
      'Purification : en fin de tour, retire la Souillure (poison d’usure) accumulée sur cette relique et ses 2 voisines adjacentes.',
    category: 'synergy',
    affectsNeighbors: true,
    enemyShared: false,
    accentClass: 'text-lime-300 border-lime-500/40 bg-lime-950/60',
  },
  fiel: {
    id: 'fiel',
    name: 'Fiel',
    plainHint: 'Convertit la Souillure en +Flux (Démon : empoisonne)',
    shortSummary: 'Transforme la Souillure en bonus de Flux (côté Démon : inflige Souillure).',
    codexDescription:
      'Côté joueur : gagne +X Flux par pile de Souillure sur elle-même ou ses voisines. Côté Démon : en Friction face-à-face, inflige +X Souillure (ronge la relique chaque tour).',
    category: 'combat',
    affectsNeighbors: true,
    enemyShared: true,
    accentClass: 'text-purple-300 border-purple-500/40 bg-purple-950/60',
  },
  siphon: {
    id: 'siphon',
    name: 'Siphon',
    plainHint: 'Attaque directe : retire de la Cohésion (Vie)',
    shortSummary: 'Inflige des dégâts directs à la Cohésion (Vie) adverse.',
    codexDescription:
      'Frappe directe : retire directement de la Cohésion (Vie) à l’adversaire en Friction (face à un ennemi) ou en dominant un territoire alimenté.',
    category: 'combat',
    enemyShared: true,
    accentClass: 'text-blood-400 border-blood-500/50 bg-blood-900/50',
  },
  baume: {
    id: 'baume',
    name: 'Baume',
    plainHint: 'Soin vital : restaure votre Cohésion (Vie)',
    shortSummary: 'Soigne votre Cohésion astrale (vos points de Vie).',
    codexDescription:
      'Soin du Démonologiste : restaure votre Cohésion (Vie). En phase Scellée, s’active sur un foyer déjà conquis et calme (1×/duel) ; en Rupture, s’active immédiatement au bris.',
    category: 'sustain',
    enemyShared: false,
    accentClass: 'text-emerald-200 border-emerald-400/50 bg-emerald-950/70',
  },
  alchimie: {
    id: 'alchimie',
    name: 'Alchimie',
    plainHint: 'Butin en combat : génère Essence ou Poudre d’Or',
    shortSummary: 'Produit de l’Essence ou de la Poudre d’Or pendant le duel.',
    codexDescription:
      'Richesse : ajoute de l’Essence ou de la Poudre d’Or à votre butin si la relique combat activement (Pression ou Friction, max 2×/duel).',
    category: 'sustain',
    enemyShared: false,
    accentClass: 'text-gold-300 border-gold-500/50 bg-gold-600/20',
  },
  martyre: {
    id: 'martyre',
    name: 'Martyre',
    plainHint: 'Au bris : explosion de dégâts directs au Démon',
    shortSummary: 'À la Rupture (bris), blesse directement la Cohésion du Démon.',
    codexDescription:
      'Effet de Rupture (lorsque la relique se brise) : en se brisant, inflige immédiatement de lourds dégâts directs à la Cohésion (Vie) du Démon.',
    category: 'rupture',
    enemyShared: false,
    accentClass: 'text-rose-300 border-rose-500/50 bg-rose-950/60',
  },
  elan: {
    id: 'elan',
    name: 'Élan',
    plainHint: 'Au bris : donne +Rite(s) et réactive tout le Reliquaire',
    shortSummary: 'À la Rupture (bris), donne +Rite(s) au prochain tour et prépare le Reliquaire.',
    codexDescription:
      'Effet de Rupture (lorsque la relique se brise) : accorde des Rites supplémentaires au tour suivant et annule le temps d’attente des reliques repliées.',
    category: 'rupture',
    enemyShared: false,
    accentClass: 'text-amber-200 border-amber-400/50 bg-amber-950/60',
  },
  heritage: {
    id: 'heritage',
    name: 'Héritage',
    plainHint: 'Au bris : répare et gaine les alliées',
    shortSummary: 'À la Rupture (bris), soigne et protège toutes vos autres reliques en jeu.',
    codexDescription:
      'Effet de Rupture (lorsque la relique se brise) : referme les fissures et pose une Gaine protectrice sur toutes vos autres reliques déployées.',
    category: 'rupture',
    enemyShared: false,
    accentClass: 'text-gold-200 border-gold-400/50 bg-obsidian-850',
  },
  recolte: {
    id: 'recolte',
    name: 'Récolte',
    plainHint: 'Au bris : libère un gros trésor pour le Sanctum',
    shortSummary: 'À la Rupture (bris), ajoute un trésor d’Or, d’Essence ou de Fragment.',
    codexDescription:
      'Effet de Rupture (lorsque la relique se brise) : libère immédiatement une grande quantité de Poudre d’Or ou d’Essence (et parfois +1 Fragment bonus).',
    category: 'rupture',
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

/**
 * Ultra-concise plain-language summary (4–7 words) shown directly on cards
 * so players understand an ability without needing to hover every keyword.
 */
export function formatAbilityMicroSummary(
  ability: RelicAbility,
  phase: AbilityPhase | 'enemy' = 'mint'
): string {
  const val = ability.value ?? 0;
  const isEnemy = phase === 'enemy';

  switch (ability.keyword) {
    case 'egide':
      return `Atténue l’usure (soi & voisins)`;
    case 'ancre':
      return `-${val} recul sur ses territoires`;
    case 'perce_sceau':
      return 'Ignore élément opposé & pièges';
    case 'transmutation':
      return 'Élément opposé → +1 Flux';
    case 'symbiose':
      return `+${val} Flux aux voisines`;
    case 'miroir':
      return `En Choc : copie +${val} Flux ennemi`;
    case 'osmose':
      return `Referme les fissures des voisines`;
    case 'purge':
      return `-${val} Souillure (soi & voisins)`;
    case 'fiel':
      return isEnemy
        ? `En Choc : +${val} Souillure (poison)`
        : `+${val} Flux par Souillure proche`;
    case 'siphon':
      if (isEnemy) {
        return `En Choc : -${val} Cohésion (Vie)`;
      }
      return ability.condition === 'control'
        ? `Territoire conquis : -${val} Vie Démon`
        : `En Choc : -${val} Vie Démon`;
    case 'baume':
      if (phase === 'rupture') {
        return ability.purgeSquadOnBreak
          ? `Bris : +${val} Vie & -1 Souillure alliés`
          : `Bris : +${val} Cohésion (Vie)`;
      }
      return `Au calme : +${val} Cohésion (Vie)`;
    case 'alchimie': {
      const resLabel = ability.resource === 'goldPowder' ? 'Or' : 'Essence';
      return ability.condition === 'friction'
        ? `En Choc : +${val} ${resLabel}`
        : `En combat : +${val} ${resLabel}`;
    }
    case 'martyre':
      return `Bris : -${val} Cohésion (Vie Démon)`;
    case 'elan':
      return `Bris : +${val} ${val > 1 ? 'Rites' : 'Rite'} & Reliquaire prêt`;
    case 'heritage':
      return `Bris : répare & gaine les alliées`;
    case 'recolte': {
      const resLabel = ability.resource === 'goldPowder' ? 'Or' : 'Essence';
      const frag = ability.extraFragment ? ' +1 Frag.' : '';
      return `Bris : +${val} ${resLabel}${frag}`;
    }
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
      return `Bouclier de groupe : atténue l’usure subie par cette relique et vos reliques voisines.`;
    case 'ancre':
      return `Défense de jauge : sur chaque territoire alimenté, réduit le recul adverse de ${val}.`;
    case 'perce_sceau':
      return isEnemy
        ? 'Ignore les malus d’Opposition élémentaire.'
        : 'Ignore les malus d’Opposition élémentaire et les pièges du démon (Sceau Falsifié, Oubli, Pendule).';
    case 'transmutation':
      return 'Transforme tout élément opposé en bonus d’Affinité (+1 Flux, aucune sur-usure) et ignore l’Inversion.';
    case 'symbiose':
      return isEnemy
        ? `Donne +${val} Flux aux reliques démoniaques sur les 2 emplacements voisins.`
        : `Donne +${val} Flux à vos reliques posées sur les 2 emplacements voisins.`;
    case 'miroir':
      return `En Friction (face à un ennemi sur le même emplacement), copie jusqu’à +${val} de son Flux.`;
    case 'osmose':
      return `En fin de tour, referme les fissures de vos reliques actives sur les 2 emplacements voisins.`;
    case 'purge':
      return `En fin de tour, retire ${val} Souillure (corrosion) sur cette relique et ses 2 voisines.`;
    case 'fiel':
      return isEnemy
        ? `En Friction (face-à-face), inflige +${val} Souillure (ronge la relique chaque tour).`
        : `Gagne +${val} Flux sur ses liens par pile de Souillure présente sur elle ou ses voisines.`;
    case 'siphon':
      if (isEnemy) {
        return `En Friction (face-à-face), retire directement ${val} Cohésion (Vie) au joueur.`;
      }
      return ability.condition === 'control'
        ? `Si elle domine (≥ +2) un territoire qu’elle alimente, inflige ${val} dégât direct à la Cohésion (Vie) du démon.`
        : `En Friction (face à un ennemi), inflige ${val} dégât direct à la Cohésion (Vie) du démon.`;
    case 'baume':
      if (phase === 'rupture') {
        return ability.purgeSquadOnBreak
          ? `À la Rupture (au bris) : soigne +${val} Cohésion (Vie) et retire 1 Souillure aux autres reliques en jeu.`
          : `À la Rupture (au bris) : soigne immédiatement +${val} Cohésion (Vie).`;
      }
      return `En Maintien (territoire déjà conquis et sans menace ennemie), soigne +${val} Cohésion (Vie) (max ${ability.maxUsesPerDuel ?? 1}×/duel).`;
    case 'alchimie': {
      const resLabel = ability.resource === 'goldPowder' ? 'Poudre d’Or' : 'Essence';
      const condLabel =
        ability.condition === 'friction'
          ? 'en Friction (face à un ennemi)'
          : 'en combat actif (Pression ou Friction)';
      return `Produit +${val} ${resLabel} ${condLabel} (max ${ability.maxUsesPerDuel ?? 2}×/duel).`;
    }
    case 'martyre':
      return `À la Rupture (au bris) : explose et inflige immédiatement ${val} dégâts directs à la Cohésion (Vie) du démon.`;
    case 'elan':
      return `À la Rupture (au bris) : accorde +${val} ${val > 1 ? 'Rites' : 'Rite'} au prochain tour et réactive immédiatement les reliques du Reliquaire.`;
    case 'heritage':
      return `À la Rupture (au bris) : referme les fissures et pose une Gaine protectrice sur toutes vos autres reliques en jeu.`;
    case 'recolte': {
      const resLabel = ability.resource === 'goldPowder' ? 'Poudre d’Or' : 'Essence';
      const frag = ability.extraFragment ? ' et +1 Fragment' : '';
      return `À la Rupture (au bris) : ajoute +${val} ${resLabel}${frag} à votre butin.`;
    }
  }
}
