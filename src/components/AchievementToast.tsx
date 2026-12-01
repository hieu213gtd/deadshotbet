import { Award, Coins, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AchievementDef } from '../data/questsConfig';

interface AchievementToastProps {
  achievements: AchievementDef[];
  onDismiss: (id: AchievementDef['id']) => void;
  onOpenQuests: () => void;
}

export function AchievementToast({
  achievements,
  onDismiss,
  onOpenQuests,
}: AchievementToastProps) {
  return (
    <div className="absolute top-20 right-6 z-[70] flex flex-col gap-2.5 pointer-events-none max-w-sm">
      <AnimatePresence>
        {achievements.map((ach) => (
          <motion.div
            key={ach.id}
            initial={{ opacity: 0, x: 48, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 36, scale: 0.94 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl bg-[#10131C]/95 border border-amber-400/55 shadow-[0_18px_48px_rgba(0,0,0,0.88)] backdrop-blur-md"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
              style={{ backgroundColor: `${ach.badgeColor}24`, color: ach.badgeColor }}
            >
              <Award className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Mở Khóa Thành Tựu Mới
              </div>
              <div className="font-[family-name:var(--font-display)] text-lg font-extrabold text-white leading-tight truncate mt-0.5">
                {ach.title}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-300 mt-1">
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                  <Coins className="w-3 h-3" />+{ach.rewardCoins} Xu
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-sky-300 truncate">{ach.rewardTitleName}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDismiss(ach.id);
                  onOpenQuests();
                }}
                className="mt-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 underline underline-offset-2 cursor-pointer"
              >
                Vào Nhiệm Vụ nhận quà ngay
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(ach.id)}
              aria-label="Đóng thông báo thành tựu"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
