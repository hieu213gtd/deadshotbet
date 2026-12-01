import { Coins, Disc3, Flame, Shield, Sparkles, Tv, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { PlayerProfile } from '../types/game';
import { soundFX } from '../utils/sound';
import { AdRequest } from './AdRewardModal';

export type WheelRewardResult =
  | { type: 'COINS'; amount: number; label: string; isJackpot?: boolean }
  | { type: 'RANK_SHIELD'; amount: 1; label: string }
  | { type: 'RARE_SKIN'; skinId: 'hoa_long_vuong'; fallbackCoins: number; label: string };

interface WheelSlice {
  id: string;
  shortLabel: string;
  fullLabel: string;
  color: string;
  textColor: string;
  weight: number;
  reward: WheelRewardResult;
}

const WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'coins_100_a',
    shortLabel: '+50 Xu',
    fullLabel: '+50 Xu May Mắn',
    color: '#1E293B',
    textColor: '#F8FAFC',
    weight: 30,
    reward: { type: 'COINS', amount: 50, label: '+50 Xu' },
  },
  {
    id: 'coins_300_a',
    shortLabel: '+148 Xu',
    fullLabel: '+148 Xu Tài Lộc',
    color: '#0F766E',
    textColor: '#CCFBF1',
    weight: 18,
    reward: { type: 'COINS', amount: 148, label: '+148 Xu' },
  },
  {
    id: 'shield_a',
    shortLabel: 'Bảo Hộ Rank',
    fullLabel: 'Thẻ Bảo Hộ Rank (Miễn trừ điểm 1 trận thua)',
    color: '#4338CA',
    textColor: '#E0E7FF',
    weight: 14,
    reward: { type: 'RANK_SHIELD', amount: 1, label: 'Thẻ Bảo Hộ Rank' },
  },
  {
    id: 'coins_100_b',
    shortLabel: '+50 Xu',
    fullLabel: '+50 Xu May Mắn',
    color: '#334155',
    textColor: '#F8FAFC',
    weight: 28,
    reward: { type: 'COINS', amount: 50, label: '+50 Xu' },
  },
  {
    id: 'coins_800',
    shortLabel: '+395 Xu',
    fullLabel: 'Đại Thưởng +395 Xu',
    color: '#B45309',
    textColor: '#FEF3C7',
    weight: 6,
    reward: { type: 'COINS', amount: 395, label: '+395 Xu', isJackpot: true },
  },
  {
    id: 'coins_300_b',
    shortLabel: '+148 Xu',
    fullLabel: '+148 Xu Tài Lộc',
    color: '#0369A1',
    textColor: '#E0F2FE',
    weight: 16,
    reward: { type: 'COINS', amount: 148, label: '+148 Xu' },
  },
  {
    id: 'shield_b',
    shortLabel: 'Bảo Hộ Rank',
    fullLabel: 'Thẻ Bảo Hộ Rank (Miễn trừ điểm 1 trận thua)',
    color: '#6D28D9',
    textColor: '#F3E8FF',
    weight: 12,
    reward: { type: 'RANK_SHIELD', amount: 1, label: 'Thẻ Bảo Hộ Rank' },
  },
  {
    id: 'hoa_long_vuong',
    shortLabel: 'Hỏa Long Vương',
    fullLabel: "Súng Hiếm 'Hỏa Long Vương'",
    color: '#B91C1C',
    textColor: '#FEF08A',
    weight: 4,
    reward: {
      type: 'RARE_SKIN',
      skinId: 'hoa_long_vuong',
      fallbackCoins: 247,
      label: "Súng Hiếm 'Hỏa Long Vương'",
    },
  },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSector(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function pickWeightedSliceIndex(): number {
  const totalWeight = WHEEL_SLICES.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < WHEEL_SLICES.length; i++) {
    r -= WHEEL_SLICES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

interface LuckyWheelModalProps {
  open: boolean;
  profile: PlayerProfile;
  onClose: () => void;
  onSpinReward: (usedFreeSpin: boolean, reward: WheelRewardResult) => void;
  onRequestAd: (req: AdRequest) => void;
}

export function LuckyWheelModal({
  open,
  profile,
  onClose,
  onSpinReward,
  onRequestAd,
}: LuckyWheelModalProps) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<{
    slice: WheelSlice;
    alreadyOwnedFallback: boolean;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const rotationRef = useRef(0);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setLastResult(null);
    }
  }, [open]);

  if (!open) return null;

  const hasFreeSpin = !profile.luckyWheelFreeUsed;
  const totalSpinsAvailable = (hasFreeSpin ? 1 : 0) + profile.luckyWheelBonusSpins;
  const canSpin = !spinning && totalSpinsAvailable > 0;
  const sliceCount = WHEEL_SLICES.length;
  const sliceAngle = 360 / sliceCount;

  const handleSpin = () => {
    if (!canSpin) return;

    const targetIdx = pickWeightedSliceIndex();
    const chosenSlice = WHEEL_SLICES[targetIdx];
    const usedFree = hasFreeSpin;

    // Slice center sits at targetIdx * sliceAngle + sliceAngle / 2 from top (0deg)
    // To align slice center to top pointer (0deg modulo 360), rotate wheel to 360 - centerAngle
    const centerAngle = targetIdx * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.48);
    const desiredMod = (360 - (centerAngle + jitter) + 360) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const deltaToDesired = (desiredMod - currentMod + 360) % 360;
    const nextRot = rotationRef.current + 360 * 6 + deltaToDesired;

    rotationRef.current = nextRot;
    setLastResult(null);
    setSpinning(true);
    setRotationDeg(nextRot);

    // Clear old timers
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    // Decelerating tick SFX matching wheel ease-out curve
    const tickScheduleMs = [
      90, 180, 280, 390, 510, 640, 780, 940, 1120, 1320, 1550, 1810, 2110, 2460, 2870, 3350,
      3880,
    ];
    tickScheduleMs.forEach((ms) => {
      const id = window.setTimeout(() => soundFX.playWheelTick(), ms);
      timersRef.current.push(id);
    });

    const finishId = window.setTimeout(() => {
      const ownsRareSkin =
        chosenSlice.reward.type === 'RARE_SKIN' &&
        profile.unlockedSkins.includes(chosenSlice.reward.skinId);

      const isJackpot =
        chosenSlice.reward.type === 'RARE_SKIN' ||
        (chosenSlice.reward.type === 'COINS' && Boolean(chosenSlice.reward.isJackpot));

      soundFX.playWheelWin(isJackpot);
      setSpinning(false);
      setLastResult({ slice: chosenSlice, alreadyOwnedFallback: ownsRareSkin });
      onSpinReward(usedFree, chosenSlice.reward);
    }, 4350);
    timersRef.current.push(finishId);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/84 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lucky-wheel-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#10131C] border border-amber-400/40 p-4 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.95)] gap-4 overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0">
              <Disc3 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="lucky-wheel-title"
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-white leading-none"
              >
                Vòng Quay May Mắn
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Mỗi ngày tặng 1 lượt quay miễn phí · Cơ hội trúng Thẻ Bảo Hộ Rank & Súng Hiếm
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label="Đóng vòng quay"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* LEFT: Interactive SVG Lucky Wheel */}
          <div className="md:col-span-7 flex flex-col items-center justify-center relative py-2">
            {/* Top Pointer Triangle */}
            <div className="relative z-20 -mb-3">
              <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-amber-300 drop-shadow-[0_4px_10px_rgba(251,191,36,0.7)]" />
            </div>

            {/* Outer Rim + Rotating Wheel */}
            <div className="relative w-[270px] h-[270px] sm:w-[320px] sm:h-[320px] rounded-full p-2.5 bg-gradient-to-b from-amber-300 via-amber-600 to-amber-900 shadow-[0_0_45px_rgba(245,158,11,0.25)]">
              {/* Rim Stud Dots */}
              <div className="w-full h-full rounded-full bg-[#0A0C12] p-1 relative overflow-hidden">
                <svg
                  viewBox="0 0 320 320"
                  className="w-full h-full"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: spinning
                      ? 'transform 4.3s cubic-bezier(0.12, 0.85, 0.16, 1)'
                      : 'none',
                  }}
                >
                  {WHEEL_SLICES.map((slice, idx) => {
                    const startAngle = idx * sliceAngle;
                    const endAngle = startAngle + sliceAngle;
                    const midAngle = startAngle + sliceAngle / 2;
                    const pathData = describeSector(160, 160, 152, startAngle, endAngle);

                    return (
                      <g key={slice.id}>
                        <path
                          d={pathData}
                          fill={slice.color}
                          stroke="#FBBF24"
                          strokeOpacity="0.45"
                          strokeWidth="1.5"
                        />
                        <g transform={`rotate(${midAngle} 160 160)`}>
                          <text
                            x="160"
                            y="48"
                            fill={slice.textColor}
                            fontSize={slice.id === 'hoa_long_vuong' ? '11.5' : '12'}
                            fontWeight="800"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            style={{ fontFamily: 'var(--font-display), sans-serif' }}
                          >
                            {slice.shortLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* Outer Inner Ring */}
                  <circle
                    cx="160"
                    cy="160"
                    r="152"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="2"
                  />
                </svg>

                {/* Center Hub Button */}
                <button
                  type="button"
                  disabled={!canSpin}
                  onClick={handleSpin}
                  className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-amber-200 flex flex-col items-center justify-center font-extrabold text-xs uppercase tracking-wider shadow-2xl transition-transform ${
                    canSpin
                      ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 hover:scale-105 active:scale-95 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 border-slate-600 cursor-not-allowed'
                  }`}
                >
                  <span>{spinning ? '...' : 'QUAY'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Status, Reward Banner, Prize Legend & Ad Spin Button */}
          <div className="md:col-span-5 flex flex-col gap-3">
            {/* Result Banner */}
            {lastResult && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-rose-500/15 border border-amber-400/60 space-y-1"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Chúc Mừng Trúng Thưởng!</span>
                </div>
                <div className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white leading-tight">
                  {lastResult.alreadyOwnedFallback
                    ? 'Hỏa Long Vương (Đã có -> +247 Xu)'
                    : lastResult.slice.fullLabel}
                </div>
              </motion.div>
            )}

            {/* Spins & Inventory Box */}
            <div className="p-3.5 rounded-xl bg-[#0B0D14] border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Lượt quay khả dụng:</span>
                <span className="font-mono tabular-nums font-extrabold text-base text-amber-300">
                  {totalSpinsAvailable} lượt
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Lượt miễn phí hôm nay:</span>
                <span
                  className={`font-bold ${
                    hasFreeSpin ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {hasFreeSpin ? 'Còn 1 lượt' : 'Đã dùng hôm nay'}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-white/8">
                <span className="inline-flex items-center gap-1.5 text-indigo-300 font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Thẻ Bảo Hộ Rank đang có:</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-indigo-200">
                  {profile.rankProtectionCards} thẻ
                </span>
              </div>
            </div>

            {/* Prize Summary */}
            <div className="p-3 rounded-xl bg-[#0B0D14] border border-white/8 space-y-1.5 text-[11px]">
              <div className="text-slate-400 font-bold uppercase tracking-wider mb-1">
                Danh sách phần thưởng
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="inline-flex items-center gap-1.5 text-slate-200">
                  <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>+50 / +148 / +395 Xu</span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-indigo-300">
                  <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Thẻ Bảo Hộ Rank</span>
                </div>
                <div className="col-span-2 inline-flex items-center gap-1.5 text-orange-300 font-bold">
                  <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>
                    Súng Hiếm ‘Hỏa Long Vương’{' '}
                    {profile.unlockedSkins.includes('hoa_long_vuong') ? '(Đã sở hữu)' : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Spin + Voluntary Ad Spin Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={!canSpin}
                onClick={handleSpin}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-colors ${
                  canSpin
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.3)]'
                    : 'bg-[#181C28] text-slate-500 border border-white/8 cursor-not-allowed'
                }`}
              >
                {spinning
                  ? 'Đang Quay...'
                  : hasFreeSpin
                  ? 'Quay Miễn Phí Ngay!'
                  : profile.luckyWheelBonusSpins > 0
                  ? `Quay Ngay (Còn ${profile.luckyWheelBonusSpins} lượt)`
                  : 'Hết Lượt Quay'}
              </button>

              <button
                type="button"
                disabled={spinning}
                onClick={() => onRequestAd({ purpose: 'WHEEL_SPIN' })}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-45"
              >
                <Tv className="w-4 h-4" />
                <span>Xem QC nhận thêm lượt quay</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
