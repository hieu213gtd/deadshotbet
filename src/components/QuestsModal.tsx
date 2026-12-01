import { Award, Calendar, Check, Clock, Coins, Gift, Lock, Sparkles, Trophy, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { ACHIEVEMENTS, DAILY_QUEST_POOL, WEEKLY_QUESTS } from '../data/questsConfig';
import { AchievementId, DailyQuestId, PlayerProfile, WeeklyQuestId } from '../types/game';

interface QuestsModalProps {
  open: boolean;
  profile: PlayerProfile;
  onClose: () => void;
  onClaimDailyQuest: (questId: DailyQuestId) => void;
  onClaimDailyChest: (tier: 3 | 5) => void;
  onClaimWeeklyQuest: (questId: WeeklyQuestId) => void;
  onClaimAchievement: (achId: AchievementId) => void;
}

export function QuestsModal({
  open,
  profile,
  onClose,
  onClaimDailyQuest,
  onClaimDailyChest,
  onClaimWeeklyQuest,
  onClaimAchievement,
}: QuestsModalProps) {
  const [activeTab, setActiveTab] = useState<'DAILY' | 'WEEKLY' | 'ACHIEVEMENTS'>('DAILY');

  const qs = profile.questState;

  const dailySummary = useMemo(() => {
    let completedCount = 0;
    let hasUnclaimed = false;
    for (const q of qs.dailyQuests) {
      const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
      if (!def) continue;
      if (q.progress >= def.target) {
        completedCount += 1;
        if (!q.claimed) hasUnclaimed = true;
      }
    }
    const chest3Ready = completedCount >= 3 && !qs.dailyChest3Claimed;
    const chest5Ready = completedCount >= 5 && !qs.dailyChest5Claimed;
    return {
      completedCount,
      hasUnclaimed: hasUnclaimed || chest3Ready || chest5Ready,
      chest3Ready,
      chest5Ready,
    };
  }, [qs.dailyChest3Claimed, qs.dailyChest5Claimed, qs.dailyQuests]);

  const weeklyHasUnclaimed = useMemo(
    () =>
      WEEKLY_QUESTS.some(
        (w) => (qs.weeklyProgress[w.id] ?? 0) >= w.target && !qs.weeklyClaimed[w.id]
      ),
    [qs.weeklyClaimed, qs.weeklyProgress]
  );

  const achHasUnclaimed = useMemo(
    () =>
      qs.unlockedAchievements.some((id) => !qs.claimedAchievements.includes(id)),
    [qs.claimedAchievements, qs.unlockedAchievements]
  );

  const daysUntilWeeklyReset = useMemo(() => {
    const remainingMs = Math.max(0, qs.weeklyResetAt + 7 * 86400_000 - Date.now());
    const days = Math.ceil(remainingMs / 86400_000);
    return Math.max(1, Math.min(7, days));
  }, [qs.weeklyResetAt]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/84 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quests-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-5xl max-h-[650px] flex flex-col rounded-2xl bg-[#0E1119]/98 border border-amber-400/25 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.95)]"
      >
        {/* Header + 3 Tabs */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <h2
                id="quests-modal-title"
                className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-white leading-none"
              >
                Hệ Thống Nhiệm Vụ & Thành Tựu
              </h2>
              <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                Hoàn thành thử thách mỗi ngày & tích lũy cột mốc trọn đời để nhận Xu và Danh Hiệu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 3-Tab Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#161A26] border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('DAILY')}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'DAILY'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Nhiệm Vụ Ngày</span>
                {dailySummary.hasUnclaimed && (
                  <span className="w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0E1119]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('WEEKLY')}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'WEEKLY'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Nhiệm Vụ Tuần</span>
                {weeklyHasUnclaimed && (
                  <span className="w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0E1119]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ACHIEVEMENTS')}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'ACHIEVEMENTS'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Thành Tựu ({qs.unlockedAchievements.length}/{ACHIEVEMENTS.length})</span>
                {achHasUnclaimed && (
                  <span className="w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0E1119]" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng nhiệm vụ"
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pt-4 pr-1">
          {/* TAB 1: DAILY QUESTS + 3/5 & 5/5 MILESTONE CHESTS */}
          {activeTab === 'DAILY' && (
            <div className="space-y-4">
              {/* Top Daily Chest Milestone Progress Bar */}
              <div className="p-4 rounded-xl bg-[#131723] border border-amber-400/25 flex items-center justify-between gap-6">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="font-bold text-amber-300">
                      Tiến Độ Quà Ngày ({dailySummary.completedCount}/5 nhiệm vụ)
                    </span>
                    <span className="text-slate-400">Làm mới mỗi ngày mới</span>
                  </div>

                  <div className="relative h-3 rounded-full bg-[#090B10] border border-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
                      style={{ width: `${Math.min(100, (dailySummary.completedCount / 5) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Silver Chest (3/5) + Gold Chest (5/5) */}
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={!dailySummary.chest3Ready}
                    onClick={() => onClaimDailyChest(3)}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-all ${
                      qs.dailyChest3Claimed
                        ? 'bg-[#11151F] border-emerald-500/35 text-emerald-400 cursor-default'
                        : dailySummary.chest3Ready
                        ? 'bg-slate-200/15 border-slate-200 hover:bg-slate-200/25 text-white cursor-pointer shadow-[0_0_20px_rgba(226,232,240,0.3)]'
                        : 'bg-[#0B0D14] border-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Gift className="w-5 h-5 text-slate-200 shrink-0" />
                    <div>
                      <div className="text-xs font-bold leading-none">Rương Bạc (3/5)</div>
                      <div className="font-mono tabular-nums text-[11px] text-amber-300 mt-1">
                        {qs.dailyChest3Claimed ? 'Đã nhận' : '+99 Xu'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!dailySummary.chest5Ready}
                    onClick={() => onClaimDailyChest(5)}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-all ${
                      qs.dailyChest5Claimed
                        ? 'bg-[#11151F] border-emerald-500/35 text-emerald-400 cursor-default'
                        : dailySummary.chest5Ready
                        ? 'bg-amber-400/20 border-amber-300 hover:bg-amber-400/30 text-amber-100 cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.4)]'
                        : 'bg-[#0B0D14] border-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Gift className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold leading-none">Rương Vàng (5/5)</div>
                      <div className="font-mono tabular-nums text-[11px] text-amber-300 mt-1">
                        {qs.dailyChest5Claimed ? 'Đã nhận' : '+247 Xu'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 5 Daily Quest Rows */}
              <div className="grid grid-cols-1 gap-2.5">
                {qs.dailyQuests.map((q) => {
                  const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
                  if (!def) return null;
                  const done = q.progress >= def.target;
                  const pct = Math.min(100, Math.round((q.progress / def.target) * 100));

                  return (
                    <div
                      key={q.id}
                      className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border ${
                        q.claimed
                          ? 'bg-[#0B0E14] border-white/6 opacity-70'
                          : done
                          ? 'bg-[#161B29] border-amber-400/55'
                          : 'bg-[#121520] border-white/10'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-[family-name:var(--font-display)] text-lg font-bold text-white">
                            {def.title}
                          </span>
                          <span className="text-xs text-slate-400">· {def.desc}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <div className="w-56 h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
                            <div
                              className={`h-full transition-all ${
                                done ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-300">
                            {Math.min(q.progress, def.target)}/{def.target}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-sm font-bold text-amber-300">
                          <Coins className="w-4 h-4" />+{def.rewardCoins}
                        </span>

                        {q.claimed ? (
                          <span className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã nhận</span>
                          </span>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => onClaimDailyQuest(q.id)}
                            className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.35)]"
                          >
                            Nhận Quà
                          </button>
                        ) : (
                          <span className="px-4 py-2 text-xs font-semibold text-slate-500 bg-[#0B0D14] border border-white/8 rounded-lg">
                            Đang làm
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: WEEKLY QUESTS (5 BIG CHALLENGES) */}
          {activeTab === 'WEEKLY' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#131723] border border-sky-400/20 text-xs">
                <span className="font-semibold text-sky-300">
                  5 Thử Thách Tuần · Phần thưởng Xu cực lớn cho người chơi chăm chỉ
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  Tự làm mới sau {daysUntilWeeklyReset} ngày
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {WEEKLY_QUESTS.map((w) => {
                  const prog = qs.weeklyProgress[w.id] ?? 0;
                  const claimed = Boolean(qs.weeklyClaimed[w.id]);
                  const done = prog >= w.target;
                  const pct = Math.min(100, Math.round((prog / w.target) * 100));

                  return (
                    <div
                      key={w.id}
                      className={`flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl border ${
                        claimed
                          ? 'bg-[#0B0E14] border-white/6 opacity-70'
                          : done
                          ? 'bg-[#161B29] border-sky-400/55'
                          : 'bg-[#121520] border-white/10'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-[family-name:var(--font-display)] text-lg font-bold text-white">
                            {w.title}
                          </span>
                          <span className="text-xs text-slate-400">· {w.desc}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <div className="w-64 h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
                            <div
                              className={`h-full transition-all ${
                                done ? 'bg-emerald-400' : 'bg-sky-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-300">
                            {Math.min(prog, w.target)}/{w.target}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-sm font-bold text-amber-300">
                          <Coins className="w-4 h-4" />+{w.rewardCoins}
                        </span>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã nhận</span>
                          </span>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => onClaimWeeklyQuest(w.id)}
                            className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.35)]"
                          >
                            Nhận +{w.rewardCoins} Xu
                          </button>
                        ) : (
                          <span className="px-4 py-2 text-xs font-semibold text-slate-500 bg-[#0B0D14] border border-white/8 rounded-lg">
                            Đang cày
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: 10 LIFETIME ACHIEVEMENTS */}
          {activeTab === 'ACHIEVEMENTS' && (
            <div className="grid grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const { current, target } = ach.getProgress(profile);
                const unlocked = qs.unlockedAchievements.includes(ach.id) || current >= target;
                const claimed = qs.claimedAchievements.includes(ach.id);
                const pct = Math.min(100, Math.round((current / target) * 100));

                return (
                  <div
                    key={ach.id}
                    className={`flex flex-col justify-between p-4 rounded-xl border ${
                      claimed
                        ? 'bg-[#0C0F16] border-emerald-500/30'
                        : unlocked
                        ? 'bg-[#171C2B] border-amber-400/65 shadow-[0_0_22px_rgba(245,158,11,0.16)]'
                        : 'bg-[#10131C] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                          style={{
                            backgroundColor: unlocked ? `${ach.badgeColor}26` : 'rgba(255,255,255,0.04)',
                            color: unlocked ? ach.badgeColor : '#64748B',
                          }}
                        >
                          {unlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                        </div>

                        <div>
                          <div className="font-[family-name:var(--font-display)] text-lg font-extrabold text-white leading-tight">
                            {ach.title}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{ach.desc}</div>
                        </div>
                      </div>

                      <span className="font-mono tabular-nums text-xs font-bold text-slate-300 shrink-0">
                        {current}/{target}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      <div className="h-1.5 w-full rounded-full bg-black/60 overflow-hidden border border-white/10">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: unlocked ? '#34D399' : ach.badgeColor,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                          <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                            <Coins className="w-3.5 h-3.5" />+{ach.rewardCoins}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                            <Sparkles className="w-3.5 h-3.5" />
                            Danh hiệu: {ach.rewardTitleName}
                          </span>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã sở hữu</span>
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => onClaimAchievement(ach.id)}
                            className="px-3.5 py-1.5 text-[11px] font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer shrink-0"
                          >
                            Nhận Quà
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                            Chưa đạt
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
