import { Check, Dices, Pencil, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useEffect, useState } from 'react';
import { SKINS, WEAPON_TYPE_META } from '../data/gameConfig';
import { CloudSession } from '../services/playerCloud';
import { PlayerProfile, SkinId, WeaponType } from '../types/game';
import { soundFX } from '../utils/sound';
import { generateRandomPlayerName, GunAvatar } from './GunAvatar';

interface CornerProfileWidgetProps {
  profile: PlayerProfile;
  cloudSession: CloudSession | null;
  compact?: boolean;
  onUpdateIdentity: (updates: { displayName?: string; avatarSkinId?: SkinId }) => void;
}

export function CornerProfileWidget({
  profile,
  cloudSession,
  compact = false,
  onUpdateIdentity,
}: CornerProfileWidgetProps) {
  const [open, setOpen] = useState(false);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [weaponFilter, setWeaponFilter] = useState<'ALL' | WeaponType>('ALL');
  const [savedNotice, setSavedNotice] = useState(false);

  const effectiveName = profile.displayName || cloudSession?.username || 'Tạo Tên...';
  const hasCustomName = Boolean(profile.displayName || cloudSession?.username);

  useEffect(() => {
    if (open) {
      setNameInput(profile.displayName || cloudSession?.username || '');
      setSavedNotice(false);
    }
  }, [open, profile.displayName, cloudSession?.username]);

  const filteredAvatars =
    weaponFilter === 'ALL'
      ? SKINS
      : SKINS.filter((s) => s.weaponType === weaponFilter);

  const handleSaveName = (e?: FormEvent) => {
    e?.preventDefault();
    const cleaned = nameInput.trim().slice(0, 20);
    soundFX.playCoinReward();
    onUpdateIdentity({ displayName: cleaned });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleRandomName = () => {
    const picked = generateRandomPlayerName();
    setNameInput(picked);
    soundFX.playWheelTick();
    onUpdateIdentity({ displayName: picked });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSelectAvatar = (skinId: SkinId) => {
    soundFX.playWheelTick();
    onUpdateIdentity({ avatarSkinId: skinId });
  };

  return (
    <div className="relative">
      {/* Compact Corner Trigger */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen((prev) => !prev)}
        title="Tạo tên người chơi & chọn Avatar Súng"
        className={`inline-flex items-center gap-2 rounded-xl bg-[#0D1018]/94 border transition-colors cursor-pointer text-left ${
          open
            ? 'border-amber-400/80 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
            : hasCustomName
            ? 'border-white/15 hover:border-amber-400/55'
            : 'border-amber-400/45 hover:border-amber-300'
        } ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'}`}
      >
        <GunAvatar
          skinId={profile.avatarSkinId}
          size={compact ? 'xs' : 'sm'}
          active={open}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold truncate ${
                hasCustomName ? 'text-white' : 'text-amber-300'
              } ${compact ? 'text-xs max-w-[96px]' : 'text-xs max-w-[136px]'}`}
            >
              {effectiveName}
            </span>
            <Pencil className="w-3 h-3 text-amber-400/85 shrink-0" />
          </div>
          {!compact && (
            <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
              Đổi tên & Avatar súng
            </div>
          )}
        </div>
      </motion.button>

      {/* Corner Popover Editor */}
      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-30 bg-black/45"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              role="dialog"
              aria-label="Tạo tên và chọn Avatar Súng"
              className={`fixed z-40 rounded-2xl bg-[#10141E] border border-amber-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden ${
                compact
                  ? 'top-2 left-2 w-[min(420px,94vw)] max-h-[88dvh] p-3.5 gap-3'
                  : 'top-20 left-8 w-[400px] max-w-[92vw] max-h-[78dvh] p-4 gap-3.5'
              }`}
            >
              {/* Popover Header */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <GunAvatar skinId={profile.avatarSkinId} size="sm" active />
                  <div className="min-w-0">
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-white leading-none truncate">
                      Hồ Sơ Xạ Thủ
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      Tạo tên hiển thị & chọn avatar súng
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng bảng hồ sơ"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3.5">
                {/* Name Creation Form */}
                <form onSubmit={handleSaveName} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="corner-display-name" className="font-semibold text-slate-200">
                      Tên Hiển Thị Trong Bàn Cược
                    </label>
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                        <Check className="w-3 h-3" />
                        Đã lưu
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      id="corner-display-name"
                      type="text"
                      maxLength={20}
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        setSavedNotice(false);
                      }}
                      placeholder="Nhập tên của bạn (tối đa 20 ký tự)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#080A0F] border border-white/15 text-xs font-semibold text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={handleRandomName}
                      title="Tạo tên ngẫu nhiên"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#181D2B] hover:bg-[#22293B] border border-white/12 text-xs font-semibold text-amber-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Ngẫu nhiên</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu</span>
                    </button>
                  </div>
                </form>

                {/* Gun Avatars Section */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">
                      Avatar Súng ({SKINS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectAvatar(profile.equippedSkin)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Đồng bộ súng đang cầm</span>
                    </button>
                  </div>

                  {/* Weapon Type Filter Tabs */}
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#090B10] border border-white/10">
                    {(
                      [
                        { id: 'ALL', label: 'Tất cả' },
                        { id: 'shotgun', label: WEAPON_TYPE_META.shotgun.shortLabel },
                        { id: 'revolver', label: WEAPON_TYPE_META.revolver.shortLabel },
                        { id: 'railgun', label: WEAPON_TYPE_META.railgun.shortLabel },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setWeaponFilter(tab.id)}
                        className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                          weaponFilter === tab.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Gun Avatars Grid */}
                  <div className="grid grid-cols-4 gap-2">
                    {filteredAvatars.map((skin) => {
                      const isSelected = profile.avatarSkinId === skin.id;
                      const isOwned = profile.unlockedSkins.includes(skin.id);
                      return (
                        <button
                          key={skin.id}
                          type="button"
                          onClick={() => handleSelectAvatar(skin.id)}
                          className={`group relative flex flex-col items-center gap-1 p-2 rounded-xl border transition-colors cursor-pointer text-center ${
                            isSelected
                              ? 'bg-amber-400/15 border-amber-400/80'
                              : 'bg-[#0B0D14] border-white/8 hover:border-white/25'
                          }`}
                        >
                          <GunAvatar skinId={skin.id} size="md" active={isSelected} />
                          <span className="text-[10px] font-semibold text-slate-200 leading-tight line-clamp-1 w-full">
                            {skin.name}
                          </span>
                          {isSelected ? (
                            <span className="text-[9px] font-bold text-amber-300">Đang dùng</span>
                          ) : isOwned ? (
                            <span className="text-[9px] font-medium text-emerald-400/90">Đã mở</span>
                          ) : (
                            <span className="text-[9px] font-medium text-slate-500">
                              {WEAPON_TYPE_META[skin.weaponType].shortLabel}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
