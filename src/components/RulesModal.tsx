import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  Heart,
  Shield,
  Skull,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { ELEMENTS } from '../engine/elements';
import { getOrderedKeywords } from '../engine/keywords';
import { ALL_PACT_PROFILES } from '../engine/pacts';
import { ALL_SEALS_ORDERED } from '../engine/seals';
import { ElementIcon } from './RelicCard';
import { KeywordIcon, ResourceIcon } from './ResourceIcon';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onStartTutorial?: () => void;
}

type TabId = 'wheel' | 'wear' | 'keywords' | 'elements' | 'workshop' | 'pacts';

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  onClose,
  onStartTutorial,
}) => {
  const [tab, setTab] = useState<TabId>('wheel');
  const [shouldRender, setShouldRender] = useState<boolean>(open);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }
    if (shouldRender) {
      setIsClosing(true);
      const timer = window.setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 185);
      return () => window.clearTimeout(timer);
    }
  }, [open, shouldRender]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm ${
        isClosing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="codex-modal-title"
        tabIndex={-1}
        className={`relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-gold-500/40 bg-obsidian-900 shadow-2xl outline-none ${
          isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'
        }`}
      >
        <div className="flex items-center justify-between border-b border-obsidian-700 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-gold-300" />
            <h2
              id="codex-modal-title"
              className="font-display text-lg font-bold tracking-wide text-parchment-100"
            >
              Codex &amp; Guide Visuel
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onStartTutorial && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartTutorial();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/45 bg-gold-500/15 px-3 py-1.5 font-display text-xs font-bold text-gold-200 transition hover:bg-gold-500/25 cursor-pointer"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Lancer le Tutoriel Guidé
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le Codex"
              className="rounded-lg p-1.5 text-parchment-300 hover:bg-obsidian-800 hover:text-parchment-50 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-obsidian-700 bg-obsidian-950/60 px-5 pt-2.5">
          {(
            [
              ['wheel', 'Pentacle & Lexique'],
              ['wear', 'Cycle Scellée → Éveil'],
              ['keywords', 'Mots-Clés Illustrés'],
              ['elements', 'Affinités'],
              ['workshop', 'Sanctum & Butin'],
              ['pacts', 'Sceaux & Pactes'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-t-lg px-3 py-2 font-display text-xs font-semibold tracking-wide transition cursor-pointer ${
                tab === id
                  ? 'border-b-2 border-gold-400 bg-obsidian-850 text-gold-200'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          key={tab}
          className="overflow-y-auto p-5 text-sm leading-relaxed text-parchment-200 space-y-4 animate-tab-panel"
        >
          {tab === 'wheel' && (
            <>
              <div className="rounded-xl border border-gold-500/30 bg-obsidian-950/75 p-3.5 text-xs sm:text-sm text-parchment-100">
                <strong className="text-gold-200">L’esprit du jeu :</strong> vous affrontez les gardiens des Enfers autour d’un Pentacle en y plaçant vos reliques. Plus vos reliques s’usent et se fissurent au fil des tours, plus leur pouvoir secret s’éveille — à vous de frapper fort sans les laisser se briser au mauvais moment, puis de décider quand remonter mettre votre butin à l’abri au Sanctum.
              </div>

              {/* Visual Glossary of the 4 Core Terms */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-gold-500/30 bg-obsidian-950/80 p-2.5">
                  <div className="flex items-center gap-1.5 font-display font-bold text-gold-200">
                    <Heart className="h-3.5 w-3.5 text-gold-300" /> Cohésion
                  </div>
                  <p className="mt-0.5 text-[11px] text-parchment-300">
                    Vos <strong>points de Vie</strong> (et ceux du Démon).
                  </p>
                </div>
                <div className="rounded-lg border border-sky-500/30 bg-obsidian-950/80 p-2.5">
                  <div className="flex items-center gap-1.5 font-display font-bold text-sky-200">
                    <Shield className="h-3.5 w-3.5 text-sky-300" /> Gaine
                  </div>
                  <p className="mt-0.5 text-[11px] text-parchment-300">
                    <strong>Bouclier</strong> qui absorbe l’usure avant la relique.
                  </p>
                </div>
                <div className="rounded-lg border border-purple-500/30 bg-obsidian-950/80 p-2.5">
                  <div className="flex items-center gap-1.5 font-display font-bold text-purple-200">
                    <Skull className="h-3.5 w-3.5 text-purple-300" /> Souillure
                  </div>
                  <p className="mt-0.5 text-[11px] text-parchment-300">
                    <strong>Corruption</strong> qui ronge la relique chaque tour actif.
                  </p>
                </div>
                <div className="rounded-lg border border-blood-500/30 bg-obsidian-950/80 p-2.5">
                  <div className="flex items-center gap-1.5 font-display font-bold text-rose-200">
                    <Swords className="h-3.5 w-3.5 text-blood-400" /> Friction
                  </div>
                  <p className="mt-0.5 text-[11px] text-parchment-300">
                    <strong>Choc face-à-face</strong> contre un ennemi (lourde usure).
                  </p>
                </div>
              </div>

              <p>
                Un duel d’invocation se joue sur un <strong className="text-gold-200">Grand Pentacle</strong> à double cercle :
                <strong> 5 pointes extérieures (E1–E5)</strong> où se posent vos reliques, et{' '}
                <strong>5 foyers intérieurs (I1–I5)</strong> à conquérir.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  Vous disposez de <strong className="text-gold-200">3 Rites par tour</strong> pour poser, déplacer, mettre en veille, scarifier ou replier vos reliques. Chaque relique en <strong>E</strong> envoie son Flux <strong>◄ (Antihoraire)</strong> et{' '}
                  <strong>► (Horaire)</strong> vers les 2 foyers qui lui font face (<strong className="text-gold-200">✦3 vs 2☠</strong> compare votre Flux à celui du Démon).
                </li>
                <li>
                  Chaque territoire a une jauge de <strong>-3 à +3</strong>. À <strong className="text-gold-200">+2 ou +3</strong>, il est{' '}
                  <strong>conquis (★)</strong> et retire <strong>1 Cohésion (Vie)</strong> au Démon chaque tour.
                </li>
                <li>
                  Conquérir <strong>3 territoires ou plus</strong> illumine l’étoile centrale : c’est la{' '}
                  <strong className="text-gold-200">Résonance du Pentacle (+1 ou +2 dégâts bonus)</strong> !
                </li>
                <li>
                  <strong>100 % lisible &amp; sans hasard :</strong> survolez une pointe pour voir directement les bonus/malus d’affinité et le résultat exact du tour. Touche `Z` pour annuler une action, `1–6` pour choisir une relique du Reliquaire.
                </li>
              </ul>
            </>
          )}

          {tab === 'wear' && (
            <>
              {/* Visual Lifecycle Flowchart */}
              <div className="rounded-xl border border-gold-500/30 bg-obsidian-950/85 p-3.5">
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-gold-300">
                  Le Cycle de Vie d’une Relique
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/45 p-2.5">
                    <div className="font-mono font-bold text-emerald-300">
                      1. SCELLÉE
                    </div>
                    <p className="mt-1 text-[11px] text-parchment-200">
                      Sceau de cire intact : la relique est bridée, seule sa capacité <strong>Scellée</strong> (soutien, défense, butin) est active.
                    </p>
                  </div>
                  <div className="rounded-lg border border-orange-500/50 bg-orange-950/45 p-2.5">
                    <div className="flex items-center gap-1 font-mono font-bold text-orange-300">
                      <Flame className="h-3.5 w-3.5" /> 2. ÉVEILLÉE
                    </div>
                    <p className="mt-1 text-[11px] text-parchment-200">
                      Le sceau se fissure ! Gagne <strong>+Flux / Relais</strong>, active sa capacité d’<strong>Éveil</strong> et peut recevoir la <strong>Chrysopée</strong>.
                    </p>
                  </div>
                  <div className="rounded-lg border border-blood-500/50 bg-blood-900/40 p-2.5">
                    <div className="flex items-center gap-1 font-mono font-bold text-rose-300">
                      <Zap className="h-3.5 w-3.5" /> 3. RUPTURE
                    </div>
                    <p className="mt-1 text-[11px] text-parchment-200">
                      La relique se brise en déclenchant son effet explosif de <strong>Rupture</strong> et laisse <strong>1 Fragment</strong>.
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-gold-400/45 bg-gold-500/15 px-3 py-2 text-xs text-gold-100">
                  <Sparkles className="h-4 w-4 shrink-0 text-gold-300" />
                  <span>
                    <strong>Chrysopée — Or Philosophal (Or✦) :</strong> sur l’Athanor du Sanctum, sublimer une relique Éveillée referme ses fissures et garde <strong>Scellée + Éveil actifs en même temps</strong> !
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-emerald-300">Calme (Maintien) vs Combat (Pression)</div>
                  <p className="mt-1 text-parchment-300">
                    Alimenter uniquement des territoires déjà conquis et sans ennemi ne cause <strong>aucune usure</strong>. Pousser ou contester <strong>use la relique</strong>.
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-blood-400">Choc face-à-face (Friction)</div>
                  <p className="mt-1 text-parchment-300">
                    Être posé en face d’une relique ennemie provoque une <strong>lourde usure</strong>, mais active les effets de Choc (<em>Siphon, Miroir, Alchimie</em>).
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-orange-300">Scarifier → Ultime (1 Rite)</div>
                  <p className="mt-1 text-parchment-300">
                    Sur une relique Scellée : entaille le sceau pour provoquer son <strong>Éveil immédiat</strong>. Sur une relique déjà Éveillée : lance l’<strong>Ultime Sacrifice (+3 Flux puis Bris)</strong>.
                  </p>
                </div>
                <div className="rounded-lg border border-obsidian-700 bg-obsidian-950/60 p-3">
                  <div className="font-display font-bold text-sky-300">Mettre en Veille &amp; Replier (1 Rite)</div>
                  <p className="mt-1 text-parchment-300">
                    La <strong>Veille</strong> protège sur place (0 Flux, préservée). Le <strong>Repli</strong> range la relique dans le Reliquaire (1 tour de repos).
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'keywords' && (
            <>
              <p className="text-xs text-parchment-300">
                Chaque capacité porte une icône selon son rôle. Sur le Pentacle, les synergies entre reliques voisines (<em>Égide, Symbiose, Osmose, Purge</em>) sont reliées par des <strong>arcs lumineux</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {getOrderedKeywords().map((kw) => (
                  <div
                    key={kw.id}
                    className="rounded-lg border border-obsidian-700 bg-obsidian-950/65 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${kw.accentClass}`}>
                        <KeywordIcon keyword={kw.id} className="w-3 h-3" />
                        {kw.name}
                      </span>
                      {kw.enemyShared && (
                        <span className="font-mono text-[9.5px] text-rose-300/80">
                          Aussi côté Démon
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-semibold text-gold-200">
                      {kw.plainHint}
                    </div>
                    <p className="mt-0.5 text-[11px] text-parchment-300 leading-snug">
                      {kw.codexDescription}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'elements' && (
            <>
              <p className="text-xs sm:text-sm">
                Retenez simplement <strong>2 couples d’alliés</strong> et <strong>2 oppositions</strong> (affichés automatiquement sur le Pentacle quand vous survolez une pointe) :
              </p>

              {/* Visual Pair Diagram */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Couples Alliés (+1 Flux)
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-obsidian-950/80 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.feu.color }}>
                      <ElementIcon element="feu" /> Feu
                    </span>
                    <span className="font-mono text-emerald-300">◄ Alliés ►</span>
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.air.color }}>
                      <ElementIcon element="air" /> Air
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-obsidian-950/80 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.eau.color }}>
                      <ElementIcon element="eau" /> Eau
                    </span>
                    <span className="font-mono text-emerald-300">◄ Alliés ►</span>
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.terre.color }}>
                      <ElementIcon element="terre" /> Terre
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-200/90">
                    ✦ Si l’élément est <strong>identique</strong> au territoire (ex. Feu sur I1 Feu) : <strong>+1 Flux &amp; allège l’usure</strong> !
                  </p>
                </div>

                <div className="rounded-xl border border-blood-500/40 bg-blood-900/20 p-3 space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                    Oppositions (-1 Flux · use davantage)
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-obsidian-950/80 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.feu.color }}>
                      <ElementIcon element="feu" /> Feu
                    </span>
                    <span className="font-mono text-rose-300">⚡ Opposés ⚡</span>
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.eau.color }}>
                      <ElementIcon element="eau" /> Eau
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-obsidian-950/80 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.air.color }}>
                      <ElementIcon element="air" /> Air
                    </span>
                    <span className="font-mono text-rose-300">⚡ Opposés ⚡</span>
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: ELEMENTS.terre.color }}>
                      <ElementIcon element="terre" /> Terre
                    </span>
                  </div>
                  <p className="text-[11px] text-parchment-300">
                    <em>Perce-Sceau</em> annule ce malus ; <em>Transmutation</em> le transforme en bonus (+1 Flux) !
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-ether-500/40 bg-ether-900/25 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-bold" style={{ color: ELEMENTS.ether.color }}>
                  <ElementIcon element="ether" /> Éther (I5)
                </span>
                <span className="text-parchment-200">
                  Neutre avec tous les éléments (aucune opposition) · Gagne <strong>+1 Flux partout une fois Éveillé</strong>.
                </span>
              </div>
            </>
          )}

          {tab === 'workshop' && (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-gold-500/30 bg-obsidian-950/80 p-3 font-mono text-[11px] text-gold-200">
                <span>Duel gagné</span>
                <ArrowRight className="h-3.5 w-3.5 text-parchment-500" />
                <span className="text-emerald-300">1 Relique parmi 3</span>
                <ArrowRight className="h-3.5 w-3.5 text-parchment-500" />
                <span className="text-ether-300">Sanctuaire</span>
                <ArrowRight className="h-3.5 w-3.5 text-parchment-500" />
                <span className="text-amber-300">S’extraire ou Descendre</span>
              </div>

              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  <strong className="inline-flex items-center gap-1 text-emerald-300">
                    Purifier (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> Essence) :
                  </strong>{' '}
                  dissipe toute la Souillure et referme les fissures.
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1 text-sky-300">
                    Gainer (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> Essence) :
                  </strong>{' '}
                  enveloppe la relique d’une Gaine protectrice qui absorbe la prochaine usure en duel.
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1 text-gold-300">
                    Chrysopée — Or Philosophal (<ResourceIcon kind="goldPowder" className="w-3.5 h-3.5" /> Poudre d’Or) :
                  </strong>{' '}
                  sur une relique Éveillée, coule l’Or Philosophal dans ses failles : referme ses fissures, donne{' '}
                  <strong>+1 Flux permanent</strong> et active <strong>Scellée + Éveil en même temps</strong> (structure plus rigide).
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1 text-amber-300">
                    Réparer (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> + <ResourceIcon kind="fragments" className="w-3.5 h-3.5" />) :
                  </strong>{' '}
                  recompose sur l’Athanor une relique brisée grâce à un Fragment (structure plus fragile).
                </li>
                <li>
                  <strong className="inline-flex items-center gap-1 text-ether-300">
                    Formules d’Athanor (<ResourceIcon kind="essence" className="w-3.5 h-3.5" /> + <ResourceIcon kind="goldPowder" className="w-3.5 h-3.5" />) :
                  </strong>{' '}
                  transmute une nouvelle relique au choix parmi 3 formules hermétiques.
                </li>
              </ul>
            </>
          )}

          {tab === 'pacts' && (
            <>
              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-gold-300">
                  Les 6 Sceaux Majeurs du Démonologiste
                </h3>
                <p className="mt-1 text-xs text-parchment-300">
                  Bonus passif global choisi avant de partir en expédition (débloqués via les Hauts Faits) :
                </p>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs">
                  {ALL_SEALS_ORDERED.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg border border-obsidian-700 bg-obsidian-950/65 p-2"
                    >
                      <div className="font-display font-bold text-gold-200">
                        {s.name}
                      </div>
                      <p className="mt-0.5 text-[11px] text-parchment-300 leading-snug">
                        {s.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-rose-300">
                  Serments d’Abîme (Pactes I à V) &amp; Présage des 4 Cercles
                </h3>
                <p className="mt-1 text-xs text-parchment-300">
                  Chaque Cercle possède 2 Démons alternatifs visibles dans le <strong>Présage</strong> au Sanctum. Triompher du Quatrième Cercle débloque les niveaux de difficulté Pacte I à V :
                </p>
                <div className="mt-2 space-y-1.5 text-xs">
                  {ALL_PACT_PROFILES.slice(1).map((p) => (
                    <div
                      key={p.level}
                      className="flex items-start justify-between gap-3 rounded-lg border border-obsidian-700 bg-obsidian-950/70 p-2"
                    >
                      <div>
                        <div className="font-display font-bold text-rose-200">
                          Pacte {p.roman} — {p.name}
                        </div>
                        <p className="mt-0.5 text-[11px] text-parchment-300">
                          {p.ruleSummary}
                        </p>
                      </div>
                      <span className="shrink-0 rounded border border-gold-500/40 bg-gold-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                        +{p.lootBonusPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
