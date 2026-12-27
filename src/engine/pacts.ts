export const MAX_PACT_LEVEL = 5;

export interface PactModifierProfile {
  level: number;
  roman: string;
  name: string;
  epithet: string;
  ruleSummary: string;
  cumulativeRules: string[];
  lootBonusPercent: number;
  enemyCohesionMultiplier: number;
  extraPressureWear: number;
  extraFrictionWear: number;
  circle1DoubleDeploy: boolean;
  firstEnemyAwakened: boolean;
  playerMaxCohesionPenalty: number;
  interCircleHeal: number;
  turn3AutoExalt: boolean;
}

const INDIVIDUAL_RULES: Record<number, { roman: string; name: string; epithet: string; rule: string; lootBonus: number }> = {
  0: {
    roman: '0',
    name: 'Descente Initiatique',
    epithet: 'Sceaux Standards',
    rule: 'Conditions rituelles standard des Quatre Cercles.',
    lootBonus: 0,
  },
  1: {
    roman: 'I',
    name: 'Sceaux Alourdis',
    epithet: 'Premier Serment',
    rule: 'Les Démons de tous les Cercles ont +25 % de Cohésion maximale.',
    lootBonus: 15,
  },
  2: {
    roman: 'II',
    name: 'Pression Corrosive',
    epithet: 'Deuxième Serment',
    rule: 'La Pression active inflige +2 Usure supplémentaire aux reliques alliées.',
    lootBonus: 30,
  },
  3: {
    roman: 'III',
    name: 'Avant-Garde Démoniaque',
    epithet: 'Troisième Serment',
    rule: 'Dès le Cercle 1, le Démon déploie 2 reliques au Tour 1 (la première déjà Éveillée).',
    lootBonus: 45,
  },
  4: {
    roman: 'IV',
    name: 'Brume Stygienne',
    epithet: 'Quatrième Serment',
    rule: 'Cohésion astrale max réduite de 2 (8 max) et répit entre Cercles réduit à +1 Cohésion.',
    lootBonus: 60,
  },
  5: {
    roman: 'V',
    name: 'Éclipse Totale',
    epithet: 'Cinquième Serment',
    rule: 'La Friction inflige +2 Usure et, dès le Tour 3, le Démon exalte une relique (+1 Flux) chaque tour.',
    lootBonus: 80,
  },
};

export function clampPactLevel(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(MAX_PACT_LEVEL, Math.floor(level)));
}

export function getPactProfile(rawLevel: number): PactModifierProfile {
  const level = clampPactLevel(rawLevel);
  const meta = INDIVIDUAL_RULES[level];
  const cumulativeRules: string[] = [];
  for (let i = 1; i <= level; i += 1) {
    cumulativeRules.push(`Pacte ${INDIVIDUAL_RULES[i].roman} : ${INDIVIDUAL_RULES[i].rule}`);
  }

  return {
    level,
    roman: meta.roman,
    name: meta.name,
    epithet: meta.epithet,
    ruleSummary: meta.rule,
    cumulativeRules,
    lootBonusPercent: meta.lootBonus,
    enemyCohesionMultiplier: level >= 1 ? 1.25 : 1,
    extraPressureWear: level >= 2 ? 2 : 0,
    circle1DoubleDeploy: level >= 3,
    firstEnemyAwakened: level >= 3,
    playerMaxCohesionPenalty: level >= 4 ? 2 : 0,
    interCircleHeal: level >= 4 ? 1 : 2,
    extraFrictionWear: level >= 5 ? 2 : 0,
    turn3AutoExalt: level >= 5,
  };
}

export function scaleDemonCohesionForPact(baseCohesion: number, pactLevel: number): number {
  const profile = getPactProfile(pactLevel);
  return Math.ceil(baseCohesion * profile.enemyCohesionMultiplier);
}

export function scaleRewardForPact(baseAmount: number, pactLevel: number): number {
  const profile = getPactProfile(pactLevel);
  if (profile.lootBonusPercent <= 0) return baseAmount;
  return Math.round(baseAmount * (1 + profile.lootBonusPercent / 100));
}

export const ALL_PACT_PROFILES: PactModifierProfile[] = [0, 1, 2, 3, 4, 5].map((lvl) =>
  getPactProfile(lvl)
);
