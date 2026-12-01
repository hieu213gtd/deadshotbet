import {
  AlertCircle,
  Check,
  Cloud,
  CloudCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { FormEvent, useEffect, useState } from 'react';
import { getRankTier } from '../data/gameConfig';
import {
  CloudSession,
  loginPlayerAccount,
  registerPlayerAccount,
  syncProfileToCloud,
} from '../services/playerCloud';
import { PlayerProfile } from '../types/game';

interface AccountModalProps {
  open: boolean;
  profile: PlayerProfile;
  cloudSession: CloudSession | null;
  isSyncingCloud: boolean;
  onClose: () => void;
  onAuthenticated: (session: CloudSession, nextProfile: PlayerProfile) => void;
  onUpdateSession: (session: CloudSession) => void;
  onLogout: () => void;
}

export function AccountModal({
  open,
  profile,
  cloudSession,
  isSyncingCloud,
  onClose,
  onAuthenticated,
  onUpdateSession,
  onLogout,
}: AccountModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState<'LOGIN' | 'REGISTER' | 'SYNC' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [open, cloudSession?.usernameLower]);

  if (!open) return null;

  const rankTier = getRankTier(profile.rankedPoints);

  const handleLogin = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting('LOGIN');
    try {
      const res = await loginPlayerAccount(username, password);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setPassword('');
      onAuthenticated(res.session, res.profile);
      setSuccessMsg(`Chào mừng trở lại, ${res.session.username}! Tiến trình đám mây đã được tải.`);
    } finally {
      setSubmitting(null);
    }
  };

  const handleRegister = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting('REGISTER');
    try {
      const res = await registerPlayerAccount(username, password, profile);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setPassword('');
      onAuthenticated(res.session, res.profile);
      setSuccessMsg(`Đăng ký thành công! Tài khoản "${res.session.username}" đã được lưu lên đám mây.`);
    } finally {
      setSubmitting(null);
    }
  };

  const handleManualSync = async () => {
    if (!cloudSession || submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting('SYNC');
    try {
      const res = await syncProfileToCloud(cloudSession, profile);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      onUpdateSession({ ...cloudSession, lastSyncedAt: res.syncedAt });
      setSuccessMsg('Đã đồng bộ toàn bộ tiến trình lên đám mây!');
    } finally {
      setSubmitting(null);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleLogin();
  };

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/84 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className={`relative w-full max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#0F121B] border border-amber-400/30 p-5 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.95)] space-y-4 ${
          cloudSession ? 'max-w-lg' : 'max-w-md'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                cloudSession
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-amber-400/15 border-amber-400/40 text-amber-300'
              }`}
            >
              {cloudSession ? <CloudCheck className="w-5 h-5" /> : <Cloud className="w-5 h-5" />}
            </div>
            <div>
              <h2
                id="account-modal-title"
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-white leading-none"
              >
                {cloudSession ? cloudSession.username : 'Tài Khoản Đám Mây'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {cloudSession
                  ? 'Tự động lưu tiến trình lên Firestore trên mọi thiết bị'
                  : 'Đăng nhập hoặc đăng ký để lưu Xu, Súng, Rank & Thành Tựu'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng tài khoản"
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* LOGGED OUT FORM */}
        {!cloudSession && (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="cloud-username-input"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Tên Tài Khoản
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="cloud-username-input"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Nhập tên tài khoản (3–24 ký tự)"
                    autoComplete="username"
                    disabled={submitting !== null}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#090B10] border border-white/15 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cloud-password-input"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Mật Khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="cloud-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                    autoComplete="current-password"
                    disabled={submitting !== null}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#090B10] border border-white/15 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting !== null}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 rounded-xl transition-colors cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.28)]"
              >
                {submitting === 'LOGIN' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>Đăng Nhập</span>
              </button>

              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => void handleRegister()}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold text-emerald-100 bg-emerald-600/85 hover:bg-emerald-500 disabled:opacity-60 border border-emerald-400/40 rounded-xl transition-colors cursor-pointer"
              >
                {submitting === 'REGISTER' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>Đăng Ký Mới</span>
              </button>
            </div>

            <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-400 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Mật khẩu được băm bảo mật PBKDF2-SHA256 trước khi lưu. Khi đăng ký mới, tiến trình khách hiện tại sẽ được đồng bộ lên tài khoản mới.
              </span>
            </div>
          </form>
        )}

        {/* LOGGED IN SUMMARY */}
        {cloudSession && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#141824] border border-white/8">
                <div className="text-[11px] text-slate-400">Rank Hiện Tại</div>
                <div className={`font-bold text-sm mt-0.5 ${rankTier.colorClass}`}>
                  {rankTier.label} ({profile.rankedPoints})
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141824] border border-white/8">
                <div className="text-[11px] text-slate-400">Kho Súng</div>
                <div className="font-mono tabular-nums font-bold text-sm text-white mt-0.5">
                  {profile.unlockedSkins.length} khẩu
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141824] border border-white/8">
                <div className="text-[11px] text-slate-400">Số Dư Xu</div>
                <div className="font-mono tabular-nums font-bold text-sm text-amber-300 mt-0.5">
                  {profile.coins} Xu
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141824] border border-white/8">
                <div className="text-[11px] text-slate-400">Ải / Sinh Tồn</div>
                <div className="font-mono tabular-nums font-bold text-sm text-emerald-300 mt-0.5">
                  Ải {profile.highestUnlockedStage} · V{profile.endlessBestWave}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/30 text-xs">
              <div className="flex items-center gap-2 text-emerald-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isSyncingCloud ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                  }`}
                />
                <span>
                  {isSyncingCloud
                    ? 'Đang đồng bộ lên Firestore...'
                    : `Đã đồng bộ đám mây (${formatTime(cloudSession.lastSyncedAt)})`}
                </span>
              </div>
              <span className="font-mono text-[11px] text-emerald-300/80 hidden sm:inline">
                Auto-Save Bật
              </span>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => {
                  onLogout();
                  setSuccessMsg(null);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-rose-200 bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng Xuất</span>
              </button>

              <button
                type="button"
                disabled={submitting !== null || isSyncingCloud}
                onClick={() => void handleManualSync()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 rounded-xl transition-colors cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.28)]"
              >
                {submitting === 'SYNC' || isSyncingCloud ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Đồng Bộ Ngay</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
