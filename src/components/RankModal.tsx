import {
  BarChart3,
  Check,
  Clock,
  Crown,
  History,
  Medal,
  RefreshCw,
  Shield,
  ShieldCheck,
  Swords,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getRankTier, getSkinMeta, RANK_TIERS, TITLES } from '../data/gameConfig';
import { CloudSession, fetchLeaderboardTop10, LeaderboardEntry } from '../services/playerCloud';
import { PlayerProfile } from '../types/game';
import { BossAvatar } from './BossAvatar';
import { GunAvatar } from './GunAvatar';
import { RankBadge } from './RankBadge';

export type RankModalTab = 'LEADERBOARD' | 'HISTORY' | 'TIERS';

interface RankModalProps {
  open: boolean;
  initialTab?: RankModalTab;
  profile: PlayerProfile;
  cloudSession: CloudSession | null;
  onClose: () => void;
  onStartRanked: () => void;
  onOpenAccountModal: () => void;
}

function formatMatchTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

export function RankModal({
  open,
  initialTab = 'LEADERBOARD',
  profile,
  cloudSession,
  onClose,
  onStartRanked,
  onOpenAccountModal,
}: RankModalProps) {
  const [activeTab, setActiveTab] = useState<RankModalTab>(initialTab);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [realCount, setRealCount] = useState(0);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [loading, setLoading] = useState(false);

  const { rankedPoints, rankedWins, rankedLosses, rankProtectionCards, rankedHistory } = profile;

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLeaderboardTop10();
      setEntries(res.entries);
      setRealCount(res.realCount);
      setOfflineFallback(res.offlineFallback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && activeTab === 'LEADERBOARD') {
      void loadLeaderboard();
    }
  }, [open, activeTab, loadLeaderboard]);

  if (!open) return null;

  const current = getRankTier(rankedPoints);
  const progressPct = current.nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((rankedPoints - current.minPoints) /
              (current.nextTier.minPoints - current.minPoints)) *
              100
          )
        )
      )
    : 100;

  const isCurrentUserInTop10 = Boolean(
    cloudSession && entries.some((e) => e.isReal && e.id === cloudSession.usernameLower)
  );

  // Analytics calculations for Match History tab
  const recent5 = rankedHistory.slice(0, 5);
  const totalRanked = rankedWins + rankedLosses;
  const winRatePct = totalRanked > 0 ? Math.round((rankedWins / totalRanked) * 100) : 0;
  const recentWins = recent5.filter((m) => m.victory).length;
  const recentLosses = recent5.length - recentWins;
  const recentNetDelta = recent5.reduce((sum, m) => sum + m.pointsDelta, 0);
  const avgShots =
    recent5.length > 0
      ? (recent5.reduce((sum, m) => sum + m.shotsTaken, 0) / recent5.length).toFixed(1)
      : '0';
  const totalRecentClutches = recent5.reduce((sum, m) => sum + m.clutchPlays, 0);

  const playerDisplayLabel =
    profile.displayName || cloudSession?.username || 'Khách (Chưa đăng nhập)';

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/82 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-modal-title"
    >
      <div className="relative w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#11141C] border border-white/15 p-4 sm:p-6 shadow-2xl gap-4">
        {/* Header + Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <RankBadge tierId={current.id} size="md" />
            <div>
              <h2
                id="rank-modal-title"
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-white leading-none"
              >
                Xếp Hạng & Cao Thủ
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Thắng +40 điểm, Thua -20 điểm · Cấm vật phẩm hỗ trợ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#181C28] border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('LEADERBOARD')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'LEADERBOARD'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Bảng Xếp Hạng</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('HISTORY')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'HISTORY'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Lịch Sử Đối Đầu</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('TIERS')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'TIERS'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Medal className="w-3.5 h-3.5" />
                <span>7 Bậc Rank</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng xếp hạng"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
          {activeTab === 'LEADERBOARD' && (
            <div className="space-y-3">
              {/* Subheader + Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#0B0D13] border border-white/10 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Top 10 Cao Thủ{' '}
                    {offlineFallback ? (
                      <span className="text-amber-300">(Chế độ mẫu ngoại tuyến)</span>
                    ) : (
                      <span className="text-emerald-300">
                        ({realCount} người chơi thật
                        {realCount < 10 ? ` · ${10 - realCount} cao thủ mẫu` : ''})
                      </span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void loadLeaderboard()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161A26] hover:bg-[#1E2434] border border-white/10 text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>

              {/* Leaderboard List */}
              <div className="space-y-1.5">
                {loading && entries.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Đang tải bảng xếp hạng từ Firestore...
                  </div>
                ) : (
                  entries.map((entry, idx) => {
                    const rankPos = idx + 1;
                    const tier = getRankTier(entry.rankedPoints);
                    const isMe = Boolean(
                      cloudSession && entry.isReal && entry.id === cloudSession.usernameLower
                    );
                    const titleName =
                      TITLES.find((t) => t.id === entry.equippedTitle)?.name ?? 'Kẻ Liều Mạng';
                    const entryName =
                      isMe && profile.displayName ? profile.displayName : entry.username;
                    const entryAvatar = isMe
                      ? profile.avatarSkinId
                      : entry.avatarSkinId ?? entry.equippedSkin;

                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                          isMe
                            ? 'bg-amber-500/12 border-amber-400/60 shadow-[0_0_18px_rgba(245,158,11,0.16)]'
                            : rankPos === 1
                            ? 'bg-gradient-to-r from-amber-950/35 to-[#121622] border-amber-400/35'
                            : rankPos <= 3
                            ? 'bg-[#131724] border-white/12'
                            : 'bg-[#0D1018] border-white/8'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs font-extrabold shrink-0 ${
                              rankPos === 1
                                ? 'bg-amber-400 text-slate-950'
                                : rankPos === 2
                                ? 'bg-slate-300 text-slate-950'
                                : rankPos === 3
                                ? 'bg-amber-700 text-amber-100'
                                : 'bg-[#181C29] text-slate-400 border border-white/10'
                            }`}
                          >
                            {rankPos === 1 ? <Crown className="w-4 h-4" /> : `#${rankPos}`}
                          </div>

                          <GunAvatar skinId={entryAvatar} size="sm" active={isMe} />
                          <RankBadge tierId={tier.id} size="xs" />

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white truncate">
                                {entryName}
                              </span>
                              {isMe && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-[10px] font-bold text-amber-300 shrink-0">
                                  Bạn
                                </span>
                              )}
                              {!entry.isReal && (
                                <span className="text-[10px] font-medium text-slate-500 shrink-0">
                                  · Cao thủ mẫu
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {titleName} · {entry.rankedWins} trận thắng
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-right">
                          <span className={`text-xs font-bold hidden sm:inline ${tier.colorClass}`}>
                            {entry.rankName || tier.label}
                          </span>
                          <span className="font-mono tabular-nums text-sm font-extrabold text-amber-300 min-w-[74px]">
                            {entry.rankedPoints}đ
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Current Player Banner if guest or outside Top 10 */}
              {!isCurrentUserInTop10 && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#0B0D13] border border-amber-400/25 text-xs">
                  <div className="flex items-center gap-2.5">
                    <GunAvatar skinId={profile.avatarSkinId} size="sm" />
                    <RankBadge tierId={current.id} size="xs" />
                    <div>
                      <span className="font-bold text-white">{playerDisplayLabel}</span>
                      <span className="text-slate-400 ml-2 font-mono tabular-nums">
                        {current.label} · {rankedPoints}đ · {rankedWins}T / {rankedLosses}B
                      </span>
                    </div>
                  </div>
                  {!cloudSession && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAccountModal();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 font-bold transition-colors cursor-pointer"
                    >
                      Đăng nhập để lên BXH thật
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'HISTORY' && (
            <div className="space-y-4">
              {/* Win/Loss Analytics Summary */}
              <div className="p-4 rounded-xl bg-[#0B0D13] border border-white/10 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
                    <h3 className="text-sm font-bold text-white">
                      Phân Tích Tỷ Lệ Thắng / Thua Rank
                    </h3>
                  </div>

                  {recent5.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 mr-1">5 trận gần nhất:</span>
                      {recent5.map((rec) => (
                        <span
                          key={`form-${rec.id}`}
                          title={`${rec.opponentName}: ${rec.victory ? 'Thắng' : rec.rankProtected ? 'Bảo hộ' : 'Thua'} (${rec.pointsDelta >= 0 ? `+${rec.pointsDelta}` : rec.pointsDelta}đ)`}
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-[11px] font-extrabold border ${
                            rec.victory
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                              : rec.rankProtected
                              ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-200'
                              : 'bg-red-500/20 border-red-400/60 text-red-300'
                          }`}
                        >
                          {rec.victory ? 'T' : rec.rankProtected ? 'H' : 'B'}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4-column Analytics KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#131722] border border-white/8">
                    <div className="text-[11px] text-slate-400">Tỷ Lệ Thắng</div>
                    <div className="font-mono tabular-nums text-xl font-extrabold text-emerald-300 mt-0.5">
                      {winRatePct}%
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {rankedWins} Thắng · {rankedLosses} Thua
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#131722] border border-white/8">
                    <div className="text-[11px] text-slate-400">Tổng Trận Rank</div>
                    <div className="font-mono tabular-nums text-xl font-extrabold text-white mt-0.5">
                      {totalRanked}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-amber-300/90 mt-0.5">
                      Kỷ lục chuỗi: {profile.bestStreak}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#131722] border border-white/8">
                    <div className="text-[11px] text-slate-400">Điểm 5 Trận Gần Nhất</div>
                    <div
                      className={`font-mono tabular-nums text-xl font-extrabold mt-0.5 inline-flex items-center gap-1 ${
                        recentNetDelta > 0
                          ? 'text-emerald-300'
                          : recentNetDelta < 0
                          ? 'text-red-300'
                          : 'text-slate-200'
                      }`}
                    >
                      {recentNetDelta > 0 ? (
                        <TrendingUp className="w-4 h-4 shrink-0" />
                      ) : recentNetDelta < 0 ? (
                        <TrendingDown className="w-4 h-4 shrink-0" />
                      ) : null}
                      <span>
                        {recentNetDelta > 0 ? `+${recentNetDelta}đ` : `${recentNetDelta}đ`}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {recentWins}T · {recentLosses}B gần đây
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#131722] border border-white/8">
                    <div className="text-[11px] text-slate-400">Nhịp Độ Trung Bình</div>
                    <div className="font-mono tabular-nums text-xl font-extrabold text-sky-300 mt-0.5">
                      {avgShots} phát
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {totalRecentClutches} pha lật kèo
                    </div>
                  </div>
                </div>

                {/* Proportional Win / Loss Split Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-emerald-300 font-bold">
                      Thắng: {winRatePct}% ({rankedWins})
                    </span>
                    <span className="text-slate-400">
                      {totalRanked === 0
                        ? 'Chưa có dữ liệu đối đầu Rank'
                        : winRatePct >= 60
                        ? 'Phong độ áp đảo'
                        : winRatePct >= 45
                        ? 'Phong độ cân bằng'
                        : 'Cần điều chỉnh chiến thuật'}
                    </span>
                    <span className="text-red-300 font-bold">
                      Thua: {totalRanked > 0 ? 100 - winRatePct : 0}% ({rankedLosses})
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#191D29] overflow-hidden border border-white/8 flex">
                    {totalRanked > 0 ? (
                      <>
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300"
                          style={{ width: `${winRatePct}%` }}
                        />
                        <div
                          className="h-full bg-gradient-to-r from-red-600 to-rose-500 transition-all duration-300"
                          style={{ width: `${100 - winRatePct}%` }}
                        />
                      </>
                    ) : (
                      <div className="h-full w-full bg-slate-800/70" />
                    )}
                  </div>
                </div>
              </div>

              {/* Last 5 Ranked Matches List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="font-bold text-slate-200">
                    5 Trận Đấu Rank Gần Nhất
                  </span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    Hiển thị {recent5.length}/5 trận
                  </span>
                </div>

                {recent5.length === 0 ? (
                  <div className="py-10 px-4 rounded-xl bg-[#0B0D13] border border-white/8 text-center space-y-3">
                    <div className="mx-auto w-11 h-11 rounded-xl bg-amber-400/12 border border-amber-400/30 flex items-center justify-center text-amber-300">
                      <History className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        Chưa có lịch sử đối đầu Xếp Hạng
                      </div>
                      <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                        Hoàn thành một trận Đấu Xếp Hạng để hệ thống lưu lại kết quả, đối thủ và phân tích tỷ lệ thắng/thua của bạn.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onStartRanked}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Đấu Xếp Hạng Ngay</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recent5.map((match) => {
                      const usedSkin = getSkinMeta(match.equippedSkin);
                      return (
                        <div
                          key={match.id}
                          className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                            match.victory
                              ? 'bg-emerald-950/20 border-emerald-500/30'
                              : match.rankProtected
                              ? 'bg-indigo-950/25 border-indigo-400/35'
                              : 'bg-red-950/20 border-red-500/30'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <BossAvatar bossId={match.opponentBossId} size="sm" />

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                                    match.victory
                                      ? 'text-emerald-300'
                                      : match.rankProtected
                                      ? 'text-indigo-200'
                                      : 'text-red-300'
                                  }`}
                                >
                                  {match.victory ? (
                                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                                  ) : match.rankProtected ? (
                                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Swords className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {match.victory
                                      ? 'THẮNG'
                                      : match.rankProtected
                                      ? 'BẢO HỘ'
                                      : 'THUA'}
                                  </span>
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="font-bold text-sm text-white truncate">
                                  vs {match.opponentName}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-500" />
                                  <span>{formatMatchTimestamp(match.playedAt)}</span>
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-slate-300">
                                  {match.victory ? `Còn ${match.playerHpLeft} HP` : '0 HP'}
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {match.shotsTaken} phát bắn
                                </span>
                                {match.clutchPlays > 0 && (
                                  <>
                                    <span className="text-slate-600" aria-hidden="true">·</span>
                                    <span className="text-amber-300 font-semibold">
                                      Lật kèo x{match.clutchPlays}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 ml-auto">
                            <div className="hidden md:flex items-center gap-1.5 text-right">
                              <GunAvatar skinId={match.equippedSkin} size="xs" />
                              <span className="text-[11px] text-slate-400 max-w-[110px] truncate">
                                {usedSkin.name}
                              </span>
                            </div>

                            <div className="text-right min-w-[78px]">
                              <div
                                className={`font-mono tabular-nums text-sm font-extrabold ${
                                  match.pointsDelta > 0
                                    ? 'text-emerald-300'
                                    : match.rankProtected
                                    ? 'text-indigo-200'
                                    : 'text-red-300'
                                }`}
                              >
                                {match.pointsDelta > 0
                                  ? `+${match.pointsDelta}đ`
                                  : match.rankProtected
                                  ? '0đ (Bảo hộ)'
                                  : `${match.pointsDelta}đ`}
                              </div>
                              <div className="font-mono tabular-nums text-[11px] text-slate-400">
                                Tổng: {match.pointsAfter}đ
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'TIERS' && (
            <>
              {/* Current Rank Progress Strip */}
              <div className="p-4 rounded-xl bg-[#0B0D13] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 shrink-0">
                  <div className="text-xs text-slate-400">Bậc Hiện Tại Của Bạn</div>
                  <div className="flex items-center gap-2.5">
                    <span className={`font-[family-name:var(--font-display)] text-2xl font-extrabold ${current.colorClass}`}>
                      {current.label}
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-white">
                      {rankedPoints} điểm
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-xs text-slate-300">
                      {rankedWins} trận thắng Rank
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-[200px] max-w-md space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                    <span>{current.label}</span>
                    <span>
                      {current.nextTier
                        ? `Còn ${current.nextTier.minPoints - rankedPoints} điểm lên ${current.nextTier.label}`
                        : 'Đã đạt đỉnh cao nhất'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#191D29] overflow-hidden border border-white/8">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-red-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 7 Rank Tiers Ladder */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                {RANK_TIERS.map((tier) => {
                  const isCurrent = tier.id === current.id;
                  const isPassed = rankedPoints >= tier.minPoints && !isCurrent;

                  return (
                    <div
                      key={tier.id}
                      className={`relative flex flex-col items-center text-center p-3 rounded-xl border transition-colors ${
                        isCurrent
                          ? `${tier.bgClass} ${tier.borderClass} shadow-[0_0_20px_rgba(245,158,11,0.16)]`
                          : isPassed
                          ? 'bg-[#151924] border-white/15'
                          : 'bg-[#0C0E14] border-white/6 opacity-60'
                      }`}
                    >
                      <RankBadge tierId={tier.id} size="md" />
                      <div className={`font-[family-name:var(--font-display)] text-lg font-bold mt-2 ${tier.colorClass}`}>
                        {tier.label}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-slate-300 mt-0.5">
                        {tier.maxPoints ? `${tier.minPoints}–${tier.maxPoints}` : `${tier.minPoints}+`}
                      </div>
                      <div className="text-[11px] font-mono text-amber-400/90 mt-1.5">
                        +{tier.bonusCoinsOnWin} Xu
                      </div>

                      {isCurrent && (
                        <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Hiện tại
                        </div>
                      )}
                      {isPassed && (
                        <div className="mt-2 inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-400">
                          <Check className="w-3 h-3" />
                          <span>Đã qua</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer Rule & Play Action */}
        <div className="pt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            <div className="inline-flex items-center gap-2 text-red-300/90">
              <Shield className="w-4 h-4 text-red-400 shrink-0" />
              <span>Thể thức Xếp Hạng: Không biết trước đối thủ và khóa hoàn toàn vật phẩm hỗ trợ.</span>
            </div>
            {rankProtectionCards > 0 && (
              <span className="font-mono font-bold text-indigo-200">
                · Thẻ Bảo Hộ: {rankProtectionCards}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onStartRanked}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_20px_rgba(220,38,38,0.35)]"
          >
            <Swords className="w-4 h-4" />
            <span>Tìm Trận Xếp Hạng Ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
