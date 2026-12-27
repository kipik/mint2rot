import React from 'react';
import { Flame, Moon, Zap, AlertTriangle } from 'lucide-react';
import { ELEMENTS } from '../engine/elements';
import {
  formatAbilityDescription,
  formatAbilityLabel,
} from '../engine/keywords';
import {
  EXTERIOR_LABELS,
  EXTERIOR_RADIUS,
  INTERIOR_LABELS,
  INTERIOR_RADIUS,
  WHEEL_CENTER,
  getExteriorCoord,
  getInteriorCoord,
} from '../engine/topology';
import {
  isAwakenedIntegrity,
  isDoubleStateKintsugi,
  type DuelState,
  type TurnPreview,
} from '../engine/types';
import { ElementIcon } from './RelicCard';

interface RitualWheelProps {
  duel: DuelState;
  preview: TurnPreview;
  selectedGrimoireRelicId: string | null;
  selectedDeployedVertex: number | null;
  movingFromVertex: number | null;
  hoveredVertex: number | null;
  tutorialTargetVertex?: number | null;
  onSelectVertex: (vertexId: number) => void;
  onHoverVertex: (vertexId: number | null) => void;
}

export const RitualWheel: React.FC<RitualWheelProps> = ({
  duel,
  preview,
  selectedGrimoireRelicId,
  selectedDeployedVertex,
  movingFromVertex,
  hoveredVertex,
  tutorialTargetVertex = null,
  onSelectVertex,
  onHoverVertex,
}) => {
  const canTargetEmptyVertex =
    duel.pa > 0 &&
    (selectedGrimoireRelicId !== null || movingFromVertex !== null);

  const enemyOffsets: Array<{ x: number; y: number }> = [
    { x: 0, y: -84 },    // E1 (top)
    { x: 130, y: -14 },  // E2 (right)
    { x: 126, y: 28 },   // E3 (bottom-right)
    { x: -126, y: 28 },  // E4 (bottom-left)
    { x: -130, y: -14 }, // E5 (left)
  ];

  const smotheredTarget = duel.transgression.smotheredInteriorId;

  return (
    <div className="relative flex w-full flex-1 items-center justify-center">
      <svg
        viewBox="-116 -36 832 584"
        className="h-auto max-h-[580px] w-full select-none drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(197, 145, 36, 0.14)" />
            <stop offset="65%" stopColor="rgba(18, 16, 21, 0.4)" />
            <stop offset="100%" stopColor="rgba(10, 9, 11, 0)" />
          </radialGradient>
          <marker
            id="arrowPlayer"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f2cf6c" />
          </marker>
          <marker
            id="arrowEnemy"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#e04f5f" />
          </marker>
        </defs>

        {/* Backdrop Glow */}
        <circle
          cx={WHEEL_CENTER.x}
          cy={WHEEL_CENTER.y}
          r={285}
          fill="url(#wheelGlow)"
        />

        {/* Double Ritual Rings */}
        <circle
          cx={WHEEL_CENTER.x}
          cy={WHEEL_CENTER.y}
          r={EXTERIOR_RADIUS}
          fill="none"
          stroke="rgba(197, 145, 36, 0.28)"
          strokeWidth={1.5}
          strokeDasharray="6 6"
        />
        <circle
          cx={WHEEL_CENTER.x}
          cy={WHEEL_CENTER.y}
          r={INTERIOR_RADIUS}
          fill="rgba(18, 16, 21, 0.65)"
          stroke="rgba(197, 145, 36, 0.35)"
          strokeWidth={1.5}
        />

        {/* Inner Pentagon Star lines (decorative occult geometry) */}
        <polygon
          points={[0, 2, 4, 1, 3]
            .map((id) => {
              const p = getInteriorCoord(id);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke="rgba(197, 145, 36, 0.12)"
          strokeWidth={1}
        />

        {/* 5 Interior-to-Interior Ring Edges + Active Relays */}
        {[0, 1, 2, 3, 4].map((i) => {
          const next = (i + 1) % 5;
          const p1 = getInteriorCoord(i);
          const p2 = getInteriorCoord(next);
          const activeRelays = preview.relays.filter(
            (r) =>
              (r.fromInteriorId === i && r.toInteriorId === next) ||
              (r.fromInteriorId === next && r.toInteriorId === i)
          );
          const hasPlayerRelay = activeRelays.some((r) => r.side === 'player');
          const hasEnemyRelay = activeRelays.some((r) => r.side === 'enemy');

          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;

          return (
            <g key={`ring-${i}`}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={
                  hasPlayerRelay
                    ? '#f2cf6c'
                    : hasEnemyRelay
                      ? '#e04f5f'
                      : 'rgba(203, 183, 144, 0.18)'
                }
                strokeWidth={hasPlayerRelay || hasEnemyRelay ? 2.6 : 1.2}
                strokeDasharray={
                  hasPlayerRelay || hasEnemyRelay ? '6 6' : undefined
                }
                className={
                  hasPlayerRelay || hasEnemyRelay ? 'animate-flux-stream' : undefined
                }
              />
              {activeRelays.length > 0 && (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    x={-21}
                    y={-11}
                    width={42}
                    height={22}
                    rx={7}
                    fill="#121015"
                    stroke={hasPlayerRelay ? '#f2cf6c' : '#e04f5f'}
                    strokeWidth={1.2}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[11px] font-bold"
                    fill={hasPlayerRelay ? '#fae6a8' : '#fda4af'}
                  >
                    R+{activeRelays.reduce((s, r) => s + r.power, 0)}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 10 Exterior-to-Interior Flux Links */}
        {preview.links.map((link) => {
          const ePos = getExteriorCoord(link.vertexId);
          const iPos = getInteriorCoord(link.interiorId);
          const dx = iPos.x - ePos.x;
          const dy = iPos.y - ePos.y;
          const len = Math.hypot(dx, dy) || 1;
          const sx = ePos.x + (dx / len) * 37;
          const sy = ePos.y + (dy / len) * 37;
          const ex = iPos.x - (dx / len) * 34;
          const ey = iPos.y - (dy / len) * 34;

          const mx = (sx + ex) / 2;
          const my = (sy + ey) / 2;

          const hasActivity = link.playerFlux > 0 || link.enemyFlux > 0;
          const strokeColor = link.falsified
            ? '#c084fc'
            : link.netFlux > 0
              ? '#dfb13f'
              : link.netFlux < 0
                ? '#e04f5f'
                : hasActivity
                  ? '#94a3b8'
                  : 'rgba(203, 183, 144, 0.16)';

          return (
            <g key={`link-${link.vertexId}-${link.direction}`}>
              <line
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke={strokeColor}
                strokeWidth={hasActivity ? 2.4 : 1.1}
                strokeOpacity={hasActivity ? 0.55 : 1}
                strokeDasharray={link.falsified ? '4 4' : undefined}
                markerEnd={
                  link.playerFlux > 0 && link.netFlux >= 0
                    ? 'url(#arrowPlayer)'
                    : link.enemyFlux > 0 && link.netFlux < 0
                      ? 'url(#arrowEnemy)'
                      : undefined
                }
              />
              {hasActivity && !link.falsified && (
                <line
                  x1={sx}
                  y1={sy}
                  x2={ex}
                  y2={ey}
                  stroke={strokeColor}
                  strokeWidth={2.6}
                  strokeDasharray="5 11"
                  strokeLinecap="round"
                  className="animate-flux-stream"
                />
              )}

              {(hasActivity || link.falsified) && (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    x={-24}
                    y={-12}
                    width={48}
                    height={24}
                    rx={10}
                    fill="#0a090b"
                    stroke={strokeColor}
                    strokeWidth={1.3}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[11.5px] font-bold"
                    fill="#faf6eb"
                  >
                    {link.falsified && link.playerFlux === 0 && link.enemyFlux === 0
                      ? 'FAUX'
                      : `${link.playerFlux}:${link.enemyFlux}`}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 5 Interior Points (I1..I5) */}
        {preview.interiorPoints.map((pt) => {
          const pos = getInteriorCoord(pt.id);
          const meta = ELEMENTS[pt.element];
          const delta = pt.gaugeAfter - pt.gaugeBefore;
          const isSmotheredTarget = smotheredTarget === pt.id;

          const ownerRingColor =
            pt.ownerAfter === 'player'
              ? '#f2cf6c'
              : pt.ownerAfter === 'enemy'
                ? '#e04f5f'
                : 'rgba(203, 183, 144, 0.35)';

          const ownerFill =
            pt.ownerAfter === 'player'
              ? 'rgba(197, 145, 36, 0.24)'
              : pt.ownerAfter === 'enemy'
                ? 'rgba(184, 43, 59, 0.24)'
                : '#16131a';

          return (
            <g key={`interior-${pt.id}`} transform={`translate(${pos.x}, ${pos.y})`}>
              {/* Inversion Transgression halo */}
              {pt.invertedAffinities && (
                <circle
                  r={38}
                  fill="none"
                  stroke="#a374ff"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              )}

              {/* Encenseur: Encens Suffocant halo & badge */}
              {isSmotheredTarget && (
                <g>
                  <circle
                    r={39}
                    fill="none"
                    stroke={pt.smothered ? '#f59e0b' : '#34d399'}
                    strokeWidth={1.8}
                    strokeDasharray="5 3"
                  />
                  <g transform="translate(0, -43)">
                    <rect
                      x={-24}
                      y={-7.5}
                      width={48}
                      height={15}
                      rx={5}
                      fill={pt.smothered ? '#2a1805' : '#062c21'}
                      stroke={pt.smothered ? '#f59e0b' : '#34d399'}
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8px] font-bold"
                      fill={pt.smothered ? '#fde68a' : '#a7f3d0'}
                    >
                      {pt.smothered ? 'FUMÉE' : 'PERCÉE'}
                    </text>
                  </g>
                </g>
              )}

              {/* Collecteur: Dîme Sanglante halo & badge */}
              {pt.titheMarked && (
                <g>
                  <circle
                    r={39}
                    fill="none"
                    stroke={pt.titheTriggered ? '#fb7185' : '#34d399'}
                    strokeWidth={1.9}
                    strokeDasharray="4 3"
                  />
                  <g transform="translate(0, -43)">
                    <rect
                      x={-24}
                      y={-7.5}
                      width={48}
                      height={15}
                      rx={5}
                      fill={pt.titheTriggered ? '#380b11' : '#062c21'}
                      stroke={pt.titheTriggered ? '#fb7185' : '#34d399'}
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8px] font-bold"
                      fill={pt.titheTriggered ? '#fecdd3' : '#a7f3d0'}
                    >
                      {pt.titheTriggered ? 'DÎME !' : 'TRIBUT'}
                    </text>
                  </g>
                </g>
              )}

              <circle
                r={32}
                fill={ownerFill}
                stroke={ownerRingColor}
                strokeWidth={pt.ownerAfter !== 'neutral' ? 2.8 : 1.6}
              />

              {/* Element Icon */}
              <foreignObject x={-11} y={-25} width={22} height={22}>
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ color: meta.color }}
                >
                  <ElementIcon element={pt.element} className="w-4 h-4" />
                </div>
              </foreignObject>

              {/* Point Label & Gauge */}
              <text
                y={4}
                textAnchor="middle"
                className="font-display text-[11.5px] font-bold"
                fill="#f2ead8"
              >
                {INTERIOR_LABELS[pt.id]}
              </text>

              <text
                y={19}
                textAnchor="middle"
                className="font-mono text-[11.5px] font-bold"
                fill={
                  pt.gaugeAfter >= 2
                    ? '#fae6a8'
                    : pt.gaugeAfter <= -2
                      ? '#fda4af'
                      : '#cbb790'
                }
              >
                {pt.gaugeAfter > 0 ? `+${pt.gaugeAfter}` : pt.gaugeAfter}
                {delta !== 0 ? ` (${delta > 0 ? `+${delta}` : delta})` : ''}
              </text>

              {/* Segmented gauge bar (-3..+3) below */}
              <g transform="translate(-27, 35)">
                {[-3, -2, -1, 0, 1, 2, 3].map((step, idx) => {
                  const active =
                    step === 0
                      ? true
                      : step > 0
                        ? pt.gaugeAfter >= step
                        : pt.gaugeAfter <= step;
                  const segColor =
                    step === 0
                      ? '#4b4456'
                      : !active
                        ? '#1f1b24'
                        : step > 0
                          ? '#dfb13f'
                          : '#e04f5f';
                  return (
                    <rect
                      key={step}
                      x={idx * 8}
                      y={0}
                      width={7}
                      height={5}
                      rx={1}
                      fill={segColor}
                    />
                  );
                })}
              </g>
            </g>
          );
        })}

        {/* 5 Exterior Vertices (E1..E5) */}
        {duel.slots.map((slot) => {
          const pos = getExteriorCoord(slot.vertexId);
          const isSelected = selectedDeployedVertex === slot.vertexId;
          const isHovered = hoveredVertex === slot.vertexId;
          const isValidTarget =
            canTargetEmptyVertex && slot.playerRelic === null;
          const hasFriction =
            slot.playerRelic !== null && slot.enemyRelic !== null;

          const playerRelic = slot.playerRelic
            ? duel.relics[slot.playerRelic.relicId]
            : null;
          const playerAwakened = playerRelic
            ? isAwakenedIntegrity(playerRelic.integrity)
            : false;
          const playerDoubleState = playerRelic
            ? isDoubleStateKintsugi(playerRelic)
            : false;
          const wear = playerRelic
            ? preview.relicWear.find((w) => w.relicId === playerRelic.instanceId)
            : undefined;

          const enemyOffset = enemyOffsets[slot.vertexId];
          const enemyOffsetX = enemyOffset.x;
          const enemyOffsetY = enemyOffset.y;

          return (
            <g
              key={`exterior-${slot.vertexId}`}
              transform={`translate(${pos.x}, ${pos.y})`}
              onMouseEnter={() => onHoverVertex(slot.vertexId)}
              onMouseLeave={() => onHoverVertex(null)}
              onClick={() => onSelectVertex(slot.vertexId)}
              className="cursor-pointer"
            >
              {/* Enemy Relic Outer Satellite */}
              {slot.enemyRelic && (
                <g transform={`translate(${enemyOffsetX}, ${enemyOffsetY})`}>
                  {slot.enemyRelic.ability && (
                    <title>
                      {`${slot.enemyRelic.name} — ${formatAbilityLabel(slot.enemyRelic.ability)} : ${formatAbilityDescription(slot.enemyRelic.ability, 'enemy')}`}
                    </title>
                  )}
                  <rect
                    x={-73}
                    y={slot.enemyRelic.ability ? -28 : -21}
                    width={146}
                    height={slot.enemyRelic.ability ? 56 : 42}
                    rx={9}
                    fill="#260c11"
                    stroke="#e04f5f"
                    strokeWidth={1.6}
                  />
                  <text
                    y={slot.enemyRelic.ability ? -11 : -5}
                    textAnchor="middle"
                    className="font-display text-[11px] font-bold"
                    fill="#fda4af"
                  >
                    {slot.enemyRelic.name}
                  </text>
                  <text
                    y={slot.enemyRelic.ability ? 4 : 10}
                    textAnchor="middle"
                    className="font-mono text-[10.5px]"
                    fill="#fecdd3"
                  >
                    ◄{slot.enemyRelic.flowCCW} · {ELEMENTS[slot.enemyRelic.element].label} · {slot.enemyRelic.flowCW}►
                  </text>
                  {slot.enemyRelic.ability && (
                    <text
                      y={19}
                      textAnchor="middle"
                      className="font-mono text-[10.5px] font-bold"
                      fill="#fde047"
                    >
                      ✦ {formatAbilityLabel(slot.enemyRelic.ability)}
                    </text>
                  )}
                </g>
              )}

              {/* Friction Spark Indicator */}
              {hasFriction && (
                <g
                  transform={`translate(${
                    slot.vertexId === 0 ? 0 : enemyOffsetX * 0.36
                  }, ${slot.vertexId === 0 ? -45 : enemyOffsetY * 0.38})`}
                >
                  <g className="animate-friction-ember">
                    <circle r={12} fill="#380b11" stroke="#fb7185" strokeWidth={1.3} />
                    <foreignObject x={-7} y={-7} width={14} height={14}>
                      <div className="flex h-full w-full items-center justify-center text-amber-300">
                        <Flame className="w-3.5 h-3.5" />
                      </div>
                    </foreignObject>
                  </g>
                </g>
              )}

              {/* Circle 4A Décret d'Oubli Indicator */}
              {duel.transgression.oblivionVertex === slot.vertexId && (
                <g>
                  <circle
                    r={44}
                    fill="none"
                    stroke="#a374ff"
                    strokeWidth={1.8}
                    strokeDasharray="5 4"
                    className="animate-flux-stream"
                  />
                  <g transform="translate(0, 44)">
                    <rect
                      x={-22}
                      y={-8}
                      width={44}
                      height={16}
                      rx={5}
                      fill="#1d1035"
                      stroke="#a374ff"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8.5px] font-bold"
                      fill="#e9d5ff"
                    >
                      OUBLI
                    </text>
                  </g>
                </g>
              )}

              {/* Circle 2B Résonance Cristalline Indicator */}
              {duel.transgression.brittleVertex === slot.vertexId && (
                <g>
                  <circle
                    r={44}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={1.8}
                    strokeDasharray="4 4"
                    className="animate-flux-stream"
                  />
                  <g transform="translate(0, 44)">
                    <rect
                      x={-26}
                      y={-8}
                      width={52}
                      height={16}
                      rx={5}
                      fill="#082438"
                      stroke="#38bdf8"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8.5px] font-bold"
                      fill="#bae6fd"
                    >
                      CRISTAL
                    </text>
                  </g>
                </g>
              )}

              {/* Circle 4B Engrenage Céleste Indicator */}
              {duel.transgression.clockworkVertex === slot.vertexId && (
                <g>
                  <circle
                    r={44}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={1.8}
                    strokeDasharray="6 3"
                    className="animate-flux-stream"
                  />
                  <g transform="translate(0, 44)">
                    <rect
                      x={-28}
                      y={-8}
                      width={56}
                      height={16}
                      rx={5}
                      fill="#291a05"
                      stroke="#f59e0b"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8.5px] font-bold"
                      fill="#fde68a"
                    >
                      PENDULE
                    </text>
                  </g>
                </g>
              )}

              {/* Double-State Kintsugi Outer Halo */}
              {playerDoubleState && (
                <circle
                  r={40}
                  fill="none"
                  stroke="#f2cf6c"
                  strokeWidth={1.6}
                  strokeDasharray="3 3"
                />
              )}

              {/* Targetable Pulse Ring */}
              {isValidTarget && (
                <circle
                  r={42}
                  fill="none"
                  stroke={isHovered ? '#fae6a8' : '#10b981'}
                  strokeWidth={isHovered ? 2.6 : 1.6}
                  strokeDasharray="4 3"
                />
              )}

              {/* Tutorial Target Beacon */}
              {tutorialTargetVertex === slot.vertexId && (
                <g className="pointer-events-none">
                  <circle
                    r={47}
                    fill="none"
                    stroke="#fae6a8"
                    strokeWidth={2.6}
                    strokeDasharray="6 3"
                    className="animate-flux-stream"
                  />
                  <g transform={`translate(0, ${slot.vertexId === 0 ? 48 : -50})`}>
                    <rect
                      x={-24}
                      y={-8.5}
                      width={48}
                      height={17}
                      rx={5}
                      fill="#f2cf6c"
                      stroke="#0a090b"
                      strokeWidth={1.1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[9px] font-extrabold"
                      fill="#0a090b"
                    >
                      CIBLE
                    </text>
                  </g>
                </g>
              )}

              {/* Player Relic Node */}
              <circle
                r={35}
                fill={
                  playerRelic
                    ? playerRelic.gilded
                      ? '#251e10'
                      : playerAwakened
                        ? '#28150d'
                        : '#19161d'
                    : isHovered && isValidTarget
                      ? 'rgba(16, 185, 129, 0.22)'
                      : '#121015'
                }
                stroke={
                  isSelected
                    ? '#fae6a8'
                    : playerRelic
                      ? playerRelic.gilded
                        ? '#f2cf6c'
                        : playerAwakened
                          ? '#fb923c'
                          : ELEMENTS[playerRelic.element].color
                      : isValidTarget
                        ? '#34d399'
                        : 'rgba(203, 183, 144, 0.35)'
                }
                strokeWidth={isSelected || playerRelic ? 2.6 : 1.5}
              />

              {playerRelic ? (
                <>
                  <foreignObject x={-11} y={-27} width={22} height={20}>
                    <div
                      className="flex h-full w-full items-center justify-center"
                      style={{ color: ELEMENTS[playerRelic.element].color }}
                    >
                      {slot.playerRelic?.sleeping ? (
                        <Moon className="w-4 h-4 text-sky-300" />
                      ) : slot.playerRelic?.ultimateChanneling ? (
                        <Zap className="w-4 h-4 text-blood-400" />
                      ) : (
                        <ElementIcon
                          element={playerRelic.element}
                          className="w-4 h-4"
                        />
                      )}
                    </div>
                  </foreignObject>

                  <rect
                    x={-54}
                    y={-5}
                    width={108}
                    height={16}
                    rx={5}
                    fill="#0a090b"
                    fillOpacity={0.9}
                    stroke="rgba(242, 207, 108, 0.28)"
                    strokeWidth={0.8}
                  />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-display text-[10px] font-bold"
                    fill="#faf6eb"
                  >
                    {playerRelic.name}
                  </text>

                  <text
                    y={23}
                    textAnchor="middle"
                    className="font-mono text-[11.5px] font-bold"
                    fill={
                      wear?.willBreak
                        ? '#fb7185'
                        : wear && wear.totalWear > 0
                          ? '#fbbf24'
                          : '#a7f3d0'
                    }
                  >
                    {playerRelic.integrity}
                    {wear && wear.totalWear > 0
                      ? `→${wear.integrityAfter}`
                      : ''}
                  </text>

                  {wear?.willBreak && (
                    <g transform="translate(26, -26)">
                      <circle r={10} fill="#871c29" stroke="#fda4af" strokeWidth={1.1} />
                      <foreignObject x={-6} y={-6} width={12} height={12}>
                        <div className="flex h-full w-full items-center justify-center text-white">
                          <AlertTriangle className="w-3 h-3" />
                        </div>
                      </foreignObject>
                    </g>
                  )}
                </>
              ) : (
                <>
                  <text
                    y={-3}
                    textAnchor="middle"
                    className="font-display text-[14px] font-bold"
                    fill={isValidTarget ? '#6ee7b7' : '#a6906a'}
                  >
                    {EXTERIOR_LABELS[slot.vertexId]}
                  </text>
                  <text
                    y={14}
                    textAnchor="middle"
                    className="font-mono text-[10px]"
                    fill={isValidTarget ? '#a7f3d0' : '#7b684a'}
                  >
                    {isValidTarget ? 'POSER' : 'Vide'}
                  </text>
                </>
              )}

              {/* Vertex ID Pill */}
              {playerRelic && (
                <g transform="translate(-27, -27)">
                  <rect
                    x={-11}
                    y={-8}
                    width={22}
                    height={16}
                    rx={4}
                    fill="#0a090b"
                    stroke="rgba(203, 183, 144, 0.45)"
                    strokeWidth={0.9}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[9.5px] font-bold"
                    fill="#e3d5b8"
                  >
                    {EXTERIOR_LABELS[slot.vertexId]}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Center Pentacle Emblem */}
        <g transform={`translate(${WHEEL_CENTER.x}, ${WHEEL_CENTER.y})`}>
          <circle
            r={28}
            fill="#0a090b"
            stroke="rgba(197, 145, 36, 0.4)"
            strokeWidth={1.4}
          />
          <text
            y={-4}
            textAnchor="middle"
            className="font-mono text-[10px] uppercase tracking-widest"
            fill="#a6906a"
          >
            Tour
          </text>
          <text
            y={12}
            textAnchor="middle"
            className="font-display text-[16px] font-bold"
            fill="#f2cf6c"
          >
            {duel.turn}
          </text>
        </g>
      </svg>
    </div>
  );
};
