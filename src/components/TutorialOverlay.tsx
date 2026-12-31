import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  Flame,
  GraduationCap,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import type { TutorialStepInfo } from '../engine/tutorial';

interface TutorialOverlayProps {
  step: TutorialStepInfo | null;
  onDismissIntro?: () => void;
  onFinishTutorial: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  onDismissIntro,
  onFinishTutorial,
}) => {
  if (!step) return null;

  const progressPct = Math.round((step.stepNumber / step.totalSteps) * 100);

  if (step.highlightTarget === 'modal:intro') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-modal-backdrop">
        <div className="w-full max-w-xl rounded-2xl border border-gold-400/60 bg-obsidian-900 p-6 text-parchment-100 shadow-[0_24px_80px_rgba(0,0,0,0.9)] md:p-7 animate-modal-panel">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-obsidian-950 px-3 py-1 font-mono text-[10.5px] uppercase tracking-widest text-gold-300">
            <GraduationCap className="h-3.5 w-3.5" />
            Initiation Guidée · Étape {step.stepNumber}/{step.totalSteps}
          </div>

          <h2 className="mt-3 font-display text-2xl font-bold tracking-wide text-parchment-50">
            {step.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-parchment-200">
            {step.explanation}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-gold-500/30 bg-obsidian-950/80 p-3">
              <div className="flex items-center gap-1.5 font-display font-bold text-gold-200">
                <Sparkles className="h-3.5 w-3.5 text-gold-300" />
                Dominer le Pentacle
              </div>
              <p className="mt-1 text-parchment-300 leading-snug">
                Placez vos reliques autour du cercle sacré pour en conquérir le cœur et faire plier le démon qui vous fait face.
              </p>
            </div>
            <div className="rounded-xl border border-orange-500/35 bg-obsidian-950/80 p-3">
              <div className="flex items-center gap-1.5 font-display font-bold text-orange-200">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                Plus Fort Fissuré
              </div>
              <p className="mt-1 text-parchment-300 leading-snug">
                N’ayez pas peur d’abîmer vos talismans : plus une relique se fêle, plus sa magie s’éveille — jusqu’à l’explosion finale.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/35 bg-obsidian-950/80 p-3">
              <div className="flex items-center gap-1.5 font-display font-bold text-emerald-200">
                <Eye className="h-3.5 w-3.5 text-emerald-300" />
                Jouer à son Rythme
              </div>
              <p className="mt-1 text-parchment-300 leading-snug">
                Aucun coup de dés ici : le démon annonce ses intentions à l’avance et un simple survol vous montre ce qui va se passer.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onFinishTutorial}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-obsidian-950 px-4 py-2.5 font-display text-xs font-semibold text-parchment-400 transition hover:border-gold-400/40 hover:text-parchment-200 cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Passer l’initiation
            </button>

            <button
              type="button"
              onClick={onDismissIntro}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-6 py-2.5 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer"
            >
              Commencer le Premier Tour Guidé
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step.highlightTarget === 'modal:complete') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-modal-backdrop">
        <div className="w-full max-w-xl rounded-2xl border border-gold-400/70 bg-obsidian-900 p-6 text-center text-parchment-100 shadow-[0_24px_80px_rgba(0,0,0,0.9)] md:p-7 animate-modal-panel">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-950/80 px-3.5 py-1 font-mono text-[10.5px] uppercase tracking-widest text-emerald-300">
            <Award className="h-3.5 w-3.5 text-gold-300" />
            {step.phaseLabel} · {step.stepNumber}/{step.totalSteps}
          </div>

          <h2 className="mt-3 font-display text-2xl font-bold tracking-wide text-parchment-50">
            {step.title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-parchment-200">
            {step.explanation}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2 text-left text-xs sm:grid-cols-3">
            {[
              'Dominer le cœur du Pentacle',
              'Éveiller la magie par les fissures',
              'Soigner et sublimer au Sanctum',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-2.5 py-2 font-mono text-[10.5px] text-emerald-200"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={onFinishTutorial}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-gold-400 px-6 py-3 font-display text-sm font-bold tracking-wider text-obsidian-950 shadow-lg transition hover:brightness-110 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Terminer l’Initiation &amp; Jouer Librement
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key={step.id}
      className="sticky top-2 z-40 rounded-xl border border-gold-400/65 bg-obsidian-950/95 px-3.5 py-2 shadow-[0_10px_35px_rgba(0,0,0,0.85)] backdrop-blur-md animate-tutorial-step"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded border border-gold-400/50 bg-gold-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-gold-200">
              <GraduationCap className="h-3 w-3" />
              Étape {step.stepNumber}/{step.totalSteps}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-parchment-400">
              {step.phaseLabel}
            </span>
            <h3 className="font-display text-sm font-bold text-parchment-50">
              {step.title}
            </h3>
          </div>

          <p className="mt-1 text-xs leading-snug text-parchment-200">
            {step.explanation}
          </p>

          <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-950/60 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200">
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gold-300" />
            <span>{step.instruction}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onFinishTutorial}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-obsidian-900 px-2.5 py-1.5 font-mono text-[10.5px] text-parchment-400 transition hover:border-gold-400/50 hover:text-parchment-100 cursor-pointer"
        >
          <SkipForward className="h-3 w-3" />
          Passer le tuto
        </button>
      </div>

      {/* Slim progress bar */}
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-obsidian-800">
        <div
          className="h-full bg-gradient-to-r from-gold-600 via-gold-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
