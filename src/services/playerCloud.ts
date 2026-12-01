import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { getRankTier } from '../data/gameConfig';
import { db } from '../lib/firebase';
import {
  AchievementId,
  PlayerProfile,
  QuestState,
  RankedMatchRecord,
  SkinId,
  TitleId,
} from '../types/game';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { hydrateProfile, saveProfile } from '../utils/storage';

const PLAYERS_COLLECTION = 'players';
const CLOUD_SESSION_KEY = 'van_cuoc_dinh_menh_cloud_session_v1';

export interface CloudSession {
  username: string;
  usernameLower: string;
  lastSyncedAt: number;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  rankedPoints: number;
  rankName: string;
  rankedWins: number;
  equippedTitle: TitleId;
  equippedSkin: SkinId;
  avatarSkinId: SkinId;
  isReal: boolean;
}

const SAMPLE_MASTERS: LeaderboardEntry[] = [
  {
    id: 'sample_ac_ma_ban_cuoc',
    username: 'Ác Ma Bàn Cược',
    rankedPoints: 2740,
    rankName: getRankTier(2740).label,
    rankedWins: 64,
    equippedTitle: 'demon_slayer',
    equippedSkin: 'void_singularity',
    avatarSkinId: 'void_singularity',
    isReal: false,
  },
  {
    id: 'sample_than_bai_sai_gon',
    username: 'Thần Bài Sài Gòn',
    rankedPoints: 2560,
    rankName: getRankTier(2560).label,
    rankedWins: 51,
    equippedTitle: 'casino_legend',
    equippedSkin: 'royal_gold_revolver',
    avatarSkinId: 'royal_gold_revolver',
    isReal: false,
  },
  {
    id: 'sample_vua_lat_keo',
    username: 'Vua Lật Kèo',
    rankedPoints: 2380,
    rankName: getRankTier(2380).label,
    rankedWins: 43,
    equippedTitle: 'comeback_king',
    equippedSkin: 'blood_ruby',
    avatarSkinId: 'blood_ruby',
    isReal: false,
  },
  {
    id: 'sample_nu_hoang_dan_bac',
    username: 'Nữ Hoàng Đạn Bạc',
    rankedPoints: 2190,
    rankName: getRankTier(2190).label,
    rankedWins: 37,
    equippedTitle: 'undefeated_god',
    equippedSkin: 'celestial_platinum',
    avatarSkinId: 'celestial_platinum',
    isReal: false,
  },
  {
    id: 'sample_sat_thu_ben_cang',
    username: 'Sát Thủ Bến Cảng',
    rankedPoints: 1960,
    rankName: getRankTier(1960).label,
    rankedWins: 31,
    equippedTitle: 'destroyer',
    equippedSkin: 'golden_dragon',
    avatarSkinId: 'golden_dragon',
    isReal: false,
  },
  {
    id: 'sample_ke_doc_vi',
    username: 'Kẻ Đọc Vị',
    rankedPoints: 1810,
    rankName: getRankTier(1810).label,
    rankedWins: 26,
    equippedTitle: 'allin_king',
    equippedSkin: 'crimson_ace',
    avatarSkinId: 'crimson_ace',
    isReal: false,
  },
  {
    id: 'sample_hac_long_vuong',
    username: 'Hắc Long Vương',
    rankedPoints: 1620,
    rankName: getRankTier(1620).label,
    rankedWins: 21,
    equippedTitle: 'lucky_emperor',
    equippedSkin: 'hoa_long_vuong',
    avatarSkinId: 'hoa_long_vuong',
    isReal: false,
  },
  {
    id: 'sample_bong_ma_casino',
    username: 'Bóng Ma Casino',
    rankedPoints: 1470,
    rankName: getRankTier(1470).label,
    rankedWins: 17,
    equippedTitle: 'gun_collector',
    equippedSkin: 'cyber_phantom',
    avatarSkinId: 'cyber_phantom',
    isReal: false,
  },
  {
    id: 'sample_cao_boi_dem',
    username: 'Cao Bồi Đêm',
    rankedPoints: 1290,
    rankName: getRankTier(1290).label,
    rankedWins: 12,
    equippedTitle: 'lucky_saint',
    equippedSkin: 'colt_classic',
    avatarSkinId: 'colt_classic',
    isReal: false,
  },
  {
    id: 'sample_tay_choi_ngam',
    username: 'Tay Chơi Ngầm',
    rankedPoints: 1120,
    rankName: getRankTier(1120).label,
    rankedWins: 7,
    equippedTitle: 'daredevil',
    equippedSkin: 'default',
    avatarSkinId: 'default',
    isReal: false,
  },
];

export function loadCloudSession(): CloudSession | null {
  try {
    const raw = localStorage.getItem(CLOUD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSession>;
    if (
      typeof parsed.username === 'string' &&
      parsed.username.trim().length >= 3 &&
      typeof parsed.usernameLower === 'string' &&
      parsed.usernameLower.trim().length >= 3
    ) {
      return {
        username: parsed.username.trim(),
        usernameLower: parsed.usernameLower.trim().toLowerCase(),
        lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCloudSession(session: CloudSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(CLOUD_SESSION_KEY);
    } else {
      localStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota issues safely
  }
}

export function validateUsername(raw: string): { ok: true; username: string; usernameLower: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 24) {
    return { ok: false, error: 'Tên tài khoản phải dài từ 3 đến 24 ký tự.' };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Tên tài khoản chỉ được dùng chữ cái không dấu, số, dấu chấm (.), gạch dưới (_) hoặc gạch ngang (-).',
    };
  }
  return {
    ok: true,
    username: trimmed,
    usernameLower: trimmed.toLowerCase(),
  };
}

export function validatePassword(raw: string): { ok: true; password: string } | { ok: false; error: string } {
  if (raw.length < 6 || raw.length > 64) {
    return { ok: false, error: 'Mật khẩu phải dài từ 6 đến 64 ký tự.' };
  }
  return { ok: true, password: raw };
}

function buildCloudProgressPayload(
  username: string,
  usernameLower: string,
  profile: PlayerProfile
) {
  const rankTier = getRankTier(profile.rankedPoints);
  return {
    username,
    usernameLower,
    displayName: profile.displayName,
    avatarSkinId: profile.avatarSkinId,
    coins: profile.coins,
    rankedPoints: profile.rankedPoints,
    rankName: rankTier.label,
    highestUnlockedStage: profile.highestUnlockedStage,
    unlockedSkins: profile.unlockedSkins,
    equippedSkin: profile.equippedSkin,
    achievements: profile.questState.unlockedAchievements,
    unlockedTitles: profile.unlockedTitles,
    equippedTitle: profile.equippedTitle,
    winStreak: profile.winStreak,
    bestStreak: profile.bestStreak,
    trophies: profile.trophies,
    matchesPlayed: profile.matchesPlayed,
    rankedWins: profile.rankedWins,
    rankedLosses: profile.rankedLosses,
    rankedHistory: profile.rankedHistory,
    endlessBestWave: profile.endlessBestWave,
    rankProtectionCards: profile.rankProtectionCards,
    luckyWheelDate: profile.luckyWheelDate,
    luckyWheelFreeUsed: profile.luckyWheelFreeUsed,
    luckyWheelBonusSpins: profile.luckyWheelBonusSpins,
    questState: profile.questState,
    updatedAt: serverTimestamp(),
  };
}

function extractProfileFromDoc(data: Record<string, unknown>): PlayerProfile {
  const rawQuest =
    data.questState && typeof data.questState === 'object'
      ? (data.questState as Partial<QuestState>)
      : undefined;

  const docAchievements = Array.isArray(data.achievements)
    ? (data.achievements as AchievementId[])
    : undefined;

  const mergedQuestState = rawQuest
    ? {
        ...rawQuest,
        unlockedAchievements: Array.isArray(rawQuest.unlockedAchievements)
          ? rawQuest.unlockedAchievements
          : docAchievements ?? [],
      }
    : docAchievements
    ? ({ unlockedAchievements: docAchievements } as Partial<QuestState>)
    : undefined;

  return hydrateProfile({
    displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
    avatarSkinId: typeof data.avatarSkinId === 'string' ? (data.avatarSkinId as SkinId) : undefined,
    coins: typeof data.coins === 'number' ? data.coins : undefined,
    rankedPoints: typeof data.rankedPoints === 'number' ? data.rankedPoints : undefined,
    highestUnlockedStage:
      typeof data.highestUnlockedStage === 'number' ? data.highestUnlockedStage : undefined,
    unlockedSkins: Array.isArray(data.unlockedSkins) ? (data.unlockedSkins as SkinId[]) : undefined,
    equippedSkin: typeof data.equippedSkin === 'string' ? (data.equippedSkin as SkinId) : undefined,
    unlockedTitles: Array.isArray(data.unlockedTitles) ? (data.unlockedTitles as TitleId[]) : undefined,
    equippedTitle: typeof data.equippedTitle === 'string' ? (data.equippedTitle as TitleId) : undefined,
    winStreak: typeof data.winStreak === 'number' ? data.winStreak : undefined,
    bestStreak: typeof data.bestStreak === 'number' ? data.bestStreak : undefined,
    trophies: typeof data.trophies === 'number' ? data.trophies : undefined,
    matchesPlayed: typeof data.matchesPlayed === 'number' ? data.matchesPlayed : undefined,
    rankedWins: typeof data.rankedWins === 'number' ? data.rankedWins : undefined,
    rankedLosses: typeof data.rankedLosses === 'number' ? data.rankedLosses : undefined,
    rankedHistory: Array.isArray(data.rankedHistory)
      ? (data.rankedHistory as RankedMatchRecord[])
      : undefined,
    endlessBestWave: typeof data.endlessBestWave === 'number' ? data.endlessBestWave : undefined,
    rankProtectionCards:
      typeof data.rankProtectionCards === 'number' ? data.rankProtectionCards : undefined,
    luckyWheelDate: typeof data.luckyWheelDate === 'string' ? data.luckyWheelDate : undefined,
    luckyWheelFreeUsed:
      typeof data.luckyWheelFreeUsed === 'boolean' ? data.luckyWheelFreeUsed : undefined,
    luckyWheelBonusSpins:
      typeof data.luckyWheelBonusSpins === 'number' ? data.luckyWheelBonusSpins : undefined,
    questState: mergedQuestState as QuestState | undefined,
  });
}

function mapFirestoreError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code.includes('permission-denied')) {
    return 'Firestore chưa cho phép ghi/đọc (Permission Denied). Hãy kiểm tra Rules trong Firebase Console.';
  }
  if (code.includes('unavailable') || code.includes('network')) {
    return 'Không thể kết nối máy chủ đám mây. Vui lòng kiểm tra mạng Internet.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Đã có lỗi kết nối Firestore. Vui lòng thử lại.';
}

export async function registerPlayerAccount(
  rawUsername: string,
  rawPassword: string,
  currentProfile: PlayerProfile
): Promise<
  | { ok: true; session: CloudSession; profile: PlayerProfile }
  | { ok: false; error: string }
> {
  const uCheck = validateUsername(rawUsername);
  if (!uCheck.ok) return uCheck;

  const pCheck = validatePassword(rawPassword);
  if (!pCheck.ok) return pCheck;

  try {
    const playerRef = doc(db, PLAYERS_COLLECTION, uCheck.usernameLower);
    const existing = await getDoc(playerRef);
    if (existing.exists()) {
      return {
        ok: false,
        error: `Tên tài khoản "${uCheck.username}" đã tồn tại. Vui lòng chọn tên khác hoặc ấn Đăng Nhập.`,
      };
    }

    const hashedPassword = await hashPassword(pCheck.password);
    const hydrated = hydrateProfile(currentProfile);
    const payload = {
      ...buildCloudProgressPayload(uCheck.username, uCheck.usernameLower, hydrated),
      password: hashedPassword,
      createdAt: serverTimestamp(),
    };

    await setDoc(playerRef, payload);

    const session: CloudSession = {
      username: uCheck.username,
      usernameLower: uCheck.usernameLower,
      lastSyncedAt: Date.now(),
    };
    saveCloudSession(session);
    saveProfile(hydrated);

    return { ok: true, session, profile: hydrated };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

export async function loginPlayerAccount(
  rawUsername: string,
  rawPassword: string
): Promise<
  | { ok: true; session: CloudSession; profile: PlayerProfile }
  | { ok: false; error: string }
> {
  const uCheck = validateUsername(rawUsername);
  if (!uCheck.ok) return uCheck;

  if (!rawPassword) {
    return { ok: false, error: 'Vui lòng nhập mật khẩu.' };
  }

  try {
    const playerRef = doc(db, PLAYERS_COLLECTION, uCheck.usernameLower);
    const snap = await getDoc(playerRef);
    if (!snap.exists()) {
      return { ok: false, error: 'Tên tài khoản hoặc mật khẩu không chính xác.' };
    }

    const data = snap.data() as Record<string, unknown>;
    const storedHash = typeof data.password === 'string' ? data.password : '';
    const valid = await verifyPassword(rawPassword, storedHash);
    if (!valid) {
      return { ok: false, error: 'Tên tài khoản hoặc mật khẩu không chính xác.' };
    }

    const restoredProfile = extractProfileFromDoc(data);
    const displayName =
      typeof data.username === 'string' && data.username.trim().length > 0
        ? data.username.trim()
        : uCheck.username;

    const session: CloudSession = {
      username: displayName,
      usernameLower: uCheck.usernameLower,
      lastSyncedAt: Date.now(),
    };

    saveCloudSession(session);
    saveProfile(restoredProfile);

    return { ok: true, session, profile: restoredProfile };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

export async function fetchCloudProfile(
  usernameLower: string
): Promise<{ ok: true; profile: PlayerProfile; username: string } | { ok: false; error: string }> {
  try {
    const playerRef = doc(db, PLAYERS_COLLECTION, usernameLower);
    const snap = await getDoc(playerRef);
    if (!snap.exists()) {
      return { ok: false, error: 'Không tìm thấy tài khoản trên đám mây.' };
    }
    const data = snap.data() as Record<string, unknown>;
    const profile = extractProfileFromDoc(data);
    const username =
      typeof data.username === 'string' && data.username.trim().length > 0
        ? data.username.trim()
        : usernameLower;
    saveProfile(profile);
    return { ok: true, profile, username };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

export async function syncProfileToCloud(
  session: CloudSession,
  profile: PlayerProfile
): Promise<{ ok: true; syncedAt: number } | { ok: false; error: string }> {
  try {
    const playerRef = doc(db, PLAYERS_COLLECTION, session.usernameLower);
    const payload = buildCloudProgressPayload(session.username, session.usernameLower, profile);
    await setDoc(playerRef, payload, { merge: true });
    const syncedAt = Date.now();
    saveCloudSession({ ...session, lastSyncedAt: syncedAt });
    return { ok: true, syncedAt };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

export async function fetchLeaderboardTop10(): Promise<{
  entries: LeaderboardEntry[];
  realCount: number;
  offlineFallback: boolean;
}> {
  try {
    const playersRef = collection(db, PLAYERS_COLLECTION);
    const q = query(playersRef, orderBy('rankedPoints', 'desc'), limit(10));
    const snapshot = await getDocs(q);

    const realEntries: LeaderboardEntry[] = [];
    const seenNames = new Set<string>();

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const accountName =
        typeof data.username === 'string' && data.username.trim().length > 0
          ? data.username.trim()
          : docSnap.id;
      const customDisplay =
        typeof data.displayName === 'string' && data.displayName.trim().length > 0
          ? data.displayName.trim()
          : '';
      const username = customDisplay || accountName;
      const points =
        typeof data.rankedPoints === 'number' && Number.isFinite(data.rankedPoints)
          ? Math.max(100, Math.round(data.rankedPoints))
          : 1000;
      const tier = getRankTier(points);
      const rankName =
        typeof data.rankName === 'string' && data.rankName.trim().length > 0
          ? data.rankName.trim()
          : tier.label;
      const equippedSkin =
        typeof data.equippedSkin === 'string' ? (data.equippedSkin as SkinId) : 'default';
      const avatarSkinId =
        typeof data.avatarSkinId === 'string' ? (data.avatarSkinId as SkinId) : equippedSkin;

      seenNames.add(username.toLowerCase());
      realEntries.push({
        id: docSnap.id,
        username,
        rankedPoints: points,
        rankName,
        rankedWins: typeof data.rankedWins === 'number' ? Math.max(0, data.rankedWins) : 0,
        equippedTitle:
          typeof data.equippedTitle === 'string' ? (data.equippedTitle as TitleId) : 'daredevil',
        equippedSkin,
        avatarSkinId,
        isReal: true,
      });
    });

    const combined = [...realEntries];
    if (combined.length < 10) {
      for (const sample of SAMPLE_MASTERS) {
        if (combined.length >= 10) break;
        if (seenNames.has(sample.username.toLowerCase())) continue;
        combined.push(sample);
      }
    }

    combined.sort((a, b) => b.rankedPoints - a.rankedPoints);

    return {
      entries: combined.slice(0, 10),
      realCount: realEntries.length,
      offlineFallback: false,
    };
  } catch {
    return {
      entries: [...SAMPLE_MASTERS].sort((a, b) => b.rankedPoints - a.rankedPoints).slice(0, 10),
      realCount: 0,
      offlineFallback: true,
    };
  }
}
