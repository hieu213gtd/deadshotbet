import { BOSSES, SKINS } from '../data/gameConfig';
import { BossId, PlayerProfile, RankedMatchRecord, SkinId, TitleId } from '../types/game';
import { createInitialQuestState, getTodayDateString, syncQuestResets } from './quests';

const STORAGE_KEY = 'van_cuoc_dinh_menh_profile_v3';
const VALID_SKIN_IDS = new Set<SkinId>(SKINS.map((s) => s.id));
const VALID_BOSS_IDS = new Set<BossId>(BOSSES.map((b) => b.id));

function sanitizeRankedHistory(raw: unknown): RankedMatchRecord[] {
  if (!Array.isArray(raw)) return [];
  const list: RankedMatchRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<RankedMatchRecord>;
    if (typeof rec.id !== 'string' || typeof rec.playedAt !== 'number') continue;
    const bossId: BossId =
      rec.opponentBossId && VALID_BOSS_IDS.has(rec.opponentBossId)
        ? rec.opponentBossId
        : 'than_bai';
    const skinId: SkinId =
      rec.equippedSkin && VALID_SKIN_IDS.has(rec.equippedSkin)
        ? rec.equippedSkin
        : 'default';
    list.push({
      id: rec.id,
      playedAt: rec.playedAt,
      victory: Boolean(rec.victory),
      rankProtected: Boolean(rec.rankProtected),
      pointsDelta: typeof rec.pointsDelta === 'number' ? Math.round(rec.pointsDelta) : 0,
      pointsAfter: typeof rec.pointsAfter === 'number' ? Math.max(100, Math.round(rec.pointsAfter)) : 1000,
      opponentName:
        typeof rec.opponentName === 'string' && rec.opponentName.trim().length > 0
          ? rec.opponentName.trim()
          : 'Đối Thủ Bí Ẩn',
      opponentBossId: bossId,
      playerHpLeft: typeof rec.playerHpLeft === 'number' ? Math.max(0, Math.round(rec.playerHpLeft)) : 0,
      shotsTaken: typeof rec.shotsTaken === 'number' ? Math.max(0, Math.round(rec.shotsTaken)) : 0,
      clutchPlays: typeof rec.clutchPlays === 'number' ? Math.max(0, Math.round(rec.clutchPlays)) : 0,
      equippedSkin: skinId,
    });
    if (list.length >= 10) break;
  }
  return list;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    displayName: '',
    avatarSkinId: 'default',
    coins: 80,
    unlockedSkins: ['default'],
    equippedSkin: 'default',
    unlockedTitles: ['daredevil'],
    equippedTitle: 'daredevil',
    winStreak: 0,
    bestStreak: 0,
    trophies: 0,
    matchesPlayed: 0,
    highestUnlockedStage: 1,
    rankedPoints: 1000,
    rankedWins: 0,
    rankedLosses: 0,
    rankedHistory: [],
    endlessBestWave: 0,
    rankProtectionCards: 0,
    luckyWheelDate: getTodayDateString(),
    luckyWheelFreeUsed: false,
    luckyWheelBonusSpins: 0,
    questState: createInitialQuestState(),
  };
}

export function hydrateProfile(parsed: Partial<PlayerProfile>): PlayerProfile {
  const defaults = createDefaultProfile();
  const baseQuest = createInitialQuestState();
  const pqs = parsed.questState;
  const mergedQuest = pqs
    ? {
        ...baseQuest,
        ...pqs,
        dailyQuests: Array.isArray(pqs.dailyQuests) ? pqs.dailyQuests : baseQuest.dailyQuests,
        weeklyProgress: {
          ...baseQuest.weeklyProgress,
          ...(pqs.weeklyProgress ?? {}),
        },
        weeklyClaimed: {
          ...baseQuest.weeklyClaimed,
          ...(pqs.weeklyClaimed ?? {}),
        },
        lifetimeStats: {
          ...baseQuest.lifetimeStats,
          ...(pqs.lifetimeStats ?? {}),
        },
        unlockedAchievements: Array.isArray(pqs.unlockedAchievements)
          ? pqs.unlockedAchievements
          : [],
        claimedAchievements: Array.isArray(pqs.claimedAchievements)
          ? pqs.claimedAchievements
          : [],
      }
    : baseQuest;

  const rawSkins = Array.isArray(parsed.unlockedSkins)
    ? parsed.unlockedSkins.filter((id): id is SkinId => VALID_SKIN_IDS.has(id as SkinId))
    : [];
  const unlockedSkins = rawSkins.length > 0 ? rawSkins : defaults.unlockedSkins;

  const unlockedTitles = Array.isArray(parsed.unlockedTitles) && parsed.unlockedTitles.length > 0
    ? (parsed.unlockedTitles as TitleId[])
    : defaults.unlockedTitles;

  const today = getTodayDateString();
  const savedWheelDate = typeof parsed.luckyWheelDate === 'string' ? parsed.luckyWheelDate : today;
  const isSameWheelDay = savedWheelDate === today;

  const equippedSkin =
    parsed.equippedSkin && unlockedSkins.includes(parsed.equippedSkin)
      ? parsed.equippedSkin
      : defaults.equippedSkin;

  const avatarSkinId =
    parsed.avatarSkinId && VALID_SKIN_IDS.has(parsed.avatarSkinId)
      ? parsed.avatarSkinId
      : equippedSkin;

  const displayName =
    typeof parsed.displayName === 'string' ? parsed.displayName.trim().slice(0, 20) : '';

  const hydrated: PlayerProfile = {
    displayName,
    avatarSkinId,
    coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? parsed.coins : defaults.coins,
    unlockedSkins,
    equippedSkin,
    unlockedTitles,
    equippedTitle:
      parsed.equippedTitle && unlockedTitles.includes(parsed.equippedTitle)
        ? parsed.equippedTitle
        : defaults.equippedTitle,
    winStreak: typeof parsed.winStreak === 'number' ? Math.max(0, parsed.winStreak) : 0,
    bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, parsed.bestStreak) : 0,
    trophies: typeof parsed.trophies === 'number' ? Math.max(0, parsed.trophies) : 0,
    matchesPlayed: typeof parsed.matchesPlayed === 'number' ? Math.max(0, parsed.matchesPlayed) : 0,
    highestUnlockedStage:
      typeof parsed.highestUnlockedStage === 'number'
        ? Math.max(1, Math.min(BOSSES.length, parsed.highestUnlockedStage))
        : 1,
    rankedPoints:
      typeof parsed.rankedPoints === 'number' ? Math.max(100, parsed.rankedPoints) : 1000,
    rankedWins: typeof parsed.rankedWins === 'number' ? Math.max(0, parsed.rankedWins) : 0,
    rankedLosses: typeof parsed.rankedLosses === 'number' ? Math.max(0, parsed.rankedLosses) : 0,
    rankedHistory: sanitizeRankedHistory(parsed.rankedHistory),
    endlessBestWave:
      typeof parsed.endlessBestWave === 'number' ? Math.max(0, parsed.endlessBestWave) : 0,
    rankProtectionCards:
      typeof parsed.rankProtectionCards === 'number' ? Math.max(0, Math.floor(parsed.rankProtectionCards)) : 0,
    luckyWheelDate: today,
    luckyWheelFreeUsed: isSameWheelDay ? Boolean(parsed.luckyWheelFreeUsed) : false,
    luckyWheelBonusSpins:
      typeof parsed.luckyWheelBonusSpins === 'number' ? Math.max(0, Math.floor(parsed.luckyWheelBonusSpins)) : 0,
    questState: mergedQuest,
  };

  return syncQuestResets(hydrated);
}

export function loadProfile(): PlayerProfile {
  const defaults = createDefaultProfile();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('van_cuoc_dinh_menh_profile_v2') ||
      localStorage.getItem('van_cuoc_dinh_menh_profile_v1');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return hydrateProfile(parsed);
  } catch {
    return defaults;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues safely
  }
}
