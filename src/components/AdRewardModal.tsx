import { CheckCircle2, Coins, Disc3, HeartPulse, Play, ShieldAlert, Tv, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export interface AdRequest {
  purpose: 'COINS' | 'REVIVE' | 'WHEEL_SPIN';
  rewardCoins?: number;
  skinName?: string;
}

interface AdRewardModalProps {
  request: AdRequest | null;
  onComplete: (request: AdRequest) => void;
  onCancel: () => void;
}

const AD_DURATION_SECONDS = 5;
const ADSENSE_CLIENT_ID = 'ca-pub-3539148302985243';

export function AdRewardModal({ request, onComplete, onCancel }: AdRewardModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!request) {
      setPlaying(false);
      setSecondsLeft(AD_DURATION_SECONDS);
      return;
    }
    setPlaying(true);
    setSecondsLeft(AD_DURATION_SECONDS);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Safe fallback when ad script is blocked or running in sandbox test mode
    }
  }, [request]);

  useEffect(() => {
    if (!request || !playing || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, request, secondsLeft]);

  if (!request) return null;

  const isFinished = secondsLeft <= 0;
  const progressPct = Math.round(((AD_DURATION_SECONDS - secondsLeft) / AD_DURATION_SECONDS) * 100);
  const coinReward = request.rewardCoins ?? 74;

  return (
    <div
      className="absolute inset-0 z-[65] flex items-center justify-center p-6 bg-black/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-lg rounded-2xl bg-[#0E1118] border border-amber-400/40 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.95)] space-y-5"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Tv className="w-4 h-4 shrink-0" />
            <span>Quảng Cáo Tài Trợ · Test Mode</span>
          </div>

          <button
            type="button"
            onClick={onCancel}
            title="Hủy quảng cáo (không nhận thưởng)"
            aria-label="Hủy quảng cáo"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Google AdSense Test Container + Fallback Preview */}
        <div className="relative min-h-[210px] rounded-xl overflow-hidden bg-[radial-gradient(circle_at_30%_30%,rgba(245,158,11,0.22)_0%,rgba(15,23,42,0.92)_60%,#06080E_100%)] border border-white/12 flex flex-col items-center justify-center p-5 pb-14 text-center">
          {/* AdSense Test Unit (data-adtest="on") */}
          <ins
            className="adsbygoogle block w-full max-h-[110px] overflow-hidden"
            data-ad-client={ADSENSE_CLIENT_ID}
            data-ad-format="auto"
            data-full-width-responsive="true"
            data-adtest="on"
          />

          <motion.div
            animate={isFinished ? { scale: 1 } : { scale: [1, 1.07, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 1.5, repeat: isFinished ? 0 : Infinity }}
            className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center text-amber-300 mb-2.5"
          >
            {isFinished ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            ) : request.purpose === 'REVIVE' ? (
              <HeartPulse className="w-6 h-6 text-rose-400" />
            ) : request.purpose === 'WHEEL_SPIN' ? (
              <Disc3 className="w-6 h-6 text-amber-300 animate-spin" />
            ) : (
              <Play className="w-6 h-6 fill-current" />
            )}
          </motion.div>

          <h2
            id="ad-modal-title"
            className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white"
          >
            {isFinished
              ? 'Đã Hoàn Thành QC Thử Nghiệm!'
              : request.purpose === 'REVIVE'
              ? 'Đang Chiếu QC Thử Hồi Sinh (2 HP)...'
              : request.purpose === 'WHEEL_SPIN'
              ? 'Đang Chiếu QC Thử (+1 Lượt Quay)...'
              : `Đang Chiếu QC Thử (+${coinReward} Xu)...`}
          </h2>

          <p className="text-xs text-slate-300 mt-1 max-w-sm">
            {request.purpose === 'REVIVE'
              ? 'Trợ giúp hồi sinh khẩn cấp giữ lại nhịp đấu (chỉ áp dụng ngoài chế độ Xếp Hạng).'
              : request.purpose === 'WHEEL_SPIN'
              ? 'Xem hết 5 giây để nhận ngay +1 lượt quay Vòng Quay May Mắn.'
              : request.skinName
              ? `Hỗ trợ thêm Xu để bạn mở khóa ${request.skinName} trong Kho Vũ Khí.`
              : 'Xem hết 5 giây để nhận thưởng Xu trực tiếp vào ví.'}
          </p>

          <div className="mt-2 font-mono text-[10px] text-amber-200/75">
            AdSense Test ({ADSENSE_CLIENT_ID} · data-adtest=&quot;on&quot;)
          </div>

          {/* Bottom Sponsor Progress Strip */}
          <div className="absolute inset-x-0 bottom-0 p-3 bg-black/55 backdrop-blur-sm space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-300">
              <span>{isFinished ? 'Phần thưởng đã sẵn sàng' : 'Vui lòng chờ hết quảng cáo thử...'}</span>
              <span className={isFinished ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                {isFinished ? '0s' : `${secondsLeft}s`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isFinished ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Reward Summary & Action */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
            {request.purpose === 'REVIVE' ? (
              <>
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
                <span>Phần thưởng: Hồi sinh ngay với 2 HP</span>
              </>
            ) : request.purpose === 'WHEEL_SPIN' ? (
              <>
                <Disc3 className="w-4 h-4 text-amber-400" />
                <span>Phần thưởng: +1 Lượt Quay May Mắn</span>
              </>
            ) : (
              <>
                <Coins className="w-4 h-4 text-amber-400" />
                <span>Phần thưởng: +{coinReward} Xu</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-xs font-semibold text-slate-300 bg-[#171B26] hover:bg-[#1F2433] border border-white/10 rounded-xl transition-colors cursor-pointer"
            >
              Đóng
            </button>

            <button
              type="button"
              disabled={!isFinished}
              onClick={() => onComplete(request)}
              className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-colors ${
                isFinished
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer shadow-[0_0_24px_rgba(16,185,129,0.35)]'
                  : 'bg-[#1A1E29] text-slate-500 border border-white/8 cursor-not-allowed'
              }`}
            >
              {isFinished
                ? request.purpose === 'REVIVE'
                  ? 'Hồi Sinh Ngay!'
                  : request.purpose === 'WHEEL_SPIN'
                  ? 'Nhận +1 Lượt Quay'
                  : `Nhận +${coinReward} Xu`
                : `Chờ ${secondsLeft}s...`}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
