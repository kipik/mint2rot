import { describe, expect, it } from 'vitest';
import {
  createDuelState,
  deployRelic,
  isRelicReadyInGrimoire,
  moveRelic,
  recallRelic,
  resolveTurn,
  scarifyRelic,
  toggleSleepRelic,
} from './duel';
import { evaluateResonance } from './elements';
import { applyInterCircleChoice, getInterCircleEvent } from './events';
import {
  RELIC_TEMPLATES,
  createRelicInstance,
  createStarterCollection,
  getRelicTemplateById,
} from './relics';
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
  descendToNextCircle,
  extractToWorkshop,
  forgeNextRelic,
  gildRelic,
  purifyRelic,
  reconstructRelic,
  sleeveRelic,
  startExpedition,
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
});
