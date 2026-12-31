import React, { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Heart,
  Link2,
  Moon,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { ELEMENTS, evaluateResonance } from '../engine/elements';
import {
  formatAbilityDescription,
  formatAbilityLabel,
  formatAbilityMicroSummary,
} from '../engine/keywords';
import {
  EXTERIOR_LABELS,
  EXTERIOR_RADIUS,
  INTERIOR_LABELS,
  INTERIOR_RADIUS,
  WHEEL_CENTER,
  getConnectedInteriorIds,
  getExteriorCoord,
  getInteriorCoord,
} from '../engine/topology';
import {
  formatIntegrityState,
  getIntegrityState,
  isAwakenedFaceActive,
  isAwakenedIntegrity,
  isDoubleStateKintsugi,
  isMintFaceActive,
  type AbilityKeyword,
  type DuelState,
  type RelicInstance,
  type TurnPreview,
} from '../engine/types';
import { ElementIcon } from './RelicCard';

export interface WheelBoardFx {
  id: string;
  kind:
    | 'deploy'
    | 'move'
    | 'scarify'
    | 'awaken'
    | 'ultime'
    | 'sleep'
    | 'recall'
    | 'rupture'
    | 'bolt-enemy'
    | 'bolt-player'
    | 'pentacle-nova';
  vertexId?: number;
  toVertexId?: number;
  interiorId?: number;
  color?: string;
  label?: string;
}

interface RitualWheelProps {
  duel: DuelState;
  preview: TurnPreview;
  selectedGrimoireRelicId: string | null;
  selectedDeployedVertex: number | null;
  movingFromVertex: number | null;
  hoveredVertex: number | null;
  tutorialTargetVertex?: number | null;
  boardFx?: WheelBoardFx[];
  onSelectVertex: (vertexId: number) => void;
  onHoverVertex: (vertexId: number | null) => void;
}

interface NeighborArcVisual {
  edgeIdx: number; // edge between edgeIdx and (edgeIdx + 1) % 5
  label: string;
  detail: string;
  color: string;
  bg: string;
  textColor: string;
}

function buildNeighborSynergyArcs(preview: TurnPreview): NeighborArcVisual[] {
  const byEdge = new Map<
    number,
    { labels: string[]; details: string[]; side: 'player' | 'enemy'; kind: AbilityKeyword }
  >();

  const registerArc = (
    fromV: number,
    toV: number,
    shortTag: string,
    detail: string,
    side: 'player' | 'enemy',
    kind: AbilityKeyword
  ) => {
    if (fromV === toV) return;
    let edgeIdx = -1;
    if ((fromV + 1) % 5 === toV) edgeIdx = fromV;
    else if ((toV + 1) % 5 === fromV) edgeIdx = toV;
    if (edgeIdx < 0) return;

    const existing = byEdge.get(edgeIdx);
    if (existing) {
      if (!existing.labels.includes(shortTag)) existing.labels.push(shortTag);
      if (!existing.details.includes(detail)) existing.details.push(detail);
    } else {
      byEdge.set(edgeIdx, {
        labels: [shortTag],
        details: [detail],
        side,
        kind,
      });
    }
  };

  for (const trig of preview.triggeredAbilities) {
    // Parse deterministic neighbor triggers from simulateTurn()
    const symMatch = trig.id.match(/^symbiose-(p|e)-(\d+)-to-(\d+)$/);
    if (symMatch) {
      const side = symMatch[1] === 'p' ? 'player' : 'enemy';
      registerArc(
        Number(symMatch[2]),
        Number(symMatch[3]),
        side === 'player' ? 'Symbiose +Flux' : 'Symbiose Démon',
        `${trig.sourceName} : ${trig.detail}`,
        side,
        'symbiose'
      );
      continue;
    }

    const egideMatch = trig.id.match(/^egide-p-(\d+)-on-(\d+)$/);
    if (egideMatch && egideMatch[1] !== egideMatch[2]) {
      registerArc(
        Number(egideMatch[1]),
        Number(egideMatch[2]),
        trig.label,
        `${trig.sourceName} : ${trig.detail}`,
        'player',
        'egide'
      );
      continue;
    }

    const osmoseMatch = trig.id.match(/^osmose-p-(\d+)-on-(\d+)$/);
    if (osmoseMatch) {
      registerArc(
        Number(osmoseMatch[1]),
        Number(osmoseMatch[2]),
        trig.label,
        `${trig.sourceName} : ${trig.detail}`,
        'player',
        'osmose'
      );
      continue;
    }

    const purgeMatch = trig.id.match(/^purge-p-(\d+)-on-(\d+)$/);
    if (purgeMatch && purgeMatch[1] !== purgeMatch[2]) {
      registerArc(
        Number(purgeMatch[1]),
        Number(purgeMatch[2]),
        'Purge',
        `${trig.sourceName} : ${trig.detail}`,
        'player',
        'purge'
      );
    }
  }

  const arcs: NeighborArcVisual[] = [];
  for (const [edgeIdx, info] of byEdge.entries()) {
    const isEnemy = info.side === 'enemy';
    const isSymbiose = info.kind === 'symbiose';
    arcs.push({
      edgeIdx,
      label: info.labels.slice(0, 2).join(' · '),
      detail: info.details.join(' · '),
      color: isEnemy ? '#fb7185' : isSymbiose ? '#38bdf8' : '#34d399',
      bg: isEnemy ? '#380b11' : isSymbiose ? '#082438' : '#05291e',
      textColor: isEnemy ? '#fecdd3' : isSymbiose ? '#bae6fd' : '#a7f3d0',
    });
  }
  return arcs;
}

function getExteriorArcMidpoint(edgeIdx: number, radius: number): { x: number; y: number } {
  const angleDeg = -90 + edgeIdx * 72 + 36;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: WHEEL_CENTER.x + radius * Math.cos(rad),
    y: WHEEL_CENTER.y + radius * Math.sin(rad),
  };
}

function describeExteriorArc(edgeIdx: number, radius: number): string {
  const startDeg = -90 + edgeIdx * 72 + 12;
  const endDeg = -90 + (edgeIdx + 1) * 72 - 12;
  const sRad = (startDeg * Math.PI) / 180;
  const eRad = (endDeg * Math.PI) / 180;
  const sx = WHEEL_CENTER.x + radius * Math.cos(sRad);
  const sy = WHEEL_CENTER.y + radius * Math.sin(sRad);
  const ex = WHEEL_CENTER.x + radius * Math.cos(eRad);
  const ey = WHEEL_CENTER.y + radius * Math.sin(eRad);
  return `M ${sx} ${sy} A ${radius} ${radius} 0 0 1 ${ex} ${ey}`;
}

function evaluateCandidateAffinityLabel(
  relic: RelicInstance,
  interiorElement: RelicInstance['element'],
  inverted: boolean
): {
  tag: string;
  stroke: string;
  bg: string;
  text: string;
} {
  const awakened = isAwakenedIntegrity(relic.integrity);
  const mintOn = isMintFaceActive(relic);
  const awkOn = isAwakenedFaceActive(relic);
  const hasTransmutation =
    (mintOn && relic.abilities.mint?.keyword === 'transmutation') ||
    (awkOn && relic.abilities.awakened?.keyword === 'transmutation');
  const hasPerceSceau =
    (mintOn && relic.abilities.mint?.keyword === 'perce_sceau') ||
    (awkOn && relic.abilities.awakened?.keyword === 'perce_sceau');

  const res = evaluateResonance(
    relic.element,
    interiorElement,
    awakened,
    hasTransmutation ? false : inverted
  );

  if (res.kind === 'opposed') {
    if (hasTransmutation) {
      return {
        tag: 'TRANSMUTÉ +1 Flux',
        stroke: '#c084fc',
        bg: '#23123d',
        text: '#e9d5ff',
      };
    }
    if (hasPerceSceau) {
      return {
        tag: 'PERCE-SCEAU (0 malus)',
        stroke: '#fb923c',
        bg: '#2c1608',
        text: '#fed7aa',
      };
    }
    return {
      tag: 'OPPOSÉ -1 Flux · Usure',
      stroke: '#fb7185',
      bg: '#380b11',
      text: '#fecdd3',
    };
  }

  if (res.kind === 'friendly') {
    return {
      tag: res.wearDelta < 0 ? 'AFFINITÉ +1 Flux · Préservée' : 'AFFINITÉ +1 Flux',
      stroke: '#34d399',
      bg: '#05291e',
      text: '#a7f3d0',
    };
  }

  if (res.kind === 'ether' && res.fluxDelta > 0) {
    return {
      tag: `ÉTHER +${res.fluxDelta} Flux`,
      stroke: '#c084fc',
      bg: '#221445',
      text: '#e9d5ff',
    };
  }

  return {
    tag: 'NEUTRE (+0)',
    stroke: '#94a3b8',
    bg: '#16131a',
    text: '#cbd5e1',
  };
}

export const RitualWheel: React.FC<RitualWheelProps> = ({
  duel,
  preview,
  selectedGrimoireRelicId,
  selectedDeployedVertex,
  movingFromVertex,
  hoveredVertex,
  tutorialTargetVertex = null,
  boardFx = [],
  onSelectVertex,
  onHoverVertex,
}) => {
  const [hoveredInteriorId, setHoveredInteriorId] = useState<number | null>(null);

  const canTargetEmptyVertex =
    duel.pa > 0 &&
    (selectedGrimoireRelicId !== null || movingFromVertex !== null);

  // Determine which relic & vertex we are currently inspecting or previewing for affinity highlights
  const focusVertex =
    hoveredVertex !== null ? hoveredVertex : selectedDeployedVertex;

  const candidateRelic: RelicInstance | null = (() => {
    if (selectedGrimoireRelicId && duel.relics[selectedGrimoireRelicId]) {
      return duel.relics[selectedGrimoireRelicId];
    }
    if (movingFromVertex !== null) {
      const movingId = duel.slots[movingFromVertex]?.playerRelic?.relicId;
      if (movingId && duel.relics[movingId]) return duel.relics[movingId];
    }
    if (focusVertex !== null) {
      const depId = duel.slots[focusVertex]?.playerRelic?.relicId;
      if (depId && duel.relics[depId]) return duel.relics[depId];
    }
    return null;
  })();

  const focusedConnected =
    focusVertex !== null ? getConnectedInteriorIds(focusVertex) : null;

  const neighborArcs = buildNeighborSynergyArcs(preview);

  const enemyOffsets: Array<{ x: number; y: number }> = [
    { x: 0, y: -90 },    // E1 (top)
    { x: 146, y: -16 },  // E2 (right)
    { x: 140, y: 32 },   // E3 (bottom-right)
    { x: -140, y: 32 },  // E4 (bottom-left)
    { x: -146, y: -16 }, // E5 (left)
  ];

  const smotheredTarget = duel.transgression.smotheredInteriorId;

  // Build plain-French tactical HUD caption for hovered vertex or interior point
  const inspectBanner = (() => {
    if (hoveredInteriorId !== null) {
      const pt = preview.interiorPoints[hoveredInteriorId];
      if (!pt) return null;
      const elMeta = ELEMENTS[pt.element];
      const statusText =
        pt.ownerAfter === 'player'
          ? 'CONQUIS PAR VOUS (≥ +2) → inflige 1 dégât au Démon en fin de tour'
          : pt.ownerAfter === 'enemy'
            ? 'DOMINÉ PAR LE DÉMON (≤ -2) → vous inflige 1 dégât en fin de tour'
            : 'NEUTRE (-1 à +1) → atteignez +2 pour le conquérir';
      return {
        badge: `${INTERIOR_LABELS[pt.id]} · ${elMeta.label}`,
        accent: elMeta.color,
        text: `Flux reçu : Vous +${pt.incomingPlayerFlux} vs Démon -${pt.incomingEnemyFlux} (Jauge ${pt.gaugeBefore > 0 ? `+${pt.gaugeBefore}` : pt.gaugeBefore} → ${pt.gaugeAfter > 0 ? `+${pt.gaugeAfter}` : pt.gaugeAfter}). ${statusText}. (${elMeta.summary})`,
      };
    }

    if (hoveredVertex !== null) {
      const slot = duel.slots[hoveredVertex];
      if (!slot) return null;
      const { ccw, cw } = getConnectedInteriorIds(hoveredVertex);
      const ptCcw = duel.interiorPoints[ccw];
      const ptCw = duel.interiorPoints[cw];
      const pRelic = slot.playerRelic
        ? duel.relics[slot.playerRelic.relicId]
        : null;
      const wear = pRelic
        ? preview.relicWear.find((w) => w.relicId === pRelic.instanceId)
        : null;

      if (pRelic) {
        const clashNote = slot.enemyRelic
          ? `En Friction face à ${slot.enemyRelic.name} (choc frontal). `
          : '';
        const wearNote = wear
          ? (() => {
              const beforeLabel = formatIntegrityState(wear.integrityBefore);
              const afterLabel = wear.willBreak
                ? 'Brisée'
                : formatIntegrityState(wear.integrityAfter);
              if (beforeLabel !== afterLabel) {
                return `État prévu : ${beforeLabel} → ${afterLabel}${wear.willBreak ? ' (RUPTURE !)' : wear.willAwaken ? ' (ÉVEIL !)' : ''}.`;
              }
              if (wear.integrityAfter < wear.integrityBefore) {
                return `État : ${beforeLabel} (s’use ce tour).`;
              }
              if (wear.integrityAfter > wear.integrityBefore) {
                return `État : ${beforeLabel} (fissures apaisées).`;
              }
              return `État : ${beforeLabel} (préservée ce tour).`;
            })()
          : '';
        return {
          badge: `${EXTERIOR_LABELS[hoveredVertex]} · ${pRelic.name}`,
          accent: ELEMENTS[pRelic.element].color,
          text: `${clashNote}Alimente ${INTERIOR_LABELS[ccw]} (${ELEMENTS[ptCcw.element].label}, côté ◄) et ${INTERIOR_LABELS[cw]} (${ELEMENTS[ptCw.element].label}, côté ►). ${wearNote}`,
        };
      }

      if (candidateRelic && canTargetEmptyVertex) {
        const affCcw = evaluateCandidateAffinityLabel(
          candidateRelic,
          ptCcw.element,
          duel.transgression.invertedInteriorId === ccw
        );
        const affCw = evaluateCandidateAffinityLabel(
          candidateRelic,
          ptCw.element,
          duel.transgression.invertedInteriorId === cw
        );
        return {
          badge: `Poser en ${EXTERIOR_LABELS[hoveredVertex]}`,
          accent: '#34d399',
          text: `${candidateRelic.name} (${ELEMENTS[candidateRelic.element].label}) → ${INTERIOR_LABELS[ccw]} ${ELEMENTS[ptCcw.element].label} [${affCcw.tag}] · ${INTERIOR_LABELS[cw]} ${ELEMENTS[ptCw.element].label} [${affCw.tag}]`,
        };
      }

      if (slot.enemyRelic) {
        const er = slot.enemyRelic;
        const abText = er.ability
          ? ` · Pouvoir : ${formatAbilityLabel(er.ability)} (${formatAbilityMicroSummary(er.ability, 'enemy')})`
          : '';
        return {
          badge: `${EXTERIOR_LABELS[hoveredVertex]} · ${er.name} (Démon)`,
          accent: '#e04f5f',
          text: `Envoie ◄${er.flowCCW} vers ${INTERIOR_LABELS[ccw]} (${ELEMENTS[ptCcw.element].label}) et ${er.flowCW}► vers ${INTERIOR_LABELS[cw]} (${ELEMENTS[ptCw.element].label})${abText}. Posez une relique ici pour entrer en Friction.`,
        };
      }

      return {
        badge: `Emplacement libre ${EXTERIOR_LABELS[hoveredVertex]}`,
        accent: '#cbb790',
        text: `Relie ${INTERIOR_LABELS[ccw]} (${ELEMENTS[ptCcw.element].label}, côté ◄) et ${INTERIOR_LABELS[cw]} (${ELEMENTS[ptCw.element].label}, côté ►). Sélectionnez une relique prête dans le Reliquaire pour la poser ici.`,
      };
    }

    return null;
  })();

  return (
    <div className="relative flex w-full flex-1 flex-col items-center justify-center">
      <svg
        viewBox="-144 -46 888 596"
        className="h-auto max-h-[435px] xl:max-h-[525px] w-full select-none drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={
                preview.playerPentacleResonance
                  ? 'rgba(242, 207, 108, 0.28)'
                  : 'rgba(197, 145, 36, 0.14)'
              }
            />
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

        {/* Slowly Rotating Occult Astrolabe Rings */}
        <g
          className="pointer-events-none animate-astrolabe-cw"
          opacity={preview.playerPentacleResonance ? 0.58 : 0.28}
          style={{ transition: 'opacity 360ms ease' }}
        >
          <circle
            cx={WHEEL_CENTER.x}
            cy={WHEEL_CENTER.y}
            r={EXTERIOR_RADIUS + 26}
            fill="none"
            stroke={preview.playerPentacleResonance ? '#f2cf6c' : '#c59124'}
            strokeWidth={0.9}
            strokeDasharray="2 14"
          />
          {Array.from({ length: 12 }).map((_, idx) => {
            const rad = (idx * 30 * Math.PI) / 180;
            const r1 = EXTERIOR_RADIUS + 21;
            const r2 = EXTERIOR_RADIUS + (idx % 3 === 0 ? 31 : 26);
            return (
              <line
                key={`tick-out-${idx}`}
                x1={WHEEL_CENTER.x + Math.cos(rad) * r1}
                y1={WHEEL_CENTER.y + Math.sin(rad) * r1}
                x2={WHEEL_CENTER.x + Math.cos(rad) * r2}
                y2={WHEEL_CENTER.y + Math.sin(rad) * r2}
                stroke={preview.playerPentacleResonance ? '#fae6a8' : '#c59124'}
                strokeWidth={idx % 3 === 0 ? 1.4 : 0.8}
              />
            );
          })}
        </g>

        <g
          className="pointer-events-none animate-astrolabe-ccw"
          opacity={preview.playerPentacleResonance ? 0.65 : 0.25}
          style={{ transition: 'opacity 360ms ease' }}
        >
          <circle
            cx={WHEEL_CENTER.x}
            cy={WHEEL_CENTER.y}
            r={INTERIOR_RADIUS - 22}
            fill="none"
            stroke={preview.playerPentacleResonance ? '#f2cf6c' : '#a6906a'}
            strokeWidth={0.9}
            strokeDasharray="5 10"
          />
          {Array.from({ length: 10 }).map((_, idx) => {
            const rad = (idx * 36 * Math.PI) / 180;
            const r1 = INTERIOR_RADIUS - 26;
            const r2 = INTERIOR_RADIUS - 18;
            return (
              <line
                key={`tick-in-${idx}`}
                x1={WHEEL_CENTER.x + Math.cos(rad) * r1}
                y1={WHEEL_CENTER.y + Math.sin(rad) * r1}
                x2={WHEEL_CENTER.x + Math.cos(rad) * r2}
                y2={WHEEL_CENTER.y + Math.sin(rad) * r2}
                stroke={preview.playerPentacleResonance ? '#fae6a8' : '#a6906a'}
                strokeWidth={0.9}
              />
            );
          })}
        </g>

        {/* Double Ritual Rings */}
        <circle
          cx={WHEEL_CENTER.x}
          cy={WHEEL_CENTER.y}
          r={EXTERIOR_RADIUS}
          fill="none"
          stroke="rgba(197, 145, 36, 0.24)"
          strokeWidth={1.5}
          strokeDasharray="6 6"
        />
        <circle
          cx={WHEEL_CENTER.x}
          cy={WHEEL_CENTER.y}
          r={INTERIOR_RADIUS}
          fill="rgba(18, 16, 21, 0.68)"
          stroke="rgba(197, 145, 36, 0.35)"
          strokeWidth={1.5}
        />

        {/* Neighbor Synergy Arcs along the Exterior Ring (Égide, Symbiose, Osmose, Purge) */}
        {neighborArcs.map((arc) => {
          const mid = getExteriorArcMidpoint(arc.edgeIdx, EXTERIOR_RADIUS + 14);
          const pillW = Math.max(58, Math.min(112, arc.label.length * 6.2 + 16));
          return (
            <g key={`synergy-arc-${arc.edgeIdx}`}>
              <title>{`Synergie entre voisins : ${arc.detail}`}</title>
              <path
                d={describeExteriorArc(arc.edgeIdx, EXTERIOR_RADIUS)}
                fill="none"
                stroke={arc.color}
                strokeWidth={3.2}
                strokeDasharray="6 5"
                strokeLinecap="round"
                className="animate-flux-stream"
              />
              <g transform={`translate(${mid.x}, ${mid.y})`}>
                <rect
                  x={-pillW / 2}
                  y={-9}
                  width={pillW}
                  height={18}
                  rx={9}
                  fill={arc.bg}
                  stroke={arc.color}
                  strokeWidth={1.2}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-mono text-[9px] font-bold"
                  fill={arc.textColor}
                >
                  ✦ {arc.label}
                </text>
              </g>
            </g>
          );
        })}

        {/* Inner Pentagon Star lines — Lights up brightly when Pentacle Resonance (>=3 territories) triggers! */}
        <polygon
          points={[0, 2, 4, 1, 3]
            .map((id) => {
              const p = getInteriorCoord(id);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke={
            preview.playerPentacleResonance
              ? '#f2cf6c'
              : preview.enemyPentacleResonance
                ? '#e04f5f'
                : 'rgba(197, 145, 36, 0.14)'
          }
          strokeWidth={
            preview.playerPentacleResonance || preview.enemyPentacleResonance
              ? 2.4
              : 1
          }
          className={
            preview.playerPentacleResonance || preview.enemyPentacleResonance
              ? 'animate-pentacle-pulse'
              : undefined
          }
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
          const relaySum = activeRelays.reduce((s, r) => s + r.power, 0);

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
                strokeWidth={hasPlayerRelay || hasEnemyRelay ? 2.8 : 1.2}
                strokeDasharray={
                  hasPlayerRelay || hasEnemyRelay ? '6 6' : undefined
                }
                className={
                  hasPlayerRelay || hasEnemyRelay ? 'animate-flux-stream' : undefined
                }
              />
              {activeRelays.length > 0 && (
                <g transform={`translate(${mx}, ${my})`}>
                  <title>
                    {`Relais intérieur : propage +${relaySum} Flux d’un territoire à son voisin`}
                  </title>
                  <rect
                    x={-28}
                    y={-10}
                    width={56}
                    height={20}
                    rx={7}
                    fill="#121015"
                    stroke={hasPlayerRelay ? '#f2cf6c' : '#e04f5f'}
                    strokeWidth={1.2}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[9.5px] font-bold"
                    fill={hasPlayerRelay ? '#fae6a8' : '#fda4af'}
                  >
                    Relais +{relaySum}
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
          const ex = iPos.x - (dx / len) * 35;
          const ey = iPos.y - (dy / len) * 35;

          const mx = sx + (ex - sx) * 0.57;
          const my = sy + (ey - sy) * 0.57;

          const isFocusedLink = focusVertex === link.vertexId;
          const hasActivity = link.playerFlux > 0 || link.enemyFlux > 0;
          const strokeColor = link.falsified
            ? '#c084fc'
            : link.netFlux > 0
              ? '#dfb13f'
              : link.netFlux < 0
                ? '#e04f5f'
                : hasActivity
                  ? '#94a3b8'
                  : isFocusedLink
                    ? 'rgba(242, 207, 108, 0.45)'
                    : 'rgba(203, 183, 144, 0.16)';

          const resMarker =
            link.playerFlux > 0
              ? link.playerResonance === 'friendly'
                ? '▲'
                : link.playerResonance === 'opposed'
                  ? '▼'
                  : ''
              : '';

          const bothActive = link.playerFlux > 0 && link.enemyFlux > 0;
          const badgeWidth = bothActive ? 60 : 48;

          return (
            <g key={`link-${link.vertexId}-${link.direction}`}>
              <title>
                {`Canal ${EXTERIOR_LABELS[link.vertexId]} (${link.direction === 'ccw' ? '◄ Antihoraire' : 'Horaire ►'}) → ${INTERIOR_LABELS[link.interiorId]} : Vous ${link.playerFlux} Flux vs Démon ${link.enemyFlux} Flux${
                  link.playerResonance === 'friendly'
                    ? ' (Affinité +1 Flux)'
                    : link.playerResonance === 'opposed'
                      ? ' (Opposition -1 Flux / +3 Usure)'
                      : ''
                }${link.falsified ? ' [Sceau Falsifié : -2 Flux allié]' : ''}`}
              </title>
              <line
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke={strokeColor}
                strokeWidth={hasActivity ? 2.6 : isFocusedLink ? 2 : 1.1}
                strokeOpacity={hasActivity ? 0.65 : 1}
                strokeDasharray={
                  link.falsified ? '4 4' : isFocusedLink && !hasActivity ? '4 4' : undefined
                }
                markerEnd={
                  link.playerFlux > 0 && link.netFlux >= 0
                    ? 'url(#arrowPlayer)'
                    : link.enemyFlux > 0 && link.netFlux < 0
                      ? 'url(#arrowEnemy)'
                      : undefined
                }
              />
              {hasActivity && !link.falsified && (
                <>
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
                  {link.playerFlux > 0 && (
                    <circle
                      r={link.playerFlux >= 3 ? 3.5 : 2.8}
                      fill="#fae6a8"
                      opacity={0.9}
                      className="pointer-events-none"
                    >
                      <animateMotion
                        dur={`${Math.max(0.75, 1.55 - link.playerFlux * 0.16).toFixed(2)}s`}
                        repeatCount="indefinite"
                        path={`M ${sx} ${sy} L ${ex} ${ey}`}
                      />
                    </circle>
                  )}
                  {link.enemyFlux > 0 && (
                    <circle
                      r={link.enemyFlux >= 3 ? 3.3 : 2.6}
                      fill="#fb7185"
                      opacity={0.88}
                      className="pointer-events-none"
                    >
                      <animateMotion
                        dur={`${Math.max(0.8, 1.6 - link.enemyFlux * 0.15).toFixed(2)}s`}
                        begin={bothActive ? '0.42s' : '0s'}
                        repeatCount="indefinite"
                        path={`M ${sx} ${sy} L ${ex} ${ey}`}
                      />
                    </circle>
                  )}
                </>
              )}

              {(hasActivity || link.falsified) && (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    x={-badgeWidth / 2}
                    y={-11}
                    width={badgeWidth}
                    height={22}
                    rx={9}
                    fill="#0a090b"
                    stroke={strokeColor}
                    strokeWidth={1.3}
                  />
                  {link.falsified && !hasActivity ? (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[9.5px] font-bold"
                      fill="#e9d5ff"
                    >
                      FAUX -2
                    </text>
                  ) : bothActive ? (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[9.5px] font-bold"
                    >
                      <tspan fill="#fae6a8">
                        ✦{link.playerFlux}
                        {resMarker}
                      </tspan>
                      <tspan fill="#64748b"> vs </tspan>
                      <tspan fill="#fda4af">{link.enemyFlux}☠</tspan>
                    </text>
                  ) : link.playerFlux > 0 ? (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[10.5px] font-bold"
                      fill="#fae6a8"
                    >
                      ✦{link.playerFlux}
                      {resMarker && (
                        <tspan
                          fill={
                            link.playerResonance === 'friendly'
                              ? '#34d399'
                              : '#fb7185'
                          }
                        >
                          {resMarker}
                        </tspan>
                      )}
                    </text>
                  ) : (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[10.5px] font-bold"
                      fill="#fda4af"
                    >
                      ☠{link.enemyFlux}
                    </text>
                  )}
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

          const isConnectedToFocus =
            focusedConnected !== null &&
            (focusedConnected.ccw === pt.id || focusedConnected.cw === pt.id);

          const candidateAffinity =
            isConnectedToFocus && candidateRelic
              ? evaluateCandidateAffinityLabel(
                  candidateRelic,
                  pt.element,
                  pt.invertedAffinities
                )
              : null;

          const ownerRingColor =
            pt.ownerAfter === 'player'
              ? '#f2cf6c'
              : pt.ownerAfter === 'enemy'
                ? '#e04f5f'
                : 'rgba(203, 183, 144, 0.35)';

          const ownerFill =
            pt.ownerAfter === 'player'
              ? 'rgba(197, 145, 36, 0.26)'
              : pt.ownerAfter === 'enemy'
                ? 'rgba(184, 43, 59, 0.26)'
                : '#16131a';

          return (
            <g
              key={`interior-${pt.id}`}
              transform={`translate(${pos.x}, ${pos.y})`}
              onMouseEnter={() => setHoveredInteriorId(pt.id)}
              onMouseLeave={() => setHoveredInteriorId(null)}
              className="cursor-help"
            >
              {/* Inversion Transgression halo */}
              {pt.invertedAffinities && (
                <g>
                  <circle
                    r={39}
                    fill="none"
                    stroke="#a374ff"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <g transform="translate(0, -44)">
                    <rect
                      x={-28}
                      y={-7.5}
                      width={56}
                      height={15}
                      rx={5}
                      fill="#221445"
                      stroke="#a374ff"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8px] font-bold"
                      fill="#e9d5ff"
                    >
                      INVERSÉ
                    </text>
                  </g>
                </g>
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
                  <g transform="translate(0, -44)">
                    <rect
                      x={-30}
                      y={-7.5}
                      width={60}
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
                      {pt.smothered ? 'FUMÉE ≤+1' : 'PERCÉE'}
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
                  <g transform="translate(0, -44)">
                    <rect
                      x={-30}
                      y={-7.5}
                      width={60}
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
                      {pt.titheTriggered ? 'DÎME -1 VIE' : 'DÎME OK'}
                    </text>
                  </g>
                </g>
              )}

              {/* Conquered Territory Breathing Aura */}
              {pt.ownerAfter !== 'neutral' && (
                <circle
                  r={37}
                  fill="none"
                  stroke={pt.ownerAfter === 'player' ? '#f2cf6c' : '#e04f5f'}
                  strokeWidth={1.6}
                  className="pointer-events-none animate-node-owner-pulse"
                />
              )}

              {/* Candidate Affinity Highlight Ring when hovering/placing a relic */}
              {candidateAffinity && (
                <circle
                  r={36}
                  fill="none"
                  stroke={candidateAffinity.stroke}
                  strokeWidth={2.2}
                  style={{ transition: 'stroke 200ms ease' }}
                />
              )}

              <circle
                r={32}
                fill={ownerFill}
                stroke={ownerRingColor}
                strokeWidth={pt.ownerAfter !== 'neutral' ? 2.8 : 1.6}
                style={{
                  transition:
                    'fill 220ms ease, stroke 220ms ease, stroke-width 220ms ease',
                }}
              />

              {/* Element Icon */}
              <foreignObject x={-11} y={-27} width={22} height={20}>
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ color: meta.color }}
                >
                  <ElementIcon element={pt.element} className="w-4 h-4" />
                </div>
              </foreignObject>

              {/* Point Label + Element Name */}
              <text
                y={1}
                textAnchor="middle"
                className="font-display text-[10px] font-bold"
                fill="#f2ead8"
              >
                {INTERIOR_LABELS[pt.id]} ·{' '}
                <tspan fill={meta.color}>{meta.label}</tspan>
              </text>

              {/* Gauge Value + Delta */}
              <text
                y={16}
                textAnchor="middle"
                className="font-mono text-[11px] font-bold"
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

              {/* Segmented gauge bar (-3..+3) with conquest zones (±2, ±3) highlighted */}
              <g transform="translate(-27, 34)">
                {[-3, -2, -1, 0, 1, 2, 3].map((step, idx) => {
                  const active =
                    step === 0
                      ? true
                      : step > 0
                        ? pt.gaugeAfter >= step
                        : pt.gaugeAfter <= step;
                  const isConquestZone = Math.abs(step) >= 2;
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
                      y={isConquestZone ? -0.5 : 0.5}
                      width={7}
                      height={isConquestZone ? 6 : 4}
                      rx={1}
                      fill={segColor}
                      stroke={
                        isConquestZone && !active
                          ? step > 0
                            ? 'rgba(223, 177, 63, 0.38)'
                            : 'rgba(224, 79, 95, 0.38)'
                          : undefined
                      }
                      strokeWidth={0.7}
                      style={{ transition: 'fill 220ms ease, stroke 220ms ease' }}
                    />
                  );
                })}
              </g>

              {/* Ownership Damage Pill OR Candidate Affinity Pill below gauge */}
              {candidateAffinity ? (
                <g transform="translate(0, 49)">
                  <rect
                    x={-55}
                    y={-7.5}
                    width={110}
                    height={15}
                    rx={5}
                    fill={candidateAffinity.bg}
                    stroke={candidateAffinity.stroke}
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[8px] font-bold"
                    fill={candidateAffinity.text}
                  >
                    {candidateAffinity.tag}
                  </text>
                </g>
              ) : pt.ownerAfter !== 'neutral' ? (
                <g transform="translate(0, 49)">
                  <rect
                    x={-37}
                    y={-7}
                    width={74}
                    height={14}
                    rx={5}
                    fill={pt.ownerAfter === 'player' ? '#1f1908' : '#320a10'}
                    stroke={pt.ownerAfter === 'player' ? '#dfb13f' : '#e04f5f'}
                    strokeWidth={0.9}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[7.8px] font-bold"
                    fill={pt.ownerAfter === 'player' ? '#fae6a8' : '#fecdd3'}
                  >
                    {pt.ownerAfter === 'player'
                      ? '★ -1 VIE DÉMON'
                      : '☠ -1 VOTRE VIE'}
                  </text>
                </g>
              ) : null}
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

          // Check if direct Siphon triggers on this vertex
          const playerSiphonHere = preview.triggeredAbilities.some(
            (t) =>
              t.vertexId === slot.vertexId &&
              t.side === 'player' &&
              t.keyword === 'siphon'
          );
          const enemySiphonHere = preview.triggeredAbilities.some(
            (t) =>
              t.vertexId === slot.vertexId &&
              t.side === 'enemy' &&
              t.keyword === 'siphon'
          );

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
              {/* Clash / Friction Connector Line between Player Vertex and Enemy Satellite */}
              {slot.enemyRelic && (
                <line
                  x1={0}
                  y1={0}
                  x2={enemyOffsetX}
                  y2={enemyOffsetY}
                  stroke={hasFriction ? '#fb7185' : 'rgba(224, 79, 95, 0.32)'}
                  strokeWidth={hasFriction ? 2.2 : 1.2}
                  strokeDasharray={hasFriction ? '4 3' : '2 4'}
                />
              )}

              {/* Enemy Relic Outer Satellite */}
              {slot.enemyRelic && (
                <g transform={`translate(${enemyOffsetX}, ${enemyOffsetY})`}>
                  <title>
                    {`${slot.enemyRelic.name} (${ELEMENTS[slot.enemyRelic.element].label}) — Flux ◄${slot.enemyRelic.flowCCW} / ${slot.enemyRelic.flowCW}►${
                      slot.enemyRelic.ability
                        ? ` · ${formatAbilityLabel(slot.enemyRelic.ability)} : ${formatAbilityDescription(slot.enemyRelic.ability, 'enemy')}`
                        : ''
                    }`}
                  </title>
                  <rect
                    x={-75}
                    y={slot.enemyRelic.ability ? -29 : -22}
                    width={150}
                    height={slot.enemyRelic.ability ? 58 : 44}
                    rx={9}
                    fill="#260c11"
                    stroke="#e04f5f"
                    strokeWidth={1.6}
                  />
                  <text
                    y={slot.enemyRelic.ability ? -12 : -5}
                    textAnchor="middle"
                    className="font-display text-[11px] font-bold"
                    fill="#fda4af"
                  >
                    {slot.enemyRelic.name}
                  </text>
                  <text
                    y={slot.enemyRelic.ability ? 3 : 10}
                    textAnchor="middle"
                    className="font-mono text-[10px]"
                    fill="#fecdd3"
                  >
                    ◄{slot.enemyRelic.flowCCW} ·{' '}
                    <tspan fill={ELEMENTS[slot.enemyRelic.element].color}>
                      {ELEMENTS[slot.enemyRelic.element].label}
                    </tspan>{' '}
                    · {slot.enemyRelic.flowCW}►
                  </text>
                  {slot.enemyRelic.ability && (
                    <text
                      y={19}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-bold"
                      fill="#fde047"
                    >
                      ✦ {formatAbilityLabel(slot.enemyRelic.ability)}
                    </text>
                  )}
                </g>
              )}

              {/* Friction Clash Badge */}
              {hasFriction && (
                <g
                  transform={`translate(${
                    slot.vertexId === 0
                      ? 0
                      : slot.vertexId === 1 || slot.vertexId === 4
                        ? enemyOffsetX * 0.47
                        : enemyOffsetX * 0.48
                  }, ${
                    slot.vertexId === 0
                      ? -49
                      : slot.vertexId === 1 || slot.vertexId === 4
                        ? -28
                        : -10
                  })`}
                >
                  <title>
                    Friction (Choc face-à-face) : +10 Usure de combat et activation des capacités de choc (Miroir, Siphon, Fiel)
                  </title>
                  <g className="animate-friction-ember">
                    <rect
                      x={-24}
                      y={-9}
                      width={48}
                      height={18}
                      rx={9}
                      fill="#380b11"
                      stroke="#fb7185"
                      strokeWidth={1.3}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8.5px] font-extrabold"
                      fill="#fde68a"
                    >
                      ⚔ CHOC
                    </text>
                  </g>
                </g>
              )}

              {/* Direct Siphon Attack Callout on Vertex */}
              {(playerSiphonHere || enemySiphonHere) && (
                <g transform="translate(0, -45)">
                  <rect
                    x={-34}
                    y={-8}
                    width={68}
                    height={16}
                    rx={6}
                    fill={playerSiphonHere ? '#062c21' : '#380b11'}
                    stroke={playerSiphonHere ? '#34d399' : '#fb7185'}
                    strokeWidth={1.1}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[8px] font-bold"
                    fill={playerSiphonHere ? '#a7f3d0' : '#fecdd3'}
                  >
                    {playerSiphonHere ? '⚔ SIPHON !' : '☠ SIPHON !'}
                  </text>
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
                  <g transform="translate(0, 46)">
                    <rect
                      x={-34}
                      y={-8}
                      width={68}
                      height={16}
                      rx={5}
                      fill="#1d1035"
                      stroke="#a374ff"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8px] font-bold"
                      fill="#e9d5ff"
                    >
                      OUBLI -1/+4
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
                  <g transform="translate(0, 46)">
                    <rect
                      x={-36}
                      y={-8}
                      width={72}
                      height={16}
                      rx={5}
                      fill="#082438"
                      stroke="#38bdf8"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[8px] font-bold"
                      fill="#bae6fd"
                    >
                      CRISTAL ⚡Éveil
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
                  <g transform="translate(0, 46)">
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
                  strokeWidth={1.8}
                  strokeDasharray="3 3"
                />
              )}

              {/* Targetable Pulse Ring */}
              {isValidTarget && (
                <circle
                  r={42}
                  fill="none"
                  stroke={isHovered ? '#fae6a8' : '#10b981'}
                  strokeWidth={isHovered ? 2.8 : 1.8}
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
                r={36}
                fill={
                  playerRelic
                    ? playerRelic.gilded
                      ? '#251e10'
                      : playerAwakened
                        ? '#28150d'
                        : '#19161d'
                    : isHovered && isValidTarget
                      ? 'rgba(16, 185, 129, 0.24)'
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
                style={{
                  transition:
                    'fill 220ms ease, stroke 220ms ease, stroke-width 220ms ease',
                }}
              />

              {playerRelic ? (
                <>
                  <foreignObject x={-11} y={-28} width={22} height={20}>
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
                    x={-51}
                    y={-6}
                    width={102}
                    height={16}
                    rx={5}
                    fill="#0a090b"
                    fillOpacity={0.92}
                    stroke={
                      playerDoubleState
                        ? 'rgba(242, 207, 108, 0.6)'
                        : playerAwakened
                          ? 'rgba(251, 146, 60, 0.55)'
                          : 'rgba(242, 207, 108, 0.28)'
                    }
                    strokeWidth={0.9}
                  />
                  <text
                    y={2.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-display text-[10px] font-bold"
                    fill="#faf6eb"
                  >
                    {playerRelic.name}
                  </text>

                  {/* Qualitative Mini-Gauge with Awakening Notch & Projected Erosion */}
                  {(() => {
                    const safeMax = Math.max(1, playerRelic.maxIntegrity);
                    const curVal = playerRelic.integrity;
                    const afterVal = wear ? wear.integrityAfter : curVal;
                    const barW = 48;
                    const curW = Math.max(0, Math.min(barW, (curVal / safeMax) * barW));
                    const afterW = Math.max(0, Math.min(barW, (afterVal / safeMax) * barW));
                    const baseW = Math.min(curW, afterW);
                    const deltaW = Math.abs(curW - afterW);
                    const notchX = -24 + Math.max(2, Math.min(barW - 2, (50 / safeMax) * barW));
                    const afterState = wear?.willBreak
                      ? 'rupture'
                      : getIntegrityState(afterVal);
                    const fillColor =
                      afterState === 'rupture'
                        ? '#52525b'
                        : afterState === 'critique'
                          ? '#fb7185'
                          : afterState === 'fissure'
                            ? '#f97316'
                            : afterState === 'fragilise'
                              ? '#fbbf24'
                              : '#10b981';

                    return (
                      <g>
                        <title>{`État : ${formatIntegrityState(curVal, playerRelic.broken)}${
                          wear && formatIntegrityState(afterVal, wear.willBreak) !== formatIntegrityState(curVal, playerRelic.broken)
                            ? ` → ${formatIntegrityState(afterVal, wear.willBreak)}`
                            : wear && afterVal < curVal
                              ? ' (s’use ce tour)'
                              : wear && afterVal > curVal
                                ? ' (fissures apaisées)'
                                : ''
                        }`}</title>
                        <rect
                          x={-24}
                          y={17}
                          width={barW}
                          height={6}
                          rx={3}
                          fill="#0a090b"
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth={0.7}
                        />
                        {baseW > 0 && (
                          <rect
                            x={-24}
                            y={17}
                            width={baseW}
                            height={6}
                            rx={3}
                            fill={fillColor}
                          />
                        )}
                        {deltaW > 0 && (
                          <rect
                            x={-24 + baseW}
                            y={17}
                            width={deltaW}
                            height={6}
                            rx={1.5}
                            fill={afterVal < curVal ? '#fb7185' : '#34d399'}
                            opacity={0.85}
                          />
                        )}
                        <line
                          x1={notchX}
                          y1={16}
                          x2={notchX}
                          y2={24}
                          stroke="#fdba74"
                          strokeWidth={1.2}
                        />
                      </g>
                    );
                  })()}

                  {/* Gaine Shield Pill on deployed node */}
                  {playerRelic.sleeved && playerRelic.sleeveShield > 0 && (
                    <g transform="translate(-31, 23)">
                      <title>Gaine protectrice active : absorbe la prochaine usure</title>
                      <rect
                        x={-10}
                        y={-7.5}
                        width={20}
                        height={15}
                        rx={5}
                        fill="#082f49"
                        stroke="#38bdf8"
                        strokeWidth={0.9}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="font-mono text-[8.5px] font-bold"
                        fill="#bae6fd"
                      >
                        🛡
                      </text>
                    </g>
                  )}

                  {/* Souillure Taint Pill on deployed node */}
                  {(playerRelic.taint > 0 || (wear && wear.taintAdded - wear.taintRemoved > 0)) && (
                    <g transform="translate(31, 23)">
                      <title>Souillure : ronge la relique à chaque tour actif</title>
                      <rect
                        x={-13}
                        y={-7.5}
                        width={26}
                        height={15}
                        rx={5}
                        fill="#3b0764"
                        stroke="#c084fc"
                        strokeWidth={0.9}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="font-mono text-[8.5px] font-bold"
                        fill="#e9d5ff"
                      >
                        ☠
                        {Math.max(
                          0,
                          playerRelic.taint +
                            (wear ? wear.taintAdded - wear.taintRemoved : 0)
                        )}
                      </text>
                    </g>
                  )}

                  {/* Will Awaken / Will Break corner alert */}
                  {wear?.willBreak ? (
                    <g transform="translate(27, -27)">
                      <title>Rupture prévue en fin de tour !</title>
                      <circle r={10} fill="#871c29" stroke="#fda4af" strokeWidth={1.1} />
                      <foreignObject x={-6} y={-6} width={12} height={12}>
                        <div className="flex h-full w-full items-center justify-center text-white">
                          <AlertTriangle className="w-3 h-3" />
                        </div>
                      </foreignObject>
                    </g>
                  ) : wear?.willAwaken ? (
                    <g transform="translate(27, -27)">
                      <title>S’Éveillera en fin de tour !</title>
                      <circle r={10} fill="#7c2d12" stroke="#fdba74" strokeWidth={1.1} />
                      <foreignObject x={-6} y={-6} width={12} height={12}>
                        <div className="flex h-full w-full items-center justify-center text-orange-200">
                          <Flame className="w-3 h-3" />
                        </div>
                      </foreignObject>
                    </g>
                  ) : null}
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
                    {isValidTarget ? 'POSER ICI' : 'Libre'}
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

        {/* Center Pentacle Emblem — Shows Turn + Active Pentacle Bonus when >=3 territories! */}
        <g transform={`translate(${WHEEL_CENTER.x}, ${WHEEL_CENTER.y})`}>
          <title>
            {preview.playerPentacleResonance
              ? `Résonance du Pentacle active (${preview.playerControlledAfter}/5 territoires conquis) : +${preview.playerPentacleBonusDamage} dégât(s) bonus au Démon !`
              : 'Conquérez au moins 3 territoires (jauge ≥ +2) pour déclencher la Résonance du Pentacle (+1 ou +2 dégâts bonus)'}
          </title>
          <circle
            r={30}
            fill={preview.playerPentacleResonance ? '#251c08' : '#0a090b'}
            stroke={
              preview.playerPentacleResonance
                ? '#f2cf6c'
                : preview.enemyPentacleResonance
                  ? '#e04f5f'
                  : 'rgba(197, 145, 36, 0.4)'
            }
            strokeWidth={preview.playerPentacleResonance ? 2.2 : 1.4}
            style={{
              transition:
                'fill 260ms ease, stroke 260ms ease, stroke-width 260ms ease',
            }}
          />
          <text
            y={preview.playerPentacleResonance ? -9 : -4}
            textAnchor="middle"
            className="font-mono text-[9px] uppercase tracking-widest"
            fill={preview.playerPentacleResonance ? '#fae6a8' : '#a6906a'}
          >
            Tour {duel.turn}
          </text>
          {preview.playerPentacleResonance ? (
            <text
              y={8}
              textAnchor="middle"
              className="font-mono text-[9.5px] font-extrabold"
              fill="#f2cf6c"
            >
              ★ +{preview.playerPentacleBonusDamage} DÉGÂT
            </text>
          ) : (
            <text
              y={11}
              textAnchor="middle"
              className="font-mono text-[10px] font-bold"
              fill="#cbb790"
            >
              {preview.playerControlledAfter}/3 ★
            </text>
          )}
        </g>

        {/* Spatial Combat & Ritual FX Layer */}
        {boardFx.length > 0 && (
          <g className="pointer-events-none">
            {boardFx.map((fx) => {
              if (fx.kind === 'pentacle-nova') {
                const c = fx.color ?? '#f2cf6c';
                return (
                  <g
                    key={fx.id}
                    transform={`translate(${WHEEL_CENTER.x}, ${WHEEL_CENTER.y})`}
                  >
                    <circle
                      r={92}
                      fill="none"
                      stroke={c}
                      strokeWidth={4}
                      className="animate-sigil-shockwave"
                    />
                    <circle
                      r={60}
                      fill={c}
                      fillOpacity={0.22}
                      className="animate-sigil-shockwave"
                      style={{ animationDelay: '90ms' }}
                    />
                    {fx.label && (
                      <text
                        y={-18}
                        textAnchor="middle"
                        className="font-display text-[14px] font-extrabold animate-svg-fx-label"
                        fill="#fae6a8"
                        stroke="#0a090b"
                        strokeWidth={3}
                        paintOrder="stroke"
                      >
                        {fx.label}
                      </text>
                    )}
                  </g>
                );
              }

              if (
                (fx.kind === 'bolt-enemy' || fx.kind === 'bolt-player') &&
                (fx.interiorId !== undefined || fx.vertexId !== undefined)
              ) {
                const origin =
                  fx.interiorId !== undefined
                    ? getInteriorCoord(fx.interiorId)
                    : getExteriorCoord(fx.vertexId ?? 0);
                const target =
                  fx.kind === 'bolt-enemy'
                    ? { x: 590, y: -32 }
                    : { x: 10, y: -32 };
                const ctrlX = (origin.x + target.x) / 2;
                const ctrlY = Math.min(origin.y, target.y) - 65;
                const d = `M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${target.x} ${target.y}`;
                const strokeCol =
                  fx.color ?? (fx.kind === 'bolt-enemy' ? '#fae6a8' : '#fb7185');
                return (
                  <g key={fx.id}>
                    <path
                      d={d}
                      pathLength={100}
                      fill="none"
                      stroke={strokeCol}
                      strokeWidth={3.6}
                      strokeLinecap="round"
                      className="animate-arc-draw-fade"
                    />
                    <circle r={4.5} fill={strokeCol}>
                      <animateMotion
                        dur="0.52s"
                        repeatCount="1"
                        fill="freeze"
                        path={d}
                      />
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        keyTimes="0;0.15;0.82;1"
                        dur="0.52s"
                        fill="freeze"
                      />
                    </circle>
                  </g>
                );
              }

              if (
                fx.kind === 'move' &&
                fx.vertexId !== undefined &&
                fx.toVertexId !== undefined
              ) {
                const from = getExteriorCoord(fx.vertexId);
                const to = getExteriorCoord(fx.toVertexId);
                const ctrlX = (from.x + to.x + WHEEL_CENTER.x) / 3;
                const ctrlY = (from.y + to.y + WHEEL_CENTER.y) / 3;
                const d = `M ${from.x} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x} ${to.y}`;
                return (
                  <g key={fx.id}>
                    <path
                      d={d}
                      pathLength={100}
                      fill="none"
                      stroke={fx.color ?? '#f2cf6c'}
                      strokeWidth={3}
                      strokeLinecap="round"
                      className="animate-arc-draw-fade"
                    />
                    <g transform={`translate(${to.x}, ${to.y})`}>
                      <circle
                        r={38}
                        fill="none"
                        stroke={fx.color ?? '#f2cf6c'}
                        strokeWidth={2.5}
                        className="animate-sigil-shockwave"
                      />
                    </g>
                  </g>
                );
              }

              if (fx.vertexId === undefined) return null;
              const pos = getExteriorCoord(fx.vertexId);
              const c = fx.color ?? '#f2cf6c';

              if (fx.kind === 'deploy') {
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={40}
                      fill="none"
                      stroke={c}
                      strokeWidth={2.8}
                      className="animate-sigil-shockwave"
                    />
                    <circle
                      r={32}
                      fill="none"
                      stroke="#fae6a8"
                      strokeWidth={1.6}
                      className="animate-sigil-shockwave"
                      style={{ animationDelay: '90ms' }}
                    />
                  </g>
                );
              }

              if (fx.kind === 'sleep') {
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={38}
                      fill="rgba(56, 189, 248, 0.14)"
                      stroke="#7dd3fc"
                      strokeWidth={2.2}
                      className="animate-sigil-converge"
                    />
                    {fx.label && (
                      <text
                        y={-40}
                        textAnchor="middle"
                        className="font-mono text-[10px] font-bold animate-svg-fx-label"
                        fill="#bae6fd"
                        stroke="#0a090b"
                        strokeWidth={2.5}
                        paintOrder="stroke"
                      >
                        {fx.label}
                      </text>
                    )}
                  </g>
                );
              }

              if (fx.kind === 'recall') {
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={40}
                      fill="none"
                      stroke="#f2cf6c"
                      strokeWidth={2.4}
                      className="animate-sigil-converge"
                    />
                  </g>
                );
              }

              if (fx.kind === 'scarify') {
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <line
                      x1={-32}
                      y1={-32}
                      x2={32}
                      y2={32}
                      pathLength={100}
                      stroke="#fecdd3"
                      strokeWidth={4}
                      strokeLinecap="round"
                      className="animate-slash-cut"
                    />
                    <line
                      x1={-28}
                      y1={-28}
                      x2={28}
                      y2={28}
                      pathLength={100}
                      stroke="#fb7185"
                      strokeWidth={7}
                      strokeOpacity={0.45}
                      strokeLinecap="round"
                      className="animate-slash-cut"
                    />
                    <circle
                      r={36}
                      fill="none"
                      stroke="#fb7185"
                      strokeWidth={2}
                      className="animate-sigil-shockwave"
                    />
                  </g>
                );
              }

              if (fx.kind === 'awaken' || fx.kind === 'ultime') {
                const isUltime = fx.kind === 'ultime';
                const ringCol = isUltime ? '#fb7185' : '#fb923c';
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={isUltime ? 48 : 42}
                      fill="none"
                      stroke={ringCol}
                      strokeWidth={isUltime ? 3.8 : 3}
                      className="animate-sigil-shockwave"
                    />
                    <circle
                      r={30}
                      fill={isUltime ? 'rgba(251, 113, 133, 0.25)' : 'rgba(251, 146, 60, 0.22)'}
                      className="animate-sigil-shockwave"
                      style={{ animationDelay: '70ms' }}
                    />
                    <text
                      y={-42}
                      textAnchor="middle"
                      className="font-mono text-[11px] font-extrabold animate-svg-fx-label"
                      fill={isUltime ? '#fecdd3' : '#fed7aa'}
                      stroke="#0a090b"
                      strokeWidth={3}
                      paintOrder="stroke"
                    >
                      {fx.label ?? (isUltime ? 'ULTIME !' : 'ÉVEIL !')}
                    </text>
                  </g>
                );
              }

              if (fx.kind === 'rupture') {
                const shards = Array.from({ length: 8 }).map((_, i) => {
                  const angle = (i * Math.PI * 2) / 8 + 0.25;
                  const dist = i % 2 === 0 ? 48 : 34;
                  return {
                    tx: Math.cos(angle) * dist,
                    ty: Math.sin(angle) * dist,
                    rot: (i % 2 === 0 ? 1 : -1) * (110 + i * 22),
                  };
                });
                return (
                  <g key={fx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={44}
                      fill="rgba(224, 79, 95, 0.22)"
                      stroke="#fb7185"
                      strokeWidth={3.2}
                      className="animate-sigil-shockwave"
                    />
                    {shards.map((s, idx) => (
                      <polygon
                        key={idx}
                        points="-5,-3 4,-5 6,4 -3,6"
                        fill={idx % 2 === 0 ? '#fda4af' : '#f2cf6c'}
                        className="animate-shard-burst"
                        style={
                          {
                            '--tx': `${s.tx.toFixed(1)}px`,
                            '--ty': `${s.ty.toFixed(1)}px`,
                            '--rot': `${s.rot}deg`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                    <text
                      y={-42}
                      textAnchor="middle"
                      className="font-mono text-[11px] font-extrabold animate-svg-fx-label"
                      fill="#fda4af"
                      stroke="#0a090b"
                      strokeWidth={3}
                      paintOrder="stroke"
                    >
                      {fx.label ?? 'RUPTURE !'}
                    </text>
                  </g>
                );
              }

              return null;
            })}
          </g>
        )}
      </svg>

      {/* Bottom Compact Visual Legend & Live Node Inspector */}
      <div className="mt-1 w-full px-1">
        {inspectBanner ? (
          <div className="flex items-center gap-2 rounded-lg border border-gold-500/35 bg-obsidian-950/90 px-3 py-1.5 text-[11px] text-parchment-100 shadow backdrop-blur-xs">
            <span
              className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-obsidian-950"
              style={{ backgroundColor: inspectBanner.accent }}
            >
              {inspectBanner.badge}
            </span>
            <span className="truncate leading-snug">{inspectBanner.text}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg border border-white/[0.06] bg-obsidian-950/75 px-2.5 py-1 font-mono text-[9.5px] text-parchment-300 backdrop-blur-xs">
            <span className="inline-flex items-center gap-1" title="Jauge ≥ +2 : territoire conquis (-1 Vie Démon/tour)">
              <Sparkles className="w-2.5 h-2.5 text-gold-300" />
              <span>Jauge ≥+2 = Conquis (-1 Vie Démon)</span>
            </span>
            <span className="text-white/20">·</span>
            <span className="inline-flex items-center gap-1" title="3 territoires conquis ou plus activent le Pentacle">
              <Heart className="w-2.5 h-2.5 text-emerald-300" />
              <span>3★ = Pentacle (+{duel.activeSealId === 'sceau-pentacle' ? 2 : 1} dégât)</span>
            </span>
            <span className="text-white/20">·</span>
            <span className="inline-flex items-center gap-1" title="Arcs lumineux entre deux reliques adjacentes">
              <Link2 className="w-2.5 h-2.5 text-sky-300" />
              <span>Arcs = Synergies voisines</span>
            </span>
            <span className="text-white/20">·</span>
            <span className="inline-flex items-center gap-1" title="Même emplacement qu’un ennemi : lourde usure et effets de Choc">
              <Swords className="w-2.5 h-2.5 text-blood-400" />
              <span>Choc = Friction (lourde usure)</span>
            </span>
            <span className="text-white/20 hidden xl:inline">·</span>
            <span className="hidden xl:inline-flex items-center gap-1.5">
              <span className="inline-flex items-center gap-0.5 text-sky-300">
                <Shield className="w-2.5 h-2.5" /> Gaine=Bouclier
              </span>
              <span className="inline-flex items-center gap-0.5 text-purple-300">
                <Skull className="w-2.5 h-2.5" /> Souillure=Poison
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
