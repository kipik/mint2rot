import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  showDelta?: boolean;
  className?: string;
  countFromZeroOnMount?: boolean;
}

interface FloatingDelta {
  key: number;
  diff: number;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  prefix = '',
  suffix = '',
  showDelta = false,
  className = '',
  countFromZeroOnMount = false,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(() =>
    countFromZeroOnMount ? 0 : value
  );
  const [popKey, setPopKey] = useState<number>(0);
  const [delta, setDelta] = useState<FloatingDelta | null>(null);
  const prevValueRef = useRef<number>(countFromZeroOnMount ? 0 : value);
  const mountedRef = useRef<boolean>(false);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const targetVal = value;
    const isInitialCount = !mountedRef.current && countFromZeroOnMount;
    mountedRef.current = true;

    if (startVal === targetVal && !isInitialCount) return;

    const diff = targetVal - startVal;
    prevValueRef.current = targetVal;

    if (!isInitialCount && diff !== 0) {
      setPopKey((k) => k + 1);
      if (showDelta) {
        setDelta({ key: Date.now() + Math.random(), diff });
      }
    } else if (isInitialCount && showDelta && targetVal > 0) {
      setDelta({ key: Date.now() + Math.random(), diff: targetVal });
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayValue(targetVal);
      return;
    }

    const duration = 340;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(targetVal);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, showDelta, countFromZeroOnMount]);

  useEffect(() => {
    if (!delta) return;
    const timer = window.setTimeout(() => setDelta(null), 1080);
    return () => window.clearTimeout(timer);
  }, [delta]);

  return (
    <span className={`relative inline-flex items-baseline ${className}`}>
      <span
        key={popKey}
        className={popKey > 0 ? 'animate-resource-pop' : undefined}
      >
        {prefix}
        {displayValue}
        {suffix}
      </span>
      {delta && (
        <span
          key={delta.key}
          aria-hidden="true"
          className={`pointer-events-none absolute -top-3.5 left-1/2 z-30 whitespace-nowrap font-mono text-[10px] font-extrabold drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] animate-delta-float ${
            delta.diff > 0 ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {delta.diff > 0 ? `+${delta.diff}` : delta.diff}
        </span>
      )}
    </span>
  );
};

interface AnimatedCohesionBarProps {
  current: number;
  max: number;
  projectedAfter?: number;
  variant: 'player' | 'enemy';
  className?: string;
}

export const AnimatedCohesionBar: React.FC<AnimatedCohesionBarProps> = ({
  current,
  max,
  projectedAfter,
  variant,
  className = 'h-2',
}) => {
  const safeMax = Math.max(1, max);
  const clampedCurrent = Math.max(0, Math.min(safeMax, current));
  const currentPct = (clampedCurrent / safeMax) * 100;

  const [trailPct, setTrailPct] = useState<number>(currentPct);
  const prevPctRef = useRef<number>(currentPct);

  useEffect(() => {
    const prev = prevPctRef.current;
    prevPctRef.current = currentPct;
    if (currentPct < prev) {
      // Hold old trail briefly then smoothly ease down
      const timer = window.setTimeout(() => {
        setTrailPct(currentPct);
      }, 170);
      return () => window.clearTimeout(timer);
    }
    setTrailPct(currentPct);
    return undefined;
  }, [currentPct]);

  const hasProjection =
    typeof projectedAfter === 'number' && projectedAfter !== current;
  const clampedProj = hasProjection
    ? Math.max(0, Math.min(safeMax, projectedAfter))
    : clampedCurrent;
  const projPct = (clampedProj / safeMax) * 100;

  const isCritical = variant === 'player' && current > 0 && current <= 3;

  const mainFill =
    variant === 'player'
      ? isCritical
        ? 'bg-gradient-to-r from-blood-600 via-blood-400 to-gold-400'
        : 'bg-gradient-to-r from-gold-600 to-gold-300'
      : 'bg-gradient-to-r from-blood-600 to-blood-400';

  const lossStart = Math.min(currentPct, projPct);
  const lossWidth = Math.max(0, currentPct - projPct);
  const healWidth = Math.max(0, projPct - currentPct);

  return (
    <div
      className={`relative overflow-hidden rounded-full bg-obsidian-950 border border-white/[0.08] ${className} ${
        isCritical ? 'animate-danger-bar border-blood-500/50' : ''
      }`}
    >
      {/* Delayed Damage Trail Bar */}
      <div
        className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-200/85 to-white/90 transition-all duration-500 ease-out"
        style={{ width: `${trailPct}%` }}
      />

      {/* Active Cohesion Fill */}
      <div
        className={`relative z-10 h-full transition-all duration-300 ease-out ${mainFill}`}
        style={{ width: `${currentPct}%` }}
      />

      {/* Projected Damage Segment */}
      {hasProjection && lossWidth > 0 && (
        <div
          className="absolute inset-y-0 z-20 animate-pulse bg-rose-100/75"
          style={{ left: `${lossStart}%`, width: `${lossWidth}%` }}
        />
      )}

      {/* Projected Heal Segment */}
      {hasProjection && healWidth > 0 && (
        <div
          className="absolute inset-y-0 z-20 animate-pulse bg-emerald-400/80"
          style={{ left: `${currentPct}%`, width: `${healWidth}%` }}
        />
      )}
    </div>
  );
};
