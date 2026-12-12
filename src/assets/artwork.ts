import type { DemonId } from '../engine/types';
import ritualArenaBg from './ritual-arena-bg.jpg';
import workshopBg from './workshop-bg.jpg';

import archivisteArt from './demons/archiviste.jpg';
import falsificateurArt from './demons/falsificateur.jpg';
import greffierArt from './demons/greffier.jpg';
import tisserandeArt from './demons/tisserande.jpg';

import astrolabeArt from './relics/astrolabe-vide.jpg';
import brasierArt from './relics/brasier-scelle.jpg';
import encensoirArt from './relics/encensoir-zephyr.jpg';
import fioleArt from './relics/fiole-stygienne.jpg';
import lanceArt from './relics/lance-soufre.jpg';
import sablierArt from './relics/sablier-obsidienne.jpg';
import sceauArt from './relics/sceau-basalte.jpg';

export const RITUAL_ARENA_BG = ritualArenaBg;
export const WORKSHOP_BG = workshopBg;

export const DEMON_ART: Record<DemonId, string> = {
  greffier: greffierArt,
  tisserande: tisserandeArt,
  falsificateur: falsificateurArt,
  archiviste: archivisteArt,
};

export const RELIC_ART: Partial<Record<string, string>> = {
  'brasier-scelle': brasierArt,
  'encensoir-zephyr': encensoirArt,
  'fiole-stygienne': fioleArt,
  'sceau-basalte': sceauArt,
  'astrolabe-vide': astrolabeArt,
  'lance-soufre': lanceArt,
  'sablier-obsidienne': sablierArt,
};
