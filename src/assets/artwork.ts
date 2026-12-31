import type { DemonId } from '../engine/types';
import infernalLimboBg from './infernal-limbo-bg.jpg';
import ritualArenaBg from './ritual-arena-bg.jpg';
import workshopBg from './workshop-bg.jpg';

import archivisteArt from './demons/archiviste.jpg';
import collecteurArt from './demons/collecteur.jpg';
import encenseurArt from './demons/encenseur.jpg';
import falsificateurArt from './demons/falsificateur.jpg';
import greffierArt from './demons/greffier.jpg';
import horlogerArt from './demons/horloger.jpg';
import tisserandeArt from './demons/tisserande.jpg';
import verrierArt from './demons/verrier.jpg';

import astrolabeArt from './relics/astrolabe-vide.jpg';
import brasierArt from './relics/brasier-scelle.jpg';
import caliceArt from './relics/calice-eclipse.jpg';
import clocheArt from './relics/cloche-seraphin.jpg';
import creusetArt from './relics/creuset-avarice.jpg';
import encensoirArt from './relics/encensoir-zephyr.jpg';
import fioleArt from './relics/fiole-stygienne.jpg';
import girouetteArt from './relics/girouette-os.jpg';
import lanceArt from './relics/lance-soufre.jpg';
import miroirArt from './relics/miroir-mercure.jpg';
import ostensoirArt from './relics/ostensoir-peste.jpg';
import racineArt from './relics/racine-fer.jpg';
import sablierArt from './relics/sablier-obsidienne.jpg';
import sceauArt from './relics/sceau-basalte.jpg';

export const INFERNAL_LIMBO_BG = infernalLimboBg;
export const RITUAL_ARENA_BG = ritualArenaBg;
export const WORKSHOP_BG = workshopBg;

export const DEMON_ART: Record<DemonId, string> = {
  greffier: greffierArt,
  encenseur: encenseurArt,
  tisserande: tisserandeArt,
  verrier: verrierArt,
  falsificateur: falsificateurArt,
  collecteur: collecteurArt,
  archiviste: archivisteArt,
  horloger: horlogerArt,
};

export const RELIC_ART: Partial<Record<string, string>> = {
  'brasier-scelle': brasierArt,
  'encensoir-zephyr': encensoirArt,
  'fiole-stygienne': fioleArt,
  'sceau-basalte': sceauArt,
  'astrolabe-vide': astrolabeArt,
  'lance-soufre': lanceArt,
  'sablier-obsidienne': sablierArt,
  'miroir-mercure': miroirArt,
  'girouette-os': girouetteArt,
  'racine-fer': racineArt,
  'calice-eclipse': caliceArt,
  'creuset-avarice': creusetArt,
  'ostensoir-peste': ostensoirArt,
  'cloche-seraphin': clocheArt,
};
