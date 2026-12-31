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
        title: 'Bienvenue devant le Grand Pentacle',
        explanation:
          'Vous incarnez un démonologiste dont les reliques ont un secret : tant qu’elles sont intactes, leur vraie magie sommeille sous la cire. C’est en s’usant et en se fissurant au combat qu’elles révèlent toute leur puissance… au risque de se briser entre vos mains. Jouons ensemble ce premier duel pour découvrir le jeu en douceur.',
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
            phaseLabel: 'Tour 1 · Premiers pas',
            title: 'Choisir une Relique dans le Reliquaire',
            explanation:
              'À chaque tour, vous disposez de 3 Rites pour placer ou manier vos reliques autour du Pentacle. Commençons par prendre un talisman de Feu.',
            instruction: 'Cliquez sur « Brasier Scellé » (Feu) dans le Reliquaire en bas.',
            highlightTarget: 'grimoire:relic-brasier-scelle-1',
          };
        }
        return {
          id: 't1-deploy-e1',
          stepNumber: 2,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 1 · Placement',
          title: 'Poser une Relique sur le Pentacle',
          explanation:
            'Chaque relique rayonne vers les deux foyers situés devant elle. En haut, le Feu et l’Air s’accordent naturellement avec votre Brasier : survolez la pointe E1 pour voir l’aperçu s’illuminer avant même de jouer.',
          instruction: 'Cliquez sur la pointe libre E1 (en haut du Pentacle) pour poser Brasier Scellé.',
          highlightTarget: 'vertex:0',
        };
      }

      if (duel.slots[1].playerRelic === null) {
        if (ui.selectedGrimoireRelicId !== TUTORIAL_RELIC_FIOLE) {
          return {
            id: 't1-select-fiole',
            stepNumber: 3,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 1 · Riposte',
            title: 'Répondre au Démon',
            explanation:
              'Rien n’est caché : le démon a déjà placé une relique sur la droite du Pentacle pour étendre son emprise. Allons lui barrer la route avec une relique d’Eau.',
            instruction: 'Cliquez sur « Fiole Stygienne » (Eau) dans le Reliquaire.',
            highlightTarget: 'grimoire:relic-fiole-stygienne-1',
          };
        }
        return {
          id: 't1-deploy-e2',
          stepNumber: 3,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 1 · Face-à-face',
          title: 'Croiser le Fer & Protéger ses Voisins',
          explanation:
            'Se placer juste en face d’une relique ennemie crée un choc direct qui use la vôtre plus vite — mais votre Brasier juste à côté veille sur elle et amortit le coup !',
          instruction: 'Cliquez sur la pointe E2 (à droite) pour poser Fiole Stygienne face à l’ennemi.',
          highlightTarget: 'vertex:1',
        };
      }

      return {
        id: 't1-resolve',
        stepNumber: 4,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 1 · Fin de tour',
        title: 'Observer avant de Valider',
        explanation:
          'Un coup d’œil au résumé à droite vous confirme l’issue du tour : vous prenez l’avantage sur deux foyers du Pentacle et blessez le démon sans subir la moindre égratignure.',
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
            phaseLabel: 'Tour 2 · Le Secret des Reliques',
            title: 'Réveiller la Magie sous la Cire',
            explanation:
              'Voici le cœur du jeu : tant qu’une relique est trop intacte, son vrai pouvoir reste endormi. Sélectionnons Fiole Stygienne sur le Pentacle pour fendre son sceau.',
            instruction: 'Cliquez sur « Fiole Stygienne » posée en E2 (à droite du Pentacle).',
            highlightTarget: 'vertex:1',
          };
        }
        return {
          id: 't2-scarify-e2',
          stepNumber: 5,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 2 · L’Éveil',
          title: 'Fissurer pour Devenir plus Fort',
          explanation:
            'En entaillant volontairement la relique jusqu’à la moitié de sa solidité, vous provoquez son Éveil : sa puissance grimpe aussitôt et son onde se propage même au foyer voisin !',
          instruction:
            'Cliquez sur « Scarifier (Éveil) » dans le panneau en haut à droite.',
          highlightTarget: 'action:scarify',
        };
      }

      if (duel.slots[2].playerRelic === null) {
        if (ui.selectedGrimoireRelicId !== TUTORIAL_RELIC_BASALTE) {
          return {
            id: 't2-select-basalte',
            stepNumber: 6,
            totalSteps: TOTAL_TUTORIAL_STEPS,
            phaseLabel: 'Tour 2 · Emprise',
            title: 'Embraser le Pentacle',
            explanation:
              'Dès que vous dominez au moins trois foyers en même temps, l’étoile au centre du Pentacle s’illumine et inflige des dégâts supplémentaires au démon. Prenons une relique de Terre.',
            instruction: 'Cliquez sur « Sceau de Basalte » (Terre) dans le Reliquaire.',
            highlightTarget: 'grimoire:relic-sceau-basalte-1',
          };
        }
        return {
          id: 't2-deploy-e3',
          stepNumber: 6,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 2 · Conquête',
          title: 'Prendre un Troisième Foyer',
          explanation:
            'Posez-la en bas à droite : soutenue par l’onde de votre Fiole fraîchement éveillée, elle fait basculer un troisième foyer de votre côté.',
          instruction: 'Cliquez sur la pointe E3 (en bas à droite) pour poser Sceau de Basalte.',
          highlightTarget: 'vertex:2',
        };
      }

      return {
        id: 't2-resolve',
        stepNumber: 7,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 2 · Fin de tour',
        title: 'L’Étoile du Pentacle s’Illumine !',
        explanation:
          'Trois foyers sont désormais sous votre contrôle : le Pentacle central s’embrase et retire d’un coup une grande partie des forces du démon !',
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
          phaseLabel: 'Tour 3 · Coup d’éclat',
          title: 'Oser Briser une Relique',
          explanation:
            'Le démon est au bord de la défaite ! Lorsqu’une relique finit par se briser, elle déclenche un ultime pouvoir explosif — et laisse un Fragment qui permettra de la rebâtir.',
          instruction: 'Cliquez sur « Brasier Scellé » posé tout en haut du Pentacle (E1).',
          highlightTarget: 'vertex:0',
        };
      }
      return {
        id: 't3-scarify-awaken',
        stepNumber: 8,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 3 · Éveil',
        title: 'Fendre la Cire du Brasier',
        explanation:
          'Commençons par fissurer le sceau du Brasier pour réveiller la flamme qu’il renferme.',
        instruction:
          'Cliquez sur « Scarifier (Éveil) » pour éveiller Brasier Scellé.',
        highlightTarget: 'action:scarify',
      };
    }

    if (!e1?.ultimateChanneling) {
      if (ui.selectedDeployedVertex !== 0) {
        return {
          id: 't3-reselect-e1',
          stepNumber: 9,
          totalSteps: TOTAL_TUTORIAL_STEPS,
          phaseLabel: 'Tour 3 · Sacrifice',
          title: 'Re-sélectionner le Brasier Éveillé',
          explanation:
            'Maintenant que le Brasier est fissuré, nous pouvons le pousser dans ses derniers retranchements pour achever le démon.',
          instruction: 'Cliquez à nouveau sur « Brasier Scellé » en haut du Pentacle (E1).',
          highlightTarget: 'vertex:0',
        };
      }
      return {
        id: 't3-scarify-ultime',
        stepNumber: 9,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Tour 3 · Sacrifice',
        title: 'Déchaîner l’Explosion Finale',
        explanation:
          'Pousser une relique déjà fissurée libère une vague d’énergie massive pour ce tour, avant de la faire éclater contre le démon !',
        instruction:
          'Cliquez sur « Ultime (Sacrifice) » dans le panneau d’action.',
        highlightTarget: 'action:scarify',
      };
    }

    return {
      id: 't3-resolve-win',
      stepNumber: 10,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Tour 3 · Victoire',
      title: 'Porter le Coup de Grâce',
      explanation:
        'La victoire est assurée ! Vos reliques gardent l’histoire de chaque combat : fissures et brisures vous suivront jusqu’à votre Sanctum.',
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
        phaseLabel: 'Expédition · Récompense',
        title: 'S’emparer d’une Nouvelle Relique',
        explanation:
          'Chaque démon vaincu abandonne un coffret de reliques. Choisissez celle qui rejoindra votre collection — ou convertissez-la en ressources si vous préférez.',
        instruction: 'Choisissez l’une des 3 reliques proposées (ou le Tribut Alchimique).',
        highlightTarget: 'draft:any',
      };
    }

    if (!(exp.resolvedEventCircles ?? []).includes(exp.currentCircle)) {
      return {
        id: 'ext-sanctuary',
        stepNumber: 12,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Expédition · Halte',
        title: 'Une Rencontre entre Deux Cercles',
        explanation:
          'Sur votre route, des lieux occultes vous offrent un répit : de quoi reprendre des forces, protéger une relique fragile ou amasser un peu plus d’or.',
        instruction: 'Choisissez l’une des 3 faveurs sur « L’Autel du Soufre ».',
        highlightTarget: 'sanctuary:any',
      };
    }

    return {
      id: 'ext-extract',
      stepNumber: 13,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Expédition · Le Choix',
      title: 'Remonter ou Plonger plus Bas ?',
      explanation:
        'C’est la grande tension de chaque descente : continuer vers les Cercles suivants rapporte bien plus, mais une défaite vous ferait perdre le butin en cours. Pour cette première fois, mettons nos gains à l’abri !',
      instruction: 'Cliquez sur « S’extraire & Sécuriser le Butin ».',
      highlightTarget: 'cta:extract',
    };
  }

  // -------------------------------------------------------------------------
  // Phase 3: Sanctum Alchemy & Squad Preparation (Steps 14..18)
  // -------------------------------------------------------------------------
  const fiole = campaign.collection[TUTORIAL_RELIC_FIOLE];
  const brasier = campaign.collection[TUTORIAL_RELIC_BRASIER];

  if (fiole && !fiole.gilded) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_FIOLE) {
      return {
        id: 'ws-select-fiole',
        stepNumber: 14,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Sanctum · Alchimie',
        title: 'Prendre Soin de ses Reliques',
        explanation:
          'De retour au calme dans votre Sanctum, vous pouvez réparer, protéger ou transformer vos talismans marqués par le combat. Posons d’abord la Fiole fissurée sur l’Athanor.',
        instruction: 'Cliquez sur « Fiole Stygienne » (fissurée) dans votre réserve à gauche.',
        highlightTarget: 'shelf:relic-fiole-stygienne-1',
      };
    }
    return {
      id: 'ws-gild-fiole',
      stepNumber: 14,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Sanctum · Or Philosophal',
      title: 'Sublimer les Fissures avec l’Or',
      explanation:
        'Plutôt que d’effacer ses fissures, coulons-y de l’Or Philosophal : la relique retrouve sa solidité tout en gardant sa magie éveillée en permanence !',
      instruction: 'Cliquez sur « Sublimer à l’Or Philosophal » à droite.',
      highlightTarget: 'bench:gild',
    };
  }

  if (brasier && brasier.broken) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_BRASIER) {
      return {
        id: 'ws-select-brasier',
        stepNumber: 15,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Sanctum · Renaissance',
        title: 'Retrouver une Relique Brisée',
        explanation:
          'Rien n’est jamais perdu pour de bon : en se sacrifiant, le Brasier vous a laissé un Fragment. Sélectionnez-le dans votre réserve.',
        instruction: 'Cliquez sur « Brasier Scellé » (grisée / Brisée) à gauche.',
        highlightTarget: 'shelf:relic-brasier-scelle-1',
      };
    }
    return {
      id: 'ws-reconstruct-brasier',
      stepNumber: 15,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Sanctum · Renaissance',
      title: 'Rebâtir à partir des Éclats',
      explanation:
        'Grâce à ce Fragment et un peu d’Essence, vous pouvez recomposer la relique. Elle gardera la marque de cette épreuve, mais sera prête à repartir.',
      instruction: 'Cliquez sur « Réparer » à droite.',
      highlightTarget: 'bench:reconstruct',
    };
  }

  if (brasier && !brasier.sleeved) {
    if (ui.workshopSelectedRelicId !== TUTORIAL_RELIC_BRASIER) {
      return {
        id: 'ws-select-brasier',
        stepNumber: 16,
        totalSteps: TOTAL_TUTORIAL_STEPS,
        phaseLabel: 'Sanctum · Protection',
        title: 'Préparer la Prochaine Descente',
        explanation:
          'Sélectionnez Brasier Scellé pour lui offrir une protection avant de repartir.',
        instruction: 'Cliquez sur « Brasier Scellé » dans la réserve.',
        highlightTarget: 'shelf:relic-brasier-scelle-1',
      };
    }
    return {
      id: 'ws-sleeve-brasier',
      stepNumber: 16,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Sanctum · Protection',
      title: 'Poser un Bouclier Protecteur',
      explanation:
        'Entourer une relique d’une Gaine lui offre un bouclier qui encaissera les premiers chocs du prochain duel à sa place.',
      instruction: 'Cliquez sur « Gainer » pour protéger Brasier Scellé.',
      highlightTarget: 'bench:sleeve',
    };
  }

  if (ui.screen !== 'binder') {
    return {
      id: 'ws-open-binder',
      stepNumber: 17,
      totalSteps: TOTAL_TUTORIAL_STEPS,
      phaseLabel: 'Sanctum · Escouade',
      title: 'Rassembler votre Escouade',
      explanation:
        'Comme le Brasier s’était brisé, il a quitté votre escouade active (5/6). Ouvrons les Archives pour compléter votre équipe avant la prochaine expédition.',
      instruction: 'Cliquez sur « Archives & Sceaux (5/6) » en haut à droite.',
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
      phaseLabel: 'Archives · Escouade',
      title: 'Compléter l’Équipe (6/6)',
      explanation:
        'Vous pouvez emporter jusqu’à 6 reliques intactes en expédition — pourquoi ne pas essayer celle que vous venez de remporter ?',
      instruction: 'Cliquez sur « Ajouter » sous Brasier Scellé (ou votre nouvelle relique).',
      highlightTarget: 'binder:squad',
    };
  }

  return {
    id: 'binder-finish',
    stepNumber: 18,
    totalSteps: TOTAL_TUTORIAL_STEPS,
    phaseLabel: 'Initiation Accomplie',
    title: 'Les Cercles Vous Attendent',
    explanation:
      'Votre escouade est au complet ! Vous avez désormais toutes les clés en main : à vous de sentir quand préserver vos reliques, quand éveiller leurs fissures… et quand oser descendre plus profond.',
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
