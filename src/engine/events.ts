import { cloneRelic } from './relics';
import type { CampaignState, RelicInstance } from './types';

export interface InterCircleChoice {
  id: string;
  title: string;
  description: string;
  accent: 'gold' | 'emerald' | 'blood' | 'ether';
}

export interface InterCircleEvent {
  circle: number;
  title: string;
  subtitle: string;
  lore: string;
  choices: InterCircleChoice[];
}

export const INTER_CIRCLE_EVENTS: Record<number, InterCircleEvent> = {
  1: {
    circle: 1,
    title: 'L’Autel du Soufre',
    subtitle: 'Sanctuaire de Passage · Cercle 1 → 2',
    lore: 'Une vasque d’airain fume au seuil du deuxième Cercle : on peut y entailler un sceau neuf pour en tirer de l’or, ou apaiser ses plaies.',
    choices: [
      {
        id: 'soufre-awaken',
        title: 'Entaille d’Or',
        description:
          'Abaisse à 50 la relique saine (> 50) la plus intacte (Éveil immédiat) et ajoute +25 Poudre d’Or.',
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
          'Octroie +10 Gaine protectrice à la relique active la moins intacte.',
        accent: 'ether',
      },
    ],
  },
  2: {
    circle: 2,
    title: 'Le Scriptorium Fendu',
    subtitle: 'Archives Souterraines · Cercle 2 → 3',
    lore: 'Des tables d’ivoire fêlées proposent des pactes d’encre et d’or avant d’affronter le Seigneur des Faux Sceaux.',
    choices: [
      {
        id: 'scriptorium-mend',
        title: 'Transfusion Kintsugi',
        description:
          'Coûte 2 Cohésion (min. 1) et restaure +20 Intégrité à toutes les reliques intactes.',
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
          'Répare une relique brisée à 45 Intégrité (ou octroie +15 Gaine à la première relique éveillée).',
        accent: 'ether',
      },
    ],
  },
  3: {
    circle: 3,
    title: 'La Balance d’Or Noir',
    subtitle: 'Parvis du Néant · Cercle 3 → 4',
    lore: 'Avant le gardien final, la Balance exige un dernier tribut ou consacre votre relique la plus éprouvée.',
    choices: [
      {
        id: 'balance-respite',
        title: 'Souffle Astral',
        description:
          'Restaure +4 Cohésion astrale et +15 Intégrité à toutes les reliques intactes.',
        accent: 'emerald',
      },
      {
        id: 'balance-gild',
        title: 'Bénédiction Kintsugi',
        description:
          'Sublime gratuitement en Or Kintsugi votre relique fissurée (≤ 50) la plus abîmée (ou +15 Gaine).',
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
};

export function getInterCircleEvent(
  completedCircle: number
): InterCircleEvent | null {
  return INTER_CIRCLE_EVENTS[completedCircle] ?? null;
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

  const evt = getInterCircleEvent(circle);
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
    case 'soufre-awaken': {
      const mintCandidates = [...intactRelics]
        .filter((r) => r.integrity > 50)
        .sort((a, b) => b.integrity - a.integrity);
      if (mintCandidates[0]) {
        mintCandidates[0].integrity = 50;
        mintCandidates[0].scars.push({
          id: `evt-soufre-${Date.now()}`,
          label: 'Entaille d’Or',
          detail: 'Sceau entaillé sur l’Autel du Soufre (Éveil à 50).',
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
          detail: 'Réassemblée au Scriptorium Fendu (45 Intégrité).',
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
          label: 'Bénédiction Kintsugi',
          detail:
            'Sublimée sur la Balance d’Or Noir (+1 Flux & Double État).',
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
  }

  return {
    ...campaign,
    activeExpedition: {
      ...exp,
      expeditionRelics: nextRelics,
      playerCohesion: nextCohesion,
      unsecuredLoot: nextLoot,
      resolvedEventCircles: [...resolved, circle],
    },
  };
}
