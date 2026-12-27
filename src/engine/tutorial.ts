import { createStarterCollection } from './relics';
import { STARTER_SEAL_IDS } from './seals';
import type { CampaignState, RelicInstance } from './types';
import { startExpedition } from './workshop';

export const TOTAL_TUTORIAL_STEPS = 18;

export const TUTORIAL_RELIC_BRASIER = 'relic-brasier-scelle-1';
export const TUTORIAL_RELIC_FIOLE = 'relic-fiole-stygienne-1';
export const TUTORIAL_RELIC_BASALTE = 'relic-sceau-basalte-1';

export type TutorialStepId =
  | 't1-intro'
  | 't1-select-brasier'
  | 't1-deploy-e1'
  | 't1-select-fiole'
  | 't1-deploy-e2'
  | 't1-resolve'
  | 't2-select-e2'
  | 't2-scarify-e2'
  | 't2-select-basalte'
  | 't2-deploy-e3'
  | 't2-resolve'
  | 't3-select-e1'
  | 't3-scarify-awaken'
  | 't3-reselect-e1'
  | 't3-scarify-ultime'
  | 't3-resolve-win'
  | 'ext-draft'
  | 'ext-sanctuary'
  | 'ext-extract'
  | 'ws-select-fiole'
  | 'ws-gild-fiole'
  | 'ws-select-brasier'
  | 'ws-reconstruct-brasier'
  | 'ws-sleeve-brasier'
  | 'ws-open-binder'
  | 'binder-add-relic'
  | 'binder-finish';

export type TutorialHighlightTarget =
  | 'modal:intro'
  | 'modal:complete'
  | 'grimoire:relic-brasier-scelle-1'
  | 'grimoire:relic-fiole-stygienne-1'
  | 'grimoire:relic-sceau-basalte-1'
  | 'vertex:0'
  | 'vertex:1'
  | 'vertex:2'
  | 'action:scarify'
  | 'cta:resolve'
  | 'draft:any'
  | 'sanctuary:any'
  | 'cta:extract'
  | 'shelf:relic-fiole-stygienne-1'
  | 'bench:gild'
  | 'shelf:relic-brasier-scelle-1'
  | 'bench:reconstruct'
  | 'bench:sleeve'
  | 'nav:binder'
  | 'binder:squad';

export interface TutorialUiContext {
  screen: 'title' | 'workshop' | 'binder' | 'duel' | 'extraction';
  selectedGrimoireRelicId?: string | null;
  selectedDeployedVertex?: number | null;
  workshopSelectedRelicId?: string | null;
}

export interface TutorialStepInfo {
  id: TutorialStepId;
  stepNumber: number;
  totalSteps: number;
  phaseLabel: string;
  title: string;
  explanation: string;
  instruction: string;
  highlightTarget: TutorialHighlightTarget;
}

export type TutorialAction =
  | { kind: 'intro-dismiss' }
  | { kind: 'grimoire-select'; relicId: string }
  | { kind: 'vertex-select'; vertexId: number }
  | { kind: 'duel-command'; command: 'move' | 'sleep' | 'scarify' | 'recall' | 'undo' | 'reset' | 'resolve' }
  | { kind: 'draft-pick' }
  | { kind: 'sanctuary-pick' }
  | { kind: 'extraction-command'; command: 'extract' | 'descend' }
  | { kind: 'workshop-select'; relicId: string }
  | { kind: 'workshop-command'; command: 'purify' | 'sleeve' | 'gild' | 'reconstruct' | 'forge' | 'binder' | 'expedition' | 'presage' | 'seal' | 'pact' }
  | { kind: 'binder-toggle-squad'; relicId: string; relic?: RelicInstance }
  | { kind: 'binder-command'; command: 'expedition' | 'workshop' };

export function createTutorialCampaign(): CampaignState {
  const { collection, squadIds } = createStarterCollection();
  const base: CampaignState = {
    collection,
    squadIds,
    resources: {
      essence: 45,
      goldPowder: 35,
      fragments: 0,
    },
    expeditionsCompleted: 0,
    expeditionsLost: 0,
    nextExpeditionSeed: 0,
    highestUnlockedPact: 0,
    highestClearedPact: -1,
    selectedPactLevel: 0,
    unlockedSeals: [...STARTER_SEAL_IDS],
    selectedSealId: 'sceau-pentacle',
    unlockedAchievements: [],
    defeatedDemons: [],
    tutorialActive: true,
    tutorialCompleted: false,
    tutorialIntroSeen: false,
    activeExpedition: null,
  };
  return startExpedition(base);
}

export function acknowledgeTutorialIntro(
  campaign: CampaignState
): CampaignState {
  if (!campaign.tutorialActive) return campaign;
  return {
    ...campaign,
    tutorialIntroSeen: true,
  };
}

export function completeTutorial(campaign: CampaignState): CampaignState {
  return {
    ...campaign,
    tutorialActive: false,
    tutorialCompleted: true,
    tutorialIntroSeen: true,
  };
}

export function getTutorialStep(
  campaign: CampaignState,
  ui: TutorialUiContext
): TutorialStepInfo | null {
  if (!campaign.tutorialActive) return null;

  const exp = campaign.activeExpedition;

  // -------------------------------------------------------------------------
  // Phase 1: Scripted 3-Turn Duel against Le Greffier Cendré (Steps 1..10)
  // -------------------------------------------------------------------------
  if (exp?.phase === 'duel' && exp.activeDuel) {
    const duel = exp.activeDuel;

    if (!campaign.tutorialIntroSeen) {
      return {
        id: 't1-intro',
        stepNumber: 1,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Duel · Initiation',
        title: 'Bienvenue sur la Roue Rituelle',
        explanation:
          'Dans Mint to Rot, chaque duel est 100 % déterministe (zéro hasard caché). Vous allez apprendre pas à pas le contrôle des territoires, l’Éveil des reliques fissurées, la Rupture tactique et la Sublimation Kintsugi à l’Atelier.',
        instruction: 'Cliquez sur « Commencer le Premier Tour Guidé ».',
        highlightTarget: 'modal:intro',
      };
    }

    if (duel.turn === 1) {
      if (duel.slots[0].playerRelic === null) {
        if (ui.selectedGrimoireRelicId !== TUTORIAL_RELIC_BRASIER) {
          return {
            id: 't1-select-brasier',
            stepNumber: 2,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 1 · Déploiement',
            title: 'Le Grimoire & les Points d’Action',
            explanation:
              'Vous disposez de 3 PA par tour. Chaque carte du Grimoire projette un flux Antihoraire (◄) et Horaire (►) vers deux points intérieurs.',
            instruction: 'Cliquez sur « Brasier Scellé » (Feu) dans le Grimoire en bas.',
            highlightTarget: 'grimoire:relic-brasier-scelle-1',
          };
        }
        return {
          id: 't1-deploy-e1',
          stepNumber: 2,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 1 · Affinités',
          title: 'Affinité Élémentaire & Aperçu',
          explanation:
            'Le sommet E1 alimente I1 (Feu) et I2 (Air), tous deux alliés du Feu : +1 Flux sur les deux liens et -2 Usure sur l’affinité exacte (I1). Survolez E1 pour voir le résultat exact avant de cliquer.',
          instruction: 'Cliquez sur le sommet libre E1 (en haut de la Roue) pour poser Brasier Scellé (1 PA).',
          highlightTarget: 'vertex:0',
        };
      }

      if (duel.slots[1].playerRelic === null) {
        if (ui.selectedGrimoireRelicId !== TUTORIAL_RELIC_FIOLE) {
          return {
            id: 't1-select-fiole',
            stepNumber: 3,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 1 · Contre',
            title: 'Anticiper l’Intention Démoniaque',
            explanation:
              'Le Greffier a posé « Plume de Plomb » sur E2 pour menacer I3 (Eau). Vos actions sont annoncées face à une menace 100 % visible.',
            instruction: 'Cliquez sur « Fiole Stygienne » (Eau) dans le Grimoire.',
            highlightTarget: 'grimoire:relic-fiole-stygienne-1',
          };
        }
        return {
          id: 't1-deploy-e2',
          stepNumber: 3,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 1 · Friction',
          title: 'Friction Face-à-Face, Égide & Purge',
          explanation:
            'Partager le sommet E2 inflige +10 Usure de Friction et l’Encre Corrosive (+1 Souillure), mais Égide 3 (Brasier adjacent) réduit l’usure et Purge 1 (Fiole) dissipe la Souillure. Vous capturez I2 et bloquez I3.',
          instruction: 'Cliquez sur le sommet E2 (à droite) pour poser Fiole Stygienne (1 PA).',
          highlightTarget: 'vertex:1',
        };
      }

      return {
        id: 't1-resolve',
        stepNumber: 4,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 1 · Résolution',
        title: 'Lire la Prévision Exacte',
        explanation:
          'Consultez les onglets Résumé et Usure à droite : vous contrôlez 2 territoires (I1 et I2), infligez -2 Cohésion au Greffier et ne subissez aucun dégât.',
        instruction: 'Cliquez sur « Résoudre le Tour 1 ».',
        highlightTarget: 'cta:resolve',
      };
    }

    if (duel.turn === 2) {
      const fiole = duel.relics[TUTORIAL_RELIC_FIOLE];
      if (fiole && fiole.integrity > 50) {
        if (ui.selectedDeployedVertex !== 1) {
          return {
            id: 't2-select-e2',
            stepNumber: 5,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 2 · L’Éveil',
            title: 'Le Paradoxe de la Relique Abîmée',
            explanation:
              'Une relique neuve (Mint, > 50 Intégrité) garde son plein potentiel scellé. En descendant à 50 ou moins, elle libère son Éveil !',
            instruction: 'Cliquez sur « Fiole Stygienne » posée en E2 sur la Roue.',
            highlightTarget: 'vertex:1',
          };
        }
        return {
          id: 't2-scarify-e2',
          stepNumber: 5,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 2 · Scarification',
          title: 'Forcer l’Éveil à 50 Intégrité',
          explanation:
            'Scarifier abaisse immédiatement une relique saine à 50/100 (1 PA). Fiole Stygienne gagne +1 Flux Antihoraire et un Relais intérieur (R+1) qui pousse ses voisins.',
          instruction: 'Cliquez sur « Scarif. » dans le panneau d’action en haut à droite.',
          highlightTarget: 'action:scarify',
        };
      }

      if (duel.slots[2].playerRelic === null) {
        if (ui.selectedGrimoireRelicId !== TUTORIAL_RELIC_BASALTE) {
          return {
            id: 't2-select-basalte',
            stepNumber: 6,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 2 · Pentacle',
            title: 'Viser la Résonance du Pentacle',
            explanation:
              'Dominer 3 points intérieurs ou plus déclenche la Résonance du Pentacle : +2 dégâts bonus grâce au Sceau du Pentacle équipé !',
            instruction: 'Cliquez sur « Sceau de Basalte » (Terre) dans le Grimoire.',
            highlightTarget: 'grimoire:relic-sceau-basalte-1',
          };
        }
        return {
          id: 't2-deploy-e3',
          stepNumber: 6,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 2 · Conquête',
          title: 'Affinité Tellurique sur I4',
          explanation:
            'E3 relie I3 (Eau, allié Terre) et I4 (Terre, affinité exacte). Grâce à Sceau de Basalte et au Relais de Fiole, vous prenez 3 territoires simultanément.',
          instruction: 'Cliquez sur le sommet E3 (en bas à droite) pour poser Sceau de Basalte (1 PA).',
          highlightTarget: 'vertex:2',
        };
      }

      return {
        id: 't2-resolve',
        stepNumber: 7,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 2 · Résolution',
        title: 'Résonance du Pentacle Active !',
        explanation:
          '3 territoires dominés (I1, I2, I4) + bonus Pentacle (+2) = -5 Cohésion pour le Greffier ! Son Registre de Suie en I5 vous inflige 1 dégât.',
        instruction: 'Cliquez sur « Résoudre le Tour 2 ».',
        highlightTarget: 'cta:resolve',
      };
    }

    // Turn 3+: scripted Rupture & victory finisher
    const brasier = duel.relics[TUTORIAL_RELIC_BRASIER];
    const e1 = duel.slots[0].playerRelic;
    if (brasier && brasier.integrity > 50) {
      if (ui.selectedDeployedVertex !== 0) {
        return {
          id: 't3-select-e1',
          stepNumber: 8,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 3 · Rupture',
          title: 'Préparer le Sacrifice Tactique',
          explanation:
            'Le Greffier n’a plus que 3/10 de Cohésion ! Brasier Scellé possède un effet de Rupture dévastateur : Martyre 2 (+2 dégâts directs en se brisant) et laissera 1 Fragment pour l’Atelier.',
          instruction: 'Cliquez sur « Brasier Scellé » posé en E1 (en haut de la Roue).',
          highlightTarget: 'vertex:0',
        };
      }
      return {
        id: 't3-scarify-awaken',
        stepNumber: 8,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 3 · Éveil',
        title: 'Fissurer avant l’Ultime',
        explanation:
          'Abaissez d’abord Brasier Scellé à 50 Intégrité pour le faire passer en état Fissuré (Éveil).',
        instruction: 'Cliquez sur « Scarif. » (1 PA) pour éveiller Brasier Scellé.',
        highlightTarget: 'action:scarify',
      };
    }

    if (!e1?.ultimateChanneling) {
      if (ui.selectedDeployedVertex !== 0) {
        return {
          id: 't3-reselect-e1',
          stepNumber: 9,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 3 · Ultime',
          title: 'Re-sélectionner Brasier Scellé',
          explanation:
            'Maintenant que Brasier Scellé est Éveillé (≤ 50), une seconde scarification active son Ultime Canalisation.',
          instruction: 'Cliquez sur « Brasier Scellé » en E1.',
          highlightTarget: 'vertex:0',
        };
      }
      return {
        id: 't3-scarify-ultime',
        stepNumber: 9,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 3 · Ultime',
        title: 'Ultime Canalisation & Rupture',
        explanation:
          'Sacrifier une relique déjà éveillée accorde +3 Flux sur ses deux liens puis la brise à la résolution : vous déclenchez Martyre 2 et récoltez 1 Fragment.',
        instruction: 'Cliquez sur « Ultime » (1 PA) dans le panneau d’action.',
        highlightTarget: 'action:scarify',
      };
    }

    return {
      id: 't3-resolve-win',
      stepNumber: 10,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Tour 3 · Victoire',
      title: 'Porter le Coup Final',
      explanation:
        'La prévision confirme la victoire sur le Greffier Cendré ! Notez que l’usure, la fissure de Fiole Stygienne et le bris de Brasier Scellé vous suivront jusqu’à l’Atelier.',
      instruction: 'Cliquez sur « Porter le Coup Final (Victoire) ».',
      highlightTarget: 'cta:resolve',
    };
  }

  // -------------------------------------------------------------------------
  // Phase 2: Extraction, Draft & Sanctuary (Steps 11..13)
  // -------------------------------------------------------------------------
  if (exp && (exp.phase === 'extraction' || exp.phase === 'victory')) {
    if (exp.pendingRelicDraft && exp.pendingRelicDraft.length > 0) {
      return {
        id: 'ext-draft',
        stepNumber: 11,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Mission · Butin',
        title: 'Reliquaire Conquis (1 parmi 3)',
        explanation:
          'Chaque Cercle vaincu offre un choix déterministe d’une nouvelle relique parmi 3 (ou un Tribut d’Orfèvre en Essence et Poudre d’Or). Ce butin reste non sécurisé tant que vous n’êtes pas rentré à l’Atelier.',
        instruction: 'Choisissez l’une des 3 reliques (ou le Tribut d’Orfèvre).',
        highlightTarget: 'draft:any',
      };
    }

    if (!(exp.resolvedEventCircles ?? []).includes(exp.currentCircle)) {
      return {
        id: 'ext-sanctuary',
        stepNumber: 12,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Mission · Sanctuaire',
        title: 'Sanctuaire de Passage',
        explanation:
          'Entre deux Cercles, un Sanctuaire propose un pacte unique (il existe 9 sanctuaires différents selon votre route).',
        instruction: 'Choisissez l’un des 3 pactes sur « L’Autel du Soufre ».',
        highlightTarget: 'sanctuary:any',
      };
    }

    return {
      id: 'ext-extract',
      stepNumber: 13,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Mission · Extraction',
      title: 'Le Dilemme : Extraire ou Descendre',
      explanation:
        'Une expédition complète traverse 4 Cercles. Descendre rapporte plus, mais une défaite fait perdre toute l’Essence et la Poudre d’Or non sécurisées (seuls les Fragments reviennent). Pour cette initiation, sécurisons nos gains !',
      instruction: 'Cliquez sur « S’extraire & Sécuriser le Butin ».',
      highlightTarget: 'cta:extract',
    };
  }

  // -------------------------------------------------------------------------
  // Phase 3: Workshop Goldsmithing & Squad Preparation (Steps 14..18)
  // -------------------------------------------------------------------------
  const fiole = campaign.collection[TUTORIAL_RELIC_FIOLE];
  const brasier = campaign.collection[TUTORIAL_RELIC_BRASIER];

  if (fiole && !fiole.gilded) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_FIOLE) {
      return {
        id: 'ws-select-fiole',
        stepNumber: 14,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Atelier · Kintsugi',
        title: 'Soigner et Sublimer les Cicatrices',
        explanation:
          'À l’Atelier, vos reliques conservent leurs dégâts. Vos ressources (Essence, Poudre d’Or, Fragments) servent à les purifier, gainer, réparer ou sublimer à l’or.',
        instruction: 'Cliquez sur « Fiole Stygienne » (fissurée) sur l’étagère de gauche.',
        highlightTarget: 'shelf:relic-fiole-stygienne-1',
      };
    }
    return {
      id: 'ws-gild-fiole',
      stepNumber: 14,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Atelier · Kintsugi',
      title: 'Sublimation Kintsugi (Double État)',
      explanation:
        'Fiole Stygienne est à ≤ 50 Intégrité : couler 30 Poudre d’Or dans ses fissures la restaure à 85/85, ajoute +1 Flux permanent et active ses capacités Mint ET Éveil en même temps !',
      instruction: 'Cliquez sur « Sublimer (Kintsugi) » sur l’établi.',
      highlightTarget: 'bench:gild',
    };
  }

  if (brasier && brasier.broken) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_BRASIER) {
      return {
        id: 'ws-select-brasier',
        stepNumber: 15,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Atelier · Reconstruction',
        title: 'Une Relique Brisée quitte l’Escouade',
        explanation:
          'Brasier Scellé s’est brisé pour remporter la victoire : il a été retiré de l’escouade active et a laissé 1 Fragment.',
        instruction: 'Cliquez sur « Brasier Scellé » (grisée / Brisée) sur l’étagère.',
        highlightTarget: 'shelf:relic-brasier-scelle-1',
      };
    }
    return {
      id: 'ws-reconstruct-brasier',
      stepNumber: 15,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Atelier · Reconstruction',
      title: 'Reconstruire avec les Fragments',
      explanation:
        'Réparer coûte 35 Essence et 1 Fragment. La relique revient intacte (avec une cicatrice permanente : -10 Intégrité maximale).',
      instruction: 'Cliquez sur « Réparer » dans Entretien & Protection.',
      highlightTarget: 'bench:reconstruct',
    };
  }

  if (brasier && !brasier.sleeved) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_BRASIER) {
      return {
        id: 'ws-select-brasier',
        stepNumber: 16,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Atelier · Protection',
        title: 'Protéger avant la Prochaine Descente',
        explanation:
          'Sélectionnez Brasier Scellé pour lui appliquer une Gaine protectrice.',
        instruction: 'Cliquez sur « Brasier Scellé » sur l’étagère.',
        highlightTarget: 'shelf:relic-brasier-scelle-1',
      };
    }
    return {
      id: 'ws-sleeve-brasier',
      stepNumber: 16,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Atelier · Protection',
      title: 'Gaine de Cire & Purification',
      explanation:
        'Purifier soigne +25 Intégrité et retire la Souillure. Gainer (25 Essence) ajoute un bouclier de 15 pts qui absorbe la première usure subie en duel.',
      instruction: 'Cliquez sur « Gainer » pour protéger Brasier Scellé.',
      highlightTarget: 'bench:sleeve',
    };
  }

  if (ui.screen !== 'binder') {
    return {
      id: 'ws-open-binder',
      stepNumber: 17,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Atelier · Préparation',
      title: 'Présages, Sceaux, Pactes & Classeur',
      explanation:
        'En haut de l’Atelier, vous pouvez lire le Présage des 4 Cercles, équiper un Sceau du Démonologiste (vous en avez déjà débloqué via les Hauts Faits !) et choisir un Pacte d’Ascension. Votre escouade est à 5/6 : allons la compléter.',
      instruction: 'Cliquez sur « Classeur & Sceaux (5/6) » en haut à droite.',
      highlightTarget: 'nav:binder',
    };
  }

  const readySquadCount = campaign.squadIds.filter(
    (id) => campaign.collection[id] && !campaign.collection[id].broken
  ).length;

  if (readySquadCount < 6) {
    return {
      id: 'binder-add-relic',
      stepNumber: 18,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Classeur · Escouade',
      title: 'Recomposer votre Escouade (6/6)',
      explanation:
        'Une expédition demande entre 4 et 6 reliques intactes. Pensez aussi à explorer les onglets « Bestiaire » (8 gardiens) et « Sceaux & Hauts Faits ».',
      instruction: 'Cliquez sur « Ajouter » sur Brasier Scellé (ou votre nouvelle relique) pour atteindre 6/6.',
      highlightTarget: 'binder:squad',
    };
  }

  return {
    id: 'binder-finish',
    stepNumber: 18,
    totalSteps: TOTAL_TUTORIAL_STEPS,
    phaseLabel: 'Initiation Accomplie',
    title: 'Vous êtes prêt pour les Quatre Cercles !',
    explanation:
      'Vous maîtrisez désormais la Roue Rituelle, les Affinités, l’Éveil, la Résonance du Pentacle, la Rupture, le Reliquaire Conquis, les Sanctuaires, le Kintsugi Double État, la Reconstruction et la gestion d’Escouade.',
    instruction: 'Cliquez sur « Terminer l’Initiation & Jouer Librement ».',
    highlightTarget: 'modal:complete',
  };
}

export function isTutorialActionAllowed(
  step: TutorialStepInfo | null,
  action: TutorialAction
): boolean {
  if (!step) return true;

  switch (step.id) {
    case 't1-intro':
      return action.kind === 'intro-dismiss';

    case 't1-select-brasier':
      return (
        action.kind === 'grimoire-select' &&
        action.relicId === TUTORIAL_RELIC_BRASIER
      );
    case 't1-deploy-e1':
      return (
        (action.kind === 'vertex-select' && action.vertexId === 0) ||
        (action.kind === 'grimoire-select' &&
          action.relicId === TUTORIAL_RELIC_BRASIER)
      );

    case 't1-select-fiole':
      return (
        action.kind === 'grimoire-select' &&
        action.relicId === TUTORIAL_RELIC_FIOLE
      );
    case 't1-deploy-e2':
      return (
        (action.kind === 'vertex-select' && action.vertexId === 1) ||
        (action.kind === 'grimoire-select' &&
          action.relicId === TUTORIAL_RELIC_FIOLE)
      );

    case 't1-resolve':
    case 't2-resolve':
    case 't3-resolve-win':
      return action.kind === 'duel-command' && action.command === 'resolve';

    case 't2-select-e2':
      return (
        (action.kind === 'vertex-select' && action.vertexId === 1) ||
        (action.kind === 'grimoire-select' &&
          action.relicId === TUTORIAL_RELIC_FIOLE)
      );
    case 't2-scarify-e2':
      return (
        (action.kind === 'duel-command' && action.command === 'scarify') ||
        (action.kind === 'vertex-select' && action.vertexId === 1)
      );

    case 't2-select-basalte':
      return (
        action.kind === 'grimoire-select' &&
        action.relicId === TUTORIAL_RELIC_BASALTE
      );
    case 't2-deploy-e3':
      return (
        (action.kind === 'vertex-select' && action.vertexId === 2) ||
        (action.kind === 'grimoire-select' &&
          action.relicId === TUTORIAL_RELIC_BASALTE)
      );

    case 't3-select-e1':
    case 't3-reselect-e1':
      return (
        (action.kind === 'vertex-select' && action.vertexId === 0) ||
        (action.kind === 'grimoire-select' &&
          action.relicId === TUTORIAL_RELIC_BRASIER)
      );
    case 't3-scarify-awaken':
    case 't3-scarify-ultime':
      return (
        (action.kind === 'duel-command' && action.command === 'scarify') ||
        (action.kind === 'vertex-select' && action.vertexId === 0)
      );

    case 'ext-draft':
      return action.kind === 'draft-pick';
    case 'ext-sanctuary':
      return action.kind === 'sanctuary-pick';
    case 'ext-extract':
      return (
        action.kind === 'extraction-command' && action.command === 'extract'
      );

    case 'ws-select-fiole':
      return (
        action.kind === 'workshop-select' &&
        action.relicId === TUTORIAL_RELIC_FIOLE
      );
    case 'ws-gild-fiole':
      return (
        (action.kind === 'workshop-command' && action.command === 'gild') ||
        (action.kind === 'workshop-select' &&
          action.relicId === TUTORIAL_RELIC_FIOLE)
      );

    case 'ws-select-brasier':
      return (
        action.kind === 'workshop-select' &&
        action.relicId === TUTORIAL_RELIC_BRASIER
      );
    case 'ws-reconstruct-brasier':
      return (
        (action.kind === 'workshop-command' &&
          action.command === 'reconstruct') ||
        (action.kind === 'workshop-select' &&
          action.relicId === TUTORIAL_RELIC_BRASIER)
      );
    case 'ws-sleeve-brasier':
      return (
        (action.kind === 'workshop-command' && action.command === 'sleeve') ||
        (action.kind === 'workshop-select' &&
          action.relicId === TUTORIAL_RELIC_BRASIER)
      );

    case 'ws-open-binder':
      return (
        action.kind === 'workshop-command' && action.command === 'binder'
      );

    case 'binder-add-relic':
      return (
        action.kind === 'binder-toggle-squad' &&
        (!action.relic || !action.relic.broken)
      );

    case 'binder-finish':
      return false;
  }
}
