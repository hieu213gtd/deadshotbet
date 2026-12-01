import { memo } from 'react';
import { RANK_TIERS, RankTierId } from '../data/gameConfig';

interface RankBadgeProps {
  tierId: RankTierId | 'mystery';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const RankBadge = memo(function RankBadge({ tierId, size = 'md' }: RankBadgeProps) {
  const sizeClass =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
      ? 'w-14 h-14'
      : 'w-10 h-10';

  if (tierId === 'mystery') {
    return (
      <div className={`${sizeClass} shrink-0 flex items-center justify-center`}>
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <polygon
            points="32,4 56,16 52,46 32,60 12,46 8,16"
            fill="#141824"
            stroke="#F59E0B"
            strokeOpacity="0.65"
            strokeWidth="2.5"
          />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fontSize="26"
            fontWeight="bold"
            fill="#FBBF24"
          >
            ?
          </text>
        </svg>
      </div>
    );
  }

  const tier = RANK_TIERS.find((t) => t.id === tierId) ?? RANK_TIERS[1];

  return (
    <div className={`${sizeClass} shrink-0 flex items-center justify-center`}>
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]" aria-hidden="true">
        <defs>
          <linearGradient id={`rank-grad-${tier.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier.primaryHex} />
            <stop offset="100%" stopColor={tier.secondaryHex} />
          </linearGradient>
        </defs>

        {/* Outer Crest Wings for Platinum+ */}
        {(tier.id === 'platinum' ||
          tier.id === 'diamond' ||
          tier.id === 'master' ||
          tier.id === 'challenger') && (
          <g opacity="0.88">
            <polygon points="4,22 14,16 14,40 6,34" fill={tier.primaryHex} />
            <polygon points="60,22 50,16 50,40 58,34" fill={tier.primaryHex} />
          </g>
        )}

        {/* Main Shield */}
        <polygon
          points="32,6 52,16 48,44 32,58 16,44 12,16"
          fill="#0E1119"
          stroke={`url(#rank-grad-${tier.id})`}
          strokeWidth="3.2"
        />

        {/* Inner Facet */}
        <polygon
          points="32,12 46,20 43,41 32,51 21,41 18,20"
          fill={`url(#rank-grad-${tier.id})`}
          opacity="0.24"
        />

        {/* Center Emblem */}
        {tier.id === 'challenger' || tier.id === 'master' ? (
          <polygon
            points="32,16 37,27 48,29 40,37 42,48 32,42 22,48 24,37 16,29 27,27"
            fill={tier.primaryHex}
          />
        ) : tier.id === 'diamond' ? (
          <polygon points="32,16 44,32 32,48 20,32" fill={tier.primaryHex} />
        ) : (
          <polygon points="32,18 42,32 32,45 22,32" fill={tier.primaryHex} opacity="0.92" />
        )}
      </svg>
    </div>
  );
});
