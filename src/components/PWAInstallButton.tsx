import { Download, Share, X } from 'lucide-react';
import { motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { canInstall, showIOSInstructions, setShowIOSInstructions, triggerInstall } =
    usePWAInstall();

  if (!canInstall) return null;

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.95 }}
        onClick={triggerInstall}
        title="Cài đặt Ván Cược Định Mệnh lên màn hình chính (Chạy toàn màn hình)"
        className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 font-bold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'h-9 px-3 text-xs' : 'h-11 px-4 text-xs'
        }`}
      >
        <Download className="w-4 h-4 text-emerald-300 shrink-0" />
        <span>{compact ? 'Cài App' : 'Cài Đặt App'}</span>
      </motion.button>

      {showIOSInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-sm rounded-2xl bg-[#11151F] border border-amber-400/45 p-5 shadow-2xl space-y-3 text-left">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white">
                Cài Vào Màn Hình Chính
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSInstructions(false)}
                aria-label="Đóng hướng dẫn"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Trên iPhone/iPad (Safari), hãy thêm game vào màn hình chính để chạy toàn màn hình không thanh địa chỉ:
            </p>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside">
              <li>
                Nhấn nút{' '}
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 font-semibold text-amber-300">
                  <Share className="w-3 h-3" /> Chia sẻ
                </span>{' '}
                ở thanh công cụ Safari.
              </li>
              <li>
                Chọn <strong className="text-emerald-300">Thêm vào MH chính</strong> (Add to Home Screen).
              </li>
              <li>Mở biểu tượng ngoài màn hình chính để chơi chế độ toàn màn hình.</li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
