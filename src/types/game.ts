export type ShellType = 'LIVE' | 'BLANK' | 'REVERSE' | 'HEAL';

export type ItemType =
  | 'MAGNIFIER'
  | 'OVERCHARGE'
  | 'HANDCUFFS'
  | 'ENERGY_DRINK'
  | 'MEDKIT';

export interface ItemInstance {
  id: string;
  type: ItemType;
}

export type WeaponType = 'shotgun' | 'revolver' | 'railgun';

export type SkinId =
  | 'default'
  | 'golden_dragon'
  | 'tet_firework'
  | 'blood_ruby'
  | 'emerald_venom'
  | 'obsidian_skull'
  | 'hoa_long_vuong'
  | 'colt_classic'
  | 'brass_sheriff'
  | 'crimson_ace'
  | 'jade_dragon'
  | 'shadow_bandit'
  | 'royal_gold_revolver'
  | 'inferno_six'
  | 'laser_rail'
  | 'cyber_phantom'
  | 'celestial_platinum'
  | 'frost_cryo'
  | 'solar_eclipse'
  | 'void_singularity';

export type TitleId =
  | 'daredevil'
  | 'lucky_saint'
  | 'comeback_king'
  | 'destroyer'
  | 'rookie_bettor'
  | 'undefeated_god'
  | 'lucky_emperor'
  | 'cursed_hand'
  | 'allin_king'
  | 'gun_collector'
  | 'casino_legend'
  | 'endless_survivor'
  | 'chaos_lord'
  | 'demon_slayer';

export type ScreenMode = 'LOBBY' | 'ARENA' | 'SHOP';

export type GameMode =
  | 'CAMPAIGN'
  | 'RANKED'
  | 'HIGH_STAKES'
  | 'ENDLESS'
  | 'CHAOS'
  | 'SOLO_PASS_PLAY'
  | 'SOLO_SYNC'
  | 'SOLO_SIM';

export type BossId =
  | 'ke_gac_cua'
  | 'bong_dem'
  | 'than_bai'
  | 'sat_thu_ben_cang'
  | 'ba_chu_song_bac'
  | 'ke_doc_vi'
  | 'vua_lat_keo'
  | 'dao_phu_ngam'
  | 'hoang_de_bong_toi'
  | 'ac_ma_ban_cuoc'
  | 'tay_sung_mien_tay'
  | 'nu_doc_duoc'
  | 'co_may_thep_den'
  | 'gia_kim_su'
  | 'tuong_cuop_sa_mac'
  | 'phu_thuy_xac_suat'
  | 'ky_si_bong_ma'
  | 'tham_tu_tuyet_mat'
  | 'tong_tai_hac_am'
  | 'chua_te_hoang_kim'
  | 'chien_binh_cyborg'
  | 'nu_hoang_bang_gia'
  | 'phap_su_hoa_nguc'
  | 'ke_gac_thoi_gian'
  | 'long_vuong_dan_bac'
  | 'ao_thuat_gia_vo_cuc'
  | 'dai_tuong_ngan_ha'
  | 'ac_than_huyet_nguyet'
  | 'ke_thong_tri_hu_vo'
  | 'than_chet_dinh_menh';

export type BossMood = 'idle' | 'thinking' | 'hurt' | 'smug' | 'cuffed' | 'defeated';

export type CannonAim = 'neutral' | 'boss' | 'player';

export type TurnOwner = 'PLAYER' | 'BOSS';

export type RoundPhase =
  | 'LOADING_REVEAL'
  | 'PLAYER_TURN'
  | 'RESOLVING_SHOT'
  | 'BOSS_THINKING'
  | 'STAGE_CLEAR'
  | 'MATCH_OVER';

export interface BossConfig {
  id: BossId;
  stage: number;
  chapter?: 1 | 2 | 3;
  isMajorBoss?: boolean;
  name: string;
  subtitle: string;
  maxHp: number;
  itemsPerReload: number;
  rewardCoins: number;
  accentHex: string;
  taunts: {
    start: string[];
    playerSelfBlank: string[];
    playerSelfLive: string[];
    bossHitPlayer: string[];
    bossBlankPlayer: string[];
    bossSelfBlank: string[];
    bossSelfLive: string[];
    bossMagnifierLive: string[];
    bossMagnifierBlank: string[];
    lowHp: string[];
  };
}

export interface ItemMeta {
  type: ItemType;
  name: string;
  shortDesc: string;
  accentClass: string;
}

export interface SkinMeta {
  id: SkinId;
  weaponType: WeaponType;
  name: string;
  price: number;
  tagline: string;
  rarity: string;
  finish: string;
  tierColor: string;
  wheelExclusive?: boolean;
}

export interface TitlePassiveEffect {
  rareItemBoost?: number;
  magnifierBoost?: number;
  medkitBoost?: number;
  winCoinPct?: number;
  bossCoinPct?: number;
  endlessCoinPct?: number;
  chaosCoinPct?: number;
  chaosHealShellBoost?: number;
  extraTurnSeconds?: number;
  startPeekChance?: number;
  bonusItemChance?: number;
  oneHpWinBonusPct?: number;
  selfLiveBonusCoins?: number;
  allInWinBonusCoins?: number;
}

export interface TitleMeta {
  id: TitleId;
  name: string;
  price: number;
  tagline: string;
  achievementOnly?: boolean;
  passiveName: string;
  passiveShort: string;
  passiveDesc: string;
  passive: TitlePassiveEffect;
}

export type EndlessBuffId =
  | 'heal_1'
  | 'max_hp_up'
  | 'supply_2_items'
  | 'oracle_peek'
  | 'first_shot_boost'
  | 'gold_stash';

export interface EndlessBuffDef {
  id: EndlessBuffId;
  title: string;
  desc: string;
  badge: string;
  accentClass: string;
}

export type DailyQuestId =
  | 'daily_play_3'
  | 'daily_self_blank_4'
  | 'daily_use_items_6'
  | 'daily_win_allin_1'
  | 'daily_defeat_boss_3'
  | 'daily_win_chaos_1'
  | 'daily_endless_3';

export type WeeklyQuestId =
  | 'weekly_rank_wins_15'
  | 'weekly_defeat_boss_25'
  | 'weekly_magnifier_15'
  | 'weekly_allin_wins_5'
  | 'weekly_shop_spend_1000';

export type AchievementId =
  | 'ach_first_blood'
  | 'ach_win_streak_5'
  | 'ach_lucky_emperor'
  | 'ach_cursed_hand'
  | 'ach_allin_king'
  | 'ach_collector'
  | 'ach_challenger'
  | 'ach_endless_5'
  | 'ach_chaos_3'
  | 'ach_demon_slayer';

export interface DailyQuestProgress {
  id: DailyQuestId;
  progress: number;
  claimed: boolean;
}

export interface LifetimeQuestStats {
  selfBlankTotal: number;
  selfLiveTotal: number;
  itemsUsedTotal: number;
  allInWinsTotal: number;
  bossesDefeatedTotal: number;
  magnifierUsedTotal: number;
  shopCoinsSpentTotal: number;
  chaosWinsTotal: number;
  maxSelfBlankStreakInMatch: number;
  stage10Cleared: boolean;
}

export interface QuestState {
  dailyDate: string;
  dailyQuests: DailyQuestProgress[];
  dailyChest3Claimed: boolean;
  dailyChest5Claimed: boolean;
  weeklyResetAt: number;
  weeklyProgress: Record<WeeklyQuestId, number>;
  weeklyClaimed: Record<WeeklyQuestId, boolean>;
  lifetimeStats: LifetimeQuestStats;
  unlockedAchievements: AchievementId[];
  claimedAchievements: AchievementId[];
}

export interface RankedMatchRecord {
  id: string;
  playedAt: number;
  victory: boolean;
  rankProtected?: boolean;
  pointsDelta: number;
  pointsAfter: number;
  opponentName: string;
  opponentBossId: BossId;
  playerHpLeft: number;
  shotsTaken: number;
  clutchPlays: number;
  equippedSkin: SkinId;
}

export interface PlayerProfile {
  displayName: string;
  avatarSkinId: SkinId;
  coins: number;
  unlockedSkins: SkinId[];
  equippedSkin: SkinId;
  unlockedTitles: TitleId[];
  equippedTitle: TitleId;
  winStreak: number;
  bestStreak: number;
  trophies: number;
  matchesPlayed: number;
  highestUnlockedStage: number;
  rankedPoints: number;
  rankedWins: number;
  rankedLosses: number;
  rankedHistory: RankedMatchRecord[];
  endlessBestWave: number;
  rankProtectionCards: number;
  luckyWheelDate: string;
  luckyWheelFreeUsed: boolean;
  luckyWheelBonusSpins: number;
  questState: QuestState;
}

export interface HighStakesTableDef {
  id: string;
  name: string;
  subtitle: string;
  betAmount: number;
  winPayout: number;
  minRankedPoints: number;
  requiredRankLabel: string;
  bossStage: number;
  accentHex: string;
}

export interface HighStakesConfig {
  tableId: string;
  tableName: string;
  betAmount: number;
  winPayout: number;
  bossStage: number;
}

export interface MatchStats {
  stagesCleared: number;
  clutchPlays: number;
  correctPredictions: number;
  totalShotsTaken: number;
  coinsEarned: number;
  victory: boolean;
  mode: GameMode;
  rankedDelta?: number;
  rankProtected?: boolean;
  endlessWavesCleared?: number;
  highStakesBet?: number;
  highStakesTableName?: string;
  opponentName?: string;
  opponentBossId?: BossId;
  playerHpLeft?: number;
}

export interface SoloRoomConfig {
  roomCode: string;
  subMode: 'PASS_PLAY' | 'SYNC_HOST' | 'SYNC_GUEST' | 'SIMULATED';
}
