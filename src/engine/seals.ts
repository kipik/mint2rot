import { RELIC_TEMPLATES } from './relics';
import type {
  AchievementId,
  CampaignState,
  DemonologistSealId,
  RelicInstance,
} from './types';

export interface DemonologistSealDef {
  id: DemonologistSealId;
  name: string;
  epithet: string;
  summary: string;
  unlockRequirement: string;
  starter: boolean;
  linkedAchievementId?: AchievementId;
  accentClass: string;
}

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  rewardSealId?: DemonologistSealId;
}

export const DEMONOLOGIST_SEALS: Record<
  DemonologistSealId,
  DemonologistSealDef
> = {
  'sceau-pentacle': {
    id: 'sceau-pentacle',
    name: 'Sceau du Pentacle',
    epithet: 'Géométrie Souveraine',
    summary:
      'La Résonance du Pentacle (≥ 3 territoires dominés) inflige +2 dégâts bonus au démon (au lieu de +1).',
    unlockRequirement: 'Débloqué dès l’initiation.',
    starter: true,
    accentClass: 'border-gold-500/50 bg-gold-500/15 text-gold-200',
  },
  'sceau-orfevre': {
    id: 'sceau-orfevre',
    name: 'Sceau de l’Alchimiste',
    epithet: 'Cire Hermétique',
    summary:
      'Au début de chaque duel, toutes vos reliques intactes reçoivent gratuitement une légère Gaine protectrice.',
    unlockRequirement: 'Débloqué dès l’initiation.',
    starter: true,
    accentClass: 'border-sky-500/50 bg-sky-950/50 text-sky-200',
  },
  'sceau-braise': {
    id: 'sceau-braise',
    name: 'Sceau de Cendre Ardente',
    epithet: 'Entaille Gratuite',
    summary:
      'La 1re Scarification de chaque duel coûte 0 Rite, et vos reliques Éveillées s’usent moins vite en combat.',
    unlockRequirement: 'Haut Fait : Premier Fendillement (Éveiller une relique).',
    starter: false,
    linkedAchievementId: 'premier-eveil',
    accentClass: 'border-orange-500/55 bg-orange-950/50 text-orange-200',
  },
  'sceau-kintsugi': {
    id: 'sceau-kintsugi',
    name: 'Sceau de Chrysopée',
    epithet: 'Or Philosophal Souple',
    summary:
      'Vos reliques sublimées à l’Or Philosophal ignorent la fragilité rigide en Pression et en Friction.',
    unlockRequirement: 'Haut Fait : Chrysopée Accomplie (Sublimer une relique à l’Or Philosophal).',
    starter: false,
    linkedAchievementId: 'maitre-kintsugi',
    accentClass: 'border-amber-400/60 bg-amber-950/45 text-amber-200',
  },
  'sceau-martyr': {
    id: 'sceau-martyr',
    name: 'Sceau du Martyre',
    epithet: 'Éclats Vengeurs',
    summary:
      'Chaque Rupture d’une relique alliée inflige +2 dégâts directs supplémentaires au démon et distille +15 Essence.',
    unlockRequirement: 'Haut Fait : Paradoxe Brisé (Subir une Rupture ou obtenir 1 Fragment).',
    starter: false,
    linkedAchievementId: 'premiere-rupture',
    accentClass: 'border-blood-500/60 bg-blood-900/45 text-rose-200',
  },
  'sceau-archiviste': {
    id: 'sceau-archiviste',
    name: 'Sceau de l’Archiviste',
    epithet: 'Ouverture Totale',
    summary:
      'Au Tour 1 de chaque duel, gagnez +1 Rite bonus (4 Rites) et toutes vos reliques intactes sont prêtes immédiatement.',
    unlockRequirement: 'Haut Fait : Dompteur du Néant (Triompher du Quatrième Cercle).',
    starter: false,
    linkedAchievementId: 'conquerant-abime',
    accentClass: 'border-ether-400/60 bg-ether-900/45 text-ether-200',
  },
};

export const ALL_SEALS_ORDERED: DemonologistSealDef[] = [
  DEMONOLOGIST_SEALS['sceau-pentacle'],
  DEMONOLOGIST_SEALS['sceau-orfevre'],
  DEMONOLOGIST_SEALS['sceau-braise'],
  DEMONOLOGIST_SEALS['sceau-kintsugi'],
  DEMONOLOGIST_SEALS['sceau-martyr'],
  DEMONOLOGIST_SEALS['sceau-archiviste'],
];

export const STARTER_SEAL_IDS: DemonologistSealId[] = ALL_SEALS_ORDERED.filter(
  (s) => s.starter
).map((s) => s.id);

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'premier-eveil',
    title: 'Premier Fendillement',
    description: 'Éveiller une relique en fissurant ou en entaillant son sceau.',
    rewardSealId: 'sceau-braise',
  },
  {
    id: 'premiere-rupture',
    title: 'Paradoxe Brisé',
    description: 'Briser une relique au combat ou récupérer un Fragment.',
    rewardSealId: 'sceau-martyr',
  },
  {
    id: 'maitre-kintsugi',
    title: 'Chrysopée Accomplie',
    description: 'Sublimer une relique fissurée avec l’Or Philosophal au Sanctum ou en Sanctuaire.',
    rewardSealId: 'sceau-kintsugi',
  },
  {
    id: 'premier-cercle',
    title: 'Baptême des Enfers',
    description: 'Vaincre votre premier Démon Gardien dans les Cercles.',
  },
  {
    id: 'conquerant-abime',
    title: 'Dompteur du Néant',
    description: 'Triompher d’une expédition complète à travers les Quatre Cercles.',
    rewardSealId: 'sceau-archiviste',
  },
  {
    id: 'chasseur-demons',
    title: 'Grand Inquisiteur',
    description: 'Vaincre au moins 6 Démons différents du Bestiaire.',
  },
  {
    id: 'bestiaire-complet',
    title: 'Maître du Bestiaire',
    description: 'Vaincre les 8 Démons Gardiens des Quatre Cercles.',
  },
  {
    id: 'collectionneur',
    title: 'Archiviste Suprême',
    description: `Rassembler les ${RELIC_TEMPLATES.length} modèles uniques de Reliques dans votre collection.`,
  },
  {
    id: 'serment-sang',
    title: 'Premier Serment',
    description: 'Triompher des Quatre Cercles sous le Pacte I ou supérieur.',
  },
  {
    id: 'eclipse-totale',
    title: 'Souverain de l’Éclipse',
    description: 'Triompher des Quatre Cercles sous le Pacte III ou supérieur.',
  },
];

function collectAllKnownRelics(campaign: CampaignState): RelicInstance[] {
  const list = [...Object.values(campaign.collection)];
  if (campaign.activeExpedition) {
    list.push(...Object.values(campaign.activeExpedition.expeditionRelics));
    if (campaign.activeExpedition.activeDuel) {
      list.push(
        ...Object.values(campaign.activeExpedition.activeDuel.relics)
      );
    }
  }
  return list;
}

/**
 * Evaluates all deterministic achievement & seal unlock conditions on a CampaignState,
 * preserving previously unlocked items and granting newly met ones automatically.
 */
export function syncAchievementsAndSeals(
  campaign: CampaignState
): CampaignState {
  const unlockedAch = new Set<AchievementId>(
    campaign.unlockedAchievements ?? []
  );
  const unlockedSeals = new Set<DemonologistSealId>([
    ...STARTER_SEAL_IDS,
    ...(campaign.unlockedSeals ?? []),
  ]);

  const allRelics = collectAllKnownRelics(campaign);
  const uniqueTemplates = new Set(
    Object.values(campaign.collection).map((r) => r.templateId)
  ).size;
  const defeatedCount = (campaign.defeatedDemons ?? []).length;
  const highestCleared = campaign.highestClearedPact ?? -1;

  const hasAwakened = allRelics.some(
    (r) =>
      r.gilded ||
      (r.integrity > 0 && r.integrity <= 50) ||
      r.scars.some(
        (s) => s.kind === 'awakening' || s.kind === 'scarification'
      )
  );
  if (hasAwakened) unlockedAch.add('premier-eveil');

  const hasRupture =
    campaign.resources.fragments > 0 ||
    (campaign.activeExpedition?.unsecuredLoot.fragments ?? 0) > 0 ||
    allRelics.some(
      (r) =>
        r.broken ||
        r.scars.some(
          (s) => s.kind === 'fracture' || s.kind === 'reconstruction'
        )
    );
  if (hasRupture) unlockedAch.add('premiere-rupture');

  const hasKintsugi = allRelics.some(
    (r) => r.gilded || r.scars.some((s) => s.kind === 'kintsugi')
  );
  if (hasKintsugi) unlockedAch.add('maitre-kintsugi');

  if (defeatedCount >= 1 || campaign.expeditionsCompleted >= 1) {
    unlockedAch.add('premier-cercle');
  }

  if (highestCleared >= 0) {
    unlockedAch.add('conquerant-abime');
  }

  if (defeatedCount >= 6) {
    unlockedAch.add('chasseur-demons');
  }

  if (defeatedCount >= 8) {
    unlockedAch.add('bestiaire-complet');
  }

  if (uniqueTemplates >= RELIC_TEMPLATES.length) {
    unlockedAch.add('collectionneur');
  }

  if (highestCleared >= 1) {
    unlockedAch.add('serment-sang');
  }

  if (highestCleared >= 3) {
    unlockedAch.add('eclipse-totale');
  }

  for (const ach of ACHIEVEMENTS) {
    if (unlockedAch.has(ach.id) && ach.rewardSealId) {
      unlockedSeals.add(ach.rewardSealId);
    }
  }

  const nextAchArr = ACHIEVEMENTS.filter((a) => unlockedAch.has(a.id)).map(
    (a) => a.id
  );
  const nextSealsArr = ALL_SEALS_ORDERED.filter((s) =>
    unlockedSeals.has(s.id)
  ).map((s) => s.id);

  const selectedSealId = unlockedSeals.has(campaign.selectedSealId)
    ? campaign.selectedSealId
    : 'sceau-pentacle';

  return {
    ...campaign,
    unlockedAchievements: nextAchArr,
    unlockedSeals: nextSealsArr,
    selectedSealId,
  };
}
