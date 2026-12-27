import React from 'react';
import { RELIC_ART } from '../assets/artwork';
import { ELEMENTS } from '../engine/elements';
import type { Element } from '../engine/types';

interface RelicArtworkProps {
  templateId: string;
  element: Element;
  name: string;
  className?: string;
}

const OccultFallbackSvg: React.FC<{ templateId: string; element: Element }> = ({
  templateId,
  element,
}) => {
  const color = ELEMENTS[element].color;
  const uid = `emblem-${templateId}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="65%" stopColor="#19161d" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0a090b" stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fae6a8" />
          <stop offset="50%" stopColor="#c59124" />
          <stop offset="100%" stopColor="#7b5612" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" fill={`url(#${uid}-bg)`} />
      <circle
        cx="60"
        cy="60"
        r="48"
        fill="none"
        stroke={`url(#${uid}-gold)`}
        strokeWidth="1"
        strokeDasharray="3 4"
        opacity="0.45"
      />
      <circle
        cx="60"
        cy="60"
        r="39"
        fill="none"
        stroke={color}
        strokeWidth="0.9"
        opacity="0.35"
      />

      {templateId === 'miroir-mercure' && (
        <g>
          <ellipse
            cx="60"
            cy="48"
            rx="22"
            ry="28"
            fill="#0d1829"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="3.5"
          />
          <ellipse
            cx="60"
            cy="48"
            rx="16"
            ry="22"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="1.2"
            opacity="0.7"
          />
          <path
            d="M 48 44 Q 56 38 66 45 T 73 53"
            fill="none"
            stroke="#93c5fd"
            strokeWidth="1.5"
          />
          <path
            d="M 55 76 L 60 102 L 65 76 Z"
            fill={`url(#${uid}-gold)`}
          />
        </g>
      )}

      {templateId === 'girouette-os' && (
        <g>
          <line
            x1="60"
            y1="20"
            x2="60"
            y2="98"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="3"
          />
          <path
            d="M 22 48 L 62 42 L 96 48 L 62 54 Z"
            fill="#e3d5b8"
            stroke="#c59124"
            strokeWidth="1.5"
          />
          <path
            d="M 25 32 Q 55 24 88 30 M 28 70 Q 62 78 94 64"
            fill="none"
            stroke="#6ec8e8"
            strokeWidth="1.5"
            opacity="0.75"
          />
        </g>
      )}

      {templateId === 'racine-fer' && (
        <g>
          <path
            d="M 60 22 C 56 42, 46 54, 34 86 M 60 22 C 65 44, 76 56, 88 86 M 60 40 C 58 62, 52 78, 56 96 M 60 42 C 66 62, 70 76, 67 96"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="52"
            r="9"
            fill="#1f2e18"
            stroke="#8ab85c"
            strokeWidth="2"
          />
        </g>
      )}

      {templateId === 'calice-eclipse' && (
        <g>
          <defs>
            <radialGradient id={`${uid}-corona`} cx="50%" cy="50%" r="50%">
              <stop offset="52%" stopColor="#0a090b" stopOpacity="1" />
              <stop offset="68%" stopColor="#c7a6ff" stopOpacity="0.95" />
              <stop offset="84%" stopColor="#7c4dff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#221445" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="31" r="24" fill={`url(#${uid}-corona)`} />
          <circle
            cx="60"
            cy="31"
            r="12.5"
            fill="#070609"
            stroke="#e9d5ff"
            strokeWidth="1.4"
          />
          <path
            d="M 36 44 L 84 44 C 81 66, 69 73, 60 76 C 51 73, 39 66, 36 44 Z"
            fill="#191326"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.8"
          />
          <path
            d="M 42 51 Q 60 58 78 51"
            fill="none"
            stroke="#c7a6ff"
            strokeWidth="1.2"
            opacity="0.7"
          />
          <path
            d="M 56 76 L 64 76 L 66 94 L 76 101 L 44 101 L 54 94 Z"
            fill={`url(#${uid}-gold)`}
          />
          <circle cx="60" cy="84" r="3.2" fill="#a374ff" />
        </g>
      )}

      {templateId === 'creuset-avarice' && (
        <g>
          <path
            d="M 35 46 L 85 46 C 84 78, 74 92, 60 92 C 46 92, 36 78, 35 46 Z"
            fill="#241510"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.8"
          />
          <ellipse
            cx="60"
            cy="46"
            rx="25"
            ry="7"
            fill="#f2cf6c"
            stroke="#ef5b43"
            strokeWidth="1.5"
          />
          <circle cx="52" cy="30" r="3" fill="#ef5b43" />
          <circle cx="66" cy="25" r="2.2" fill="#f2cf6c" />
          <circle cx="60" cy="36" r="2.5" fill="#fae6a8" />
        </g>
      )}

      {templateId === 'ostensoir-peste' && (
        <g>
          <polygon
            points="60,18 67,38 88,36 72,50 86,68 65,64 60,84 55,64 34,68 48,50 32,36 53,38"
            fill="#11242b"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2"
          />
          <circle
            cx="60"
            cy="51"
            r="11"
            fill="#0d2b36"
            stroke="#4c8df6"
            strokeWidth="2"
          />
          <path d="M 55 82 L 65 82 L 72 98 L 48 98 Z" fill={`url(#${uid}-gold)`} />
        </g>
      )}

      {templateId === 'cloche-seraphin' && (
        <g>
          <path
            d="M 60 24 C 46 24, 42 42, 36 72 L 84 72 C 78 42, 74 24, 60 24 Z"
            fill="#2b2112"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.8"
          />
          <path
            d="M 55 34 L 62 48 L 57 62"
            fill="none"
            stroke="#6ec8e8"
            strokeWidth="2"
          />
          <circle cx="60" cy="77" r="4.5" fill="#fae6a8" />
          <path
            d="M 26 52 Q 20 62 26 72 M 94 52 Q 100 62 94 72"
            fill="none"
            stroke="#6ec8e8"
            strokeWidth="1.6"
            opacity="0.75"
          />
        </g>
      )}
    </svg>
  );
};

export const RelicArtwork: React.FC<RelicArtworkProps> = ({
  templateId,
  element,
  name,
  className = 'h-full w-full object-cover',
}) => {
  const src = RELIC_ART[templateId];
  if (src) {
    return <img src={src} alt={name} className={className} />;
  }
  return <OccultFallbackSvg templateId={templateId} element={element} />;
};
