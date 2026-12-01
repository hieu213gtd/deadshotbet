import { Coins, Crown, Lock, Skull, Swords, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { BOSSES } from '../data/gameConfig';
import { BossConfig } from '../types/game';
import { BossAvatar } from './BossAvatar';

interface CampaignMapModalProps {
  open: boolean;
  highestUnlockedStage: number;
  onClose: () => void;
  onSelectStage: (stageNumber: number) => void;
}

type ChapterFilter = 'ALL' | 1 | 2 | 3;

const CHAPTER_META: Record<
  1 | 2 | 3,
  { title: string; rangeLabel: string; majorStage: number; accent: string }
> = {
  1: {
    title: 'Chương I · Sòng Ngầm Đen Tối',
    rangeLabel: 'Ải 1 – 10',
    majorStage: 10,
    accent: 'text-amber-300 border-amber-400/35 bg-amber-500/8',
  },
  2: {
    title: 'Chương II · Đế Chế Hoang Tàn',
    rangeLabel: 'Ải 11 – 20',
    majorStage: 20,
    accent: 'text-sky-300 border-sky-400/35 bg-sky-500/8',
  },
  3: {
    title: 'Chương III · Đỉnh Hư Vô',
    rangeLabel: 'Ải 21 – 30',
    majorStage: 30,
    accent: 'text-rose-300 border-rose-400/35 bg-rose-500/8',
  },
};

function getBossChapter(boss: BossConfig): 1 | 2 | 3 {
  if (boss.chapter) return boss.chapter;
  if (boss.stage <= 10) return 1;
  if (boss.stage <= 20) return 2;
  return 3;
}

export function CampaignMapModal({
  open,
  highestUnlockedStage,
  onClose,
  onSelectStage,
}: CampaignMapModalProps) {
  const [chapterFilter, setChapterFilter] = useState<ChapterFilter>('ALL');

  const majorBosses = useMemo(
    () => BOSSES.filter((b) => b.isMajorBoss || b.stage === 10 || b.stage === 20 || b.stage === 30),
    []
  );

  const visibleChapters = useMemo((): Array<1 | 2 | 3> => {
    if (chapterFilter === 'ALL') return [1, 2, 3];
    return [chapterFilter];
  }, [chapterFilter]);

  if (!open) return null;

  const totalStages = BOSSES.length;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/84 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-map-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-5xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0D1017]/98 border border-amber-400/25 p-4 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.92)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="campaign-map-title"
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-white tracking-wide leading-none"
              >
                Bản Đồ Chinh Phục {totalStages} Ải
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/40 font-mono text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                3 Ải Lớn: 10 · 20 · 30
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1.5 font-mono tabular-nums">
              Đã mở khóa: {highestUnlockedStage}/{totalStages} · Thắng từng ải để mở khóa 3 Đại Trùm Định Mệnh
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Đóng bản đồ ${totalStages} ải`}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chapter Filter + 3 Major Bosses Milestone Strip */}
        <div className="py-3 border-b border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              { id: 'ALL', label: `Tất cả (${totalStages})` },
              { id: 1, label: 'Chương I (1–10)' },
              { id: 2, label: 'Chương II (11–20)' },
              { id: 3, label: 'Chương III (21–30)' },
            ] as const).map((tab) => {
              const active = chapterFilter === tab.id;
              return (
                <button
                  key={String(tab.id)}
                  type="button"
                  onClick={() => setChapterFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.28)]'
                      : 'bg-[#141824] text-slate-300 border border-white/10 hover:border-amber-400/40 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {majorBosses.map((mb) => {
              const unlocked = mb.stage <= highestUnlockedStage;
              const cleared = mb.stage < highestUnlockedStage;
              return (
                <button
                  key={mb.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onSelectStage(mb.stage)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono tabular-nums font-bold transition-colors ${
                    cleared
                      ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer'
                      : unlocked
                      ? 'bg-rose-500/18 border-rose-400/60 text-rose-200 hover:bg-rose-500/28 cursor-pointer'
                      : 'bg-[#10131C] border-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {mb.stage === 30 ? (
                    <Skull className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Crown className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    Ải Lớn {mb.stage}: {mb.name}
                    {cleared ? ' ✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Chapters & 30-Stage Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto py-3.5 pr-1 space-y-5">
          {visibleChapters.map((chap) => {
            const meta = CHAPTER_META[chap];
            const chapterBosses = BOSSES.filter((b) => getBossChapter(b) === chap);

            return (
              <section key={chap} className="space-y-2.5">
                <div
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border ${meta.accent}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-[family-name:var(--font-display)] text-base sm:text-lg font-extrabold tracking-wide text-white">
                      {meta.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
                    <span>{meta.rangeLabel}</span>
                    <span className="text-white/30">·</span>
                    <span className="text-rose-300">Trùm Lớn: Ải {meta.majorStage}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                  {chapterBosses.map((boss) => {
                    const isUnlocked = boss.stage <= highestUnlockedStage;
                    const isCurrent = boss.stage === highestUnlockedStage;
                    const isCleared = boss.stage < highestUnlockedStage;
                    const isMajor =
                      Boolean(boss.isMajorBoss) ||
                      boss.stage === 10 ||
                      boss.stage === 20 ||
                      boss.stage === 30;

                    return (
                      <motion.button
                        key={boss.id}
                        type="button"
                        disabled={!isUnlocked}
                        whileHover={isUnlocked ? { y: -3, scale: 1.02 } : undefined}
                        whileTap={isUnlocked ? { scale: 0.97 } : undefined}
                        onClick={() => isUnlocked && onSelectStage(boss.stage)}
                        className={`relative flex flex-col justify-between p-3 rounded-xl border text-left transition-all ${
                          isMajor && isUnlocked
                            ? isCurrent
                              ? 'bg-gradient-to-b from-rose-600/28 via-amber-500/15 to-[#14121D] border-amber-300/85 shadow-[0_0_28px_rgba(244,63,94,0.3)] cursor-pointer'
                              : 'bg-gradient-to-b from-rose-500/18 to-[#121620] border-rose-400/60 hover:border-amber-300/80 cursor-pointer'
                            : isMajor
                            ? 'bg-gradient-to-b from-rose-950/35 to-[#090B10] border-rose-500/25 opacity-60 cursor-not-allowed'
                            : isCurrent
                            ? 'bg-gradient-to-b from-amber-500/18 to-[#131722] border-amber-400/75 shadow-[0_0_24px_rgba(245,158,11,0.22)] cursor-pointer'
                            : isCleared
                            ? 'bg-[#121620] border-emerald-400/35 hover:border-emerald-300/65 hover:bg-[#171C29] cursor-pointer'
                            : 'bg-[#090B10] border-white/6 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {isMajor && (
                          <div className="mb-2 flex items-center justify-between gap-1 px-2 py-0.5 rounded-md bg-rose-500/22 border border-rose-400/45 text-[10px] font-mono font-extrabold uppercase tracking-wider text-rose-200">
                            <span className="inline-flex items-center gap-1">
                              {boss.stage === 30 ? (
                                <Skull className="w-3 h-3 text-rose-300" />
                              ) : (
                                <Crown className="w-3 h-3 text-amber-300" />
                              )}
                              <span>Ải Lớn {boss.stage}</span>
                            </span>
                            <span className="text-amber-300">BOSS</span>
                          </div>
                        )}

                        <div className="flex items-start justify-between gap-2">
                          <div className="relative">
                            <BossAvatar bossId={boss.id} size="sm" />
                            {!isUnlocked && (
                              <div className="absolute inset-0 rounded-xl bg-black/72 flex items-center justify-center">
                                <Lock className="w-4 h-4 text-slate-300" />
                              </div>
                            )}
                          </div>

                          <span
                            className={`font-mono tabular-nums text-[11px] font-bold ${
                              isCurrent
                                ? 'text-amber-300'
                                : isCleared
                                ? 'text-emerald-400'
                                : isMajor
                                ? 'text-rose-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {isCleared ? `Ải ${boss.stage} ✓` : `Ải ${boss.stage}`}
                          </span>
                        </div>

                        <div className="mt-2">
                          <div className="font-[family-name:var(--font-display)] text-base sm:text-[17px] font-bold text-white truncate leading-tight">
                            {boss.name}
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1">
                            <span>
                              {boss.maxHp} HP · {boss.itemsPerReload} đồ
                            </span>
                            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                              <Coins className="w-3 h-3" />
                              +{boss.rewardCoins}
                            </span>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer Quick Action */}
        <div className="pt-3 flex items-center justify-between gap-3 border-t border-white/10 shrink-0">
          <span className="text-xs text-slate-400 truncate">
            Chọn bất kỳ ải đã mở khóa để vào bàn cược ngay · Đại trùm tại Ải 10, 20 & 30.
          </span>
          <button
            type="button"
            onClick={() => onSelectStage(highestUnlockedStage)}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)] shrink-0 whitespace-nowrap"
          >
            <Swords className="w-4 h-4" />
            <span>
              Đánh Ngay Ải {highestUnlockedStage}/{totalStages}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
