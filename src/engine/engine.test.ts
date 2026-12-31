import { describe, expect, it } from 'vitest';
import {
  ALL_DEMONS_ORDERED,
  getExpeditionDemons,
} from './demons';
import {
  canUndoDuelAction,
  createDuelState,
  deployRelic,
  isNextScarifyFree,
  isRelicReadyInGrimoire,
  moveRelic,
  recallRelic,
  resetDuelTurn,
  resolveTurn,
  scarifyRelic,
  toggleSleepRelic,
  undoDuelAction,
} from './duel';
import { evaluateResonance } from './elements';
import {
  formatAbilityMicroSummary,
  getOrderedKeywords,
} from './keywords';
import {
  INTER_CIRCLE_EVENT_POOLS,
  applyInterCircleChoice,
  getInterCircleEvent,
} from './events';
import { scaleDemonCohesionForPact, scaleRewardForPact } from './pacts';
import {
  RELIC_TEMPLATES,
  createRelicInstance,
  createStarterCollection,
  getRelicTemplateById,
} from './relics';
import { STARTER_SEAL_IDS, syncAchievementsAndSeals } from './seals';
import {
  TUTORIAL_RELIC_BASALTE,
  TUTORIAL_RELIC_BRASIER,
  TUTORIAL_RELIC_FIOLE,
  acknowledgeTutorialIntro,
  completeTutorial,
  createTutorialCampaign,
  getTutorialStep,
  isTutorialActionAllowed,
} from './tutorial';
import { simulateTurn } from './simulation';
import type { CampaignState } from './types';
import {
  getIntegrityState,
  isAwakenedFaceActive,
  isDoubleStateKintsugi,
  isMintFaceActive,
} from './types';
import { migrateCampaignState } from '../store/gameStore';
import {
  COSTS,
  chooseRelicDraft,
  cycleExpeditionSeed,
  descendToNextCircle,
  extractToWorkshop,
  forgeNextRelic,
  forgeRelicByTemplate,
  getForgeableChoices,
  gildRelic,
  purifyRelic,
  reconstructRelic,
  setSelectedPactLevel,
  setSelectedSeal,
  sleeveRelic,
  startExpedition,
  toggleSquadMember,
  updateActiveDuel,
} from './workshop';

function makeBaseCampaign(): CampaignState {
  const { collection, squadIds } = createStarterCollection();
  return {
    collection,
    squadIds,
    resources: {
      essence: 100,
      goldPowder: 60,
      fragments: 2,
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
    activeExpedition: null,
  };
}

describe('Mint to Rot — Deterministic Core Engine', () => {
  it('evaluates elemental affinities, oppositions, ether, and inversion', () => {
    const exactFeu = evaluateResonance('feu', 'feu', false, false);
    expect(exactFeu).toEqual({ kind: 'friendly', fluxDelta: 1, wearDelta: -2 });

    const opposedFeuEau = evaluateResonance('feu', 'eau', false, false);
    expect(opposedFeuEau).toEqual({
      kind: 'opposed',
      fluxDelta: -1,
      wearDelta: 3,
    });

    const invertedFeuEau = evaluateResonance('feu', 'eau', false, true);
    expect(invertedFeuEau).toEqual({
      kind: 'friendly',
      fluxDelta: 1,
      wearDelta: -2,
    });

    const etherAwakened = evaluateResonance('ether', 'feu', true, false);
    expect(etherAwakened).toEqual({
      kind: 'ether',
      fluxDelta: 1,
      wearDelta: 0,
    });
  });

  it('initializes hybrid deterministic Grimoire cycle (4 ready T1, 2 ready T2)', () => {
    const { collection, squadIds } = createStarterCollection();
    const duel = createDuelState(1, collection, squadIds, 10, 10);

    const readyT1 = squadIds.filter((id) => isRelicReadyInGrimoire(duel, id));
    expect(readyT1.length).toBe(4);
    expect(duel.pa).toBe(3);
    expect(duel.enemyIntents.length).toBeGreaterThan(0);

    const turn2 = resolveTurn(duel);
    const readyT2 = squadIds.filter((id) => isRelicReadyInGrimoire(turn2, id));
    expect(readyT2.length).toBe(6);
  });

  it('guarantees 100% deterministic parity between simulateTurn() and resolveTurn()', () => {
    const { collection, squadIds } = createStarterCollection();
    let duel = createDuelState(1, collection, squadIds, 10, 10);

    duel = deployRelic(duel, squadIds[0], 0);
    duel = deployRelic(duel, squadIds[1], 1);
    duel = scarifyRelic(duel, 0);

    const preview = simulateTurn(duel);
    const resolved = resolveTurn(duel);

    expect(resolved.enemyCohesion).toBe(preview.enemyCohesionAfter);
    expect(resolved.playerCohesion).toBe(preview.playerCohesionAfter);

    for (const ptPreview of preview.interiorPoints) {
      const actual = resolved.interiorPoints[ptPreview.id];
      expect(actual.gauge).toBe(ptPreview.gaugeAfter);
      expect(actual.owner).toBe(ptPreview.ownerAfter);
    }

    for (const wear of preview.relicWear) {
      const actualRelic = resolved.relics[wear.relicId];
      expect(actualRelic.integrity).toBe(wear.integrityAfter);
      expect(actualRelic.broken).toBe(wear.willBreak);
    }
  });

  it('enforces Pression matérielle vs Maintien (0 wear on uncontested owned territories)', () => {
    const { collection, squadIds } = createStarterCollection();
    let duel = createDuelState(1, collection, squadIds, 10, 10);

    // Put Brasier Scellé (feu, E0 -> I0(feu), I1(air)) on vertex 0, and clear enemy from vertex 0..1
    duel = {
      ...duel,
      slots: duel.slots.map((s) => ({ ...s, enemyRelic: null })),
      interiorPoints: duel.interiorPoints.map((p) =>
        p.id === 0 || p.id === 1 ? { ...p, gauge: 3, owner: 'player' } : p
      ),
    };
    duel = deployRelic(duel, squadIds[0], 0);

    const preview = simulateTurn(duel);
    const wear = preview.relicWear.find((w) => w.relicId === squadIds[0])!;
    expect(wear.totalWear).toBe(0);
    expect(wear.reasons[0].label).toContain('Maintien');
  });

  it('supports Veille (sleep), Move, Recall cooldown, and Scarification Awakening / Ultime Canalisation', () => {
    const { collection, squadIds } = createStarterCollection();
    let duel = createDuelState(1, collection, squadIds, 10, 10);

    duel = deployRelic(duel, squadIds[0], 0);
    expect(duel.pa).toBe(2);

    // Scarify from 100 -> drops directly to 50 (Awakened)
    duel = scarifyRelic(duel, 0);
    expect(duel.relics[squadIds[0]].integrity).toBe(50);
    expect(getIntegrityState(duel.relics[squadIds[0]].integrity)).toBe('fissure');

    // Move relic to vertex 4
    duel = moveRelic(duel, 0, 4);
    expect(duel.slots[0].playerRelic).toBeNull();
    expect(duel.slots[4].playerRelic?.relicId).toBe(squadIds[0]);

    // Next turn: test Sleep protection and Ultime Canalisation
    duel = resolveTurn(duel);
    duel = toggleSleepRelic(duel, 4);
    const sleepPreview = simulateTurn(duel);
    const sleepWear = sleepPreview.relicWear.find(
      (w) => w.relicId === squadIds[0]
    )!;
    expect(sleepWear.totalWear).toBe(0);

    // Wake & Scarify into Ultime Canalisation -> guaranteed Rupture at end of turn
    duel = scarifyRelic(duel, 4);
    expect(duel.slots[4].playerRelic?.ultimateChanneling).toBe(true);
    const ultPreview = simulateTurn(duel);
    const ultWear = ultPreview.relicWear.find((w) => w.relicId === squadIds[0])!;
    expect(ultWear.willBreak).toBe(true);

    const afterUlt = resolveTurn(duel);
    expect(afterUlt.relics[squadIds[0]].broken).toBe(true);
    expect(afterUlt.slots[4].playerRelic).toBeNull();

    // Test Recall on another relic puts it on 1-turn recovery
    let duel2 = createDuelState(1, collection, squadIds, 10, 10);
    duel2 = deployRelic(duel2, squadIds[1], 2);
    duel2 = recallRelic(duel2, 2);
    expect(isRelicReadyInGrimoire(duel2, squadIds[1])).toBe(false);
    const nextTurn2 = resolveTurn(duel2);
    expect(isRelicReadyInGrimoire(nextTurn2, squadIds[1])).toBe(true);
  });

  it('models all 3 demon transgressions in deterministic TurnPreview', () => {
    const { collection, squadIds } = createStarterCollection();

    // Circle 1: Greffier adds +1 taint on friction
    let d1 = createDuelState(1, collection, squadIds, 10, 10);
    const enemyVertex1 = d1.slots.find((s) => s.enemyRelic !== null)!.vertexId;
    d1 = deployRelic(d1, squadIds[0], enemyVertex1);
    const p1 = simulateTurn(d1);
    expect(p1.relicWear[0].taintAdded).toBe(1);

    // Circle 2: Tisserande inverts affinities on even turns
    let d2 = createDuelState(2, collection, squadIds, 10, 10);
    expect(d2.transgression.invertedInteriorId).toBeNull();
    d2 = resolveTurn(d2); // turn 2 (even)
    expect(d2.transgression.invertedInteriorId).toBe(0);

    // Circle 3: Falsificateur falsifies one E->I link
    let d3 = createDuelState(3, collection, squadIds, 10, 10);
    d3 = deployRelic(d3, squadIds[0], 0);
    d3 = resolveTurn(d3);
    expect(d3.transgression.falsifiedLink).not.toBeNull();
  });

  it('handles expedition extraction, workshop goldsmithing (Purify, Sleeve, Gild, Reconstruct)', () => {
    let campaign = makeBaseCampaign();
    const id0 = campaign.squadIds[0];
    const id1 = campaign.squadIds[1];

    // Simulate damaged & tainted & broken relics in collection
    campaign.collection[id0].integrity = 40;
    campaign.collection[id0].taint = 2;
    campaign.collection[id1].integrity = 0;
    campaign.collection[id1].broken = true;

    // Purify id0
    campaign = purifyRelic(campaign, id0);
    expect(campaign.collection[id0].taint).toBe(0);
    expect(campaign.collection[id0].integrity).toBe(65);
    expect(campaign.resources.essence).toBe(100 - COSTS.purifyEssence);

    // Sleeve id0
    campaign = sleeveRelic(campaign, id0);
    expect(campaign.collection[id0].sleeved).toBe(true);
    expect(campaign.collection[id0].sleeveShield).toBe(15);

    // Gild (Kintsugi) requires integrity <= 50
    expect(gildRelic(campaign, id0).collection[id0].gilded).toBe(false);
    campaign.collection[id0].integrity = 45;
    campaign = gildRelic(campaign, id0);
    expect(campaign.collection[id0].gilded).toBe(true);
    expect(campaign.collection[id0].maxIntegrity).toBe(85);
    expect(campaign.collection[id0].integrity).toBe(85);

    // Reconstruct broken id1
    campaign = reconstructRelic(campaign, id1);
    expect(campaign.collection[id1].broken).toBe(false);
    expect(campaign.collection[id1].maxIntegrity).toBe(90);

    // Expedition flow: start -> win duel 1 -> extract -> verify loot banked
    campaign = startExpedition(campaign);
    expect(campaign.activeExpedition).not.toBeNull();

    const wonDuel = {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory' as const,
    };
    campaign = updateActiveDuel(campaign, wonDuel);
    expect(campaign.activeExpedition!.phase).toBe('extraction');

    const prevEssence = campaign.resources.essence;
    campaign = extractToWorkshop(campaign);
    expect(campaign.activeExpedition).toBeNull();
    expect(campaign.resources.essence).toBeGreaterThan(prevEssence);

    // Test descending to circle 2
    campaign = startExpedition(campaign);
    campaign = updateActiveDuel(campaign, {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory',
    });
    campaign = descendToNextCircle(campaign);
    expect(campaign.activeExpedition!.currentCircle).toBe(2);
    expect(campaign.activeExpedition!.phase).toBe('duel');
  });

  it('activates Mint (>50), Awakened (<=50), and Double-State Kintsugi (gilded && >50)', () => {
    const brasierTpl = getRelicTemplateById('brasier-scelle')!;
    const brasier = createRelicInstance(brasierTpl, 'test-brasier');

    // Mint state (100): Mint active, Awakened inactive
    expect(isMintFaceActive(brasier)).toBe(true);
    expect(isAwakenedFaceActive(brasier)).toBe(false);
    expect(isDoubleStateKintsugi(brasier)).toBe(false);

    // Awakened state (50): Mint inactive, Awakened active
    brasier.integrity = 50;
    expect(isMintFaceActive(brasier)).toBe(false);
    expect(isAwakenedFaceActive(brasier)).toBe(true);
    expect(isDoubleStateKintsugi(brasier)).toBe(false);

    // Double-State Kintsugi (gilded, 85 > 50): BOTH Mint and Awakened active!
    brasier.gilded = true;
    brasier.integrity = 85;
    expect(isMintFaceActive(brasier)).toBe(true);
    expect(isAwakenedFaceActive(brasier)).toBe(true);
    expect(isDoubleStateKintsugi(brasier)).toBe(true);

    let duel = createDuelState(1, { 'test-brasier': brasier }, ['test-brasier'], 10, 10);
    // Ensure enemy on vertex 0 so both Égide (Mint) and Siphon (Éveil) trigger in Friction
    duel = {
      ...duel,
      slots: duel.slots.map((s) =>
        s.vertexId === 0
          ? {
              ...s,
              enemyRelic: {
                id: 'e0',
                name: 'Cible Test',
                element: 'feu',
                flowCCW: 1,
                flowCW: 1,
                awakened: false,
                integrity: 80,
                maxIntegrity: 80,
                relayPower: 0,
                relayDirection: 'none',
              },
            }
          : { ...s, enemyRelic: null }
      ),
    };
    duel = deployRelic(duel, 'test-brasier', 0);
    const preview = simulateTurn(duel);
    expect(preview.triggeredAbilities.some((t) => t.keyword === 'egide')).toBe(true);
    expect(preview.triggeredAbilities.some((t) => t.keyword === 'siphon')).toBe(true);
    expect(preview.bonusDamageToEnemy).toBe(1);
  });

  it('resolves Flux & Wheel keywords: Symbiose, Perce-Sceau, Transmutation, Miroir (no loop), Ancre, Fiel', () => {
    const encensoir = createRelicInstance(getRelicTemplateById('encensoir-zephyr')!, 'r-enc');
    const lance = createRelicInstance(getRelicTemplateById('lance-soufre')!, 'r-lance'); // Perce-Sceau Mint
    const sablier = createRelicInstance(getRelicTemplateById('sablier-obsidienne')!, 'r-sab'); // Transmutation Mint
    const miroir = createRelicInstance(getRelicTemplateById('miroir-mercure')!, 'r-mir');
    miroir.integrity = 45; // Awakened -> Miroir 2
    const fiole = createRelicInstance(getRelicTemplateById('fiole-stygienne')!, 'r-fio');
    fiole.integrity = 45; // Awakened -> Fiel 1
    fiole.taint = 2;

    const relics = {
      'r-enc': encensoir,
      'r-lance': lance,
      'r-sab': sablier,
      'r-mir': miroir,
      'r-fio': fiole,
    };
    const ids = Object.keys(relics);

    // Put Lance (feu) on vertex 2 -> CCW connects to I2 (eau, opposed!)
    // Put Encensoir (Symbiose 1 Mint) on vertex 1 (adjacent to 2)
    // Put Miroir (Miroir 2) on vertex 0 facing an enemy with Miroir 2 (test no infinite loop)
    // Put Sablier (terre, Transmutation Mint) on vertex 1? Wait: I1 is Air (opposed to Terre!)
    let duel = createDuelState(3, relics, ids, 10, 10);
    // Clear enemy relics and place a single Miroir 2 + Ancre 1 enemy on vertex 0
    duel = {
      ...duel,
      transgression: {
        ...duel.transgression,
        invertedInteriorId: 2, // Tisserande inversion on I2 — Sablier (Transmutation) should ignore!
        falsifiedLink: { vertexId: 2, direction: 'ccw' }, // Perce-Sceau should ignore this!
      },
      slots: duel.slots.map((s) =>
        s.vertexId === 0
          ? {
              ...s,
              enemyRelic: {
                id: 'e-mir',
                name: 'Contre-Sceau',
                element: 'ether',
                flowCCW: 2,
                flowCW: 2,
                awakened: true,
                integrity: 45,
                maxIntegrity: 90,
                relayPower: 0,
                relayDirection: 'none',
                ability: { keyword: 'miroir', value: 2 },
              },
            }
          : { ...s, enemyRelic: null }
      ),
    };

    // Deploy Miroir on 0, Sablier on 1 (I1=Air is opposed to Terre -> Transmutation converts to +1!), Lance on 2 (I2=Eau is opposed to Feu + falsified -> Perce-Sceau ignores both!)
    duel = deployRelic(duel, 'r-mir', 0);
    duel = deployRelic(duel, 'r-sab', 1);
    duel = deployRelic(duel, 'r-lance', 2);

    const preview = simulateTurn(duel);
    // Miroir (eau) on vertex 0 CCW -> I0 (feu, opposed -1): prePlayerFlux = 1 + 1 - 1 = 1; preEnemyFlux (ether awakened on feu) = 2 + 1 = 3
    // Player Miroir copies min(2, 3) = 2 -> 3. Enemy Miroir copies min(2, 1) = 1 -> 4. No loop!
    const v0Ccw = preview.links.find((l) => l.vertexId === 0 && l.direction === 'ccw')!;
    expect(v0Ccw.playerFlux).toBe(3);
    expect(v0Ccw.enemyFlux).toBe(4);
    expect(preview.triggeredAbilities.some((t) => t.keyword === 'transmutation')).toBe(true);

    // Sablier on vertex 1 (CCW base=0, CW base=2 -> I2=Eau, friendly +1 = 3). Let's check CCW on vertex 1? base=0.
    // Lance on vertex 2 CCW (base=3, I2=Eau inverted to friendly +1, ignores Falsified via Perce-Sceau -> 4)
    const v2Ccw = preview.links.find((l) => l.vertexId === 2 && l.direction === 'ccw')!;
    expect(v2Ccw.playerFlux).toBe(4);
    expect(v2Ccw.falsified).toBe(false);

    // Also verify Sablier (Transmutation) converts raw Opposition (Terre vs Air on I1) into Friendly (+1)
    let dTrans = createDuelState(1, { 'r-sab': sablier }, ['r-sab'], 10, 10);
    dTrans = { ...dTrans, slots: dTrans.slots.map((s) => ({ ...s, enemyRelic: null })) };
    dTrans = deployRelic(dTrans, 'r-sab', 0); // CW -> I1 (air), opposed to terre!
    const pTrans = simulateTurn(dTrans);
    const sabCw = pTrans.links.find((l) => l.vertexId === 0 && l.direction === 'cw')!;
    expect(sabCw.playerFlux).toBe(3); // base 2 + 1 transmuted friendly!
    expect(sabCw.playerResonance).toBe('friendly');

    // Test Fiel + Symbiose + Ancre in a focused duel
    const fioleDuel = createDuelState(1, { 'r-fio': fiole, 'r-enc': encensoir }, ['r-fio', 'r-enc'], 10, 10);
    let d2: typeof fioleDuel = {
      ...fioleDuel,
      slots: fioleDuel.slots.map((s) =>
        s.vertexId === 0
          ? {
              ...s,
              enemyRelic: {
                id: 'e-ancre',
                name: 'Ancre Ennemie',
                element: 'terre',
                flowCCW: 1,
                flowCW: 0,
                awakened: false,
                integrity: 80,
                maxIntegrity: 80,
                relayPower: 0,
                relayDirection: 'none',
                ability: { keyword: 'ancre', value: 1 },
              },
            }
          : { ...s, enemyRelic: null }
      ),
    };
    d2 = deployRelic(d2, 'r-fio', 0); // Awakened Fiel 1 with taint=2 (+2), baseCCW=2 + awakened 1 = 3 -> +2 Fiel +1 Symbiose from vertex 1 = 6; I0=Feu opposed (-1) => 5!
    d2 = deployRelic(d2, 'r-enc', 1); // Symbiose 1 Mint
    const p2 = simulateTurn(d2);
    const fLink = p2.links.find((l) => l.vertexId === 0 && l.direction === 'ccw')!;
    expect(fLink.playerFlux).toBe(5);
    // Enemy Ancre 1 on I0 should reduce positive net shift by 1 (net = 5 - 0 = 5, clamped 3 -> reduced by 1 -> +2)
    expect(p2.interiorPoints[0].gaugeAfter).toBe(2);
  });

  it('resolves Wear & Sustain keywords: Égide, Osmose, Purge, and Enemy Fiel', () => {
    const brasier = createRelicInstance(getRelicTemplateById('brasier-scelle')!, 'r-bra'); // Mint: Égide 3
    const fiole = createRelicInstance(getRelicTemplateById('fiole-stygienne')!, 'r-fio'); // Mint: Purge 1
    fiole.taint = 2;
    const miroir = createRelicInstance(getRelicTemplateById('miroir-mercure')!, 'r-mir'); // Mint: Osmose 5
    brasier.integrity = 80;

    let duel = createDuelState(
      1,
      { 'r-bra': brasier, 'r-fio': fiole, 'r-mir': miroir },
      ['r-bra', 'r-fio', 'r-mir'],
      10,
      10
    );
    duel = {
      ...duel,
      slots: duel.slots.map((s) =>
        s.vertexId === 0
          ? {
              ...s,
              enemyRelic: {
                id: 'e-fiel',
                name: 'Tampon Test',
                element: 'eau',
                flowCCW: 1,
                flowCW: 1,
                awakened: false,
                integrity: 80,
                maxIntegrity: 80,
                relayPower: 0,
                relayDirection: 'none',
                ability: { keyword: 'fiel', value: 1 },
              },
            }
          : { ...s, enemyRelic: null }
      ),
    };

    // Place Brasier (Égide 3) on 0, Miroir (Osmose 5) on 1, Fiole (Purge 1) on 4 (adjacent to 0!)
    duel = deployRelic(duel, 'r-bra', 0);
    duel = deployRelic(duel, 'r-mir', 1);
    duel = deployRelic(duel, 'r-fio', 4);

    const preview = simulateTurn(duel);
    const braWear = preview.relicWear.find((w) => w.relicId === 'r-bra')!;
    const fioWear = preview.relicWear.find((w) => w.relicId === 'r-fio')!;

    // Enemy Fiel + Greffier Encre Corrosive on vertex 0 -> +2 taintAdded, then Purge 1 from Fiole (adjacent vertex 4) removes 1!
    expect(braWear.taintAdded).toBe(2);
    expect(braWear.taintRemoved).toBe(1);
    // Osmose 5 from Miroir (vertex 1) heals Brasier (+5)
    expect(braWear.integrityHealed).toBe(5);
    // Égide 3 mitigates wear on both Brasier and Fiole
    expect(braWear.reasons.some((r) => r.label.includes('Égide'))).toBe(true);
    expect(fioWear.taintRemoved).toBe(1);

    const resolved = resolveTurn(duel);
    expect(resolved.relics['r-bra'].taint).toBe(1);
    expect(resolved.relics['r-fio'].taint).toBe(1);
    expect(resolved.relics['r-bra'].integrity).toBe(braWear.integrityAfter);
  });

  it('enforces anti-stall caps on Baume & Alchimie, and executes all Rupture effects (Martyre, Élan, Héritage, Récolte)', () => {
    const calice = createRelicInstance(getRelicTemplateById('calice-eclipse')!, 'r-cal'); // Mint Baume 1 (cap 1), Rupture Récolte +25 Or +1 Frg
    const encensoir = createRelicInstance(getRelicTemplateById('encensoir-zephyr')!, 'r-enc'); // Rupture Élan 1
    const basalte = createRelicInstance(getRelicTemplateById('sceau-basalte')!, 'r-bas'); // Rupture Héritage 15
    const lance = createRelicInstance(getRelicTemplateById('lance-soufre')!, 'r-lan'); // Rupture Martyre 3
    lance.integrity = 40;
    encensoir.integrity = 40;
    basalte.integrity = 40;

    let duel = createDuelState(
      1,
      { 'r-cal': calice, 'r-enc': encensoir, 'r-bas': basalte, 'r-lan': lance },
      ['r-cal', 'r-enc', 'r-bas', 'r-lan'],
      6,
      10
    );
    duel = {
      ...duel,
      slots: duel.slots.map((s) => ({ ...s, enemyRelic: null })),
      // Put I0 and I1 in player ownership so Calice on vertex 0 is in pure Maintenance
      interiorPoints: duel.interiorPoints.map((p) =>
        p.id === 0 || p.id === 1 ? { ...p, gauge: 3, owner: 'player' } : p
      ),
    };

    duel = deployRelic(duel, 'r-cal', 0);
    const pBaume = simulateTurn(duel);
    expect(pBaume.playerCohesionHealed).toBe(1);

    // Resolve turn 1 -> Baume cap (1/1) reached; turn 2 should not heal again
    duel = resolveTurn(duel);
    expect(duel.playerCohesion).toBe(7);
    duel = {
      ...duel,
      slots: duel.slots.map((s) => ({ ...s, enemyRelic: null })),
      interiorPoints: duel.interiorPoints.map((p) =>
        p.id === 0 || p.id === 1 ? { ...p, gauge: 3, owner: 'player' } : p
      ),
    };
    const pBaume2 = simulateTurn(duel);
    expect(pBaume2.playerCohesionHealed).toBe(0);

    // Test Ruptures: Encensoir (Élan 1), Basalte (Héritage 15), Lance (Martyre 3) all scarified into Ultime Canalisation
    // Deploy Basalte & Lance & Encensoir, plus Calice stays alive to receive Héritage (+15 integrity & +10 shield)
    calice.integrity = 70;
    duel = {
      ...duel,
      pa: 10,
      relics: {
        ...duel.relics,
        'r-cal': { ...duel.relics['r-cal'], integrity: 70 },
      },
    };
    duel = deployRelic(duel, 'r-enc', 1);
    duel = deployRelic(duel, 'r-bas', 2);
    duel = deployRelic(duel, 'r-lan', 3);
    duel = scarifyRelic(duel, 1);
    duel = scarifyRelic(duel, 2);
    duel = scarifyRelic(duel, 3);

    const ruptPreview = simulateTurn(duel);
    expect(ruptPreview.bonusDamageToEnemy).toBe(3); // Martyre 3
    expect(ruptPreview.bonusPaNextTurn).toBe(1); // Élan 1
    expect(ruptPreview.resetGrimoireCooldowns).toBe(true);
    const calWear = ruptPreview.relicWear.find((w) => w.relicId === 'r-cal')!;
    expect(calWear.shieldGranted).toBe(10);
    expect(calWear.integrityHealed).toBe(15);

    const afterRupt = resolveTurn(duel);
    expect(afterRupt.pa).toBe(afterRupt.maxPa + 1);
    expect(afterRupt.relics['r-cal'].sleeved).toBe(true);
    expect(afterRupt.relics['r-cal'].sleeveShield).toBe(10);
    expect(afterRupt.enemyCohesion).toBe(ruptPreview.enemyCohesionAfter);

    // Test Alchimie anti-stall cap (2x/duel) and banking into unsecuredLoot
    // Note: astrolabe-vide is 5th starter relic, so it unlocks on Turn 2
    let campaign = makeBaseCampaign();
    campaign = startExpedition(campaign);
    let dAlch = resolveTurn(campaign.activeExpedition!.activeDuel!); // Turn 2
    const astrolabeId = campaign.squadIds.find((id) => id.includes('astrolabe-vide'))!;
    dAlch = deployRelic(dAlch, astrolabeId, 0); // Pression active -> +10 Essence (1/2)
    dAlch = resolveTurn(dAlch);
    expect(dAlch.pendingLoot.essence).toBe(10);
    dAlch = resolveTurn(dAlch); // (2/2)
    expect(dAlch.pendingLoot.essence).toBe(20);
    dAlch = resolveTurn(dAlch); // capped at 2 -> stays 20!
    expect(dAlch.pendingLoot.essence).toBe(20);

    // Victory banks pendingLoot into unsecuredLoot
    campaign = updateActiveDuel(campaign, { ...dAlch, status: 'victory' });
    expect(campaign.activeExpedition!.unsecuredLoot.essence).toBe(
      dAlch.demon.rewardEssence + 20
    );
  });

  it('supports deterministic Workshop Relic Forging and legacy v1 save migration', () => {
    let campaign = makeBaseCampaign();
    const initialCount = Object.keys(campaign.collection).length;
    expect(initialCount).toBe(6);

    campaign = forgeNextRelic(campaign);
    expect(Object.keys(campaign.collection).length).toBe(initialCount + 1);
    expect(campaign.resources.essence).toBe(100 - COSTS.forgeEssence);
    expect(campaign.resources.goldPowder).toBe(60 - COSTS.forgeGold);

    // Confirm all 14 templates exist (6 starters + 8 unlockables)
    expect(RELIC_TEMPLATES.length).toBe(14);

    // Test legacy save migration where `abilities` and `abilityUses`/`pendingLoot` are absent
    const legacy = makeBaseCampaign();
    for (const r of Object.values(legacy.collection)) {
      // @ts-expect-error simulating legacy v1 save
      delete r.abilities;
    }
    const migrated = migrateCampaignState(legacy);
    for (const r of Object.values(migrated.collection)) {
      expect(r.abilities).toBeDefined();
      expect(Object.keys(r.abilities).length).toBeGreaterThan(0);
    }
  });

  it('maintains 100% parity between simulateTurn and resolveTurn on a complex multi-ability board (including Récolte and Enemy Siphon)', () => {
    const calice = createRelicInstance(getRelicTemplateById('calice-eclipse')!, 'p-cal');
    calice.integrity = 40; // Awakened + Ultime -> Rupture Récolte (+25 Or +1 Frg)
    const creuset = createRelicInstance(getRelicTemplateById('creuset-avarice')!, 'p-cre'); // Mint Alchimie +10 Or (Friction)
    const ostensoir = createRelicInstance(getRelicTemplateById('ostensoir-peste')!, 'p-ost'); // Mint Égide 4
    const cloche = createRelicInstance(getRelicTemplateById('cloche-seraphin')!, 'p-clo'); // Mint Osmose 6

    const relics = {
      'p-cal': calice,
      'p-cre': creuset,
      'p-ost': ostensoir,
      'p-clo': cloche,
    };

    let duel = createDuelState(3, relics, Object.keys(relics), 10, 10);
    duel = {
      ...duel,
      pa: 10,
      slots: duel.slots.map((s) =>
        s.vertexId === 1
          ? {
              ...s,
              enemyRelic: {
                id: 'e-siphon',
                name: 'Parjure d’Airain',
                element: 'feu',
                flowCCW: 3,
                flowCW: 1,
                awakened: true,
                integrity: 40,
                maxIntegrity: 85,
                relayPower: 0,
                relayDirection: 'none',
                ability: { keyword: 'siphon', value: 1 },
              },
            }
          : { ...s, enemyRelic: null }
      ),
    };

    duel = deployRelic(duel, 'p-cal', 0);
    duel = scarifyRelic(duel, 0); // Ultime Canalisation -> Récolte +25 Or + 1 Frg
    duel = deployRelic(duel, 'p-cre', 1); // Friction vs Enemy Siphon -> +10 Or & -1 Player Cohesion
    duel = deployRelic(duel, 'p-ost', 2); // Égide 4 adjacent to 1
    duel = deployRelic(duel, 'p-clo', 3); // Osmose 6 adjacent to 2

    const preview = simulateTurn(duel);
    expect(preview.bonusDamageToPlayer).toBe(1);
    // Calice (Éveil Alchimie +12 Or + Rupture Récolte +25 Or, +1 Frg) + Creuset (Mint Alchimie +10 Or) = 47 Or, 1 Frg
    expect(preview.bonusLoot).toEqual({ essence: 0, goldPowder: 47, fragments: 1 });

    const resolved = resolveTurn(duel);
    expect(resolved.enemyCohesion).toBe(preview.enemyCohesionAfter);
    expect(resolved.playerCohesion).toBe(preview.playerCohesionAfter);
    expect(resolved.pendingLoot).toEqual(preview.bonusLoot);

    for (const pt of preview.interiorPoints) {
      expect(resolved.interiorPoints[pt.id].gauge).toBe(pt.gaugeAfter);
      expect(resolved.interiorPoints[pt.id].owner).toBe(pt.ownerAfter);
    }

    for (const wear of preview.relicWear) {
      expect(resolved.relics[wear.relicId].integrity).toBe(wear.integrityAfter);
      expect(resolved.relics[wear.relicId].broken).toBe(wear.willBreak);
      expect(resolved.relics[wear.relicId].sleeveShield).toBe(wear.sleeveRemainingAfter);
    }
  });

  it('supports Circle 4 (Archiviste du Néant) with Décret d’Oubli and Perce-Sceau/Transmutation immunity', () => {
    const brasier = createRelicInstance(getRelicTemplateById('brasier-scelle')!, 'p-bra'); // Normal (not immune)
    const lance = createRelicInstance(getRelicTemplateById('lance-soufre')!, 'p-lan'); // Perce-Sceau Mint (immune!)

    let duel = createDuelState(4, { 'p-bra': brasier, 'p-lan': lance }, ['p-bra', 'p-lan'], 10, 10);
    expect(duel.demon.id).toBe('archiviste');
    expect(duel.demon.maxCohesion).toBe(22);
    // Turn 1 -> oblivionVertex = 0 (E1)
    expect(duel.transgression.oblivionVertex).toBe(0);

    // Clear enemies on vertex 0 so we isolate Décret d'Oubli wear & flux
    duel = {
      ...duel,
      slots: duel.slots.map((s) => ({ ...s, enemyRelic: null })),
    };

    const dBrasier = deployRelic(duel, 'p-bra', 0);
    const pBrasier = simulateTurn(dBrasier);
    const braWear = pBrasier.relicWear.find((w) => w.relicId === 'p-bra')!;
    expect(braWear.reasons.some((r) => r.label === 'Décret d’Oubli')).toBe(true);
    // Pression 8 + Décret d'Oubli 4 - Affinité exacte (Feu/I0) 2 - Égide(3) 3 = 7
    expect(braWear.totalWear).toBe(7);
    const braLink = pBrasier.links.find((l) => l.vertexId === 0 && l.direction === 'ccw')!;
    expect(braLink.playerFlux).toBe(2); // base 2 + friendly Feu 1 - Décret d'Oubli 1 = 2

    const dLance = deployRelic(duel, 'p-lan', 0);
    const pLance = simulateTurn(dLance);
    const lanWear = pLance.relicWear.find((w) => w.relicId === 'p-lan')!;
    expect(lanWear.reasons.some((r) => r.label === 'Décret d’Oubli')).toBe(false);
    const lanLink = pLance.links.find((l) => l.vertexId === 0 && l.direction === 'ccw')!;
    expect(lanLink.playerFlux).toBe(4); // base 3 + friendly Feu 1, no -1 penalty!
  });

  it('handles deterministic Inter-Circle Events (single-use) and legacy expedition migration', () => {
    let campaign = makeBaseCampaign();
    campaign = startExpedition(campaign);
    expect(campaign.activeExpedition!.maxCircles).toBe(4);

    // Simulate winning Circle 1
    campaign = updateActiveDuel(campaign, {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory',
    });
    expect(campaign.activeExpedition!.phase).toBe('extraction');

    const evt1 = getInterCircleEvent(1);
    expect(evt1).not.toBeNull();
    expect(evt1!.choices.length).toBe(3);

    const goldBefore = campaign.activeExpedition!.unsecuredLoot.goldPowder;
    campaign = applyInterCircleChoice(campaign, 'soufre-awaken');
    expect(campaign.activeExpedition!.unsecuredLoot.goldPowder).toBe(goldBefore + 25);
    expect(campaign.activeExpedition!.resolvedEventCircles).toContain(1);
    // Exactly one relic awakened at 50
    const awakenedCount = Object.values(campaign.activeExpedition!.expeditionRelics).filter(
      (r) => r.integrity === 50
    ).length;
    expect(awakenedCount).toBe(1);

    // Second choice in same circle is ignored (single-use enforcement)
    const afterSecondTry = applyInterCircleChoice(campaign, 'soufre-balm');
    expect(afterSecondTry).toBe(campaign);

    // Legacy expedition migration restores resolvedEventCircles & oblivionVertex
    let legacy = makeBaseCampaign();
    legacy = startExpedition(legacy);
    // @ts-expect-error simulating pre-v2 expedition save
    delete legacy.activeExpedition!.resolvedEventCircles;
    // @ts-expect-error simulating pre-v2 transgression save
    delete legacy.activeExpedition!.activeDuel!.transgression.oblivionVertex;
    const migrated = migrateCampaignState(legacy);
    expect(migrated.activeExpedition!.resolvedEventCircles).toEqual([]);
    expect(migrated.activeExpedition!.activeDuel!.transgression.oblivionVertex).toBeNull();
  });

  it('rotates deterministically across all 16 combinations of the 8 Demons and models the 4 new Transgressions', () => {
    expect(ALL_DEMONS_ORDERED.length).toBe(8);
    expect(getExpeditionDemons(0)).toEqual([
      'greffier',
      'tisserande',
      'falsificateur',
      'archiviste',
    ]);

    const seenRoutes = new Set<string>();
    for (let seed = 0; seed < 16; seed += 1) {
      seenRoutes.add(getExpeditionDemons(seed).join(','));
    }
    expect(seenRoutes.size).toBe(16);

    const brasier = createRelicInstance(getRelicTemplateById('brasier-scelle')!, 'p-bra');

    // 1. Encenseur (Circle 1B): caps Mint shift on I0 to +1, pierced when Awakened
    let dEnc = createDuelState(
      1,
      { 'p-bra': brasier },
      ['p-bra'],
      10,
      10,
      { demonId: 'encenseur' }
    );
    dEnc = {
      ...dEnc,
      slots: dEnc.slots.map((s) => ({ ...s, enemyRelic: null })),
    };
    dEnc = deployRelic(dEnc, 'p-bra', 0); // Mint Brasier -> I0 (Feu) sends 3 flux, capped to +1!
    const pEncMint = simulateTurn(dEnc);
    expect(pEncMint.interiorPoints[0].smothered).toBe(true);
    expect(pEncMint.interiorPoints[0].gaugeAfter).toBe(1);

    dEnc = scarifyRelic(dEnc, 0); // Awakened at 50 -> pierces Encens Suffocant (+3 full shift)!
    const pEncAwk = simulateTurn(dEnc);
    expect(pEncAwk.interiorPoints[0].smothered).toBe(false);
    expect(pEncAwk.interiorPoints[0].gaugeAfter).toBe(3);

    // 2. Verrier (Circle 2B): +6 wear on Mint at brittleVertex, +1 Flux and 0 extra wear when Awakened
    const mintBrasier = createRelicInstance(getRelicTemplateById('brasier-scelle')!, 'v-bra');
    let dVer = createDuelState(
      2,
      { 'v-bra': mintBrasier },
      ['v-bra'],
      10,
      10,
      { demonId: 'verrier' }
    );
    const brittleV = dVer.transgression.brittleVertex!;
    dVer = {
      ...dVer,
      slots: dVer.slots.map((s) => ({ ...s, enemyRelic: null })),
    };
    dVer = deployRelic(dVer, 'v-bra', brittleV);
    const pVerMint = simulateTurn(dVer);
    const verMintWear = pVerMint.relicWear[0];
    expect(
      verMintWear.reasons.some((r) => r.label.includes('Résonance Cristalline'))
    ).toBe(true);

    dVer = scarifyRelic(dVer, brittleV); // Awakened -> no crystalline wear, +1 Flux!
    const pVerAwk = simulateTurn(dVer);
    expect(
      pVerAwk.relicWear[0].reasons.some((r) =>
        r.label.includes('Résonance Cristalline')
      )
    ).toBe(false);
    expect(
      pVerAwk.triggeredAbilities.some((t) => t.label === 'Résonance Cristalline')
    ).toBe(true);

    // 3. Collecteur (Circle 3B): Dîme Sanglante deals +1 direct Cohesion damage if tithe point has 0 player flux & isn't player-owned
    let dCol = createDuelState(
      3,
      { 'v-bra': mintBrasier },
      ['v-bra'],
      10,
      10,
      { demonId: 'collecteur' }
    );
    dCol = {
      ...dCol,
      slots: dCol.slots.map((s) => ({ ...s, enemyRelic: null })),
    };
    const titheId = dCol.transgression.titheInteriorId!; // Turn 1 -> (1+1)%5 = 2 (I3)
    const pColUnpaid = simulateTurn(dCol);
    expect(pColUnpaid.interiorPoints[titheId].titheTriggered).toBe(true);
    expect(pColUnpaid.bonusDamageToPlayer).toBe(1);

    // Deploying on vertex titheId sends CCW flux directly into titheId -> negates Tithe!
    const dColPaid = deployRelic(dCol, 'v-bra', titheId);
    const pColPaid = simulateTurn(dColPaid);
    expect(pColPaid.interiorPoints[titheId].titheTriggered).toBe(false);
    expect(pColPaid.bonusDamageToPlayer).toBe(0);

    // 4. Horloger (Circle 4B): clockworkVertex penalty + Turn 3 global CW enemy relay surge
    let dHor = createDuelState(
      4,
      { 'v-bra': mintBrasier },
      ['v-bra'],
      20,
      20,
      { demonId: 'horloger' }
    );
    dHor = resolveTurn(dHor); // Turn 2
    dHor = resolveTurn(dHor); // Turn 3 (multiple of 3 -> surge!)
    expect(dHor.turn).toBe(3);
    const pHorT3 = simulateTurn(dHor);
    expect(
      pHorT3.relays.some((r) => r.side === 'enemy' && r.direction === 'cw')
    ).toBe(true);
    const resHorT3 = resolveTurn(dHor);
    expect(resHorT3.playerCohesion).toBe(pHorT3.playerCohesionAfter);
    expect(resHorT3.enemyCohesion).toBe(pHorT3.enemyCohesionAfter);
  });

  it('supports 1-of-3 Relic Draft, Orfèvre Tribute conversion, and 1-of-3 Workshop Forge selection', () => {
    let campaign = makeBaseCampaign();
    campaign = startExpedition(campaign);

    // Win Circle 1 -> offers 3 Relic Draft choices
    campaign = updateActiveDuel(campaign, {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory',
    });
    const draft1 = campaign.activeExpedition!.pendingRelicDraft!;
    expect(draft1).not.toBeNull();
    expect(draft1.length).toBe(3);
    expect(new Set(draft1).size).toBe(3);

    // Pick the 2nd choice explicitly
    const pickedTemplateId = draft1[1];
    campaign = chooseRelicDraft(campaign, pickedTemplateId);
    expect(campaign.activeExpedition!.pendingRelicDraft).toBeNull();
    expect(campaign.activeExpedition!.unsecuredLoot.newRelicIds).toEqual([
      pickedTemplateId,
    ]);

    // Descend to Circle 2 and win -> convert draft into Tribut d'Orfèvre (+30 Essence, +20 Gold)
    campaign = descendToNextCircle(campaign);
    campaign = updateActiveDuel(campaign, {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory',
    });
    const essBefore = campaign.activeExpedition!.unsecuredLoot.essence;
    const goldBefore = campaign.activeExpedition!.unsecuredLoot.goldPowder;
    campaign = chooseRelicDraft(campaign, 'tribute');
    expect(campaign.activeExpedition!.pendingRelicDraft).toBeNull();
    expect(campaign.activeExpedition!.unsecuredLoot.essence).toBe(
      essBefore + 30
    );
    expect(campaign.activeExpedition!.unsecuredLoot.goldPowder).toBe(
      goldBefore + 20
    );

    // Extract -> advances nextExpeditionSeed and banks the chosen relic
    campaign = extractToWorkshop(campaign);
    expect(campaign.nextExpeditionSeed).toBe(1);
    expect(
      Object.values(campaign.collection).some(
        (r) => r.templateId === pickedTemplateId
      )
    ).toBe(true);

    // Workshop 1-of-3 Forge blueprint selection
    const forgeChoices = getForgeableChoices(campaign);
    expect(forgeChoices.length).toBe(3);
    const targetForge = forgeChoices[2];
    campaign = forgeRelicByTemplate(campaign, targetForge.templateId);
    expect(
      Object.values(campaign.collection).some(
        (r) => r.templateId === targetForge.templateId
      )
    ).toBe(true);
  });

  it('rotates through the 9 Inter-Circle Sanctuaries across seeds and applies variant choices', () => {
    expect(INTER_CIRCLE_EVENT_POOLS[1].length).toBe(3);
    expect(INTER_CIRCLE_EVENT_POOLS[2].length).toBe(3);
    expect(INTER_CIRCLE_EVENT_POOLS[3].length).toBe(3);

    expect(getInterCircleEvent(1, 0)!.id).toBe('autel-soufre');
    expect(getInterCircleEvent(1, 1)!.id).toBe('fontaine-mercure');
    expect(getInterCircleEvent(1, 2)!.id).toBe('brasero-penitents');

    // Run seed 2 -> Circle 1 offers Brasero des Pénitents
    let campaign = makeBaseCampaign();
    campaign = cycleExpeditionSeed(cycleExpeditionSeed(campaign));
    expect(campaign.nextExpeditionSeed).toBe(2);
    campaign = startExpedition(campaign);
    campaign = updateActiveDuel(campaign, {
      ...campaign.activeExpedition!.activeDuel!,
      status: 'victory',
    });

    const essBefore = campaign.activeExpedition!.unsecuredLoot.essence;
    campaign = applyInterCircleChoice(campaign, 'brasero-double-awaken');
    expect(campaign.activeExpedition!.unsecuredLoot.essence).toBe(
      essBefore + 35
    );
    const awakenedAt50 = Object.values(
      campaign.activeExpedition!.expeditionRelics
    ).filter((r) => r.integrity === 50);
    expect(awakenedAt50.length).toBe(2);
  });

  it('unlocks Pact Ascension levels on Circle 4 triumph and applies cumulative Pact I..V rules', () => {
    let campaign = makeBaseCampaign();
    campaign = startExpedition(campaign);

    // Clear all 4 Circles at Pact 0 -> unlocks Pact I
    for (let c = 1; c <= 4; c += 1) {
      campaign = updateActiveDuel(campaign, {
        ...campaign.activeExpedition!.activeDuel!,
        status: 'victory',
      });
      if (c < 4) {
        campaign = descendToNextCircle(campaign);
      }
    }
    expect(campaign.activeExpedition!.phase).toBe('victory');
    campaign = extractToWorkshop(campaign);
    expect(campaign.highestClearedPact).toBe(0);
    expect(campaign.highestUnlockedPact).toBe(1);

    // Verify Pact V cumulative mechanics when unlocked
    campaign = {
      ...campaign,
      highestUnlockedPact: 5,
    };
    campaign = setSelectedPactLevel(campaign, 5);
    expect(campaign.selectedPactLevel).toBe(5);

    campaign = startExpedition(campaign);
    const exp5 = campaign.activeExpedition!;
    // Pact IV: player max Cohesion reduced from 10 to 8
    expect(exp5.playerMaxCohesion).toBe(8);

    const duel5 = exp5.activeDuel!;
    // Pact I: enemy max Cohesion +25%
    expect(duel5.enemyMaxCohesion).toBe(
      scaleDemonCohesionForPact(duel5.demon.maxCohesion, 5)
    );
    // Pact III: Circle 1 Turn 1 deploys 2 enemy relics, first one Awakened
    const activeEnemiesT1 = duel5.slots.filter((s) => s.enemyRelic !== null);
    expect(activeEnemiesT1.length).toBe(2);
    expect(activeEnemiesT1.some((s) => s.enemyRelic!.awakened)).toBe(true);

    // Pact II (+2 pressure wear = 10) & Pact V (+2 friction wear = 12)
    const enemySlot = activeEnemiesT1[0];
    const readyRelicId = exp5.squadIds[2]; // fiole-stygienne (no Égide)
    let dWear = deployRelic(duel5, readyRelicId, enemySlot.vertexId);
    const pWear = simulateTurn(dWear);
    const fioleWear = pWear.relicWear.find((w) => w.relicId === readyRelicId)!;
    expect(
      fioleWear.reasons.some(
        (r) => r.label.includes('Pression active') && r.delta === -10
      )
    ).toBe(true);
    expect(
      fioleWear.reasons.some(
        (r) => r.label.includes('Friction') && r.delta === -12
      )
    ).toBe(true);

    // Pact V Turn 3 auto-exalt + Pact IV (+1 inter-circle heal) & Pact V (+80% loot)
    dWear = resolveTurn(dWear); // Turn 2
    dWear = resolveTurn(dWear); // Turn 3 -> auto-exalt intent present!
    expect(dWear.enemyIntents.some((i) => i.kind === 'reinforce')).toBe(true);

    campaign = updateActiveDuel(campaign, {
      ...dWear,
      playerCohesion: 4,
      status: 'victory',
    });
    expect(campaign.activeExpedition!.unsecuredLoot.essence).toBe(
      scaleRewardForPact(dWear.demon.rewardEssence, 5) +
        dWear.pendingLoot.essence
    );
    campaign = descendToNextCircle(campaign);
    // Pact IV: +1 Cohesion heal between circles (4 -> 5)
    expect(campaign.activeExpedition!.playerCohesion).toBe(5);
  });

  it('supports single-step Undo and full Reset Turn before resolveTurn, clearing undoStack on resolution', () => {
    const { collection, squadIds } = createStarterCollection();
    let duel = createDuelState(1, collection, squadIds, 10, 10);
    expect(canUndoDuelAction(duel)).toBe(false);

    duel = deployRelic(duel, squadIds[0], 0); // 2 PA
    duel = scarifyRelic(duel, 0); // 1 PA, integrity 50, 1 scar
    duel = moveRelic(duel, 0, 4); // 0 PA
    expect(duel.pa).toBe(0);
    expect(duel.undoStack.length).toBe(3);
    expect(duel.relics[squadIds[0]].integrity).toBe(50);

    // Single undo reverts Move (back on vertex 0, 1 PA)
    duel = undoDuelAction(duel);
    expect(duel.pa).toBe(1);
    expect(duel.slots[0].playerRelic?.relicId).toBe(squadIds[0]);
    expect(duel.slots[4].playerRelic).toBeNull();

    // Reset turn reverts all remaining actions back to start of turn (3 PA, 100 integrity, 0 scars)
    duel = resetDuelTurn(duel);
    expect(canUndoDuelAction(duel)).toBe(false);
    expect(duel.pa).toBe(3);
    expect(duel.slots[0].playerRelic).toBeNull();
    expect(duel.relics[squadIds[0]].integrity).toBe(100);
    expect(duel.relics[squadIds[0]].scars.length).toBe(0);

    // Resolving turn clears undoStack
    duel = deployRelic(duel, squadIds[0], 2);
    expect(duel.undoStack.length).toBe(1);
    duel = resolveTurn(duel);
    expect(duel.undoStack.length).toBe(0);
  });

  it('implements all 6 Major Demonologist Seals and deterministic Achievement unlocking', () => {
    const { collection, squadIds } = createStarterCollection();

    // 1. Sceau de l'Orfèvre: +5 starting Gaine on all intact squad relics
    const dOrfevre = createDuelState(1, collection, squadIds, 10, 10, {
      sealId: 'sceau-orfevre',
    });
    for (const id of squadIds) {
      expect(dOrfevre.relics[id].sleeved).toBe(true);
      expect(dOrfevre.relics[id].sleeveShield).toBe(5);
    }

    // 2. Sceau de l'Archiviste: 4 PA on Turn 1 & all 6 relics ready immediately on Turn 1
    const dArch = createDuelState(1, collection, squadIds, 10, 10, {
      sealId: 'sceau-archiviste',
    });
    expect(dArch.pa).toBe(4);
    expect(
      squadIds.filter((id) => isRelicReadyInGrimoire(dArch, id)).length
    ).toBe(6);

    // 3. Sceau de Cendre Ardente: 1st Scarification costs 0 PA (reversible via Undo) & -2 wear on Awakened relics
    let dBraise = createDuelState(1, collection, squadIds, 10, 10, {
      sealId: 'sceau-braise',
    });
    dBraise = {
      ...dBraise,
      slots: dBraise.slots.map((s) => ({ ...s, enemyRelic: null })),
    };
    expect(isNextScarifyFree(dBraise)).toBe(true);
    dBraise = deployRelic(dBraise, squadIds[2], 0); // fiole-stygienne (no Égide), PA: 3 -> 2
    dBraise = scarifyRelic(dBraise, 0); // 0 PA! PA stays 2!
    expect(dBraise.pa).toBe(2);
    expect(isNextScarifyFree(dBraise)).toBe(false);
    const pBraise = simulateTurn(dBraise);
    expect(
      pBraise.relicWear[0].reasons.some((r) =>
        r.label.includes('Sceau de Cendre (-2)')
      )
    ).toBe(true);

    // Undo restores freeScarifyUsed = false!
    const undoneBraise = undoDuelAction(dBraise);
    expect(isNextScarifyFree(undoneBraise)).toBe(true);

    // 4. Sceau d'Or Vivant: removes the +3 rigid Kintsugi wear penalty on gilded relics
    const gildedFiole = createRelicInstance(
      getRelicTemplateById('fiole-stygienne')!,
      'g-fio'
    );
    gildedFiole.gilded = true;
    gildedFiole.integrity = 80;
    let dKint = createDuelState(
      1,
      { 'g-fio': gildedFiole },
      ['g-fio'],
      10,
      10,
      { sealId: 'sceau-kintsugi' }
    );
    dKint = {
      ...dKint,
      slots: dKint.slots.map((s) => ({ ...s, enemyRelic: null })),
    };
    dKint = deployRelic(dKint, 'g-fio', 0);
    const pKint = simulateTurn(dKint);
    expect(
      pKint.relicWear[0].reasons.some(
        (r) => r.label.includes('Or souple') && r.delta === -8
      )
    ).toBe(true);

    // 5. Sceau du Pentacle (+2 Pentacle bonus) & 6. Sceau du Martyre (+2 direct damage & +15 Essence on Rupture)
    const martyrFiole = createRelicInstance(
      getRelicTemplateById('fiole-stygienne')!,
      'm-fio'
    );
    martyrFiole.integrity = 40;
    let dMartyr = createDuelState(
      1,
      { 'm-fio': martyrFiole },
      ['m-fio'],
      10,
      10,
      { sealId: 'sceau-martyr' }
    );
    dMartyr = {
      ...dMartyr,
      slots: dMartyr.slots.map((s) => ({ ...s, enemyRelic: null })),
      interiorPoints: dMartyr.interiorPoints.map((p) =>
        p.id < 3 ? { ...p, gauge: 3, owner: 'player' } : p
      ),
    };
    dMartyr = deployRelic(dMartyr, 'm-fio', 0);
    dMartyr = scarifyRelic(dMartyr, 0); // Ultime -> Rupture!
    const pMartyr = simulateTurn(dMartyr);
    expect(pMartyr.bonusDamageToEnemy).toBe(2);
    expect(pMartyr.bonusLoot.essence).toBe(15);

    const dPent = { ...dMartyr, activeSealId: 'sceau-pentacle' as const };
    const pPent = simulateTurn(dPent);
    expect(pPent.playerPentacleResonance).toBe(true);
    expect(pPent.playerPentacleBonusDamage).toBe(2);

    // 7. Achievement unlocking grants linked Seals & allows equipping them
    let campaign = makeBaseCampaign(); // makeBaseCampaign starts with 2 fragments -> premiere-rupture!
    campaign.collection[campaign.squadIds[0]].integrity = 45;
    campaign = gildRelic(campaign, campaign.squadIds[0]); // unlocks premier-eveil & maitre-kintsugi!
    campaign = syncAchievementsAndSeals(campaign);
    expect(campaign.unlockedAchievements).toContain('premier-eveil');
    expect(campaign.unlockedAchievements).toContain('premiere-rupture');
    expect(campaign.unlockedAchievements).toContain('maitre-kintsugi');
    expect(campaign.unlockedSeals).toContain('sceau-braise');
    expect(campaign.unlockedSeals).toContain('sceau-martyr');
    expect(campaign.unlockedSeals).toContain('sceau-kintsugi');

    campaign = setSelectedSeal(campaign, 'sceau-kintsugi');
    expect(campaign.selectedSealId).toBe('sceau-kintsugi');
  });

  it('executes the entire 18-step scripted tutorial from Turn 1 duel through Extraction, Workshop Kintsugi/Reconstruction/Sleeve, and Binder completion', () => {
    let campaign = createTutorialCampaign();
    expect(campaign.tutorialActive).toBe(true);
    expect(campaign.tutorialCompleted).toBe(false);

    // Step 1: Intro modal blocks off-script actions until dismissed
    const sIntro = getTutorialStep(campaign, { screen: 'duel' })!;
    expect(sIntro.id).toBe('t1-intro');
    expect(sIntro.stepNumber).toBe(1);
    expect(
      isTutorialActionAllowed(sIntro, { kind: 'duel-command', command: 'resolve' })
    ).toBe(false);
    expect(isTutorialActionAllowed(sIntro, { kind: 'intro-dismiss' })).toBe(true);

    campaign = acknowledgeTutorialIntro(campaign);

    // Turn 1 — Step 2: Select Brasier -> Deploy on E1 (0)
    const sSelBra = getTutorialStep(campaign, { screen: 'duel' })!;
    expect(sSelBra.id).toBe('t1-select-brasier');
    expect(
      isTutorialActionAllowed(sSelBra, {
        kind: 'grimoire-select',
        relicId: TUTORIAL_RELIC_FIOLE,
      })
    ).toBe(false);

    const sDepE1 = getTutorialStep(campaign, {
      screen: 'duel',
      selectedGrimoireRelicId: TUTORIAL_RELIC_BRASIER,
    })!;
    expect(sDepE1.id).toBe('t1-deploy-e1');
    expect(
      isTutorialActionAllowed(sDepE1, { kind: 'vertex-select', vertexId: 3 })
    ).toBe(false);
    expect(
      isTutorialActionAllowed(sDepE1, { kind: 'vertex-select', vertexId: 0 })
    ).toBe(true);

    let duel = deployRelic(
      campaign.activeExpedition!.activeDuel!,
      TUTORIAL_RELIC_BRASIER,
      0
    );
    campaign = updateActiveDuel(campaign, duel);

    // Turn 1 — Step 3: Select Fiole -> Deploy on E2 (1)
    const sSelFio = getTutorialStep(campaign, { screen: 'duel' })!;
    expect(sSelFio.id).toBe('t1-select-fiole');
    const sDepE2 = getTutorialStep(campaign, {
      screen: 'duel',
      selectedGrimoireRelicId: TUTORIAL_RELIC_FIOLE,
    })!;
    expect(sDepE2.id).toBe('t1-deploy-e2');
    duel = deployRelic(duel, TUTORIAL_RELIC_FIOLE, 1);
    campaign = updateActiveDuel(campaign, duel);

    // Turn 1 — Step 4: Resolve Turn 1 (blocks undo/move, allows resolve)
    const sResT1 = getTutorialStep(campaign, { screen: 'duel' })!;
    expect(sResT1.id).toBe('t1-resolve');
    expect(
      isTutorialActionAllowed(sResT1, { kind: 'duel-command', command: 'undo' })
    ).toBe(false);
    expect(
      isTutorialActionAllowed(sResT1, { kind: 'duel-command', command: 'resolve' })
    ).toBe(true);

    const p1 = simulateTurn(duel);
    expect(p1.damageToEnemy).toBe(2);
    expect(p1.damageToPlayer).toBe(0);
    duel = resolveTurn(duel);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.turn).toBe(2);
    expect(duel.enemyCohesion).toBe(8);

    // Turn 2 — Step 5: Select E2 -> Scarify Fiole Stygienne to 50
    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t2-select-e2');
    const sScarFio = getTutorialStep(campaign, {
      screen: 'duel',
      selectedDeployedVertex: 1,
    })!;
    expect(sScarFio.id).toBe('t2-scarify-e2');
    duel = scarifyRelic(duel, 1);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.relics[TUTORIAL_RELIC_FIOLE].integrity).toBe(50);

    // Turn 2 — Step 6: Select Basalte -> Deploy on E3 (2)
    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t2-select-basalte');
    expect(
      getTutorialStep(campaign, {
        screen: 'duel',
        selectedGrimoireRelicId: TUTORIAL_RELIC_BASALTE,
      })!.id
    ).toBe('t2-deploy-e3');
    duel = deployRelic(duel, TUTORIAL_RELIC_BASALTE, 2);
    campaign = updateActiveDuel(campaign, duel);

    // Turn 2 — Step 7: Resolve Turn 2 (Pentacle active: 3 territories +2 = 5 dmg)
    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t2-resolve');
    const p2 = simulateTurn(duel);
    expect(p2.playerPentacleResonance).toBe(true);
    expect(p2.damageToEnemy).toBe(5);
    expect(p2.damageToPlayer).toBe(1);
    duel = resolveTurn(duel);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.turn).toBe(3);
    expect(duel.enemyCohesion).toBe(3);
    expect(duel.relics[TUTORIAL_RELIC_FIOLE].integrity).toBeGreaterThan(0);
    expect(duel.relics[TUTORIAL_RELIC_FIOLE].integrity).toBeLessThanOrEqual(50);

    // Turn 3 — Step 8 & 9: Awaken Brasier on E1, then Ultime Canalisation
    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t3-select-e1');
    expect(
      getTutorialStep(campaign, {
        screen: 'duel',
        selectedDeployedVertex: 0,
      })!.id
    ).toBe('t3-scarify-awaken');
    duel = scarifyRelic(duel, 0);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.relics[TUTORIAL_RELIC_BRASIER].integrity).toBe(50);

    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t3-reselect-e1');
    expect(
      getTutorialStep(campaign, {
        screen: 'duel',
        selectedDeployedVertex: 0,
      })!.id
    ).toBe('t3-scarify-ultime');
    duel = scarifyRelic(duel, 0);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.slots[0].playerRelic?.ultimateChanneling).toBe(true);

    // Turn 3 — Step 10: Resolve final blow!
    expect(getTutorialStep(campaign, { screen: 'duel' })!.id).toBe('t3-resolve-win');
    const p3 = simulateTurn(duel);
    expect(p3.willWin).toBe(true);
    duel = resolveTurn(duel);
    campaign = updateActiveDuel(campaign, duel);
    expect(duel.status).toBe('victory');
    expect(campaign.activeExpedition!.phase).toBe('extraction');
    expect(campaign.activeExpedition!.expeditionRelics[TUTORIAL_RELIC_BRASIER].broken).toBe(true);
    expect(campaign.activeExpedition!.unsecuredLoot.fragments).toBeGreaterThanOrEqual(1);

    // Step 11: Pick 1-of-3 relic draft
    expect(getTutorialStep(campaign, { screen: 'extraction' })!.id).toBe('ext-draft');
    const draftPick = campaign.activeExpedition!.pendingRelicDraft![0];
    campaign = chooseRelicDraft(campaign, draftPick);

    // Step 12: Resolve Sanctuary (L'Autel du Soufre)
    expect(getTutorialStep(campaign, { screen: 'extraction' })!.id).toBe('ext-sanctuary');
    campaign = applyInterCircleChoice(campaign, 'soufre-awaken');

    // Step 13: Extract (descend blocked, extract allowed)
    const sExt = getTutorialStep(campaign, { screen: 'extraction' })!;
    expect(sExt.id).toBe('ext-extract');
    expect(
      isTutorialActionAllowed(sExt, {
        kind: 'extraction-command',
        command: 'descend',
      })
    ).toBe(false);
    expect(
      isTutorialActionAllowed(sExt, {
        kind: 'extraction-command',
        command: 'extract',
      })
    ).toBe(true);
    campaign = extractToWorkshop(campaign);
    expect(campaign.activeExpedition).toBeNull();

    // Step 14: Workshop — Select & Gild Fiole Stygienne (Kintsugi)
    expect(getTutorialStep(campaign, { screen: 'workshop' })!.id).toBe('ws-select-fiole');
    expect(
      getTutorialStep(campaign, {
        screen: 'workshop',
        workshopSelectedRelicId: TUTORIAL_RELIC_FIOLE,
      })!.id
    ).toBe('ws-gild-fiole');
    campaign = gildRelic(campaign, TUTORIAL_RELIC_FIOLE);
    expect(campaign.collection[TUTORIAL_RELIC_FIOLE].gilded).toBe(true);
    expect(campaign.collection[TUTORIAL_RELIC_FIOLE].integrity).toBe(85);

    // Step 15: Workshop — Select & Reconstruct Brasier Scellé
    expect(getTutorialStep(campaign, { screen: 'workshop' })!.id).toBe('ws-select-brasier');
    expect(
      getTutorialStep(campaign, {
        screen: 'workshop',
        workshopSelectedRelicId: TUTORIAL_RELIC_BRASIER,
      })!.id
    ).toBe('ws-reconstruct-brasier');
    campaign = reconstructRelic(campaign, TUTORIAL_RELIC_BRASIER);
    expect(campaign.collection[TUTORIAL_RELIC_BRASIER].broken).toBe(false);
    expect(campaign.collection[TUTORIAL_RELIC_BRASIER].integrity).toBe(90);

    // Step 16: Workshop — Sleeve Brasier Scellé
    expect(
      getTutorialStep(campaign, {
        screen: 'workshop',
        workshopSelectedRelicId: TUTORIAL_RELIC_BRASIER,
      })!.id
    ).toBe('ws-sleeve-brasier');
    campaign = sleeveRelic(campaign, TUTORIAL_RELIC_BRASIER);
    expect(campaign.collection[TUTORIAL_RELIC_BRASIER].sleeved).toBe(true);
    expect(campaign.collection[TUTORIAL_RELIC_BRASIER].sleeveShield).toBe(15);

    // Step 17: Open Binder
    expect(getTutorialStep(campaign, { screen: 'workshop' })!.id).toBe('ws-open-binder');

    // Step 18: Restore 6/6 squad in Binder -> Graduation modal -> Complete
    expect(getTutorialStep(campaign, { screen: 'binder' })!.id).toBe('binder-add-relic');
    campaign = toggleSquadMember(campaign, TUTORIAL_RELIC_BRASIER);
    expect(campaign.squadIds.length).toBe(6);
    expect(getTutorialStep(campaign, { screen: 'binder' })!.id).toBe('binder-finish');

    campaign = completeTutorial(campaign);
    expect(campaign.tutorialActive).toBe(false);
    expect(campaign.tutorialCompleted).toBe(true);
    expect(getTutorialStep(campaign, { screen: 'binder' })).toBeNull();

    // Migration: veteran vs fresh save detection for tutorialCompleted
    const freshLegacy = makeBaseCampaign();
    const migratedFresh = migrateCampaignState(freshLegacy);
    expect(migratedFresh.tutorialCompleted).toBe(false);

    const vetLegacy = makeBaseCampaign();
    vetLegacy.expeditionsCompleted = 1;
    const migratedVet = migrateCampaignState(vetLegacy);
    expect(migratedVet.tutorialCompleted).toBe(true);
  });

  it('provides plain-language micro-summaries and hints for all 16 ability keywords', () => {
    const keywords = getOrderedKeywords();
    expect(keywords.length).toBe(16);
    for (const kw of keywords) {
      expect(kw.plainHint.length).toBeGreaterThan(5);
      const summary = formatAbilityMicroSummary(
        { keyword: kw.id, value: 2 },
        kw.category === 'rupture' ? 'rupture' : 'mint'
      );
      expect(summary.length).toBeGreaterThan(4);
    }
  });
});
