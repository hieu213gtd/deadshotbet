import { Flame, Shield, Sparkles, Target, Timer, X } from 'lucide-react';
import { ALL_ITEM_TYPES, ITEM_METADATA } from '../data/gameConfig';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/82 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
    >
      <div className="relative w-full max-w-5xl rounded-2xl bg-[#10131C] border border-white/15 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
          <div>
            <h2
              id="rules-title"
              className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-white leading-none"
            >
              Luật Chơi Cốt Lõi & Các Chế Độ
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Nắm rõ 5 nguyên tắc sinh tử trên bàn cược trước khi bóp cò
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng luật chơi"
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-12 gap-6 text-slate-300">
          {/* LEFT: 5 Core Rules */}
          <div className="col-span-7 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#161A26] border border-white/8 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Target className="w-3.5 h-3.5" />
                  <span>1. Ẩn Số Lượng Đạn</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Mỗi lượt nạp chỉ hiện <strong>tổng số viên đạn</strong> trong ổ, giữ bí mật hoàn toàn số Đạn Nổ (Đỏ) và Đạn Xịt (Xanh). Hãy đếm vỏ đạn đã bắn hoặc dùng Kính Lúp.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#161A26] border border-white/8 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>2. Bắn Bản Thân Trúng Xịt</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Liều lĩnh tự bóp cò trúng <strong>Đạn Xịt</strong> giúp bạn an toàn, <strong>giữ lượt bắn liên tiếp</strong> và tích chuỗi nhân phẩm mở danh hiệu! (Trúng Nổ tự mất máu).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#161A26] border border-white/8 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <Timer className="w-3.5 h-3.5" />
                  <span>3. Phạt Bắn Hụt & Hết 10 Giây</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Bắn Đạn Xịt vào địch sẽ <strong>mất lượt ngay</strong> (hoặc mất 1 HP nếu đang Cược Gấp Đôi). Hết <strong>10 giây</strong> đếm ngược, súng tự cướp cò vào chính bạn!
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#161A26] border border-white/8 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300">
                  <Flame className="w-3.5 h-3.5" />
                  <span>4. Cược Gấp Đôi (All-In)</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Bật 1 lần/vòng trước khi bắn đối thủ: trúng Đạn Nổ gây <strong>2 sát thương</strong>, nhưng nếu bắn ra Đạn Xịt (hụt) sẽ <strong>tự mất 1 HP</strong> vì đoán sai.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#191217] border border-red-400/25 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-300">
                <Shield className="w-3.5 h-3.5" />
                <span>5. Đấu Xếp Hạng & Các Chế Độ Mở Rộng</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                <strong className="text-white">Đấu Xếp Hạng:</strong> Đối thủ bí ẩn, <strong>cấm toàn bộ vật phẩm & nội tại</strong> và <strong>không được hồi sinh</strong> khi thua.{' '}
                <strong className="text-amber-300">Bảng Cược Cao:</strong> Đặt cược Xu theo bàn VIP mở khóa theo Rank, thắng ăn lớn và không hồi sinh.{' '}
                <strong className="text-emerald-300">Sinh Tồn Vô Tận:</strong> 4 HP không tự hồi đầy máu qua các vòng.{' '}
                <strong className="text-purple-300">Đạn Biến Dị:</strong> Thêm Đạn Tím (Đảo ngược HP 2 bên) và Đạn Xanh Lá (Hồi +1 HP).
              </p>
            </div>
          </div>

          {/* RIGHT: 5 Tactical Items */}
          <div className="col-span-5 flex flex-col justify-between space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Vật Phẩm Chiến Thuật (Khóa ở Xếp Hạng)
            </h3>
            <div className="space-y-2 flex-1">
              {ALL_ITEM_TYPES.map((type) => {
                const meta = ITEM_METADATA[type];
                return (
                  <div
                    key={type}
                    className="px-3.5 py-2.5 rounded-xl bg-[#161A26] border border-white/8"
                  >
                    <div className={`font-bold text-xs ${meta.accentClass}`}>{meta.name}</div>
                    <div className="text-[11px] text-slate-300 mt-0.5">{meta.shortDesc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Mẹo: Dùng phím tắt <strong className="font-mono text-white">[1]</strong> Bắn Đối Thủ, <strong className="font-mono text-white">[2]</strong> Bắn Bản Thân khi chơi trên máy tính.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 transition-colors cursor-pointer"
          >
            Đã Hiểu, Vào Chiến!
          </button>
        </div>
      </div>
    </div>
  );
}
