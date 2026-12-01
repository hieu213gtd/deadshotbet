import { Check, Copy, Cpu, Radio, Users, X } from 'lucide-react';
import { useState } from 'react';
import { SoloRoomConfig } from '../types/game';
import { generateRoomCode, readRoomState } from '../utils/roomSync';

interface SoloRoomModalProps {
  open: boolean;
  onClose: () => void;
  onStartSolo: (config: SoloRoomConfig) => void;
}

export function SoloRoomModal({ open, onClose, onStartSolo }: SoloRoomModalProps) {
  const [tab, setTab] = useState<'CREATE' | 'JOIN'>('CREATE');
  const [roomCode, setRoomCode] = useState<string>(() => generateRoomCode());
  const [copied, setCopied] = useState(false);

  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');

  if (!open) return null;

  const handleRegenerateCode = () => {
    setRoomCode(generateRoomCode());
    setCopied(false);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinInput.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length !== 4) {
      setJoinError('Vui lòng nhập đủ mã phòng gồm 4 chữ số.');
      return;
    }
    setJoinError('');

    // Check if an active room exists in localStorage across tabs
    const existing = readRoomState(cleaned);
    if (existing && existing.hostJoined) {
      onStartSolo({ roomCode: cleaned, subMode: 'SYNC_GUEST' });
    } else {
      // Valid 4-digit room code fallback -> smart simulated solo room opponent
      onStartSolo({ roomCode: cleaned, subMode: 'SIMULATED' });
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="solo-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#12151E] border border-white/15 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
          <div>
            <h2
              id="solo-modal-title"
              className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-white"
            >
              Đấu Solo 1vs1 (Tạo & Vào Phòng)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Chơi chung 1 máy (Pass & Play), đồng bộ 2 tab bằng mã 4 số hoặc đấu phòng mô phỏng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng Solo"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Mode Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#0B0D12] border border-white/10 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('CREATE')}
            className={`py-2.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              tab === 'CREATE'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Tạo Phòng Mới
          </button>
          <button
            type="button"
            onClick={() => setTab('JOIN')}
            className={`py-2.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              tab === 'JOIN'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Nhập Mã Phòng (4 Số)
          </button>
        </div>

        {tab === 'CREATE' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-[#0B0D13] border border-white/10">
              <div>
                <div className="text-xs text-slate-400">Mã Phòng 4 Số Của Bạn</div>
                <div className="font-mono tabular-nums text-4xl font-extrabold tracking-[0.22em] text-amber-400 mt-1">
                  {roomCode}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#1B202E] hover:bg-[#252C3F] border border-white/15 rounded-lg transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Đã Copy!' : 'Copy Mã'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateCode}
                  className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#141720] border border-white/10 rounded-lg transition-colors cursor-pointer"
                >
                  Đổi Mã
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => onStartSolo({ roomCode, subMode: 'PASS_PLAY' })}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#181D29] hover:bg-[#202636] border border-sky-400/40 text-left transition-colors cursor-pointer"
              >
                <Users className="w-5 h-5 text-sky-400" />
                <div>
                  <div className="text-sm font-bold text-white">Chơi Chung 1 Máy</div>
                  <div className="text-xs text-slate-400 mt-0.5">Pass & Play cho 2 người ngồi cạnh nhau.</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onStartSolo({ roomCode, subMode: 'SYNC_HOST' })}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#181D29] hover:bg-[#202636] border border-amber-400/40 text-left transition-colors cursor-pointer"
              >
                <Radio className="w-5 h-5 text-amber-400" />
                <div>
                  <div className="text-sm font-bold text-white">Mở Phòng Đồng Bộ</div>
                  <div className="text-xs text-slate-400 mt-0.5">Mở tab thứ 2 và nhập mã {roomCode} để đấu thật.</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onStartSolo({ roomCode, subMode: 'SIMULATED' })}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#181D29] hover:bg-[#202636] border border-white/12 text-left transition-colors cursor-pointer"
              >
                <Cpu className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="text-sm font-bold text-white">Đấu Thử 1 Mình</div>
                  <div className="text-xs text-slate-400 mt-0.5">Mô phỏng đối thủ thông minh trong phòng {roomCode}.</div>
                </div>
              </button>
            </div>
          </div>
        )}

        {tab === 'JOIN' && (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div className="p-5 rounded-xl bg-[#0B0D13] border border-white/10 space-y-3">
              <label htmlFor="room-code-input" className="block text-xs font-medium text-slate-300">
                Nhập Mã Phòng 4 Số (từ bạn bè hoặc tab khác)
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="room-code-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={joinInput}
                  onChange={(e) => {
                    setJoinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setJoinError('');
                  }}
                  placeholder="Ví dụ: 4829"
                  className="flex-1 px-4 py-3 rounded-xl bg-[#151822] border border-white/15 font-mono tabular-nums text-2xl font-bold tracking-[0.25em] text-white placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-base focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-6 py-3.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Kết Nối Ngay
                </button>
              </div>
              {joinError && <p className="text-xs text-red-400">{joinError}</p>}
              <p className="text-xs text-slate-400">
                Nếu có tab khác đang mở phòng trùng mã, bạn sẽ đồng bộ trực tiếp theo thời gian thực. Nếu nhập mã 4 số hợp lệ để chơi thử, hệ thống tự kết nối vào phòng với đối thủ mô phỏng thông minh.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
