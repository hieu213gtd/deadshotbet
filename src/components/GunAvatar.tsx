import { memo, useId } from 'react';
import { getSkinMeta } from '../data/gameConfig';
import { SkinId } from '../types/game';

interface GunAvatarProps {
  skinId: SkinId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  className?: string;
}

interface GunAvatarPalette {
  bg: string;
  metalLight: string;
  metalDark: string;
  grip: string;
  accent: string;
  glow: string;
}

const AVATAR_PALETTES: Record<SkinId, GunAvatarPalette> = {
  // Shotguns
  default: {
    bg: '#161B26',
    metalLight: '#94A3B8',
    metalDark: '#1E293B',
    grip: '#7C4223',
    accent: '#CBD5E1',
    glow: '#64748B',
  },
  golden_dragon: {
    bg: '#2A1B07',
    metalLight: '#FEF08A',
    metalDark: '#854D0E',
    grip: '#1E2430',
    accent: '#FACC15',
    glow: '#FBBF24',
  },
  tet_firework: {
    bg: '#330A0F',
    metalLight: '#FCA5A5',
    metalDark: '#7F1D1D',
    grip: '#B45309',
    accent: '#FBBF24',
    glow: '#F43F5E',
  },
  emerald_venom: {
    bg: '#06281E',
    metalLight: '#6EE7B7',
    metalDark: '#064E3B',
    grip: '#111827',
    accent: '#34D399',
    glow: '#10B981',
  },
  blood_ruby: {
    bg: '#2C0712',
    metalLight: '#FDA4AF',
    metalDark: '#27272A',
    grip: '#881337',
    accent: '#FB7185',
    glow: '#F43F5E',
  },
  obsidian_skull: {
    bg: '#18110C',
    metalLight: '#FDBA74',
    metalDark: '#0F172A',
    grip: '#431407',
    accent: '#F97316',
    glow: '#EA580C',
  },
  hoa_long_vuong: {
    bg: '#2D0D04',
    metalLight: '#FEF08A',
    metalDark: '#9A3412',
    grip: '#450A0A',
    accent: '#F97316',
    glow: '#FB923C',
  },

  // Revolvers
  colt_classic: {
    bg: '#151B26',
    metalLight: '#F8FAFC',
    metalDark: '#475569',
    grip: '#78350F',
    accent: '#CBD5E1',
    glow: '#94A3B8',
  },
  brass_sheriff: {
    bg: '#261707',
    metalLight: '#FDE68A',
    metalDark: '#92400E',
    grip: '#E7E5E4',
    accent: '#F59E0B',
    glow: '#FBBF24',
  },
  crimson_ace: {
    bg: '#290709',
    metalLight: '#FCA5A5',
    metalDark: '#450A0A',
    grip: '#18181B',
    accent: '#EF4444',
    glow: '#DC2626',
  },
  jade_dragon: {
    bg: '#062624',
    metalLight: '#99F6E4',
    metalDark: '#115E59',
    grip: '#365314',
    accent: '#2DD4BF',
    glow: '#14B8A6',
  },
  shadow_bandit: {
    bg: '#160E2E',
    metalLight: '#C4B5FD',
    metalDark: '#1E1B4B',
    grip: '#09090B',
    accent: '#8B5CF6',
    glow: '#A78BFA',
  },
  royal_gold_revolver: {
    bg: '#261A06',
    metalLight: '#FEF9C3',
    metalDark: '#A16207',
    grip: '#6B21A8',
    accent: '#FACC15',
    glow: '#FDE047',
  },
  inferno_six: {
    bg: '#290906',
    metalLight: '#FED7AA',
    metalDark: '#7C2D12',
    grip: '#1C1917',
    accent: '#F97316',
    glow: '#EF4444',
  },

  // Railguns
  laser_rail: {
    bg: '#072130',
    metalLight: '#BAE6FD',
    metalDark: '#0F172A',
    grip: '#1E293B',
    accent: '#38BDF8',
    glow: '#06B6D4',
  },
  cyber_phantom: {
    bg: '#240B2E',
    metalLight: '#F5D0FE',
    metalDark: '#3B0764',
    grip: '#1E1B4B',
    accent: '#E879F9',
    glow: '#D946EF',
  },
  celestial_platinum: {
    bg: '#111E2E',
    metalLight: '#F8FAFC',
    metalDark: '#64748B',
    grip: '#334155',
    accent: '#7DD3FC',
    glow: '#BAE6FD',
  },
  frost_cryo: {
    bg: '#082032',
    metalLight: '#E0F2FE',
    metalDark: '#0369A1',
    grip: '#0F172A',
    accent: '#38BDF8',
    glow: '#7DD3FC',
  },
  solar_eclipse: {
    bg: '#211406',
    metalLight: '#FDE047',
    metalDark: '#18181B',
    grip: '#27272A',
    accent: '#F59E0B',
    glow: '#FBBF24',
  },
  void_singularity: {
    bg: '#1B0726',
    metalLight: '#E9D5FF',
    metalDark: '#2E1065',
    grip: '#09090B',
    accent: '#C084FC',
    glow: '#F43F5E',
  },
};

const NAME_PREFIXES = [
  'Hắc Ưng',
  'Xạ Thủ',
  'Bóng Đêm',
  'Sói Bạc',
  'Vua Đạn',
  'Lãng Khách',
  'Hỏa Long',
  'Át Chủ Bài',
  'Kẻ Lật Kèo',
  'Thần Bài',
  'Đao Phủ',
  'Bá Chủ',
];

const NAME_SUFFIXES = ['68', '77', '99', 'VIP', 'Pro', '007', '88', 'Đỏ', 'Ngầm', ''];

export function generateRandomPlayerName(): string {
  const prefix = NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
  const suffix = NAME_SUFFIXES[Math.floor(Math.random() * NAME_SUFFIXES.length)];
  return suffix ? `${prefix} ${suffix}` : prefix;
}

export const GunAvatar = memo(function GunAvatar({
  skinId,
  size = 'sm',
  active = false,
  className = '',
}: GunAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const meta = getSkinMeta(skinId);
  const p = AVATAR_PALETTES[skinId] ?? AVATAR_PALETTES.default;

  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg'
      : size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'md'
      ? 'w-11 h-11 rounded-xl'
      : 'w-14 h-14 rounded-2xl';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border bg-[#0A0C12] flex items-center justify-center select-none ${sizeClass} ${
        active
          ? 'border-amber-400 ring-2 ring-amber-400/35 shadow-[0_0_14px_rgba(245,158,11,0.35)]'
          : 'border-white/18'
      } ${className}`}
      title={meta.name}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id={`ga-bg-${uid}`} cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor={p.glow} stopOpacity="0.34" />
            <stop offset="55%" stopColor={p.bg} stopOpacity="0.96" />
            <stop offset="100%" stopColor="#07080D" />
          </radialGradient>
          <linearGradient id={`ga-metal-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.metalLight} />
            <stop offset="100%" stopColor={p.metalDark} />
          </linearGradient>
        </defs>

        <rect width="64" height="64" fill={`url(#ga-bg-${uid})`} />

        {/* Subtle diagonal casino shine */}
        <polygon points="10,0 28,0 54,64 36,64" fill="white" opacity="0.045" />

        {/* Target reticle ring */}
        <circle
          cx="32"
          cy="32"
          r="24"
          fill="none"
          stroke={p.accent}
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeDasharray="4 3"
        />

        {/* Weapon-specific crisp silhouette */}
        {meta.weaponType === 'shotgun' && (
          <g transform="rotate(-18 32 32)">
            {/* Stock */}
            <path d="M8 31 L22 29 L22 36 L9 41 Z" fill={p.grip} stroke={p.metalDark} strokeWidth="1" />
            {/* Receiver */}
            <rect x="21" y="27" width="16" height="8.5" rx="1.5" fill={`url(#ga-metal-${uid})`} stroke={p.accent} strokeWidth="0.8" />
            {/* Barrel */}
            <rect x="36" y="27.5" width="21" height="4" rx="1" fill={`url(#ga-metal-${uid})`} />
            {/* Underbarrel tube + pump */}
            <rect x="37" y="32" width="16" height="3" rx="1" fill={p.metalDark} />
            <rect x="38" y="31.5" width="10" height="4" rx="1" fill={p.grip} stroke={p.accent} strokeOpacity="0.6" strokeWidth="0.6" />
            {/* Front sight */}
            <circle cx="55.5" cy="26.8" r="1.4" fill={p.accent} />
          </g>
        )}

        {meta.weaponType === 'revolver' && (
          <g transform="rotate(-14 32 32)">
            {/* Grip */}
            <path d="M16 34 L24 32 L21 47 C18 48, 13 46, 13 42 Z" fill={p.grip} stroke={p.metalDark} strokeWidth="1" />
            {/* Frame + Barrel */}
            <path d="M21 26 L53 26 L53 31 L36 31 L33 36 L21 36 Z" fill={`url(#ga-metal-${uid})`} stroke={p.accent} strokeWidth="0.7" />
            {/* Cylinder */}
            <rect x="25" y="27" width="9.5" height="8" rx="2" fill={p.accent} fillOpacity="0.88" stroke={p.metalDark} strokeWidth="1" />
            <line x1="25" y1="31" x2="34.5" y2="31" stroke={p.metalDark} strokeWidth="1" />
            {/* Hammer */}
            <path d="M18 26 L21 22 L23 26 Z" fill={p.accent} />
            {/* Sight */}
            <polygon points="50,26 52,23.5 53,26" fill={p.accent} />
          </g>
        )}

        {meta.weaponType === 'railgun' && (
          <g transform="rotate(-16 32 32)">
            {/* Energy Core Stock */}
            <path d="M8 30 L22 27 L22 38 L10 40 Z" fill={p.grip} stroke={p.accent} strokeOpacity="0.5" strokeWidth="0.8" />
            {/* Body */}
            <rect x="20" y="25" width="17" height="12" rx="2" fill={`url(#ga-metal-${uid})`} stroke={p.accent} strokeWidth="0.9" />
            {/* Glowing energy core */}
            <rect x="24" y="28.5" width="9" height="4.5" rx="1.5" fill={p.glow} />
            <rect x="25.5" y="29.8" width="6" height="2" rx="1" fill="#FFFFFF" opacity="0.85" />
            {/* Dual magnetic rails */}
            <rect x="37" y="25.5" width="19" height="3.2" rx="1" fill={`url(#ga-metal-${uid})`} stroke={p.accent} strokeWidth="0.6" />
            <rect x="37" y="33" width="19" height="3.2" rx="1" fill={`url(#ga-metal-${uid})`} stroke={p.accent} strokeWidth="0.6" />
            {/* Plasma beam core between rails */}
            <line x1="37" y1="30.8" x2="55" y2="30.8" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {/* Corner framing ticks */}
        <path d="M4 11 L4 4 L11 4" fill="none" stroke={p.accent} strokeOpacity="0.5" strokeWidth="1.4" />
        <path d="M53 60 L60 60 L60 53" fill="none" stroke={p.accent} strokeOpacity="0.5" strokeWidth="1.4" />
      </svg>
    </div>
  );
});
