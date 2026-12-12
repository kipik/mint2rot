import React, { useState } from 'react';
import { X, BookOpen } from 'lucide-react';
import { ELEMENTS } from '../engine/elements';
import { getOrderedKeywords } from '../engine/keywords';
import { ElementIcon } from './RelicCard';
import { ResourceIcon } from './ResourceIcon';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

type TabId = 'wheel' | 'wear' | 'keywords' | 'elements' | 'workshop';

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<TabId>('wheel');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gold-500/40 bg-obsidian-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-obsidian-700 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-gold-300" />
            <h2 className="font-display text-lg font-bold tracking-wide text-parchment-100">
              Codex du Démonologiste
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-parchment-300 hover:bg-obsidian-800 hover:text-parchment-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-obsidian-700 bg-obsidian-950/60 px-5 pt-2.5">
          {(
            [
              ['wheel', 'La Roue Rituelle'],
              ['wear', 'Usure & Éveil'],
              ['keywords', 'Mots-Clés'],
              ['elements', 'Résonances'],
              ['workshop', 'Atelier & Extraction'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-t-lg px-3.5 py-2 font-display text-xs font-semibold tracking-wide transition cursor-pointer ${
                tab === id
                  ? 'border-b-2 border-gold-400 bg-obsidian-850 text-gold-200'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto p-5 text-sm leading-relaxed text-parchment-200 space-y-4">
          {tab === 'wheel' && (
            <>
              <p>
                Un duel se joue sur une <strong className="text-gold-200">Roue Rituelle</strong> à double anneau :
                <strong> 5 sommets extérieurs (E1–E5)</strong> où se posent vos reliques et celles du démon, et{' '}
                <strong>5 points intérieurs (I1–I5)</strong> à conquérir.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Chaque sommet extérieur <strong>E</strong> envoie un flux <strong>Antihoraire (◄)</strong> et un flux{' '}
                  <strong>Horaire (►)</strong> vers les deux points intérieurs qui lui font face.
                </li>
                <li>
                  Chaque point intérieur possède une jauge de <strong>-3 à +3</strong>. À <strong>+2 ou plus</strong>, vous
                  dominez le point ; à <strong>-2 ou moins</strong>, le démon le domine.
                </li>
                <li>
                  En fin de tour, chaque point dominé inflige <strong>1 dégât de Cohésion astrale</strong> à l’adversaire.
                  Dominer <strong>3 points ou plus</strong> déclenche la <strong>Résonance du Pentacle (+1 dégât)</strong>.
                </li>
                <li>
                  <strong>Zéro hasard caché :</strong> les actions du démon et sa Transgression sont annoncées au début du tour.
                  Chaque survol affiche exactement le résultat final avant validation.
                </li>
              </ul>
            </>
          )}

          {tab === 'wear' && (
            <>
              <p>
                Une carte neuve (<em>Mint</em>) a ses sceaux intacts et reste bridée. Elle ne libère son vrai pouvoir qu’en
                se fissurant jusqu’à <strong className="text-orange-300">50 d’Intégrité ou moins (Éveil)</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-emerald-300">Maintien vs Pression</div>
                  <p className="mt-1 text-parchment-300">
                    Garder un point déjà conquis et non menacé ne coûte <strong>0 usure</strong>. Pousser ou contester
                    coûte <strong>8 d’usure</strong>.
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-blood-400">Friction Face-à-Face</div>
                  <p className="mt-1 text-parchment-300">
                    Occuper le même sommet qu’une relique ennemie inflige <strong>+10 d’usure</strong> supplémentaire.
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-orange-300">Scarifier (1 PA)</div>
                  <p className="mt-1 text-parchment-300">
                    Au-dessus de 50 : force l’Éveil à 50. À 50 ou moins : déclenche une{' '}
                    <strong>Ultime Canalisation (+3 Flux)</strong> mais brise la carte en fin de tour.
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-sky-300">Veille &amp; Repli (1 PA)</div>
                  <p className="mt-1 text-parchment-300">
                    La <strong>Veille</strong> suspend flux et usure. Le <strong>Repli</strong> renvoie la relique au
                    Grimoire (1 tour de récupération).
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'keywords' && (
            <>
              <div className="rounded-lg border border-gold-500/35 bg-obsidian-950/70 p-3 text-xs space-y-1">
                <p>
                  <strong className="text-emerald-300">Face Mint (&gt; 50) :</strong> capacité scellée de préparation, soutien ou économie.
                </p>
                <p>
                  <strong className="text-orange-300">Face Éveil (≤ 50) :</strong> remplace la face Mint lorsque le sceau se fissure.
                </p>
                <p>
                  <strong className="text-gold-200">Double État Kintsugi (Or &gt; 50) :</strong> l’or scelle la faille sans l’étouffer — les deux faces sont actives en même temps !
                </p>
                <p>
                  <strong className="text-blood-400">Rupture :</strong> effet explosif déclenché au tour exact où la relique se brise.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {getOrderedKeywords().map((kw) => (
                  <div
                    key={kw.id}
                    className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${kw.accentClass}`}>
                        {kw.name}
                      </span>
                      {kw.enemyShared && (
                        <span className="font-mono text-[9.5px] text-rose-300/80">
                          Partagé Démon
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-parchment-300 leading-snug">
                      {kw.codexDescription}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'elements' && (
            <>
              <p>
                Les 5 points intérieurs portent chacun un élément fixe (<strong>I1 Feu · I2 Air · I3 Eau · I4 Terre · I5 Éther</strong>).
              </p>
              <div className="space-y-2">
                {Object.values(ELEMENTS).map((el) => (
                  <div
                    key={el.id}
                    className="flex items-center justify-between rounded-lg border border-obsidian-700 bg-obsidian-950/60 px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span style={{ color: el.color }}>
                        <ElementIcon element={el.id} />
                      </span>
                      <strong style={{ color: el.color }}>{el.label}</strong>
                    </div>
                    <span className="text-xs text-parchment-300">{el.summary}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-parchment-300">
                <strong>Affinité amicale :</strong> +1 Flux (et -2 usure si élément identique).{' '}
                <strong>Opposition :</strong> -1 Flux et +3 usure.
              </p>
            </>
          )}

          {tab === 'workshop' && (
            <>
              <p>
                Après chaque victoire dans un Cercle des Enfers, vous devez choisir entre{' '}
                <strong className="text-gold-200">S’extraire</strong> pour sécuriser votre butin ou{' '}
                <strong className="text-blood-400">Descendre</strong> avec vos cartes déjà éveillées mais fragiles.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="inline-flex items-center gap-1">
                    Purifier (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> Essence) :
                  </strong>{' '}
                  retire la Souillure et restaure +25 Intégrité.
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1">
                    Gainer (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> Essence) :
                  </strong>{' '}
                  ajoute un bouclier de 15 points absorbant la première usure.
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1">
                    Sublimation Kintsugi (<ResourceIcon kind="goldPowder" className="w-3.5 h-3.5" /> Poudre d’Or) :
                  </strong>{' '}
                  sur une relique fissurée (≤ 50), coule de l’or dans
                  ses failles pour figer un <strong>+1 Flux permanent</strong> et activer le <strong>Double État (Mint + Éveil)</strong>, au prix d’une structure plus rigide (+3 usure).
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1">
                    Reconstruire (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> + <ResourceIcon kind="fragments" className="w-3.5 h-3.5" />) :
                  </strong>{' '}
                  répare une relique brisée en réduisant son intégrité maximale.
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1">
                    Forger (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> + <ResourceIcon kind="goldPowder" className="w-3.5 h-3.5" />) :
                  </strong>{' '}
                  façonne directement à l’Atelier la prochaine relique non encore découverte.
                </li>
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
