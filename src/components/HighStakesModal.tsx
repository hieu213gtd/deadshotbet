import { Coins, Crown, Flame, Lock, Shield, Swords, Tv, X } from 'lucide-react';
import { motion } from 'motion/react';
import { BOSSES, getRankTier, HIGH_STAKES_TABLES } from '../data/gameConfig';
import { HighStakesTableDef, PlayerProfile } from '../types/game';
import { AdRequest } from './AdRewardModal';
import { RankBadge } from './RankBadge';

interface HighStakesModalProps {
  open: boolean;
  profile: PlayerProfile;
  onClose: () => void;
  onSelectTable: (table: HighStakesTableDef) => void;
  onOpenRankModal: () => void;
  onRequestAd: (req: AdRequest) => void;
}

export function HighStakesModal({
  open,
  profile,
  onClose,
  onSelectTable,
  onOpenRankModal,
  onRequestAd,
}: HighStakesModalProps) {
  if (!open) return null;

  const currentRank = getRankTier(profile.rankedPoints);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/84 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="high-stakes-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-5xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0D1018] border border-amber-400/45 p-4 sm:p-6 shadow-[0_28px_90px_rgba(0,0,0,0.96)] gap-4 overflow-hidden"
      >
        {/* Ambient Luxury Gold Top Glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_50%_0%,rgba(245,158,11,0.16)_0%,transparent_75%)]" />

        {/* Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/25 to-red-600/25 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h2
                id="high-stakes-title"
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-white leading-none tracking-wide"
              >
                Bảng Cược Cao — Sảnh VIP
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Đặt cược Xu vào bàn đấu · Thắng ăn trọn tiền thưởng · Các bàn cao mở khóa theo bậc Rank
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141824] border border-white/10 text-xs">
              <RankBadge tierId={currentRank.id} size="xs" />
              <span className={`font-bold ${currentRank.colorClass}`}>{currentRank.label}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">{profile.rankedPoints}đ</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141824] border border-amber-400/35 font-mono tabular-nums text-xs font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              <span>{profile.coins} Xu</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng cược cao"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tables Grid */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {HIGH_STAKES_TABLES.map((table) => {
              const rankUnlocked = profile.rankedPoints >= table.minRankedPoints;
              const canAfford = profile.coins >= table.betAmount;
              const netProfit = table.winPayout - table.betAmount;
              const boss = BOSSES[table.bossStage - 1] ?? BOSSES[0];

              return (
                <div
                  key={table.id}
                  className={`relative flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                    !rankUnlocked
                      ? 'bg-[#0A0C12] border-white/8 opacity-80'
                      : canAfford
                      ? 'bg-gradient-to-b from-[#171B28] to-[#0E1119] border-amber-400/45 shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
                      : 'bg-[#11141E] border-white/15'
                  }`}
                >
                  <div>
                    {/* Top Row: Table Name + Rank Requirement */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: table.accentHex }}
                          />
                          <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-white leading-none">
                            {table.name}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{table.subtitle}</p>
                      </div>

                      {!rankUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-950/70 border border-red-500/40 text-[10px] font-bold text-red-300 shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>{table.requiredRankLabel}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-400/35 text-[10px] font-bold text-emerald-300 shrink-0">
                          <span>Mở khóa</span>
                        </span>
                      )}
                    </div>

                    {/* Opponent Info */}
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-300 pb-2.5 border-b border-white/8">
                      <span className="truncate">
                        Đối thủ: <strong className="text-white">{boss.name}</strong>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                        {boss.maxHp} HP · {boss.itemsPerReload} VP
                      </span>
                    </div>

                    {/* Stake & Payout Breakdown */}
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-[#090B10] border border-white/8 px-2 py-2">
                        <div className="text-[10px] text-slate-400">Tiền cược</div>
                        <div className="font-mono tabular-nums text-sm font-extrabold text-rose-300 mt-0.5">
                          {table.betAmount}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#090B10] border border-amber-400/20 px-2 py-2">
                        <div className="text-[10px] text-slate-400">Thắng nhận</div>
                        <div className="font-mono tabular-nums text-sm font-extrabold text-amber-300 mt-0.5">
                          {table.winPayout}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#090B10] border border-emerald-400/20 px-2 py-2">
                        <div className="text-[10px] text-slate-400">Lãi ròng</div>
                        <div className="font-mono tabular-nums text-sm font-extrabold text-emerald-400 mt-0.5">
                          +{netProfit}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="mt-3.5 pt-1">
                    {!rankUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRankModal();
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#151924] hover:bg-[#1D2231] border border-red-400/30 text-xs font-bold text-red-200 transition-colors cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span>
                          Khóa · Cần Rank {table.requiredRankLabel} ({table.minRankedPoints}đ+)
                        </span>
                      </button>
                    ) : !canAfford ? (
                      <button
                        type="button"
                        onClick={() => onRequestAd({ purpose: 'COINS', rewardCoins: 59 })}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-bold text-emerald-300 transition-colors cursor-pointer"
                      >
                        <Tv className="w-3.5 h-3.5 shrink-0" />
                        <span>Thiếu {table.betAmount - profile.coins} Xu · Xem QC (+59 Xu)</span>
                      </button>
                    ) : (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onSelectTable(table)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-xs font-extrabold text-slate-950 transition-colors cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                      >
                        <Swords className="w-3.5 h-3.5 shrink-0" />
                        <span>Đặt Cược {table.betAmount} Xu & Vào Bàn</span>
                      </motion.button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Rules Notice */}
        <div className="relative z-10 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-amber-300/90">
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>
              Tiền cược được trừ ngay khi vào bàn. Thắng nhận trọn tiền thưởng (cộng thêm nội tại danh hiệu nếu có).
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-rose-300/90">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>Không áp dụng Xem QC Hồi Sinh tại Bảng Cược Cao.</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
