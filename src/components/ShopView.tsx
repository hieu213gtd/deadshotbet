import { ArrowLeft, Award, Check, Coins, Disc3, Lock, Sparkles, Tv } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { SKINS, TITLES, WEAPON_TYPE_META } from '../data/gameConfig';
import { PlayerProfile, SkinId, TitleId, WeaponType } from '../types/game';
import { AdRequest } from './AdRewardModal';
import { CannonVisual } from './CannonVisual';

interface ShopViewProps {
  profile: PlayerProfile;
  isCompactLandscape?: boolean;
  onBuyOrEquipSkin: (skinId: SkinId, price: number) => void;
  onBuyOrEquipTitle: (titleId: TitleId, price: number) => void;
  onRequestAd: (req: AdRequest) => void;
  onOpenLuckyWheel: () => void;
  onBackToLobby: () => void;
}

interface PendingPurchase {
  kind: 'SKIN' | 'TITLE';
  id: string;
  name: string;
  price: number;
}

export function ShopView({
  profile,
  isCompactLandscape = false,
  onBuyOrEquipSkin,
  onBuyOrEquipTitle,
  onRequestAd,
  onOpenLuckyWheel,
  onBackToLobby,
}: ShopViewProps) {
  const [activeTab, setActiveTab] = useState<'SKINS' | 'TITLES'>('SKINS');
  const [weaponFilter, setWeaponFilter] = useState<'ALL' | WeaponType>('ALL');
  const [selectedSkinId, setSelectedSkinId] = useState<SkinId>(profile.equippedSkin);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);
  const [insufficientPrompt, setInsufficientPrompt] = useState<PendingPurchase | null>(null);

  const inspectedSkin = SKINS.find((s) => s.id === selectedSkinId) ?? SKINS[0];
  const inspectedWeaponMeta = WEAPON_TYPE_META[inspectedSkin.weaponType];
  const inspectedUnlocked = profile.unlockedSkins.includes(inspectedSkin.id);
  const inspectedEquipped = profile.equippedSkin === inspectedSkin.id;
  const inspectedCanAfford = profile.coins >= inspectedSkin.price;

  const filteredSkins =
    weaponFilter === 'ALL'
      ? SKINS
      : SKINS.filter((s) => s.weaponType === weaponFilter);

  const shotgunCount = SKINS.filter((s) => s.weaponType === 'shotgun').length;
  const revolverCount = SKINS.filter((s) => s.weaponType === 'revolver').length;
  const railgunCount = SKINS.filter((s) => s.weaponType === 'railgun').length;

  const handleClickBuySkin = () => {
    if (inspectedUnlocked) {
      onBuyOrEquipSkin(inspectedSkin.id, inspectedSkin.price);
      return;
    }
    if (inspectedSkin.wheelExclusive) {
      onOpenLuckyWheel();
      return;
    }
    const item: PendingPurchase = {
      kind: 'SKIN',
      id: inspectedSkin.id,
      name: inspectedSkin.name,
      price: inspectedSkin.price,
    };
    if (inspectedCanAfford) {
      setPendingPurchase(item);
    } else {
      setInsufficientPrompt(item);
    }
  };

  const handleClickBuyTitle = (titleId: TitleId, name: string, price: number, unlocked: boolean) => {
    if (unlocked) {
      onBuyOrEquipTitle(titleId, price);
      return;
    }
    const item: PendingPurchase = {
      kind: 'TITLE',
      id: titleId,
      name,
      price,
    };
    if (profile.coins >= price) {
      setPendingPurchase(item);
    } else {
      setInsufficientPrompt(item);
    }
  };

  const handleConfirmPurchase = () => {
    if (!pendingPurchase) return;
    if (pendingPurchase.kind === 'SKIN') {
      onBuyOrEquipSkin(pendingPurchase.id as SkinId, pendingPurchase.price);
    } else {
      onBuyOrEquipTitle(pendingPurchase.id as TitleId, pendingPurchase.price);
    }
    setPendingPurchase(null);
  };

  const handleStartAdForCoins = () => {
    if (!insufficientPrompt) return;
    const missing = Math.max(120, insufficientPrompt.price - profile.coins);
    const reward = Math.min(125, Math.max(59, Math.round((Math.ceil(missing / 10) * 10 * 0.987) / 2)));
    const skinName = insufficientPrompt.name;
    setInsufficientPrompt(null);
    onRequestAd({
      purpose: 'COINS',
      rewardCoins: reward,
      skinName,
    });
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#07080C] flex flex-col justify-between select-none ${
        isCompactLandscape ? 'px-3 py-2' : 'px-8 py-6'
      }`}
    >
      {/* Subtle Gunsmith Overhead Ambient */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_28%_48%,rgba(245,158,11,0.09)_0%,rgba(7,8,12,0.96)_62%)]" />

      {/* Top Row: Back + Title + Tabs + Coins */}
      <div
        className={`relative z-10 flex items-center justify-between border-b border-white/10 shrink-0 ${
          isCompactLandscape ? 'gap-2 pb-2' : 'gap-6 pb-4'
        }`}
      >
        <div className={`flex items-center ${isCompactLandscape ? 'gap-2.5' : 'gap-4'}`}>
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#141722] hover:bg-[#1E2333] border border-white/12 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về Sảnh</span>
          </button>

          <h1
            className={`font-[family-name:var(--font-display)] font-extrabold text-white tracking-wide leading-none ${
              isCompactLandscape ? 'text-xl' : 'text-3xl'
            }`}
          >
            Kho Vũ Khí & Danh Hiệu
          </h1>
        </div>

        <div className={`flex items-center ${isCompactLandscape ? 'gap-2' : 'gap-4'}`}>
          <div className="inline-flex items-center gap-1 p-1 bg-[#11141D] border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('SKINS')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'SKINS'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Súng ({SKINS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('TITLES')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'TITLES'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Danh Hiệu ({TITLES.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => onRequestAd({ purpose: 'COINS', rewardCoins: 59 })}
            title="Xem quảng cáo nhận miễn phí +59 Xu"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-bold text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>+59 Xu</span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131620] border border-amber-400/25 font-mono tabular-nums text-xs font-bold text-amber-400 whitespace-nowrap">
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins} Xu</span>
          </div>
        </div>
      </div>

      {/* Main Armory Stage */}
      <div className={`relative z-10 flex-1 min-h-0 flex items-center ${isCompactLandscape ? 'pt-2.5' : 'pt-4'}`}>
        {activeTab === 'SKINS' && (
          <div className={`grid grid-cols-12 w-full h-full items-stretch ${isCompactLandscape ? 'gap-3' : 'gap-6'}`}>
            {/* LEFT: Live Spotlight Weapon Inspector */}
            <div
              className={`col-span-5 h-full flex flex-col justify-between rounded-2xl bg-[radial-gradient(ellipse_at_50%_40%,rgba(255,255,255,0.08)_0%,#0C0E15_78%)] border border-white/10 ${
                isCompactLandscape ? 'p-3.5 overflow-y-auto' : 'p-6'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${inspectedSkin.tierColor}`}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{inspectedSkin.rarity}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${inspectedWeaponMeta.badgeClass}`}
                  >
                    {inspectedWeaponMeta.label}
                  </span>
                </div>

                <h2
                  className={`font-[family-name:var(--font-display)] font-extrabold text-white mt-1.5 leading-none ${
                    isCompactLandscape ? 'text-2xl' : 'text-4xl'
                  }`}
                >
                  {inspectedSkin.name}
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  {inspectedSkin.finish}
                </p>
              </div>

              <div className={`relative flex flex-col items-center justify-center ${isCompactLandscape ? 'py-1' : 'py-3'}`}>
                <div className={`w-full flex items-center justify-center ${isCompactLandscape ? 'scale-75 -my-4' : 'scale-90'}`}>
                  <CannonVisual
                    skin={inspectedSkin.id}
                    aim="neutral"
                    overcharged={false}
                    lastShotEffect={null}
                    size={isCompactLandscape ? 'lg' : 'xl'}
                    floating
                  />
                </div>
              </div>

              <div className="space-y-3.5">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {inspectedSkin.tagline}
                </p>

                {inspectedEquipped ? (
                  <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 text-xs font-bold text-amber-300 bg-amber-400/12 border border-amber-400/40 rounded-xl">
                    <Check className="w-4 h-4" />
                    <span>Đang Trang Bị Trên Bàn Đấu</span>
                  </div>
                ) : inspectedUnlocked ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleClickBuySkin}
                    className="w-full py-3.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.28)]"
                  >
                    Trang Bị Ngay
                  </motion.button>
                ) : inspectedSkin.wheelExclusive ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleClickBuySkin}
                    className="inline-flex items-center justify-center gap-2 w-full py-3.5 text-sm font-bold rounded-xl bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white transition-colors cursor-pointer shadow-[0_0_22px_rgba(249,115,22,0.35)]"
                  >
                    <Disc3 className="w-4 h-4" />
                    <span>Săn tại Vòng Quay May Mắn</span>
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleClickBuySkin}
                    className={`inline-flex items-center justify-center gap-2 w-full py-3.5 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                      inspectedCanAfford
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.28)]'
                        : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 hover:bg-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                    }`}
                  >
                    {inspectedCanAfford ? (
                      <>
                        <Coins className="w-4 h-4" />
                        <span>Mua Ngay ({inspectedSkin.price} Xu)</span>
                      </>
                    ) : (
                      <>
                        <Tv className="w-4 h-4" />
                        <span>Thiếu {inspectedSkin.price - profile.coins} Xu · Xem QC Nhận Xu</span>
                      </>
                    )}
                  </motion.button>
                )}
              </div>
            </div>

            {/* RIGHT: Weapon Class Filter + 20-Skin Tactical Grid */}
            <div className="col-span-7 h-full flex flex-col min-h-0 gap-2.5">
              {/* 3 Weapon Type Filter Tabs */}
              <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#10131C] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setWeaponFilter('ALL')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      weaponFilter === 'ALL'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Tất Cả ({SKINS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponFilter('shotgun')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      weaponFilter === 'shotgun'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Shotgun ({shotgunCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponFilter('revolver')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      weaponFilter === 'revolver'
                        ? 'bg-rose-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Lục Xoay ({revolverCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponFilter('railgun')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      weaponFilter === 'railgun'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Railgun ({railgunCount})
                  </button>
                </div>

                <span className="text-[11px] font-mono text-slate-400">
                  Đã mở khóa: <strong className="text-amber-300">{profile.unlockedSkins.length}/{SKINS.length}</strong>
                </span>
              </div>

              <div
                className={`flex-1 min-h-0 grid grid-cols-3 overflow-y-auto pr-1 content-start ${
                  isCompactLandscape ? 'gap-2' : 'gap-3'
                }`}
              >
                {filteredSkins.map((skin) => {
                  const unlocked = profile.unlockedSkins.includes(skin.id);
                  const equipped = profile.equippedSkin === skin.id;
                  const selected = selectedSkinId === skin.id;
                  const wMeta = WEAPON_TYPE_META[skin.weaponType];

                  return (
                    <motion.button
                      key={skin.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedSkinId(skin.id)}
                      className={`flex flex-col justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#161B29] border-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.2)]'
                          : equipped
                          ? 'bg-[#121622] border-amber-400/45 hover:border-amber-300'
                          : 'bg-[#0E1119] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="relative flex items-center justify-center py-1.5 rounded-lg bg-[#080A0F]/90 border border-white/5 overflow-hidden">
                        <span
                          className={`absolute top-1 left-1.5 px-1.5 py-0.5 rounded border text-[9px] font-bold ${wMeta.badgeClass}`}
                        >
                          {wMeta.shortLabel}
                        </span>
                        <CannonVisual
                          skin={skin.id}
                          aim="neutral"
                          overcharged={false}
                          lastShotEffect={null}
                          size="sm"
                          animated={false}
                        />
                      </div>

                      <div className="mt-2">
                        <div className={`text-[10px] font-semibold truncate ${skin.tierColor}`}>
                          {skin.rarity}
                        </div>
                        <div className="font-[family-name:var(--font-display)] text-base font-bold text-white truncate leading-tight mt-0.5">
                          {skin.name}
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums mt-1">
                          <span
                            className={
                              equipped
                                ? 'text-emerald-400 font-bold'
                                : skin.wheelExclusive && !unlocked
                                ? 'text-orange-300 font-semibold'
                                : 'text-amber-300 font-semibold'
                            }
                          >
                            {equipped
                              ? 'Đang dùng'
                              : unlocked
                              ? 'Đã sở hữu'
                              : skin.wheelExclusive
                              ? 'Vòng Quay'
                              : `${skin.price} Xu`}
                          </span>
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'TITLES' && (
          <div className="w-full h-full overflow-y-auto pr-1 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-950/35 border border-red-400/25 text-xs text-red-200/90">
              <Lock className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>
                Lưu ý: Tất cả nội tại danh hiệu đều bị <strong>khóa trong Đấu Xếp Hạng</strong> để đảm bảo công bằng kỹ năng.
              </span>
            </div>
            <div className={`grid pb-2 ${isCompactLandscape ? 'grid-cols-3 gap-2.5' : 'grid-cols-4 gap-4'}`}>
              {TITLES.map((title) => {
                const unlocked = profile.unlockedTitles.includes(title.id);
                const equipped = profile.equippedTitle === title.id;
                const canAfford = profile.coins >= title.price;

                return (
                  <div
                    key={title.id}
                    className={`flex flex-col justify-between p-5 rounded-2xl border ${
                      equipped
                        ? 'bg-[#161A25] border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
                        : 'bg-[#10131C] border-white/10'
                    }`}
                  >
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white leading-tight">
                        {title.name}
                      </h2>
                      <div className="font-mono tabular-nums text-xs font-bold text-amber-400 mt-1.5">
                        {title.achievementOnly
                          ? 'Thưởng Thành Tựu'
                          : title.price === 0
                          ? 'Mặc định'
                          : `${title.price} Xu`}
                      </div>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        {title.tagline}
                      </p>
                      <div className="mt-3 rounded-xl bg-emerald-950/35 border border-emerald-400/25 px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Nội tại: {title.passiveName}</span>
                        </div>
                        <p className="text-[11px] text-emerald-100/85 mt-1 leading-snug">
                          {title.passiveDesc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-white/8">
                      {equipped ? (
                        <div className="inline-flex items-center justify-center gap-2 w-full py-2.5 text-xs font-bold text-amber-400 bg-amber-400/10 border border-amber-400/35 rounded-xl">
                          <Check className="w-4 h-4" />
                          <span>Đang Dùng</span>
                        </div>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onBuyOrEquipTitle(title.id, title.price)}
                          className="w-full py-2.5 text-xs font-bold text-slate-100 bg-[#1E2332] hover:bg-[#272E42] border border-white/15 rounded-xl transition-colors cursor-pointer"
                        >
                          Chọn Danh Hiệu
                        </button>
                      ) : title.achievementOnly ? (
                        <div className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 text-xs font-semibold text-slate-400 bg-[#151822] border border-white/8 rounded-xl">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>Mở trong Thành Tựu</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleClickBuyTitle(title.id, title.name, title.price, unlocked)}
                          className={`inline-flex items-center justify-center gap-2 w-full py-2.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/45 hover:bg-emerald-500/30'
                          }`}
                        >
                          {canAfford ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Mua ({title.price} Xu)</span>
                            </>
                          ) : (
                            <>
                              <Tv className="w-3.5 h-3.5" />
                              <span>Thiếu {title.price - profile.coins} · Xem QC</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Purchase Confirmation Dialog */}
      {pendingPurchase && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-2xl bg-[#11141E] border border-amber-400/45 p-6 shadow-2xl space-y-5"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Xác Nhận Giao Dịch
              </div>
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white mt-1">
                Mua {pendingPurchase.name}?
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Bạn sẽ chi{' '}
                <strong className="font-mono text-amber-300">{pendingPurchase.price} Xu</strong> để
                mở khóa và trang bị ngay. Số dư còn lại:{' '}
                <strong className="font-mono text-white">
                  {profile.coins - pendingPurchase.price} Xu
                </strong>
                .
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPendingPurchase(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-200 bg-[#1A1F2E] hover:bg-[#242B3F] border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="flex-1 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)]"
              >
                Xác Nhận Mua
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Insufficient Coins Ad Prompt */}
      {insufficientPrompt && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-2xl bg-[#11141E] border border-emerald-400/45 p-6 shadow-2xl space-y-5"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Tv className="w-4 h-4" />
                <span>Không Đủ Xu</span>
              </div>
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white mt-1">
                Xem Quảng Cáo Nhận Xu?
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Bạn còn thiếu{' '}
                <strong className="font-mono text-rose-300">
                  {insufficientPrompt.price - profile.coins} Xu
                </strong>{' '}
                để mua <strong>{insufficientPrompt.name}</strong>. Bạn có muốn xem 1 quảng cáo ngắn
                (5 giây) để nhận ngay thêm Xu miễn phí không?
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setInsufficientPrompt(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-200 bg-[#1A1F2E] hover:bg-[#242B3F] border border-white/10 rounded-xl transition-colors cursor-pointer"
              >
                Để Sau
              </button>
              <button
                type="button"
                onClick={handleStartAdForCoins}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.3)]"
              >
                <Tv className="w-4 h-4" />
                <span>Xem QC Nhận Xu</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
