import { cloneRelic } from './relics';
import { syncAchievementsAndSeals } from './seals';
import type { CampaignState, RelicInstance } from './types';

export interface InterCircleChoice {
  id: string;
  title: string;
  description: string;
  accent: 'gold' | 'emerald' | 'blood' | 'ether';
}

export interface InterCircleEvent {
  id: string;
  circle: number;
  title: string;
  subtitle: string;
  lore: string;
  choices: InterCircleChoice[];
}

export const INTER_CIRCLE_EVENT_POOLS: Record<number, InterCircleEvent[]> = {
  1: [
    {
      id: 'autel-soufre',
      circle: 1,
      title: 'L’Autel du Soufre',
      subtitle: 'Sanctuaire de Passage · Vers le Deuxième Cercle',
      lore: 'Une vasque d’airain fume au seuil du deuxième Cercle : on peut y entailler un sceau neuf pour en tirer de l’or, ou apaiser ses plaies.',
      choices: [
        {
          id: 'soufre-awaken',
          title: 'Entaille d’Or',
          description:
            'Entaille et éveille votre relique scellée la plus intacte, et ajoute +25 Poudre d’Or.',
          accent: 'gold',
        },
        {
          id: 'soufre-balm',
          title: 'Baume d’Encens',
          description:
            'Restaure +3 Cohésion astrale et retire toute la Souillure de l’escouade.',
          accent: 'emerald',
        },
        {
          id: 'soufre-sleeve',
          title: 'Scellement de Cire',
          description:
            'Enveloppe d’une Gaine protectrice la relique active la moins intacte.',
          accent: 'ether',
        },
      ],
    },
    {
      id: 'fontaine-mercure',
      circle: 1,
      title: 'La Fontaine de Mercure',
      subtitle: 'Bassin Alchimique · Vers le Deuxième Cercle',
      lore: 'Un filet de vif-argent coule d’une gargouille aveugle : il durcit les sceaux fissurés ou monnaie votre vitalité astrale.',
      choices: [
        {
          id: 'mercure-temper',
          title: 'Trempe Vif-Argent',
          description:
            'Enveloppe d’une Gaine protectrice vos 2 reliques intactes les plus abîmées.',
          accent: 'ether',
        },
        {
          id: 'mercure-blood',
          title: 'Reflet Sanguin',
          description:
            'Coûte 2 Cohésion (min. 1) et ajoute +40 Essence ainsi que +1 Fragment au butin.',
          accent: 'blood',
        },
        {
          id: 'mercure-wash',
          title: 'Ablution Argentée',
          description:
            'Referme les fissures de toutes vos reliques intactes et dissipe toute Souillure.',
          accent: 'emerald',
        },
      ],
    },
    {
      id: 'brasero-penitents',
      circle: 1,
      title: 'Le Brasero des Pénitents',
      subtitle: 'Chapelle Ardente · Vers le Deuxième Cercle',
      lore: 'Les braises sacrées réveillent la puissance enfouie sous la cire neuve ou offrent un répit chaleureux aux voyageurs.',
      choices: [
        {
          id: 'brasero-double-awaken',
          title: 'Baptême des Braises',
          description:
            'Entaille et éveille jusqu’à 2 reliques encore Scellées, et ajoute +35 Essence.',
          accent: 'gold',
        },
        {
          id: 'brasero-vigil',
          title: 'Veillée Pieuse',
          description:
            'Restaure +4 Cohésion astrale avant d’aborder le deuxième Cercle.',
          accent: 'emerald',
        },
        {
          id: 'brasero-ash-gold',
          title: 'Cendres Dorées',
          description:
            'Ajoute +32 Poudre d’Or au butin, mais inflige +1 Souillure à votre relique la plus saine.',
          accent: 'blood',
        },
      ],
    },
  ],
  2: [
    {
      id: 'scriptorium-fendu',
      circle: 2,
      title: 'Le Scriptorium Fendu',
      subtitle: 'Archives Souterraines · Vers le Troisième Cercle',
      lore: 'Des tables d’ivoire fêlées proposent des pactes d’encre et d’or avant d’affronter le gardien du troisième Cercle.',
      choices: [
        {
          id: 'scriptorium-mend',
          title: 'Transfusion Philosophale',
          description:
            'Coûte 2 Cohésion (min. 1) et referme largement les fissures de toutes vos reliques intactes.',
          accent: 'emerald',
        },
        {
          id: 'scriptorium-greed',
          title: 'Pacte de Cupidité',
          description:
            'Ajoute +45 Essence et +30 Poudre d’Or au butin, mais inflige +1 Souillure à l’escouade.',
          accent: 'gold',
        },
        {
          id: 'scriptorium-reforge',
          title: 'Suture d’Urgence',
          description:
            'Répare une relique brisée en état d’Éveil (ou enveloppe d’une Gaine protectrice la première relique éveillée).',
          accent: 'ether',
        },
      ],
    },
    {
      id: 'ossuaire-reliquaires',
      circle: 2,
      title: 'L’Ossuaire des Reliquaires',
      subtitle: 'Crypte des Sceaux · Vers le Troisième Cercle',
      lore: 'Des milliers de montures brisées tapissent la voûte : on peut y prélever une pièce saine pour ressusciter un talisman détruit.',
      choices: [
        {
          id: 'ossuaire-graft',
          title: 'Greffe d’Ivoire',
          description:
            'Fragilise votre relique la plus saine pour réparer une relique brisée (ou renforcer la plus abîmée d’une épaisse Gaine).',
          accent: 'ether',
        },
        {
          id: 'ossuaire-plunder',
          title: 'Pillage Funéraire',
          description:
            'Coûte 2 Cohésion (min. 1) et ajoute +1 Fragment ainsi que +45 Essence au butin.',
          accent: 'blood',
        },
        {
          id: 'ossuaire-rest',
          title: 'Silence du Caveau',
          description:
            'Restaure +3 Cohésion astrale et retire toute la Souillure de l’escouade.',
          accent: 'emerald',
        },
      ],
    },
    {
      id: 'miroir-parjures',
      circle: 2,
      title: 'Le Miroir des Parjures',
      subtitle: 'Galerie des Reflets · Vers le Troisième Cercle',
      lore: 'Une glace d’obsidienne sans tain protège les talismans déjà fendus mais fissure implacablement ce qui est encore immaculé.',
      choices: [
        {
          id: 'parjure-veil',
          title: 'Voile d’Argent',
          description:
            'Enveloppe d’une Gaine protectrice toutes vos reliques Éveillées ou sublimées à l’Or Philosophal.',
          accent: 'ether',
        },
        {
          id: 'parjure-distill',
          title: 'Distillation Noire',
          description:
            'Ajoute +55 Essence au butin, mais entaille toutes vos reliques encore Scellées.',
          accent: 'blood',
        },
        {
          id: 'parjure-balance',
          title: 'Harmonie du Verre',
          description:
            'Apaise les fissures de votre relique intacte la plus abîmée et ajoute +25 Poudre d’Or.',
          accent: 'gold',
        },
      ],
    },
  ],
  3: [
    {
      id: 'balance-or-noir',
      circle: 3,
      title: 'La Balance d’Or Noir',
      subtitle: 'Parvis du Néant · Vers le Quatrième Cercle',
      lore: 'Avant le gardien final, la Balance exige un dernier tribut ou consacre votre relique la plus éprouvée.',
      choices: [
        {
          id: 'balance-respite',
          title: 'Souffle Astral',
          description:
            'Restaure +4 Cohésion astrale et referme les fissures de toutes vos reliques intactes.',
          accent: 'emerald',
        },
        {
          id: 'balance-gild',
          title: 'Bénédiction de Chrysopée',
          description:
            'Sublime gratuitement à l’Or Philosophal votre relique Éveillée la plus abîmée (ou pose une Gaine protectrice).',
          accent: 'gold',
        },
        {
          id: 'balance-fragments',
          title: 'Offrande de Fragments',
          description:
            'Ajoute +2 Fragments et +40 Poudre d’Or au butin non sécurisé.',
          accent: 'blood',
        },
      ],
    },
    {
      id: 'forge-eclipse',
      circle: 3,
      title: 'L’Athanor de l’Éclipse',
      subtitle: 'Fourneau Solaire Noir · Vers le Quatrième Cercle',
      lore: 'Une flamme noire suspendue dans le vide brûle sans bruit : elle peut couler l’Or Philosophal dans vos brèches ou refondre tous vos débris.',
      choices: [
        {
          id: 'eclipse-gild-shield',
          title: 'Double Chrysopée',
          description:
            'Sublime gratuitement une relique Éveillée à l’Or Philosophal ET l’enveloppe d’une Gaine protectrice.',
          accent: 'gold',
        },
        {
          id: 'eclipse-recast',
          title: 'Refonte des Bris',
          description:
            'Coûte 2 Cohésion (min. 1) et répare toutes les reliques brisées de l’escouade en état d’Éveil.',
          accent: 'ether',
        },
        {
          id: 'eclipse-harvest',
          title: 'Moisson Astrale',
          description:
            'Ajoute +55 Essence et +40 Poudre d’Or au butin non sécurisé.',
          accent: 'blood',
        },
      ],
    },
    {
      id: 'seuil-oubli',
      circle: 3,
      title: 'Le Seuil de l’Oubli',
      subtitle: 'Seuil Ultime · Vers le Quatrième Cercle',
      lore: 'Au bord du gouffre final, la mémoire du parchemin vacille : embrassez l’Éveil total ou invoquez la grâce des anciens.',
      choices: [
        {
          id: 'seuil-martyr',
          title: 'Serment d’Éveil Total',
          description:
            'Entaille et éveille toutes vos reliques encore Scellées, puis enveloppe l’escouade intacte d’une Gaine protectrice.',
          accent: 'ether',
        },
        {
          id: 'seuil-grace',
          title: 'Grâce du Séraphin',
          description:
            'Restaure votre Cohésion astrale à son maximum et dissipe toute Souillure.',
          accent: 'emerald',
        },
        {
          id: 'seuil-reliquary',
          title: 'Reliquaire Interdit',
          description:
            'Ajoute +2 Fragments et +55 Essence au butin non sécurisé.',
          accent: 'gold',
        },
      ],
    },
  ],
};

export const INTER_CIRCLE_EVENTS: Record<number, InterCircleEvent> = {
  1: INTER_CIRCLE_EVENT_POOLS[1][0],
  2: INTER_CIRCLE_EVENT_POOLS[2][0],
  3: INTER_CIRCLE_EVENT_POOLS[3][0],
};

export function getInterCircleEvent(
  completedCircle: number,
  seed = 0
): InterCircleEvent | null {
  const pool = INTER_CIRCLE_EVENT_POOLS[completedCircle];
  if (!pool || pool.length === 0) return null;
  if (seed === 0) return pool[0];
  const idx = Math.abs(Math.floor(seed + completedCircle - 1)) % pool.length;
  return pool[idx];
}

export function applyInterCircleChoice(
  campaign: CampaignState,
  choiceId: string
): CampaignState {
  const exp = campaign.activeExpedition;
  if (!exp || exp.phase !== 'extraction') return campaign;

  const circle = exp.currentCircle;
  const resolved = exp.resolvedEventCircles ?? [];
  if (resolved.includes(circle)) return campaign;

  const evt = getInterCircleEvent(circle, exp.seed ?? 0);
  if (!evt || !evt.choices.some((c) => c.id === choiceId)) return campaign;

  const nextRelics: Record<string, RelicInstance> = {};
  for (const [id, r] of Object.entries(exp.expeditionRelics)) {
    nextRelics[id] = cloneRelic(r);
  }
  const squadRelics = exp.squadIds
    .map((id) => nextRelics[id])
    .filter((r): r is RelicInstance => Boolean(r));
  const intactRelics = squadRelics.filter((r) => !r.broken);

  let nextCohesion = exp.playerCohesion;
  const nextLoot = { ...exp.unsecuredLoot };

  switch (choiceId) {
    // --- Circle 1A: Autel du Soufre ---
    case 'soufre-awaken': {
      const mintCandidates = [...intactRelics]
        .filter((r) => r.integrity > 50)
        .sort((a, b) => b.integrity - a.integrity);
      if (mintCandidates[0]) {
        mintCandidates[0].integrity = 50;
        mintCandidates[0].scars.push({
          id: `evt-soufre-${Date.now()}`,
          label: 'Entaille d’Or',
          detail: 'Sceau entaillé et éveillé sur l’Autel du Soufre.',
          turnOrContext: 'Autel du Soufre',
          kind: 'scarification',
        });
      }
      nextLoot.goldPowder += 25;
      break;
    }

    case 'soufre-balm': {
      nextCohesion = Math.min(exp.playerMaxCohesion, nextCohesion + 3);
      for (const r of intactRelics) {
        r.taint = 0;
      }
      break;
    }

    case 'soufre-sleeve': {
      const target = [...intactRelics].sort(
        (a, b) => a.integrity - b.integrity
      )[0];
      if (target) {
        target.sleeved = true;
        target.sleeveShield += 10;
      }
      break;
    }

    // --- Circle 1B: Fontaine de Mercure ---
    case 'mercure-temper': {
      const targets = [...intactRelics]
        .sort((a, b) => a.integrity - b.integrity)
        .slice(0, 2);
      for (const t of targets) {
        t.sleeved = true;
        t.sleeveShield += 10;
      }
      break;
    }

    case 'mercure-blood': {
      nextCohesion = Math.max(1, nextCohesion - 2);
      nextLoot.essence += 40;
      nextLoot.fragments += 1;
      break;
    }

    case 'mercure-wash': {
      for (const r of intactRelics) {
        r.integrity = Math.min(r.maxIntegrity, r.integrity + 12);
        r.taint = 0;
      }
      break;
    }

    // --- Circle 1C: Brasero des Pénitents ---
    case 'brasero-double-awaken': {
      const mints = [...intactRelics]
        .filter((r) => r.integrity > 50)
        .sort((a, b) => b.integrity - a.integrity)
        .slice(0, 2);
      for (const m of mints) {
        m.integrity = 50;
        m.scars.push({
          id: `evt-brasero-${m.instanceId}-${Date.now()}`,
          label: 'Baptême des Braises',
          detail: 'Sceau éveillé au Brasero des Pénitents.',
          turnOrContext: 'Brasero des Pénitents',
          kind: 'scarification',
        });
      }
      nextLoot.essence += 35;
      break;
    }

    case 'brasero-vigil': {
      nextCohesion = Math.min(exp.playerMaxCohesion, nextCohesion + 4);
      break;
    }

    case 'brasero-ash-gold': {
      const healthiest = [...intactRelics].sort(
        (a, b) => b.integrity - a.integrity
      )[0];
      if (healthiest) {
        healthiest.taint += 1;
      }
      nextLoot.goldPowder += 32;
      break;
    }

    // --- Circle 2A: Scriptorium Fendu ---
    case 'scriptorium-mend': {
      nextCohesion = Math.max(1, nextCohesion - 2);
      for (const r of intactRelics) {
        r.integrity = Math.min(r.maxIntegrity, r.integrity + 20);
      }
      break;
    }

    case 'scriptorium-greed': {
      for (const r of intactRelics) {
        r.taint += 1;
      }
      nextLoot.essence += 45;
      nextLoot.goldPowder += 30;
      break;
    }

    case 'scriptorium-reforge': {
      const broken = squadRelics.find((r) => r.broken);
      if (broken) {
        broken.broken = false;
        broken.integrity = Math.min(broken.maxIntegrity, 45);
        broken.scars.push({
          id: `evt-suture-${Date.now()}`,
          label: 'Suture d’Urgence',
          detail: 'Réassemblée au Scriptorium Fendu (en état d’Éveil).',
          turnOrContext: 'Scriptorium Fendu',
          kind: 'reconstruction',
        });
      } else {
        const target =
          intactRelics.find((r) => r.integrity <= 50) ?? intactRelics[0];
        if (target) {
          target.sleeved = true;
          target.sleeveShield += 15;
        }
      }
      break;
    }

    // --- Circle 2B: Ossuaire des Reliquaires ---
    case 'ossuaire-graft': {
      const donor = [...intactRelics].sort(
        (a, b) => b.integrity - a.integrity
      )[0];
      if (donor) {
        donor.integrity = Math.max(20, donor.integrity - 15);
      }
      const broken = squadRelics.find((r) => r.broken);
      if (broken) {
        broken.broken = false;
        broken.integrity = Math.min(broken.maxIntegrity, 60);
        broken.scars.push({
          id: `evt-graft-${Date.now()}`,
          label: 'Greffe d’Ivoire',
          detail: 'Réassemblée à l’Ossuaire des Reliquaires.',
          turnOrContext: 'Ossuaire des Reliquaires',
          kind: 'reconstruction',
        });
      } else {
        const weakest = [...intactRelics].sort(
          (a, b) => a.integrity - b.integrity
        )[0];
        if (weakest) {
          weakest.sleeved = true;
          weakest.sleeveShield += 18;
        }
      }
      break;
    }

    case 'ossuaire-plunder': {
      nextCohesion = Math.max(1, nextCohesion - 2);
      nextLoot.fragments += 1;
      nextLoot.essence += 45;
      break;
    }

    case 'ossuaire-rest': {
      nextCohesion = Math.min(exp.playerMaxCohesion, nextCohesion + 3);
      for (const r of intactRelics) {
        r.taint = 0;
      }
      break;
    }

    // --- Circle 2C: Miroir des Parjures ---
    case 'parjure-veil': {
      const awakenedOrGilded = intactRelics.filter(
        (r) => r.integrity <= 50 || r.gilded
      );
      const targets =
        awakenedOrGilded.length > 0 ? awakenedOrGilded : intactRelics.slice(0, 1);
      for (const r of targets) {
        r.sleeved = true;
        r.sleeveShield += 10;
      }
      break;
    }

    case 'parjure-distill': {
      for (const r of intactRelics) {
        if (r.integrity > 50) {
          r.integrity = Math.max(35, r.integrity - 15);
        }
      }
      nextLoot.essence += 55;
      break;
    }

    case 'parjure-balance': {
      const weakest = [...intactRelics].sort(
        (a, b) => a.integrity - b.integrity
      )[0];
      if (weakest && weakest.integrity < 65) {
        weakest.integrity = Math.min(weakest.maxIntegrity, 65);
      }
      nextLoot.goldPowder += 25;
      break;
    }

    // --- Circle 3A: Balance d'Or Noir ---
    case 'balance-respite': {
      nextCohesion = Math.min(exp.playerMaxCohesion, nextCohesion + 4);
      for (const r of intactRelics) {
        r.integrity = Math.min(r.maxIntegrity, r.integrity + 15);
      }
      break;
    }

    case 'balance-gild': {
      const cracked = [...intactRelics]
        .filter((r) => !r.gilded && r.integrity <= 50)
        .sort((a, b) => a.integrity - b.integrity)[0];
      if (cracked) {
        cracked.gilded = true;
        cracked.maxIntegrity = Math.min(cracked.maxIntegrity, 85);
        cracked.integrity = cracked.maxIntegrity;
        cracked.scars.push({
          id: `evt-kintsugi-${Date.now()}`,
          label: 'Bénédiction de Chrysopée',
          detail:
            'Sublimée à l’Or Philosophal sur la Balance d’Or Noir (+1 Flux & Double État).',
          turnOrContext: 'Balance d’Or Noir',
          kind: 'kintsugi',
        });
      } else if (intactRelics[0]) {
        intactRelics[0].sleeved = true;
        intactRelics[0].sleeveShield += 15;
      }
      break;
    }

    case 'balance-fragments': {
      nextLoot.fragments += 2;
      nextLoot.goldPowder += 40;
      break;
    }

    // --- Circle 3B: Forge de l'Éclipse ---
    case 'eclipse-gild-shield': {
      const cracked = [...intactRelics]
        .filter((r) => !r.gilded && r.integrity <= 50)
        .sort((a, b) => a.integrity - b.integrity)[0];
      if (cracked) {
        cracked.gilded = true;
        cracked.maxIntegrity = Math.min(cracked.maxIntegrity, 85);
        cracked.integrity = cracked.maxIntegrity;
        cracked.sleeved = true;
        cracked.sleeveShield += 12;
        cracked.scars.push({
          id: `evt-eclipse-kintsugi-${Date.now()}`,
          label: 'Double Chrysopée',
          detail: 'Sublimée à l’Or Philosophal et gainée à l’Athanor de l’Éclipse.',
          turnOrContext: 'Athanor de l’Éclipse',
          kind: 'kintsugi',
        });
      } else if (intactRelics[0]) {
        intactRelics[0].sleeved = true;
        intactRelics[0].sleeveShield += 18;
      }
      break;
    }

    case 'eclipse-recast': {
      nextCohesion = Math.max(1, nextCohesion - 2);
      const brokenList = squadRelics.filter((r) => r.broken);
      if (brokenList.length > 0) {
        for (const b of brokenList) {
          b.broken = false;
          b.integrity = Math.min(b.maxIntegrity, 50);
          b.scars.push({
            id: `evt-recast-${b.instanceId}-${Date.now()}`,
            label: 'Refonte de l’Éclipse',
            detail: 'Refondue en état d’Éveil.',
            turnOrContext: 'Athanor de l’Éclipse',
            kind: 'reconstruction',
          });
        }
      } else {
        for (const r of intactRelics) {
          r.integrity = Math.min(r.maxIntegrity, r.integrity + 20);
        }
      }
      break;
    }

    case 'eclipse-harvest': {
      nextLoot.essence += 55;
      nextLoot.goldPowder += 40;
      break;
    }

    // --- Circle 3C: Seuil de l'Oubli ---
    case 'seuil-martyr': {
      for (const r of intactRelics) {
        if (r.integrity > 50) {
          r.integrity = 48;
          r.scars.push({
            id: `evt-seuil-${r.instanceId}-${Date.now()}`,
            label: 'Serment d’Éveil Total',
            detail: 'Éveillée au Seuil de l’Oubli.',
            turnOrContext: 'Seuil de l’Oubli',
            kind: 'scarification',
          });
        }
        r.sleeved = true;
        r.sleeveShield += 12;
      }
      break;
    }

    case 'seuil-grace': {
      nextCohesion = exp.playerMaxCohesion;
      for (const r of intactRelics) {
        r.taint = 0;
      }
      break;
    }

    case 'seuil-reliquary': {
      nextLoot.fragments += 2;
      nextLoot.essence += 55;
      break;
    }
  }

  return syncAchievementsAndSeals({
    ...campaign,
    activeExpedition: {
      ...exp,
      expeditionRelics: nextRelics,
      playerCohesion: nextCohesion,
      unsecuredLoot: nextLoot,
      resolvedEventCircles: [...resolved, circle],
    },
  });
}
