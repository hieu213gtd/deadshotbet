import {
  BookOpen,
  ClipboardList,
  Coins,
  Crown,
  Disc3,
  Flame,
  Infinity as InfinityIcon,
  Map,
  Maximize2,
  Minimize2,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRankTier,
  getTitleMeta,
  HIGH_STAKES_TABLES,
  SKINS,
  TABLE_BACKDROP_IMAGE,
  WEAPON_TYPE_META,
} from '../data/gameConfig';
import { CloudSession } from '../services/playerCloud';
import { PlayerProfile, SkinId } from '../types/game';
import { hasUnclaimedQuestRewards } from '../utils/quests';
import { CannonVisual } from './CannonVisual';
import { CornerProfileWidget } from './CornerProfileWidget';
import { ParticleCanvas } from './ParticleCanvas';
import { PWAInstallButton } from './PWAInstallButton';
import { RankBadge } from './RankBadge';

interface LobbyViewProps {
  profile: PlayerProfile;
  cloudSession: CloudSession | null;
  isSyncingCloud?: boolean;
  muted: boolean;
  isCompactLandscape?: boolean;
  onToggleMute: () => void;
  onOpenCampaignMap: () => void;
  onOpenHighStakes: () => void;
  onStartRanked: () => void;
  onStartEndless: () => void;
  onStartChaos: () => void;
  onOpenRankModal: () => void;
  onOpenLeaderboard: () => void;
  onOpenSoloModal: () => void;
  onOpenQuestsModal: () => void;
  onOpenShop: () => void;
  onOpenLuckyWheel: () => void;
  onOpenRules: () => void;
  onOpenAccountModal: () => void;
  onUpdateIdentity: (updates: { displayName?: string; avatarSkinId?: SkinId }) => void;
}

export function LobbyView({
  profile,
  cloudSession,
  isSyncingCloud = false,
  muted,
  isCompactLandscape = false,
  onToggleMute,
  onOpenCampaignMap,
  onOpenHighStakes,
  onStartRanked,
  onStartEndless,
  onStartChaos,
  onOpenRankModal,
  onOpenLeaderboard,
  onOpenSoloModal,
  onOpenQuestsModal,
  onOpenShop,
  onOpenLuckyWheel,
  onOpenRules,
  onOpenAccountModal,
  onUpdateIdentity,
}: LobbyViewProps) {
  const equippedTitleMeta = getTitleMeta(profile.equippedTitle);
  const equippedTitle = equippedTitleMeta.name;
  const equippedSkin =
    SKINS.find((s) => s.id === profile.equippedSkin) ?? SKINS[0];
  const equippedWeaponMeta = WEAPON_TYPE_META[equippedSkin.weaponType];
  const rankTier = getRankTier(profile.rankedPoints);
  const unlockedHighStakesCount = HIGH_STAKES_TABLES.filter(
    (t) => profile.rankedPoints >= t.minRankedPoints
  ).length;
  const questRedDot = hasUnclaimedQuestRewards(profile);
  const wheelSpinAvailable = !profile.luckyWheelFreeUsed || profile.luckyWheelBonusSpins > 0;

  const gunAnchorRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      webkitFullscreenElement?: Element | null;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
        try {
          const orientation = window.screen?.orientation as ScreenOrientation & {
            lock?: (o: 'landscape' | 'landscape-primary') => Promise<void>;
          };
          await orientation?.lock?.('landscape');
        } catch {
          // Ignore if browser/iOS blocks orientation lock
        }
      }
    } catch {
      // Ignore if fullscreen is blocked by host iframe policy
    }
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#06070A] select-none">
      {/* Dark Tavern Table Surface + Dramatic Vignette */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={TABLE_BACKDROP_IMAGE}
          alt="Bàn cược sòng ngầm"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-44 scale-105"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,rgba(245,158,11,0.22)_0%,rgba(153,27,27,0.12)_30%,rgba(10,12,18,0.68)_58%,rgba(5,6,8,0.97)_88%)]" />
        {/* Overhead Brass Lamp Rim Silhouette */}
        <div
          className={`absolute left-1/2 -top-2 -translate-x-1/2 rounded-b-full bg-gradient-to-b from-[#1A140E] to-[#3B2812] border-b border-amber-300/60 shadow-[0_6px_30px_rgba(245,158,11,0.3)] ${
            isCompactLandscape ? 'w-24 h-5' : 'w-40 h-7'
          }`}
        />
        {/* Tabletop Edge Shadow */}
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/68 to-transparent ${
            isCompactLandscape ? 'h-24' : 'h-44'
          }`}
        />
      </div>

      {/* Canvas 2D ParticleEngine: Swaying Spotlight Beam, Tabletop Glow, Dust Motes & Skin Glints */}
      <ParticleCanvas
        variant="lobby"
        skin={profile.equippedSkin}
        aim="neutral"
        lastShotEffect={null}
        gunAnchorRef={gunAnchorRef}
        zIndexClass="z-[5]"
      />

      {/* TOP HUD */}
      <div
        className={`relative z-20 flex items-start justify-between ${
          isCompactLandscape ? 'px-3 pt-1.5 gap-1.5' : 'px-8 pt-6 gap-4'
        }`}
      >
        {/* Top-Left: Corner Name & Gun Avatar Creator + Rank Identity Card + Records */}
        <div className="flex flex-col gap-1.5 items-start shrink-0">
          <div className={`flex items-center ${isCompactLandscape ? 'gap-1.5' : 'gap-2.5'}`}>
            <CornerProfileWidget
              profile={profile}
              cloudSession={cloudSession}
              compact={isCompactLandscape}
              onUpdateIdentity={onUpdateIdentity}
            />

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onOpenRankModal}
              title="Xem Bảng Xếp Hạng, Lịch Sử & 7 bậc Rank"
              className={`flex items-center rounded-2xl bg-[#0D1018]/94 border border-white/12 hover:border-amber-400/50 transition-colors cursor-pointer text-left ${
                isCompactLandscape ? 'gap-2 px-2.5 py-1.5' : 'gap-3 px-3.5 py-2'
              }`}
            >
              <RankBadge tierId={rankTier.id} size={isCompactLandscape ? 'sm' : 'md'} />
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-[family-name:var(--font-display)] font-extrabold leading-none ${
                      rankTier.colorClass
                    } ${isCompactLandscape ? 'text-base' : 'text-lg'}`}
                  >
                    {rankTier.label}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {profile.rankedPoints}đ
                  </span>
                </div>
                {!isCompactLandscape && (
                  <div
                    title={`${equippedTitleMeta.passiveName}: ${equippedTitleMeta.passiveDesc}`}
                    className="flex items-center gap-1.5 font-semibold text-slate-200 text-xs mt-0.5"
                  >
                    <span>{equippedTitle}</span>
                    <span className="text-emerald-300 font-mono text-[10px] font-bold">
                      ({equippedTitleMeta.passiveShort})
                    </span>
                  </div>
                )}
              </div>

              <div className={`w-px bg-white/10 ${isCompactLandscape ? 'h-5 mx-0.5' : 'h-8 mx-1'}`} />

              <div
                className="flex items-center gap-1 font-mono tabular-nums font-bold text-amber-400 pr-0.5 text-sm"
              >
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>{profile.coins}</span>
              </div>
            </motion.button>
          </div>

          {/* Compact Endless Best Wave Record + Cloud Account Trigger */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div
              className={`flex items-center gap-1.5 rounded-full bg-[#090B10]/85 border border-emerald-400/20 font-mono tabular-nums text-slate-300 ${
                isCompactLandscape ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-[11px]'
              }`}
            >
              <Flame className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>
                Sinh Tồn: <strong className="text-emerald-300">V{profile.endlessBestWave}</strong>
              </span>
              {!isCompactLandscape && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>
                    Chuỗi thắng: <strong className="text-amber-300">{profile.bestStreak}</strong>
                  </span>
                </>
              )}
            </div>

            {profile.rankProtectionCards > 0 && (
              <div
                title="Thẻ Bảo Hộ Rank: tự động miễn trừ điểm khi thua 1 trận Xếp Hạng"
                className={`flex items-center gap-1 rounded-full bg-indigo-950/80 border border-indigo-400/40 font-mono tabular-nums font-bold text-indigo-200 ${
                  isCompactLandscape ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[11px]'
                }`}
              >
                <Shield className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>Bảo hộ: {profile.rankProtectionCards}</span>
              </div>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={onOpenAccountModal}
              title={
                cloudSession
                  ? `Đã đăng nhập: ${cloudSession.username} (Tự động lưu đám mây)`
                  : 'Đăng nhập / Lưu Tiến Độ lên đám mây'
              }
              className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors cursor-pointer ${
                cloudSession
                  ? 'bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-400/45 text-emerald-200'
                  : 'bg-[#090B10]/88 hover:bg-amber-950/80 border border-amber-400/35 hover:border-amber-400/70 text-amber-200'
              } ${isCompactLandscape ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-[11px]'}`}
            >
              {cloudSession ? (
                <>
                  <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="max-w-[120px] truncate">{cloudSession.username}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSyncingCloud ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                    }`}
                  />
                </>
              ) : (
                <>
                  <User className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Đăng nhập / Lưu Tiến Độ</span>
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Top-Center: Dramatic Embossed Casino-Noir Game Title */}
        <div className="text-center pointer-events-none pt-0.5 min-w-0 flex flex-col items-center">
          <h1
            className={`font-[family-name:var(--font-display)] font-extrabold tracking-[0.09em] uppercase bg-gradient-to-b from-amber-50 via-amber-200 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_4px_22px_rgba(245,158,11,0.45)] leading-tight ${
              isCompactLandscape ? 'text-2xl' : 'text-[40px]'
            }`}
          >
            Ván Cược Định Mệnh
          </h1>
          {!isCompactLandscape && (
            <div className="mt-1 flex items-center gap-2 text-[10.5px] font-bold tracking-[0.22em] uppercase text-amber-200/75">
              <span className="w-6 h-px bg-gradient-to-r from-transparent to-amber-400/60" />
              <span>Đấu Trí Sinh Tử 1vs1</span>
              <span className="w-6 h-px bg-gradient-to-l from-transparent to-amber-400/60" />
            </div>
          )}
        </div>

        {/* Top-Right: PWA Install + Prominent Fullscreen Button + Round Icon Buttons */}
        <div className={`flex items-center shrink-0 ${isCompactLandscape ? 'gap-1.5' : 'gap-2'}`}>
          <PWAInstallButton compact={isCompactLandscape} />

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Thoát chế độ toàn màn hình' : 'Mở toàn màn hình (Fullscreen)'}
            aria-label="Toàn màn hình"
            className={`inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold transition-colors cursor-pointer whitespace-nowrap ${
              isCompactLandscape
                ? 'h-9 px-3 text-xs'
                : 'h-11 px-4 text-xs'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Maximize2 className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>{isFullscreen ? 'Thu Nhỏ' : isCompactLandscape ? 'Toàn MH' : '⛶ Toàn Màn Hình'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenLuckyWheel}
            title="Vòng Quay May Mắn (Miễn phí mỗi ngày)"
            aria-label="Vòng Quay May Mắn"
            className={`relative rounded-full flex items-center justify-center bg-gradient-to-br from-amber-500/25 to-rose-600/25 border border-amber-400/60 hover:border-amber-300 text-amber-300 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            <Disc3 className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} ${wheelSpinAvailable ? 'animate-spin' : ''}`} style={{ animationDuration: '9s' }} />
            {wheelSpinAvailable && (
              <span
                aria-label="Có lượt quay may mắn"
                className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0D1018]"
              />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenLeaderboard}
            title="Bảng Xếp Hạng Cao Thủ"
            aria-label="Bảng Xếp Hạng"
            className={`rounded-full flex items-center justify-center bg-[#10131C]/95 border border-white/15 hover:border-amber-400/70 hover:text-amber-300 text-amber-400 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            <Trophy className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenQuestsModal}
            title="Nhiệm Vụ & Thành Tựu"
            aria-label="Nhiệm Vụ"
            className={`relative rounded-full flex items-center justify-center bg-[#10131C]/95 border border-white/15 hover:border-amber-400/70 hover:text-amber-300 text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            <ClipboardList className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
            {questRedDot && (
              <span
                aria-label="Có quà chưa nhận"
                className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-red-500 ring-2 ring-[#0D1018]"
              />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenShop}
            title="Cửa Hàng Súng & Danh Hiệu"
            aria-label="Cửa Hàng"
            className={`rounded-full flex items-center justify-center bg-[#10131C]/95 border border-white/15 hover:border-amber-400/70 hover:text-amber-300 text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            <ShoppingBag className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onOpenRules}
            title="Luật Chơi"
            aria-label="Luật Chơi"
            className={`rounded-full flex items-center justify-center bg-[#10131C]/95 border border-white/15 hover:border-amber-400/70 hover:text-amber-300 text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            <BookOpen className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={onToggleMute}
            title={muted ? 'Bật Âm Thanh' : 'Tắt Âm Thanh'}
            aria-label={muted ? 'Bật Âm Thanh' : 'Tắt Âm Thanh'}
            className={`rounded-full flex items-center justify-center bg-[#10131C]/95 border border-white/15 hover:border-amber-400/70 text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-10 h-10' : 'w-11 h-11'
            }`}
          >
            {muted ? (
              <VolumeX className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-slate-400`} />
            ) : (
              <Volume2 className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400`} />
            )}
          </motion.button>
        </div>
      </div>

      {/* CENTERPIECE: Spotlighted Floating Shotgun Showcase */}
      <div
        className={`absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none ${
          isCompactLandscape ? 'pb-12 pt-4' : 'pb-12'
        }`}
      >
        <div className="relative flex flex-col items-center justify-center">
          <div ref={gunAnchorRef} className="relative flex items-center justify-center">
            <div
              className={`absolute rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.34)_0%,rgba(220,38,38,0.14)_36%,rgba(0,0,0,0.86)_64%,transparent_84%)] ${
                isCompactLandscape ? '-bottom-3 w-[340px] h-12' : '-bottom-6 w-[540px] h-22'
              }`}
            />
            <div
              className={`absolute rounded-[50%] border border-amber-400/45 bg-[#121620]/85 shadow-[0_0_32px_rgba(245,158,11,0.18)] ${
                isCompactLandscape ? '-bottom-1.5 w-[280px] h-9' : '-bottom-3 w-[440px] h-14'
              }`}
            />
            {!isCompactLandscape && (
              <div className="absolute -bottom-1.5 w-[360px] h-10 rounded-[50%] border border-amber-300/25" />
            )}

            <CannonVisual
              skin={profile.equippedSkin}
              aim="neutral"
              overcharged={false}
              lastShotEffect={null}
              size={isCompactLandscape ? 'md' : 'xl'}
              floating
            />
          </div>

          {/* Highlighted Weapon Showcase Caption */}
          {!isCompactLandscape && (
            <div className="flex items-center gap-2 tracking-wide text-slate-200 mt-5 px-3.5 py-1 rounded-full bg-[#0B0E15]/85 border border-amber-400/25 text-xs shadow-[0_6px_20px_rgba(0,0,0,0.5)]">
              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${equippedWeaponMeta.badgeClass}`}>
                {equippedWeaponMeta.shortLabel}
              </span>
              <span className="font-bold text-amber-300">{equippedSkin.name}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className={equippedSkin.tierColor}>{equippedSkin.rarity}</span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM MODE CARDS BAR (6 Modes) */}
      <div
        className={`absolute z-20 flex items-end justify-between ${
          isCompactLandscape
            ? 'inset-x-2.5 bottom-1.5 gap-1.5'
            : 'inset-x-6 bottom-6 gap-3'
        }`}
      >
        {/* LEFT GROUP: Bảng Cược Cao (Featured VIP), Endless & Chaos */}
        <div className={`flex items-end min-w-0 ${isCompactLandscape ? 'gap-1.5 flex-1' : 'gap-2.5 flex-1'}`}>
          <motion.button
            type="button"
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenHighStakes}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-b from-amber-500/25 via-[#2A190C]/95 to-[#120B07]/98 border border-amber-400/70 hover:border-amber-300 shadow-[0_8px_28px_rgba(245,158,11,0.2)] text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-1 min-w-0 h-[84px] p-2' : 'flex-1 min-w-0 max-w-[186px] h-28 p-3.5'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <Crown className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-amber-300 shrink-0`} />
              <span className="font-mono tabular-nums text-[10px] font-bold text-amber-200 truncate">
                Mở {unlockedHighStakesCount}/{HIGH_STAKES_TABLES.length}
              </span>
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-amber-100 leading-none truncate ${
                  isCompactLandscape ? 'text-[15px]' : 'text-xl'
                }`}
              >
                {isCompactLandscape ? 'CƯỢC CAO' : 'BẢNG CƯỢC CAO'}
              </div>
              <div className="text-[10.5px] text-amber-200/80 mt-1 truncate">
                {isCompactLandscape ? 'Cược Xu VIP' : 'Cược lớn · Khóa theo Rank'}
              </div>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onStartEndless}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-b from-[#10241F]/96 to-[#0A1311]/96 border border-emerald-400/45 hover:border-emerald-300 text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-1 min-w-0 h-[84px] p-2' : 'flex-1 min-w-0 max-w-[176px] h-28 p-3.5'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <InfinityIcon className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-emerald-400 shrink-0`} />
              <span className="font-mono tabular-nums text-[10px] font-bold text-emerald-300 truncate">
                Vòng {profile.endlessBestWave}
              </span>
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-white leading-none truncate ${
                  isCompactLandscape ? 'text-[15px]' : 'text-xl'
                }`}
              >
                {isCompactLandscape ? 'VÔ TẬN' : 'SINH TỒN VÔ TẬN'}
              </div>
              <div className="text-[10.5px] text-slate-400 mt-1 truncate">
                {isCompactLandscape ? '4 HP · Buff' : '4 HP · Chọn Buff sau Boss'}
              </div>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onStartChaos}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-b from-[#231433]/96 to-[#120A1B]/96 border border-purple-400/45 hover:border-purple-300 text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-1 min-w-0 h-[84px] p-2' : 'flex-1 min-w-0 max-w-[176px] h-28 p-3.5'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <Sparkles className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-purple-400 shrink-0`} />
              <span className="font-mono text-[10px] font-bold text-purple-300 truncate">
                Đạn Tím/Lục
              </span>
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-white leading-none truncate ${
                  isCompactLandscape ? 'text-[15px]' : 'text-xl'
                }`}
              >
                ĐẠN BIẾN DỊ
              </div>
              <div className="text-[10.5px] text-slate-400 mt-1 truncate">
                Đảo ngược & Hồi HP
              </div>
            </div>
          </motion.button>
        </div>

        {/* RIGHT GROUP: Campaign, Solo 1vs1, Ranked */}
        <div className={`flex items-end justify-end min-w-0 ${isCompactLandscape ? 'gap-1.5 flex-[1.05]' : 'gap-2.5 flex-1'}`}>
          <motion.button
            type="button"
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCampaignMap}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-b from-[#171B26]/96 to-[#0D1017]/96 border border-amber-400/40 hover:border-amber-300 text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-1 min-w-0 h-[84px] p-2' : 'flex-1 min-w-0 max-w-[176px] h-28 p-3.5'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <Map className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400 shrink-0`} />
              <span className="font-mono tabular-nums text-[10px] font-bold text-amber-300 truncate">
                Ải {profile.highestUnlockedStage}/30
              </span>
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-white leading-none truncate ${
                  isCompactLandscape ? 'text-[15px]' : 'text-xl'
                }`}
              >
                {isCompactLandscape ? '30 ẢI' : 'CHINH PHỤC 30 ẢI'}
              </div>
              <div className="text-[10.5px] text-slate-400 mt-1 truncate">
                3 Ải Lớn: 10 · 20 · 30
              </div>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenSoloModal}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-b from-[#121D2E]/96 to-[#0B101A]/96 border border-sky-400/40 hover:border-sky-300 text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-1 min-w-0 h-[84px] p-2' : 'flex-1 min-w-0 max-w-[176px] h-28 p-3.5'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <Users className={`${isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-sky-400 shrink-0`} />
              <span className="font-mono text-[10px] font-bold text-sky-300 truncate">
                Phòng 4 số
              </span>
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-white leading-none truncate ${
                  isCompactLandscape ? 'text-[15px]' : 'text-xl'
                }`}
              >
                SOLO 1VS1
              </div>
              <div className="text-[10.5px] text-slate-400 mt-1 truncate">
                Đấu 2 người
              </div>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -5, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onStartRanked}
            className={`group relative flex flex-col justify-between rounded-xl bg-gradient-to-br from-red-600 via-red-700 to-[#4A0810] border border-red-300/70 hover:border-amber-300 shadow-[0_10px_32px_rgba(220,38,38,0.35)] text-left transition-colors cursor-pointer ${
              isCompactLandscape ? 'flex-[1.2] min-w-0 h-[90px] p-2.5' : 'flex-[1.3] min-w-[184px] max-w-[244px] h-32 p-4'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-200 truncate">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Cấm Vật Phẩm</span>
              </div>
              <RankBadge tierId={rankTier.id} size="xs" />
            </div>
            <div>
              <div
                className={`font-[family-name:var(--font-display)] font-extrabold tracking-wide text-white leading-none truncate ${
                  isCompactLandscape ? 'text-xl' : 'text-[26px]'
                }`}
              >
                ĐẤU XẾP HẠNG
              </div>
              <div className="text-[10.5px] font-medium text-red-100/90 mt-1 truncate">
                {rankTier.label} · Không hồi sinh
              </div>
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
