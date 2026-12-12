import type { AwakenedBonus, Element, RelicAbilities, RelicInstance } from './types';

export interface RelicTemplate {
  templateId: string;
  name: string;
  epithet: string;
  lore: string;
  element: Element;
  baseFlowCCW: number;
  baseFlowCW: number;
  awakenedBonus: AwakenedBonus;
  abilities: RelicAbilities;
  maxIntegrity: number;
  starter: boolean;
}

export const RELIC_TEMPLATES: RelicTemplate[] = [
  {
    templateId: 'brasier-scelle',
    name: 'Brasier Scellé',
    epithet: 'Talisman de Braise',
    lore: 'Cendres d’un séraphin déchu comprimées sous trois cires noires.',
    element: 'feu',
    baseFlowCCW: 2,
    baseFlowCW: 1,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 0,
      relayDirection: 'none',
      description: '+1 Flux Antihoraire · +1 Flux Horaire à l’Éveil',
    },
    abilities: {
      mint: { keyword: 'egide', value: 3 },
      awakened: { keyword: 'siphon', value: 1, condition: 'friction' },
      rupture: { keyword: 'martyre', value: 2 },
    },
    maxIntegrity: 100,
    starter: true,
  },
  {
    templateId: 'encensoir-zephyr',
    name: 'Encensoir du Zéphyr',
    epithet: 'Pendule d’Alizé',
    lore: 'Oscille sans vent ; ses fissures sifflent des noms oubliés.',
    element: 'air',
    baseFlowCCW: 1,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 0,
      flowCW: 1,
      relayPower: 1,
      relayDirection: 'cw',
      description: '+1 Flux Horaire · Relais +1 Horaire entre points intérieurs',
    },
    abilities: {
      mint: { keyword: 'symbiose', value: 1 },
      awakened: { keyword: 'perce_sceau' },
      rupture: { keyword: 'elan', value: 1 },
    },
    maxIntegrity: 100,
    starter: true,
  },
  {
    templateId: 'fiole-stygienne',
    name: 'Fiole Stygienne',
    epithet: 'Reliquaire d’Abysse',
    lore: 'L’eau noire qu’elle contient ne gèle jamais et ronge son propre vélin.',
    element: 'eau',
    baseFlowCCW: 2,
    baseFlowCW: 1,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 0,
      relayPower: 1,
      relayDirection: 'ccw',
      description: '+1 Flux Antihoraire · Relais +1 Antihoraire',
    },
    abilities: {
      mint: { keyword: 'purge', value: 1 },
      awakened: { keyword: 'fiel', value: 1 },
    },
    maxIntegrity: 100,
    starter: true,
  },
  {
    templateId: 'sceau-basalte',
    name: 'Sceau de Basalte',
    epithet: 'Stèle Enchaînée',
    lore: 'Tablette lourde, lente à fendre, mais inébranlable une fois fissurée.',
    element: 'terre',
    baseFlowCCW: 1,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 0,
      relayDirection: 'none',
      description: '+1 Flux des deux côtés à l’Éveil',
    },
    abilities: {
      mint: { keyword: 'ancre', value: 1 },
      awakened: { keyword: 'egide', value: 5 },
      rupture: { keyword: 'heritage', value: 15 },
    },
    maxIntegrity: 100,
    starter: true,
  },
  {
    templateId: 'astrolabe-vide',
    name: 'Astrolabe du Vide',
    epithet: 'Cadran Astral',
    lore: 'Ses anneaux d’argent refusent toute affinité terrestre jusqu’à la fêlure.',
    element: 'ether',
    baseFlowCCW: 1,
    baseFlowCW: 1,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 1,
      relayDirection: 'both',
      description: '+1 Flux des deux côtés · Relais +1 dans les deux sens',
    },
    abilities: {
      mint: {
        keyword: 'alchimie',
        value: 10,
        resource: 'essence',
        condition: 'pressure',
        maxUsesPerDuel: 2,
      },
      awakened: { keyword: 'transmutation' },
    },
    maxIntegrity: 100,
    starter: true,
  },
  {
    templateId: 'lance-soufre',
    name: 'Lance de Soufre',
    epithet: 'Dard Pyrique',
    lore: 'Talisman asymétrique taillé pour percer un seul point intérieur.',
    element: 'feu',
    baseFlowCCW: 3,
    baseFlowCW: 0,
    awakenedBonus: {
      flowCCW: 2,
      flowCW: 0,
      relayPower: 0,
      relayDirection: 'none',
      description: '+2 Flux Antihoraire à l’Éveil (perce-sceau)',
    },
    abilities: {
      mint: { keyword: 'perce_sceau' },
      awakened: { keyword: 'siphon', value: 1, condition: 'friction' },
      rupture: { keyword: 'martyre', value: 3 },
    },
    maxIntegrity: 95,
    starter: true,
  },
  {
    templateId: 'miroir-mercure',
    name: 'Miroir de Mercure',
    epithet: 'Prisme Liquide',
    lore: 'Reflète les flux adverses le long de l’anneau intérieur.',
    element: 'eau',
    baseFlowCCW: 1,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 1,
      relayDirection: 'both',
      description: '+1 Flux bilatéral · Relais +1 bilatéral à l’Éveil',
    },
    abilities: {
      mint: { keyword: 'osmose', value: 5 },
      awakened: { keyword: 'miroir', value: 2 },
    },
    maxIntegrity: 100,
    starter: false,
  },
  {
    templateId: 'girouette-os',
    name: 'Girouette d’Os',
    epithet: 'Aiguille d’Ouragan',
    lore: 'Sculptée dans une clavicule de wyverne ; dévie la pression vers l’est.',
    element: 'air',
    baseFlowCCW: 0,
    baseFlowCW: 3,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 2,
      relayPower: 1,
      relayDirection: 'cw',
      description: '+1 Antihoraire · +2 Horaire · Relais +1 Horaire',
    },
    abilities: {
      mint: { keyword: 'symbiose', value: 1 },
      awakened: { keyword: 'siphon', value: 1, condition: 'control' },
      rupture: { keyword: 'elan', value: 2 },
    },
    maxIntegrity: 95,
    starter: false,
  },
  {
    templateId: 'racine-fer',
    name: 'Racine de Fer',
    epithet: 'Pilier Tellurique',
    lore: 'Ancre le pentacle et propage sa masse vers les territoires voisins.',
    element: 'terre',
    baseFlowCCW: 2,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 0,
      relayPower: 1,
      relayDirection: 'ccw',
      description: '+1 Flux Antihoraire · Relais +1 Antihoraire',
    },
    abilities: {
      mint: { keyword: 'ancre', value: 2 },
      awakened: { keyword: 'osmose', value: 8 },
    },
    maxIntegrity: 100,
    starter: false,
  },
  {
    templateId: 'calice-eclipse',
    name: 'Calice de l’Éclipse',
    epithet: 'Vase d’Éther Pur',
    lore: 'Fragile mais terrifiant : une fois fendu, l’Éther déborde sur tout l’anneau.',
    element: 'ether',
    baseFlowCCW: 2,
    baseFlowCW: 1,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 2,
      relayPower: 1,
      relayDirection: 'both',
      description: '+1 CCW, +2 CW · Relais +1 bilatéral à l’Éveil',
    },
    abilities: {
      mint: {
        keyword: 'baume',
        value: 1,
        condition: 'maintenance',
        maxUsesPerDuel: 1,
      },
      awakened: {
        keyword: 'alchimie',
        value: 12,
        resource: 'goldPowder',
        condition: 'pressure',
        maxUsesPerDuel: 2,
      },
      rupture: {
        keyword: 'recolte',
        value: 25,
        resource: 'goldPowder',
        extraFragment: true,
      },
    },
    maxIntegrity: 90,
    starter: false,
  },
  {
    templateId: 'creuset-avarice',
    name: 'Creuset d’Avarice',
    epithet: 'Alambic d’Usurier',
    lore: 'Transmute la chaleur des frictions en paillettes d’or pur avant de céder.',
    element: 'feu',
    baseFlowCCW: 1,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 0,
      relayDirection: 'none',
      description: '+1 Flux bilatéral à l’Éveil',
    },
    abilities: {
      mint: {
        keyword: 'alchimie',
        value: 10,
        resource: 'goldPowder',
        condition: 'friction',
        maxUsesPerDuel: 2,
      },
      awakened: { keyword: 'symbiose', value: 2 },
      rupture: {
        keyword: 'recolte',
        value: 30,
        resource: 'essence',
      },
    },
    maxIntegrity: 90,
    starter: false,
  },
  {
    templateId: 'ostensoir-peste',
    name: 'Ostensoir de Peste',
    epithet: 'Encensoir Gangrené',
    lore: 'Protège ses voisins tant qu’il reste clos, puis boit la souillure pour frapper.',
    element: 'eau',
    baseFlowCCW: 2,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 0,
      relayPower: 0,
      relayDirection: 'none',
      description: '+1 Flux Antihoraire à l’Éveil',
    },
    abilities: {
      mint: { keyword: 'egide', value: 4 },
      awakened: { keyword: 'fiel', value: 2 },
      rupture: { keyword: 'baume', value: 2, purgeSquadOnBreak: true },
    },
    maxIntegrity: 95,
    starter: false,
  },
  {
    templateId: 'sablier-obsidienne',
    name: 'Sablier d’Obsidienne',
    epithet: 'Chronographe Noir',
    lore: 'Son sable inverse les lois élémentaires et fige les lignes du pentacle.',
    element: 'terre',
    baseFlowCCW: 0,
    baseFlowCW: 2,
    awakenedBonus: {
      flowCCW: 2,
      flowCW: 1,
      relayPower: 1,
      relayDirection: 'ccw',
      description: '+2 CCW, +1 CW · Relais +1 Antihoraire',
    },
    abilities: {
      mint: { keyword: 'transmutation' },
      awakened: { keyword: 'ancre', value: 2 },
      rupture: { keyword: 'elan', value: 1 },
    },
    maxIntegrity: 100,
    starter: false,
  },
  {
    templateId: 'cloche-seraphin',
    name: 'Cloche du Séraphin',
    epithet: 'Bronze Fêlé',
    lore: 'Chaque fêlure amplifie son glas : elle panse le bois puis reflète les assauts.',
    element: 'air',
    baseFlowCCW: 2,
    baseFlowCW: 1,
    awakenedBonus: {
      flowCCW: 1,
      flowCW: 1,
      relayPower: 1,
      relayDirection: 'cw',
      description: '+1 Flux bilatéral · Relais +1 Horaire',
    },
    abilities: {
      mint: { keyword: 'osmose', value: 6 },
      awakened: { keyword: 'miroir', value: 1 },
      rupture: { keyword: 'baume', value: 2 },
    },
    maxIntegrity: 95,
    starter: false,
  },
];

export function cloneAbilities(abilities: RelicAbilities): RelicAbilities {
  return {
    mint: abilities.mint ? { ...abilities.mint } : undefined,
    awakened: abilities.awakened ? { ...abilities.awakened } : undefined,
    rupture: abilities.rupture ? { ...abilities.rupture } : undefined,
  };
}

export function getRelicTemplateById(
  templateId: string
): RelicTemplate | undefined {
  return RELIC_TEMPLATES.find((t) => t.templateId === templateId);
}

export function createRelicInstance(
  template: RelicTemplate,
  instanceId: string
): RelicInstance {
  return {
    instanceId,
    templateId: template.templateId,
    name: template.name,
    epithet: template.epithet,
    lore: template.lore,
    element: template.element,
    baseFlowCCW: template.baseFlowCCW,
    baseFlowCW: template.baseFlowCW,
    awakenedBonus: { ...template.awakenedBonus },
    abilities: cloneAbilities(template.abilities),
    integrity: template.maxIntegrity,
    maxIntegrity: template.maxIntegrity,
    taint: 0,
    gilded: false,
    sleeved: false,
    sleeveShield: 0,
    broken: false,
    scars: [],
    duelsSurvived: 0,
  };
}

export function createStarterCollection(): {
  collection: Record<string, RelicInstance>;
  squadIds: string[];
} {
  const collection: Record<string, RelicInstance> = {};
  const squadIds: string[] = [];

  RELIC_TEMPLATES.filter((t) => t.starter).forEach((tpl, idx) => {
    const id = `relic-${tpl.templateId}-1`;
    collection[id] = createRelicInstance(tpl, id);
    if (idx < 6) {
      squadIds.push(id);
    }
  });

  return { collection, squadIds };
}

export function getUnlockableTemplates(ownedTemplateIds: string[]): RelicTemplate[] {
  return RELIC_TEMPLATES.filter((t) => !ownedTemplateIds.includes(t.templateId));
}

export function cloneRelic(relic: RelicInstance): RelicInstance {
  return {
    ...relic,
    awakenedBonus: { ...relic.awakenedBonus },
    abilities: cloneAbilities(relic.abilities),
    scars: relic.scars.map((s) => ({ ...s })),
  };
}
