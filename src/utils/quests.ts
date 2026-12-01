import {
  ACHIEVEMENTS,
  AchievementDef,
  DAILY_QUEST_POOL,
  WEEKLY_QUESTS,
} from '../data/questsConfig';
import {
  AchievementId,
  DailyQuestId,
  DailyQuestProgress,
  PlayerProfile,
  QuestState,
  WeeklyQuestId,
} from '../types/game';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getTodayDateString(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function pickDailyQuestsForDate(dateStr: string): DailyQuestProgress[] {
  // Deterministic rotation so today always gets 5 varied quests from pool
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) % 997;
  }
  const startIdx = hash % DAILY_QUEST_POOL.length;
  const selected: DailyQuestProgress[] = [];
  for (let i = 0; i < 5; i++) {
    const def = DAILY_QUEST_POOL[(startIdx + i) % DAILY_QUEST_POOL.length];
    selected.push({ id: def.id, progress: 0, claimed: false });
  }
  return selected;
}

export function createInitialQuestState(now = Date.now()): QuestState {
  const dateStr = getTodayDateString(new Date(now));
  return {
    dailyDate: dateStr,
    dailyQuests: pickDailyQuestsForDate(dateStr),
    dailyChest3Claimed: false,
    dailyChest5Claimed: false,
    weeklyResetAt: now,
    weeklyProgress: {
      weekly_rank_wins_15: 0,
      weekly_defeat_boss_25: 0,
      weekly_magnifier_15: 0,
      weekly_allin_wins_5: 0,
      weekly_shop_spend_1000: 0,
    },
    weeklyClaimed: {
      weekly_rank_wins_15: false,
      weekly_defeat_boss_25: false,
      weekly_magnifier_15: false,
      weekly_allin_wins_5: false,
      weekly_shop_spend_1000: false,
    },
    lifetimeStats: {
      selfBlankTotal: 0,
      selfLiveTotal: 0,
      itemsUsedTotal: 0,
      allInWinsTotal: 0,
      bossesDefeatedTotal: 0,
      magnifierUsedTotal: 0,
      shopCoinsSpentTotal: 0,
      chaosWinsTotal: 0,
      maxSelfBlankStreakInMatch: 0,
      stage10Cleared: false,
    },
    unlockedAchievements: [],
    claimedAchievements: [],
  };
}

export function syncQuestResets(profile: PlayerProfile, now = Date.now()): PlayerProfile {
  const today = getTodayDateString(new Date(now));
  let qs = profile.questState;
  let changed = false;

  if (qs.dailyDate !== today || qs.dailyQuests.length !== 5) {
    qs = {
      ...qs,
      dailyDate: today,
      dailyQuests: pickDailyQuestsForDate(today),
      dailyChest3Claimed: false,
      dailyChest5Claimed: false,
    };
    changed = true;
  }

  if (now - qs.weeklyResetAt >= SEVEN_DAYS_MS) {
    qs = {
      ...qs,
      weeklyResetAt: now,
      weeklyProgress: {
        weekly_rank_wins_15: 0,
        weekly_defeat_boss_25: 0,
        weekly_magnifier_15: 0,
        weekly_allin_wins_5: 0,
        weekly_shop_spend_1000: 0,
      },
      weeklyClaimed: {
        weekly_rank_wins_15: false,
        weekly_defeat_boss_25: false,
        weekly_magnifier_15: false,
        weekly_allin_wins_5: false,
        weekly_shop_spend_1000: false,
      },
    };
    changed = true;
  }

  let wheelDate = profile.luckyWheelDate;
  let wheelFreeUsed = profile.luckyWheelFreeUsed;
  if (wheelDate !== today) {
    wheelDate = today;
    wheelFreeUsed = false;
    changed = true;
  }

  return changed
    ? {
        ...profile,
        luckyWheelDate: wheelDate,
        luckyWheelFreeUsed: wheelFreeUsed,
        questState: qs,
      }
    : profile;
}

export function evaluateAchievements(profile: PlayerProfile): {
  nextProfile: PlayerProfile;
  newlyUnlocked: AchievementDef[];
} {
  const currentUnlocked = new Set<AchievementId>(profile.questState.unlockedAchievements);
  const newlyUnlocked: AchievementDef[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (currentUnlocked.has(ach.id)) continue;
    const { current, target } = ach.getProgress(profile);
    if (current >= target) {
      currentUnlocked.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextProfile: profile, newlyUnlocked: [] };
  }

  return {
    nextProfile: {
      ...profile,
      questState: {
        ...profile.questState,
        unlockedAchievements: Array.from(currentUnlocked),
      },
    },
    newlyUnlocked,
  };
}

export interface QuestProgressEvent {
  matchCompleted?: boolean;
  rankedWin?: boolean;
  chaosWin?: boolean;
  bossDefeated?: boolean;
  endlessWaveCleared?: boolean;
  stage10Cleared?: boolean;
  selfBlankHit?: boolean;
  selfBlankStreakInMatch?: number;
  selfLiveHit?: boolean;
  itemUsed?: boolean;
  magnifierUsed?: boolean;
  allInWin?: boolean;
  shopCoinsSpent?: number;
}

function addDailyProgress(
  dailyQuests: DailyQuestProgress[],
  questId: DailyQuestId,
  amount: number
): DailyQuestProgress[] {
  return dailyQuests.map((q) => {
    if (q.id !== questId) return q;
    const def = DAILY_QUEST_POOL.find((d) => d.id === questId);
    const maxVal = def ? def.target : 999;
    return { ...q, progress: Math.min(maxVal, q.progress + amount) };
  });
}

function addWeeklyProgress(
  weeklyProgress: Record<WeeklyQuestId, number>,
  questId: WeeklyQuestId,
  amount: number
): Record<WeeklyQuestId, number> {
  const def = WEEKLY_QUESTS.find((w) => w.id === questId);
  const maxVal = def ? def.target : 9999;
  return {
    ...weeklyProgress,
    [questId]: Math.min(maxVal, (weeklyProgress[questId] ?? 0) + amount),
  };
}

export function applyQuestEvent(
  rawProfile: PlayerProfile,
  event: QuestProgressEvent
): {
  nextProfile: PlayerProfile;
  newlyUnlocked: AchievementDef[];
} {
  const synced = syncQuestResets(rawProfile);
  let dailyQuests = [...synced.questState.dailyQuests];
  let weeklyProgress = { ...synced.questState.weeklyProgress };
  const lifetime = { ...synced.questState.lifetimeStats };

  if (event.matchCompleted) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_play_3', 1);
  }
  if (event.selfBlankHit) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_self_blank_4', 1);
    lifetime.selfBlankTotal += 1;
  }
  if (typeof event.selfBlankStreakInMatch === 'number') {
    lifetime.maxSelfBlankStreakInMatch = Math.max(
      lifetime.maxSelfBlankStreakInMatch,
      event.selfBlankStreakInMatch
    );
  }
  if (event.selfLiveHit) {
    lifetime.selfLiveTotal += 1;
  }
  if (event.itemUsed) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_use_items_6', 1);
    lifetime.itemsUsedTotal += 1;
  }
  if (event.magnifierUsed) {
    weeklyProgress = addWeeklyProgress(weeklyProgress, 'weekly_magnifier_15', 1);
    lifetime.magnifierUsedTotal += 1;
  }
  if (event.allInWin) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_win_allin_1', 1);
    weeklyProgress = addWeeklyProgress(weeklyProgress, 'weekly_allin_wins_5', 1);
    lifetime.allInWinsTotal += 1;
  }
  if (event.bossDefeated) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_defeat_boss_3', 1);
    weeklyProgress = addWeeklyProgress(weeklyProgress, 'weekly_defeat_boss_25', 1);
    lifetime.bossesDefeatedTotal += 1;
  }
  if (event.rankedWin) {
    weeklyProgress = addWeeklyProgress(weeklyProgress, 'weekly_rank_wins_15', 1);
  }
  if (event.chaosWin) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_win_chaos_1', 1);
    lifetime.chaosWinsTotal += 1;
  }
  if (event.endlessWaveCleared) {
    dailyQuests = addDailyProgress(dailyQuests, 'daily_endless_3', 1);
  }
  if (event.stage10Cleared) {
    lifetime.stage10Cleared = true;
  }
  if (event.shopCoinsSpent && event.shopCoinsSpent > 0) {
    weeklyProgress = addWeeklyProgress(
      weeklyProgress,
      'weekly_shop_spend_1000',
      event.shopCoinsSpent
    );
    lifetime.shopCoinsSpentTotal += event.shopCoinsSpent;
  }

  const updatedProfile: PlayerProfile = {
    ...synced,
    questState: {
      ...synced.questState,
      dailyQuests,
      weeklyProgress,
      lifetimeStats: lifetime,
    },
  };

  return evaluateAchievements(updatedProfile);
}

export function hasUnclaimedQuestRewards(profile: PlayerProfile): boolean {
  const qs = profile.questState;
  const completedDailyCount = qs.dailyQuests.filter((q) => {
    const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
    return def ? q.progress >= def.target : false;
  }).length;

  const hasDailyUnclaimed = qs.dailyQuests.some((q) => {
    const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
    return def ? q.progress >= def.target && !q.claimed : false;
  });
  const hasChest3 = completedDailyCount >= 3 && !qs.dailyChest3Claimed;
  const hasChest5 = completedDailyCount >= 5 && !qs.dailyChest5Claimed;

  const hasWeeklyUnclaimed = WEEKLY_QUESTS.some(
    (w) => (qs.weeklyProgress[w.id] ?? 0) >= w.target && !qs.weeklyClaimed[w.id]
  );

  const hasAchUnclaimed = qs.unlockedAchievements.some(
    (id) => !qs.claimedAchievements.includes(id)
  );

  return hasDailyUnclaimed || hasChest3 || hasChest5 || hasWeeklyUnclaimed || hasAchUnclaimed;
}
