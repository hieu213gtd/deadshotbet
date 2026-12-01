import { memo, useEffect, useRef } from 'react';
import { getSkinMeta } from '../data/gameConfig';
import { CannonAim, ShellType, SkinId } from '../types/game';

interface CannonVisualProps {
  skin: SkinId;
  aim: CannonAim;
  overcharged: boolean;
  allInArmed?: boolean;
  rageArmed?: boolean;
  lastShotEffect: { id: number; shell: ShellType; shockwave?: boolean } | null;
  size?: 'sm' | 'md' | 'compact' | 'lg' | 'xl';
  floating?: boolean;
  animated?: boolean;
}

interface SkinPalette {
  steelSpec: string;
  steelLight: string;
  steelMid: string;
  steelDeep: string;
  recvTop: string;
  recvBot: string;
  woodHigh: string;
  woodMid: string;
  woodDark: string;
  bolt: string;
  sight: string;
  trim: string;
  glow: string;
}

const SKIN_PALETTES: Record<SkinId, SkinPalette> = {
  // === SHOTGUN (7) ===
  default: {
    steelSpec: '#94A3B8',
    steelLight: '#4B5563',
    steelMid: '#1F242D',
    steelDeep: '#0B0D12',
    recvTop: '#323946',
    recvBot: '#10131A',
    woodHigh: '#9C5C38',
    woodMid: '#5D3119',
    woodDark: '#261207',
    bolt: '#E2E8F0',
    sight: '#EF4444',
    trim: '#CBD5E1',
    glow: '#94A3B8',
  },
  golden_dragon: {
    steelSpec: '#FEF9C3',
    steelLight: '#FACC15',
    steelMid: '#925B0A',
    steelDeep: '#3D1E05',
    recvTop: '#FDE047',
    recvBot: '#6B3B0D',
    woodHigh: '#2D323E',
    woodMid: '#151820',
    woodDark: '#07080B',
    bolt: '#FFFBEB',
    sight: '#EF4444',
    trim: '#FEF08A',
    glow: '#FBBF24',
  },
  tet_firework: {
    steelSpec: '#FECACA',
    steelLight: '#DC2626',
    steelMid: '#7F1D1D',
    steelDeep: '#300505',
    recvTop: '#EF4444',
    recvBot: '#450A0A',
    woodHigh: '#B45309',
    woodMid: '#6E2B07',
    woodDark: '#2B0F02',
    bolt: '#FEF3C7',
    sight: '#FBBF24',
    trim: '#FCD34D',
    glow: '#F43F5E',
  },
  emerald_venom: {
    steelSpec: '#A7F3D0',
    steelLight: '#059669',
    steelMid: '#064E3B',
    steelDeep: '#022C22',
    recvTop: '#10B981',
    recvBot: '#042F2E',
    woodHigh: '#1F2937',
    woodMid: '#111827',
    woodDark: '#030712',
    bolt: '#D1FAE5',
    sight: '#34D399',
    trim: '#6EE7B7',
    glow: '#10B981',
  },
  blood_ruby: {
    steelSpec: '#FDA4AF',
    steelLight: '#3F3F46',
    steelMid: '#18181B',
    steelDeep: '#09090B',
    recvTop: '#4C1D24',
    recvBot: '#180509',
    woodHigh: '#9F1239',
    woodMid: '#580A20',
    woodDark: '#21030B',
    bolt: '#FFE4E6',
    sight: '#FB7185',
    trim: '#FDA4AF',
    glow: '#F43F5E',
  },
  obsidian_skull: {
    steelSpec: '#FDBA74',
    steelLight: '#334155',
    steelMid: '#0F172A',
    steelDeep: '#020617',
    recvTop: '#292524',
    recvBot: '#09090B',
    woodHigh: '#451A03',
    woodMid: '#1C0A00',
    woodDark: '#090300',
    bolt: '#FED7AA',
    sight: '#F97316',
    trim: '#FB923C',
    glow: '#EA580C',
  },
  hoa_long_vuong: {
    steelSpec: '#FEF08A',
    steelLight: '#EA580C',
    steelMid: '#9A3412',
    steelDeep: '#2A0800',
    recvTop: '#F97316',
    recvBot: '#450A0A',
    woodHigh: '#7C2D12',
    woodMid: '#431407',
    woodDark: '#1A0501',
    bolt: '#FFF7ED',
    sight: '#FACC15',
    trim: '#FDBA74',
    glow: '#F97316',
  },

  // === REVOLVER (7) ===
  colt_classic: {
    steelSpec: '#F1F5F9',
    steelLight: '#94A3B8',
    steelMid: '#475569',
    steelDeep: '#1E293B',
    recvTop: '#CBD5E1',
    recvBot: '#334155',
    woodHigh: '#78350F',
    woodMid: '#451A03',
    woodDark: '#1C0A00',
    bolt: '#FFFFFF',
    sight: '#EF4444',
    trim: '#E2E8F0',
    glow: '#CBD5E1',
  },
  brass_sheriff: {
    steelSpec: '#FEF3C7',
    steelLight: '#D97706',
    steelMid: '#92400E',
    steelDeep: '#451A03',
    recvTop: '#F59E0B',
    recvBot: '#78350F',
    woodHigh: '#F5F5F4',
    woodMid: '#D6D3D1',
    woodDark: '#78716C',
    bolt: '#FFFBEB',
    sight: '#DC2626',
    trim: '#FDE68A',
    glow: '#F59E0B',
  },
  crimson_ace: {
    steelSpec: '#FCA5A5',
    steelLight: '#B91C1C',
    steelMid: '#450A0A',
    steelDeep: '#1A0404',
    recvTop: '#DC2626',
    recvBot: '#2A0505',
    woodHigh: '#27272A',
    woodMid: '#18181B',
    woodDark: '#09090B',
    bolt: '#FDE047',
    sight: '#FBBF24',
    trim: '#FCA5A5',
    glow: '#EF4444',
  },
  jade_dragon: {
    steelSpec: '#99F6E4',
    steelLight: '#0D9488',
    steelMid: '#115E59',
    steelDeep: '#042F2E',
    recvTop: '#14B8A6',
    recvBot: '#0F3D39',
    woodHigh: '#3F6212',
    woodMid: '#1A2E05',
    woodDark: '#0A1402',
    bolt: '#CCFBF1',
    sight: '#2DD4BF',
    trim: '#5EEAD4',
    glow: '#14B8A6',
  },
  shadow_bandit: {
    steelSpec: '#DDD6FE',
    steelLight: '#312E81',
    steelMid: '#1E1B4B',
    steelDeep: '#09071A',
    recvTop: '#4338CA',
    recvBot: '#0F0B2E',
    woodHigh: '#18181B',
    woodMid: '#09090B',
    woodDark: '#020203',
    bolt: '#C4B5FD',
    sight: '#A78BFA',
    trim: '#8B5CF6',
    glow: '#8B5CF6',
  },
  royal_gold_revolver: {
    steelSpec: '#FFFBEB',
    steelLight: '#FACC15',
    steelMid: '#A16207',
    steelDeep: '#422006',
    recvTop: '#FDE047',
    recvBot: '#854D0E',
    woodHigh: '#7E22CE',
    woodMid: '#4C1D95',
    woodDark: '#1E0845',
    bolt: '#FFFFFF',
    sight: '#38BDF8',
    trim: '#FEF08A',
    glow: '#FACC15',
  },
  inferno_six: {
    steelSpec: '#FED7AA',
    steelLight: '#EA580C',
    steelMid: '#7C2D12',
    steelDeep: '#1F0702',
    recvTop: '#DC2626',
    recvBot: '#290704',
    woodHigh: '#292524',
    woodMid: '#1C1917',
    woodDark: '#0C0A09',
    bolt: '#FDE047',
    sight: '#FB923C',
    trim: '#F97316',
    glow: '#EF4444',
  },

  // === RAILGUN (6) ===
  laser_rail: {
    steelSpec: '#BAE6FD',
    steelLight: '#475569',
    steelMid: '#1E293B',
    steelDeep: '#060A14',
    recvTop: '#38465B',
    recvBot: '#09101E',
    woodHigh: '#334155',
    woodMid: '#172030',
    woodDark: '#070B16',
    bolt: '#67E8F9',
    sight: '#22D3EE',
    trim: '#38BDF8',
    glow: '#06B6D4',
  },
  cyber_phantom: {
    steelSpec: '#E9D5FF',
    steelLight: '#6B21A8',
    steelMid: '#2E1065',
    steelDeep: '#0F0524',
    recvTop: '#7E22CE',
    recvBot: '#1E0845',
    woodHigh: '#3B0764',
    woodMid: '#1E1B4B',
    woodDark: '#09071A',
    bolt: '#F5D0FE',
    sight: '#E879F9',
    trim: '#C084FC',
    glow: '#D946EF',
  },
  celestial_platinum: {
    steelSpec: '#FFFFFF',
    steelLight: '#CBD5E1',
    steelMid: '#64748B',
    steelDeep: '#1E293B',
    recvTop: '#F8FAFC',
    recvBot: '#475569',
    woodHigh: '#334155',
    woodMid: '#1E293B',
    woodDark: '#090D16',
    bolt: '#FFFFFF',
    sight: '#60A5FA',
    trim: '#BAE6FD',
    glow: '#7DD3FC',
  },
  frost_cryo: {
    steelSpec: '#F0F9FF',
    steelLight: '#38BDF8',
    steelMid: '#0369A1',
    steelDeep: '#082F49',
    recvTop: '#7DD3FC',
    recvBot: '#0C4A6E',
    woodHigh: '#1E293B',
    woodMid: '#0F172A',
    woodDark: '#020617',
    bolt: '#E0F2FE',
    sight: '#38BDF8',
    trim: '#BAE6FD',
    glow: '#0EA5E9',
  },
  solar_eclipse: {
    steelSpec: '#FEF08A',
    steelLight: '#3F3F46',
    steelMid: '#18181B',
    steelDeep: '#09090B',
    recvTop: '#27272A',
    recvBot: '#09090B',
    woodHigh: '#B45309',
    woodMid: '#78350F',
    woodDark: '#271104',
    bolt: '#FDE047',
    sight: '#F59E0B',
    trim: '#FBBF24',
    glow: '#F59E0B',
  },
  void_singularity: {
    steelSpec: '#F5D0FE',
    steelLight: '#4C1D95',
    steelMid: '#1E1B4B',
    steelDeep: '#05020F',
    recvTop: '#581C87',
    recvBot: '#090418',
    woodHigh: '#18181B',
    woodMid: '#09090B',
    woodDark: '#020204',
    bolt: '#F43F5E',
    sight: '#A855F7',
    trim: '#E879F9',
    glow: '#A855F7',
  },
};

export const CannonVisual = memo(function CannonVisual({
  skin,
  aim,
  overcharged,
  allInArmed = false,
  rageArmed = false,
  lastShotEffect,
  size = 'lg',
  floating = false,
  animated = true,
}: CannonVisualProps) {
  const skinMeta = getSkinMeta(skin);
  const weaponType = skinMeta.weaponType;
  const uid = `${skin}-${size}`;
  const palette = SKIN_PALETTES[skin] ?? SKIN_PALETTES.default;
  const isBlazing = overcharged || allInArmed || rageArmed;

  const dimensions =
    size === 'sm'
      ? 'w-44 h-16'
      : size === 'compact'
      ? 'w-[228px] h-[84px]'
      : size === 'md'
      ? 'w-72 h-24'
      : size === 'lg'
      ? 'w-[324px] h-[124px]'
      : 'w-[540px] h-[196px]';

  const aimPivotRef = useRef<HTMLDivElement>(null);
  const recoilNodeRef = useRef<HTMLDivElement>(null);
  const boltRef = useRef<SVGPathElement>(null);
  const pumpRef = useRef<SVGGElement>(null);

  const stateRef = useRef({
    targetAimDeg: 0,
    floating,
  });
  stateRef.current.targetAimDeg = aim === 'boss' ? -90 : aim === 'player' ? 90 : 0;
  stateRef.current.floating = floating;

  const kinRef = useRef({
    aimDeg: 0,
    aimVel: 0,
    recoilX: 0,
    recoilVx: 0,
    recoilRot: 0,
    recoilVRot: 0,
    boltX: 0,
    pumpX: 0,
    pumpDelay: 0,
    elapsed: 0,
    lastShotId: 0,
  });

  // Apply instantaneous recoil impulse when a shot fires
  useEffect(() => {
    if (!lastShotEffect || lastShotEffect.id === kinRef.current.lastShotId) return;
    kinRef.current.lastShotId = lastShotEffect.id;

    const isLive = lastShotEffect.shell === 'LIVE';
    const isSpecial = lastShotEffect.shell === 'REVERSE' || lastShotEffect.shell === 'HEAL';
    const kickX = isLive ? (lastShotEffect.shockwave ? -34 : -26) : isSpecial ? -18 : -6;
    const kickRot = isLive ? (lastShotEffect.shockwave ? -11 : -8) : isSpecial ? -5 : -1.5;

    kinRef.current.recoilX = kickX;
    kinRef.current.recoilVx = kickX * 2.5;
    kinRef.current.recoilRot = kickRot;
    kinRef.current.recoilVRot = kickRot * 2.2;
    kinRef.current.boltX = isLive || isSpecial ? -16 : -6;
    kinRef.current.pumpX = isLive || isSpecial ? -16 : -5;
    kinRef.current.pumpDelay = 0.08;
  }, [lastShotEffect]);

  // Real-time deltaTime spring kinematics loop with auto-sleep when settled
  useEffect(() => {
    const k = kinRef.current;
    const st = stateRef.current;

    const applyDomTransforms = (floatY: number) => {
      if (aimPivotRef.current) {
        aimPivotRef.current.style.transform = `rotate(${k.aimDeg.toFixed(2)}deg)`;
      }
      if (recoilNodeRef.current) {
        recoilNodeRef.current.style.transform = `translate3d(${k.recoilX.toFixed(2)}px, ${floatY.toFixed(2)}px, 0) rotate(${k.recoilRot.toFixed(2)}deg)`;
      }
      if (boltRef.current) {
        boltRef.current.setAttribute('transform', `translate(${k.boltX.toFixed(2)}, 0)`);
      }
      if (pumpRef.current) {
        pumpRef.current.setAttribute('transform', `translate(${k.pumpX.toFixed(2)}, 0)`);
      }
    };

    if (!animated) {
      k.aimDeg = st.targetAimDeg;
      k.aimVel = 0;
      k.recoilX = 0;
      k.recoilVx = 0;
      k.recoilRot = 0;
      k.recoilVRot = 0;
      k.boltX = 0;
      k.pumpX = 0;
      k.pumpDelay = 0;
      applyDomTransforms(0);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        k.elapsed += dt;

        // Second-order damped spring for Aim Pivot
        const aimForce = (st.targetAimDeg - k.aimDeg) * 210;
        k.aimVel = (k.aimVel + aimForce * dt) * Math.exp(-18 * dt);
        k.aimDeg += k.aimVel * dt;

        // Fast snappy spring for Recoil X & Recoil Kick Angle
        const recXForce = -k.recoilX * 380;
        k.recoilVx = (k.recoilVx + recXForce * dt) * Math.exp(-17 * dt);
        k.recoilX += k.recoilVx * dt;

        const recRotForce = -k.recoilRot * 360;
        k.recoilVRot = (k.recoilVRot + recRotForce * dt) * Math.exp(-17 * dt);
        k.recoilRot += k.recoilVRot * dt;

        // Smooth Showcase Float (when floating=true)
        const floatY = st.floating ? Math.sin(k.elapsed * 1.55) * 4.5 : 0;

        // Exponential bolt & pump return
        k.boltX *= Math.exp(-11 * dt);
        if (k.pumpDelay > 0) {
          k.pumpDelay -= dt;
        } else {
          k.pumpX *= Math.exp(-9 * dt);
        }

        const isSettled =
          !st.floating &&
          Math.abs(st.targetAimDeg - k.aimDeg) < 0.02 &&
          Math.abs(k.aimVel) < 0.05 &&
          Math.abs(k.recoilX) < 0.02 &&
          Math.abs(k.recoilVx) < 0.05 &&
          Math.abs(k.recoilRot) < 0.02 &&
          Math.abs(k.recoilVRot) < 0.05 &&
          Math.abs(k.boltX) < 0.02 &&
          Math.abs(k.pumpX) < 0.02 &&
          k.pumpDelay <= 0;

        if (isSettled) {
          k.aimDeg = st.targetAimDeg;
          k.aimVel = 0;
          k.recoilX = 0;
          k.recoilVx = 0;
          k.recoilRot = 0;
          k.recoilVRot = 0;
          k.boltX = 0;
          k.pumpX = 0;
          applyDomTransforms(0);
          return;
        }

        applyDomTransforms(floatY);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [aim, floating, animated, lastShotEffect]);

  const strokeAccent = allInArmed ? '#EF4444' : overcharged ? '#F59E0B' : 'rgba(255,255,255,0.16)';
  const strokeWidthAccent = allInArmed || overcharged ? '1.8' : '0.8';

  return (
    <div className={`relative flex items-center justify-center ${dimensions} select-none`}>
      {isBlazing && (
        <div
          className="absolute -inset-3 rounded-full pointer-events-none"
          style={{
            background: allInArmed
              ? 'radial-gradient(ellipse at center, rgba(239,68,68,0.34) 0%, rgba(249,115,22,0.14) 48%, transparent 72%)'
              : 'radial-gradient(ellipse at center, rgba(245,158,11,0.32) 0%, rgba(251,191,36,0.12) 48%, transparent 72%)',
          }}
        />
      )}

      {/* Aiming Pivot (deltaTime damped spring) */}
      <div
        ref={aimPivotRef}
        className="relative flex items-center justify-center w-full h-full will-change-transform"
      >
        {/* Float + Recoil Kick Node (deltaTime damped spring) */}
        <div
          ref={recoilNodeRef}
          className="relative flex items-center justify-center w-full h-full will-change-transform"
        >
          <svg viewBox="0 0 430 136" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`tube-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.steelMid} />
                <stop offset="16%" stopColor={palette.steelSpec} />
                <stop offset="34%" stopColor={palette.steelLight} />
                <stop offset="72%" stopColor={palette.steelMid} />
                <stop offset="100%" stopColor={palette.steelDeep} />
              </linearGradient>

              <linearGradient id={`body-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.recvTop} />
                <stop offset="28%" stopColor={palette.steelLight} />
                <stop offset="70%" stopColor={palette.steelMid} />
                <stop offset="100%" stopColor={palette.recvBot} />
              </linearGradient>

              <linearGradient id={`wood-${uid}`} x1="0" y1="0" x2="0.12" y2="1">
                <stop offset="0%" stopColor={palette.woodHigh} />
                <stop offset="50%" stopColor={palette.woodMid} />
                <stop offset="100%" stopColor={palette.woodDark} />
              </linearGradient>

              <linearGradient id={`chrome-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor={palette.bolt} />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>

              <linearGradient id={`port-dark-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#030406" />
                <stop offset="100%" stopColor="#151923" />
              </linearGradient>
            </defs>

            {/* ================= WEAPON CLASS 1: PUMP-ACTION SHOTGUN ================= */}
            {weaponType === 'shotgun' && (
              <>
                <path
                  d="M118 52 C107 51, 96 54, 86 60 C72 68, 61 80, 50 98 C44 107, 36 114, 21 117 C13 118, 8 111, 10 99 C12 83, 21 68, 40 57 C60 46, 86 42, 118 43 Z"
                  fill={`url(#wood-${uid})`}
                />
                <path
                  d="M38 59 C58 48, 84 44, 114 44.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M25 80 C44 67, 73 61, 101 59 M18 94 C39 79, 64 71, 90 67 M21 106 C38 94, 54 85, 72 79"
                  fill="none"
                  stroke={palette.woodDark}
                  strokeWidth="1.5"
                  opacity="0.55"
                  strokeLinecap="round"
                />
                <path
                  d="M14 84 C9 96, 8 111, 15 116 C21 118, 28 116, 32 113 C23 108, 19 95, 20 81 Z"
                  fill="#0A0B0F"
                />
                <ellipse cx="44" cy="107" rx="3" ry="2.2" fill="none" stroke={palette.steelSpec} strokeWidth="1.3" />

                {/* Trigger Guard & Trigger */}
                <path
                  d="M110 68 C110 86, 128 92, 144 85 C151 81, 155 75, 156 69"
                  fill="none"
                  stroke={palette.steelMid}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d="M132 69 C129 77, 130 83, 136 85"
                  fill="none"
                  stroke={`url(#chrome-${uid})`}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="118" cy="65" r="2.3" fill={palette.sight} />

                {/* Receiver & Rear Sight */}
                <path d="M126 36 L152 36 L152 39 L126 39 Z" fill={palette.steelDeep} />
                <circle cx="131" cy="34.5" r="2.4" fill="none" stroke={palette.steelSpec} strokeWidth="1.4" />
                <circle cx="131" cy="34.5" r="0.8" fill={palette.sight} />

                <path
                  d="M114 43 C120 39, 132 38, 158 38 L220 39 C224 39, 226 41, 227 44 L226 69 C225 71, 221 72, 214 72 L148 72 C136 72, 124 70, 114 68 C111 62, 111 50, 114 43 Z"
                  fill={`url(#body-${uid})`}
                  stroke={strokeAccent}
                  strokeWidth={strokeWidthAccent}
                />
                <path d="M124 40 L219 40.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeLinecap="round" />

                {/* Ejection Port & Animated Bolt */}
                <path
                  d="M158 44 C158 42.2, 202 42.2, 202 44 L202 54.2 C202 55.8, 158 55.8, 158 54.2 Z"
                  fill={`url(#port-dark-${uid})`}
                />
                <path d="M163 46.5 L181 46.5 L181 52.2 L163 52.2 Z" fill="#991B1B" />
                <path d="M160 46.5 L164 46.5 L164 52.2 L160 52.2 Z" fill="#F59E0B" />
                <path
                  ref={boltRef}
                  d="M168 44.5 L200 44.5 C201 44.5, 201 53.8, 200 53.8 L168 53.8 C167 51, 167 47, 168 44.5 Z"
                  fill={`url(#chrome-${uid})`}
                />

                {/* Side-Saddle Shells */}
                <g opacity="0.96">
                  <rect x="130" y="56.5" width="68" height="13.5" rx="2.4" fill="#0C0E14" stroke="rgba(255,255,255,0.16)" strokeWidth="0.7" />
                  {[136, 152, 168, 184].map((sx, idx) => (
                    <g key={sx}>
                      <rect x={sx} y="51.5" width="8.5" height="19.5" rx="1.6" fill={idx % 2 === 0 ? '#991B1B' : '#0369A1'} stroke="#07080B" strokeWidth="0.6" />
                      <rect x={sx - 0.5} y="66.5" width="9.5" height="4.8" rx="0.9" fill="#D97706" />
                      <rect x={sx - 0.8} y="57.5" width="10.1" height="7.5" rx="1.2" fill="#141821" />
                    </g>
                  ))}
                </g>

                {/* Barrel & Ported Muzzle */}
                <path
                  d="M226 40.5 L392 42.1 L405 42.5 C407 42.8, 408 44, 408 47.7 C408 51.4, 407 52.8, 405 53 L392 53.3 L226 53.6 Z"
                  fill={`url(#tube-${uid})`}
                />
                <path d="M228 43.2 L391 44.6" stroke="rgba(255,255,255,0.48)" strokeWidth="1.25" strokeLinecap="round" />
                <rect x="391" y="41.4" width="14" height="12.4" rx="1.2" fill={palette.steelMid} stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                {[394, 398, 402].map((px) => (
                  <ellipse key={px} cx={px} cy="45.2" rx="1.1" ry="1.6" fill="#050608" />
                ))}
                <ellipse cx="406.5" cy="47.7" rx="1.9" ry="4.9" fill="#040507" stroke={palette.steelSpec} strokeOpacity="0.6" strokeWidth="0.9" />

                {/* Heat Shield & Front Sight */}
                <path d="M228 38.6 L338 39.8 C341 39.8, 342 40.8, 342 44.2 L228 43.5 Z" fill={palette.steelDeep} stroke="rgba(255,255,255,0.18)" strokeWidth="0.6" />
                {[234, 245, 256, 267, 278, 289, 300, 311, 322, 332].map((hx) => (
                  <rect key={`hs-${hx}`} x={hx} y="40.2" width="6.5" height="2.1" rx="1" fill="#1E2430" />
                ))}
                <path d="M388 40 L394 40 L393 35.5 L389 35.5 Z" fill={palette.steelDeep} />
                <circle cx="391" cy="36" r="2.1" fill={palette.sight} />

                {/* Tubular Magazine */}
                <path
                  d="M226 55.6 L366 56 C370 56, 372 58, 372 60.6 C372 63.2, 370 65.2, 366 65.4 L226 66 Z"
                  fill={`url(#tube-${uid})`}
                />
                <path d="M346 41.2 C349 41.2, 352 41.2, 353 43 L353 64.8 C352 66.2, 349 66.2, 346 66.2 C344 64.8, 344 43, 346 41.2 Z" fill={palette.steelMid} />

                {/* Pump-Action Forend */}
                <g ref={pumpRef}>
                  <path
                    d="M240 54.5 C248 53, 322 53.5, 334 55 C338 58, 338 65.8, 333 68.8 C318 72.4, 250 72.4, 240 68.2 C237 64, 237 58, 240 54.5 Z"
                    fill={`url(#wood-${uid})`}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="0.7"
                  />
                  {[250, 259, 268, 277, 286, 295, 304, 313, 321].map((gx) => (
                    <path key={gx} d={`M${gx} 55.5 Q${gx - 1.6} 62.2 ${gx} 69.2`} fill="none" stroke={palette.woodDark} strokeWidth="2.1" strokeLinecap="round" opacity="0.78" />
                  ))}
                </g>

                {/* Shotgun Skin Engravings */}
                {skin === 'golden_dragon' && (
                  <g>
                    <path d="M124 53 Q134 45 144 53 T164 53 M126 63 Q138 56 152 63 T186 63 T215 61" fill="none" stroke="#FEF9C3" strokeWidth="1.4" opacity="0.9" />
                    <path d="M236 47 C248 44, 260 50, 272 46 C284 43, 296 50, 308 46 C320 43, 332 50, 344 46" fill="none" stroke="#FEF08A" strokeWidth="1.4" opacity="0.88" />
                    <circle cx="212" cy="58" r="3.4" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
                  </g>
                )}
                {skin === 'tet_firework' && (
                  <g>
                    <circle cx="136" cy="54" r="5" fill="#FBBF24" opacity="0.95" />
                    <circle cx="136" cy="54" r="2.2" fill="#991B1B" />
                    <path d="M238 47.5 L384 48.5" stroke="#FDE047" strokeWidth="1.4" strokeDasharray="10 6" opacity="0.84" />
                  </g>
                )}
                {skin === 'emerald_venom' && (
                  <g>
                    <path d="M235 47 Q265 43 295 48 T360 46 T392 48" fill="none" stroke="#34D399" strokeWidth="1.6" opacity="0.9" />
                    <polygon points="150,55 156,60 150,65 144,60" fill="#10B981" stroke="#A7F3D0" strokeWidth="0.9" />
                    <polygon points="212,55 218,60 212,65 206,60" fill="#34D399" stroke="#ECFDF5" strokeWidth="0.9" />
                  </g>
                )}
                {skin === 'blood_ruby' && (
                  <g>
                    <path d="M236 45 C255 43, 270 50, 290 46 C312 42, 330 50, 354 46 C370 43, 386 48, 398 46" fill="none" stroke="#FB7185" strokeWidth="1.3" opacity="0.85" />
                    <polygon points="146,56 152,60 146,64 140,60" fill="#E11D48" stroke="#FFE4E6" strokeWidth="0.9" />
                    <polygon points="212,56 218,60 212,64 206,60" fill="#E11D48" stroke="#FFE4E6" strokeWidth="0.9" />
                  </g>
                )}
                {skin === 'obsidian_skull' && (
                  <g>
                    <path d="M235 47 L260 44 L282 50 L310 45 L340 49 L382 46" fill="none" stroke="#F97316" strokeWidth="1.6" opacity="0.92" />
                    <circle cx="211" cy="58" r="4.2" fill="#09090B" stroke="#FB923C" strokeWidth="1.1" />
                    <circle cx="209.6" cy="57.4" r="0.9" fill="#F97316" />
                    <circle cx="212.4" cy="57.4" r="0.9" fill="#F97316" />
                  </g>
                )}
                {skin === 'hoa_long_vuong' && (
                  <g>
                    {/* Blazing Flame Dragon Motif */}
                    <path d="M122 50 C140 42, 165 62, 195 52 C208 48, 218 53, 224 56" fill="none" stroke="#FEF08A" strokeWidth="1.8" opacity="0.95" />
                    <path d="M234 46 Q256 40 278 48 T322 45 T368 48 T398 45" fill="none" stroke="#FDE047" strokeWidth="1.9" opacity="0.95" />
                    <path d="M236 60 Q262 56 290 61 T352 59" fill="none" stroke="#FB923C" strokeWidth="1.4" opacity="0.88" />
                    <polygon points="212,54 218,59 212,64 206,59" fill="#FACC15" stroke="#FFF7ED" strokeWidth="1" />
                    <circle cx="385" cy="47.5" r="2.6" fill="#FACC15" opacity="0.9" />
                  </g>
                )}
              </>
            )}

            {/* ================= WEAPON CLASS 2: HEAVY 6-SHOT REVOLVER ================= */}
            {weaponType === 'revolver' && (
              <>
                {/* Swept Classic Revolver Grip */}
                <path
                  d="M112 66 C100 68, 86 80, 74 102 C69 112, 74 123, 86 125 C98 127, 108 122, 114 111 C120 98, 126 83, 134 73 Z"
                  fill={`url(#wood-${uid})`}
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="0.8"
                />
                <path
                  d="M84 117 C92 100, 102 86, 118 76"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                {/* Grip Medallion */}
                <circle cx="98" cy="105" r="5" fill={palette.steelMid} stroke={palette.trim} strokeWidth="1.1" />
                <circle cx="98" cy="105" r="2" fill={palette.sight} />

                {/* Exposed Hammer (Animated via boltRef) */}
                <path
                  ref={boltRef}
                  d="M126 39 C117 31, 107 28, 102 33 C106 37, 112 42, 116 49 L132 49 Z"
                  fill={`url(#chrome-${uid})`}
                  stroke="rgba(0,0,0,0.4)"
                  strokeWidth="0.7"
                />

                {/* Trigger Guard & Trigger */}
                <path
                  d="M132 72 C132 91, 152 96, 170 89 C178 85, 182 78, 183 72"
                  fill="none"
                  stroke={palette.steelMid}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M156 72 C152 80, 154 86, 160 88"
                  fill="none"
                  stroke={`url(#chrome-${uid})`}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />

                {/* Sculpted Revolver Frame & Top Strap */}
                <path
                  d="M114 48 C122 41, 134 39, 150 39 L226 39 C232 39, 236 42, 236 48 L236 72 C234 75, 226 76, 214 76 L142 75 C128 74, 118 71, 112 66 C110 60, 110 53, 114 48 Z"
                  fill={`url(#body-${uid})`}
                  stroke={strokeAccent}
                  strokeWidth={strokeWidthAccent}
                />
                <path d="M130 41 L228 41" stroke="rgba(255,255,255,0.42)" strokeWidth="1.2" strokeLinecap="round" />

                {/* Heavy Fluted 6-Shot Rotating Cylinder */}
                <g>
                  <rect
                    x="148"
                    y="43"
                    width="64"
                    height="29"
                    rx="4"
                    fill={`url(#tube-${uid})`}
                    stroke={palette.trim}
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  {/* Cylinder Flutes */}
                  <rect x="155" y="45.5" width="46" height="5" rx="2.5" fill={palette.steelDeep} opacity="0.72" />
                  <rect x="155" y="55" width="46" height="5" rx="2.5" fill={palette.steelDeep} opacity="0.75" />
                  <rect x="155" y="64.5" width="46" height="5" rx="2.5" fill={palette.steelDeep} opacity="0.72" />
                  {/* Exposed Brass Shell Rims inside Cylinder */}
                  <rect x="145.5" y="46" width="3.5" height="6" rx="1" fill="#F59E0B" />
                  <rect x="145.5" y="55" width="3.5" height="6" rx="1" fill="#DC2626" />
                  <rect x="145.5" y="64" width="3.5" height="6" rx="1" fill="#F59E0B" />
                  {/* Cylinder Latch */}
                  <rect x="134" y="52" width="9" height="8" rx="1.5" fill={palette.bolt} />
                </g>

                {/* Ventilated-Rib Long Heavy Revolver Barrel */}
                <path
                  d="M235 41 L376 42 C379 42, 381 44, 381 51 C381 58, 379 60, 376 60 L235 61 Z"
                  fill={`url(#tube-${uid})`}
                  stroke={strokeAccent}
                  strokeWidth={strokeWidthAccent}
                />
                {/* Top Ventilated Rib */}
                <path d="M236 37 L374 38 L374 42 L236 41 Z" fill={palette.steelDeep} />
                {[246, 266, 286, 306, 326, 346, 362].map((vx) => (
                  <rect key={vx} x={vx} y="38.2" width="11" height="2.4" rx="0.8" fill={palette.glow} opacity="0.55" />
                ))}
                {/* Front Blade Sight */}
                <path d="M362 38 L372 38 L370 31 L363 32 Z" fill={palette.steelDeep} />
                <circle cx="367" cy="33.5" r="2" fill={palette.sight} />

                {/* Under-Barrel Full-Lug & Ejector Rod (Animated via pumpRef) */}
                <g ref={pumpRef}>
                  <path
                    d="M235 60 L368 60 C372 60, 374 63, 372 67 L356 71 L235 72 Z"
                    fill={`url(#body-${uid})`}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="0.7"
                  />
                  <rect x="242" y="63.5" width="98" height="4.2" rx="2" fill={`url(#chrome-${uid})`} opacity="0.88" />
                  <circle cx="342" cy="65.6" r="2.6" fill={palette.trim} />
                </g>

                {/* Muzzle Port */}
                <ellipse cx="379.5" cy="51" rx="2" ry="5.5" fill="#040507" stroke={palette.steelSpec} strokeOpacity="0.6" strokeWidth="0.9" />

                {/* Revolver Skin Accents */}
                {skin === 'brass_sheriff' && (
                  <g>
                    <path d="M245 50 Q275 45 305 51 T358 49" fill="none" stroke="#FEF3C7" strokeWidth="1.4" opacity="0.9" />
                    <polygon points="180,52 184,57 189,57 185,60 186,65 180,62 174,65 175,60 171,57 176,57" fill="#FEF08A" opacity="0.9" />
                  </g>
                )}
                {skin === 'crimson_ace' && (
                  <g>
                    <path d="M242 50 L368 50" stroke="#FCA5A5" strokeWidth="1.6" strokeDasharray="12 5" opacity="0.88" />
                    <polygon points="222,52 228,57 222,62 216,57" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="0.8" />
                  </g>
                )}
                {skin === 'jade_dragon' && (
                  <g>
                    <path d="M240 50 Q268 43 296 52 T354 49" fill="none" stroke="#5EEAD4" strokeWidth="1.8" opacity="0.92" />
                    <circle cx="222" cy="57" r="3.6" fill="#2DD4BF" stroke="#CCFBF1" strokeWidth="1" />
                  </g>
                )}
                {skin === 'shadow_bandit' && (
                  <g>
                    <path d="M238 51 L370 51" stroke="#A78BFA" strokeWidth="1.8" opacity="0.9" />
                    <circle cx="222" cy="57" r="3" fill="#8B5CF6" stroke="#DDD6FE" strokeWidth="0.9" />
                  </g>
                )}
                {skin === 'royal_gold_revolver' && (
                  <g>
                    <path d="M242 49 C264 44, 286 54, 308 48 C330 44, 348 53, 366 49" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.95" />
                    <polygon points="222,52 228,57 222,62 216,57" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
                  </g>
                )}
                {skin === 'inferno_six' && (
                  <g>
                    <path d="M238 49 Q262 42 288 51 T338 47 T372 50" fill="none" stroke="#FDE047" strokeWidth="1.9" opacity="0.95" />
                    <circle cx="178" cy="57" r="4.5" fill="#FACC15" opacity="0.8" />
                    <circle cx="222" cy="57" r="3.4" fill="#F97316" stroke="#FEF08A" strokeWidth="1" />
                  </g>
                )}
              </>
            )}

            {/* ================= WEAPON CLASS 3: TWIN-RAIL ENERGY RAILGUN ================= */}
            {weaponType === 'railgun' && (
              <>
                {/* Futuristic Skeletonized Stock & Angled Cyber Grip */}
                <path
                  d="M28 52 L112 46 L112 68 L84 74 L60 105 L20 108 L14 88 L26 68 Z"
                  fill={`url(#wood-${uid})`}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="0.8"
                />
                {/* Stock Cutout */}
                <polygon points="38,70 86,62 72,88 30,92" fill="#06080E" stroke={palette.trim} strokeOpacity="0.35" strokeWidth="0.8" />
                {/* Angled Tactical Grip */}
                <path
                  d="M114 68 L138 70 L122 114 L98 112 Z"
                  fill={`url(#wood-${uid})`}
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="0.8"
                />
                <path d="M107 104 L125 106 M110 94 L128 96 M113 84 L131 86" stroke={palette.glow} strokeWidth="1.2" opacity="0.55" />

                {/* Trigger Housing */}
                <path d="M138 70 L176 70 L170 87 L132 87 Z" fill="none" stroke={palette.steelMid} strokeWidth="3.5" />
                <path d="M153 71 L149 82 L156 84" fill="none" stroke={palette.bolt} strokeWidth="2.8" strokeLinecap="round" />

                {/* Holographic Top Rail Optic */}
                <path d="M142 36 L204 36 L200 42 L144 42 Z" fill={palette.steelDeep} />
                <path d="M154 24 L190 24 L196 36 L148 36 Z" fill={palette.steelMid} stroke={palette.trim} strokeOpacity="0.6" strokeWidth="0.9" />
                <rect x="158" y="27" width="28" height="6" rx="1.5" fill="#050811" />
                <line x1="162" y1="30" x2="182" y2="30" stroke={palette.sight} strokeWidth="1.8" opacity="0.95" />

                {/* Main Armored Railgun Core Receiver */}
                <path
                  d="M110 43 L228 41 L234 48 L234 69 L222 74 L128 73 L110 68 Z"
                  fill={`url(#body-${uid})`}
                  stroke={strokeAccent}
                  strokeWidth={strokeWidthAccent}
                />

                {/* Animated Plasma/Capacitor Core Cell (boltRef) */}
                <rect x="142" y="48" width="76" height="18" rx="3" fill={`url(#port-dark-${uid})`} stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
                <path
                  ref={boltRef}
                  d="M148 52 L212 52 C215 52, 215 62, 212 62 L148 62 C145 62, 145 52, 148 52 Z"
                  fill={palette.glow}
                  opacity="0.9"
                />
                <line x1="152" y1="57" x2="208" y2="57" stroke="#FFFFFF" strokeWidth="2" opacity="0.9" />

                {/* Dual Parallel Magnetic Accelerator Rails */}
                {/* Top Rail */}
                <path
                  d="M232 40 L404 42 L412 46 L404 49 L232 49 Z"
                  fill={`url(#tube-${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="0.7"
                />
                {/* Bottom Rail */}
                <path
                  d="M232 61 L404 61 L412 64 L404 68 L232 70 Z"
                  fill={`url(#tube-${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="0.7"
                />
                {/* Exposed Glowing Plasma Gap Between Rails */}
                <rect x="234" y="51.5" width="166" height="7" rx="2" fill="#060B14" />
                <line x1="236" y1="55" x2="398" y2="55" stroke={palette.glow} strokeWidth="3.2" opacity="0.92" />
                <line x1="238" y1="55" x2="396" y2="55" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.95" />

                {/* Sliding Magnetic Induction Coils (pumpRef) */}
                <g ref={pumpRef}>
                  {[252, 282, 312, 342, 372].map((cx) => (
                    <g key={cx}>
                      <rect
                        x={cx}
                        y="39"
                        width="13"
                        height="32"
                        rx="2"
                        fill={palette.steelMid}
                        stroke={palette.trim}
                        strokeOpacity="0.75"
                        strokeWidth="1"
                      />
                      <rect x={cx + 3.5} y="43" width="6" height="24" rx="1" fill={palette.glow} opacity="0.82" />
                    </g>
                  ))}
                </g>

                {/* Railgun Skin Special Effects */}
                {skin === 'celestial_platinum' && (
                  <g>
                    <polygon points="150,51 157,57 150,63 143,57" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1" />
                    <polygon points="210,51 217,57 210,63 203,57" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="1" />
                  </g>
                )}
                {skin === 'frost_cryo' && (
                  <g>
                    <polygon points="246,45 254,41 262,45 254,49" fill="#E0F2FE" opacity="0.9" />
                    <polygon points="326,45 334,41 342,45 334,49" fill="#BAE6FD" opacity="0.9" />
                  </g>
                )}
                {skin === 'solar_eclipse' && (
                  <g>
                    <circle cx="180" cy="57" r="7.5" fill="#09090B" stroke="#FBBF24" strokeWidth="2" />
                    <circle cx="180" cy="57" r="3" fill="#F59E0B" />
                  </g>
                )}
                {skin === 'void_singularity' && (
                  <g>
                    <circle cx="180" cy="57" r="8.5" fill="#05020F" stroke="#E879F9" strokeWidth="1.8" />
                    <circle cx="180" cy="57" r="4.5" fill="#A855F7" />
                    <circle cx="180" cy="57" r="1.8" fill="#FFFFFF" />
                  </g>
                )}
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
});
