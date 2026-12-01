import {
  AchievementId,
  DailyQuestId,
  PlayerProfile,
  TitleId,
  WeeklyQuestId,
} from '../types/game';

export interface DailyQuestDef {
  id: DailyQuestId;
  title: string;
  desc: string;
  target: number;
  rewardCoins: number;
}

export interface WeeklyQuestDef {
  id: WeeklyQuestId;
  title: string;
  desc: string;
  target: number;
  rewardCoins: number;
}

export interface AchievementDef {
  id: AchievementId;
  title: string;
  desc: string;
  rewardCoins: number;
  rewardTitleId: TitleId;
  rewardTitleName: string;
  badgeColor: string;
  getProgress: (p: PlayerProfile) => { current: number; target: number };
}

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  {
    id: 'daily_play_3',
    title: 'Khách Quen Sòng Ngầm',
    desc: 'Chơi 3 trận ở bất kỳ chế độ nào',
    target: 3,
    rewardCoins: 40,
  },
  {
    id: 'daily_self_blank_4',
    title: 'Thần Kinh Thép',
    desc: 'Tự bắn mình trúng Đạn Xịt 4 lần',
    target: 4,
    rewardCoins: 50,
  },
  {
    id: 'daily_use_items_6',
    title: 'Bậc Thầy Chiến Thuật',
    desc: 'Sử dụng 6 vật phẩm chiến thuật trên bàn đấu',
    target: 6,
    rewardCoins: 45,
  },
  {
    id: 'daily_win_allin_1',
    title: 'Canh Bạc Tất Tay',
    desc: 'Thắng 1 pha Cược Gấp Đôi (All-In)',
    target: 1,
    rewardCoins: 59,
  },
  {
    id: 'daily_defeat_boss_3',
    title: 'Thợ Săn Tiền Thưởng',
    desc: 'Đánh bại 3 Boss hoặc đối thủ AI',
    target: 3,
    rewardCoins: 55,
  },
  {
    id: 'daily_win_chaos_1',
    title: 'Kiểm Soát Hỗn Loạn',
    desc: 'Thắng 1 trận chế độ Đạn Biến Dị',
    target: 1,
    rewardCoins: 55,
  },
  {
    id: 'daily_endless_3',
    title: 'Sống Sót Qua Bão Đạn',
    desc: 'Vượt qua 3 vòng trong Sinh Tồn Vô Tận',
    target: 3,
    rewardCoins: 59,
  },
];

export const WEEKLY_QUESTS: WeeklyQuestDef[] = [
  {
    id: 'weekly_rank_wins_15',
    title: 'Đế Chế Xếp Hạng',
    desc: 'Thắng 15 trận Đấu Xếp Hạng',
    target: 15,
    rewardCoins: 395,
  },
  {
    id: 'weekly_defeat_boss_25',
    title: 'Quét Sạch Sòng Bạc',
    desc: 'Đánh bại tổng cộng 25 Boss',
    target: 25,
    rewardCoins: 346,
  },
  {
    id: 'weekly_magnifier_15',
    title: 'Đôi Mắt Đại Bàng',
    desc: 'Dùng thành công Kính Lúp 15 lần',
    target: 15,
    rewardCoins: 247,
  },
  {
    id: 'weekly_allin_wins_5',
    title: 'Bá Chủ Tất Tay',
    desc: 'Thắng 5 pha Cược Gấp Đôi (All-In)',
    target: 5,
    rewardCoins: 494,
  },
  {
    id: 'weekly_shop_spend_1000',
    title: 'Đại Gia Vũ Khí',
    desc: 'Tiêu tổng cộng 1.000 Xu trong Cửa Hàng',
    target: 1000,
    rewardCoins: 296,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_blood',
    title: 'Bước Chân Đầu Tiên',
    desc: 'Hoàn thành trận đấu đầu tiên trên bàn cược',
    rewardCoins: 50,
    rewardTitleId: 'rookie_bettor',
    rewardTitleName: 'Tân Binh Sòng Ngầm',
    badgeColor: '#38BDF8',
    getProgress: (p) => ({ current: Math.min(1, p.matchesPlayed), target: 1 }),
  },
  {
    id: 'ach_win_streak_5',
    title: 'Chiến Thần Bất Bại',
    desc: 'Đạt chuỗi thắng 5 trận liên tiếp',
    rewardCoins: 148,
    rewardTitleId: 'undefeated_god',
    rewardTitleName: 'Chiến Thần Bất Bại',
    badgeColor: '#F59E0B',
    getProgress: (p) => ({ current: Math.min(5, p.bestStreak), target: 5 }),
  },
  {
    id: 'ach_lucky_emperor',
    title: 'Vua Nhân Phẩm',
    desc: 'Tự bắn mình trúng Đạn Xịt 3 lần liên tiếp trong 1 trận',
    rewardCoins: 124,
    rewardTitleId: 'lucky_emperor',
    rewardTitleName: 'Vua Nhân Phẩm',
    badgeColor: '#10B981',
    getProgress: (p) => ({
      current: Math.min(3, p.questState.lifetimeStats.maxSelfBlankStreakInMatch),
      target: 3,
    }),
  },
  {
    id: 'ach_cursed_hand',
    title: 'Thánh Nhọ',
    desc: 'Tự bắn mình trúng Đạn Nổ tổng cộng 3 lần',
    rewardCoins: 99,
    rewardTitleId: 'cursed_hand',
    rewardTitleName: 'Thánh Nhọ',
    badgeColor: '#F43F5E',
    getProgress: (p) => ({
      current: Math.min(3, p.questState.lifetimeStats.selfLiveTotal),
      target: 3,
    }),
  },
  {
    id: 'ach_allin_king',
    title: 'Vua Cược',
    desc: 'Thắng Cược Gấp Đôi (All-In) 3 lần',
    rewardCoins: 173,
    rewardTitleId: 'allin_king',
    rewardTitleName: 'Vua Cược',
    badgeColor: '#FB923C',
    getProgress: (p) => ({
      current: Math.min(3, p.questState.lifetimeStats.allInWinsTotal),
      target: 3,
    }),
  },
  {
    id: 'ach_collector',
    title: 'Nhà Sưu Tầm',
    desc: 'Sở hữu ít nhất 4 khẩu súng trong Kho Vũ Khí',
    rewardCoins: 148,
    rewardTitleId: 'gun_collector',
    rewardTitleName: 'Nhà Sưu Tầm',
    badgeColor: '#A855F7',
    getProgress: (p) => ({ current: Math.min(4, p.unlockedSkins.length), target: 4 }),
  },
  {
    id: 'ach_challenger',
    title: 'Huyền Thoại Sòng Bạc',
    desc: 'Chạm mốc Rank Thách Đấu (2.500+ điểm)',
    rewardCoins: 494,
    rewardTitleId: 'casino_legend',
    rewardTitleName: 'Huyền Thoại Sòng Bạc',
    badgeColor: '#EF4444',
    getProgress: (p) => ({ current: Math.min(2500, p.rankedPoints), target: 2500 }),
  },
  {
    id: 'ach_endless_5',
    title: 'Kẻ Sống Sót Vô Tận',
    desc: 'Vượt qua 5 vòng trong chế độ Sinh Tồn Vô Tận',
    rewardCoins: 198,
    rewardTitleId: 'endless_survivor',
    rewardTitleName: 'Kẻ Sống Sót',
    badgeColor: '#14B8A6',
    getProgress: (p) => ({ current: Math.min(5, p.endlessBestWave), target: 5 }),
  },
  {
    id: 'ach_chaos_3',
    title: 'Bậc Thầy Hỗn Loạn',
    desc: 'Thắng 3 trận ở chế độ Đạn Biến Dị',
    rewardCoins: 148,
    rewardTitleId: 'chaos_lord',
    rewardTitleName: 'Chúa Tể Hỗn Loạn',
    badgeColor: '#C084FC',
    getProgress: (p) => ({
      current: Math.min(3, p.questState.lifetimeStats.chaosWinsTotal),
      target: 3,
    }),
  },
  {
    id: 'ach_demon_slayer',
    title: 'Thợ Săn Ác Ma',
    desc: 'Hạ gục Ác Ma Bàn Cược (Ải 10) ở chế độ Chinh Phục',
    rewardCoins: 247,
    rewardTitleId: 'demon_slayer',
    rewardTitleName: 'Thợ Săn Ác Ma',
    badgeColor: '#FBBF24',
    getProgress: (p) => ({
      current: p.questState.lifetimeStats.stage10Cleared ? 1 : 0,
      target: 1,
    }),
  },
];
