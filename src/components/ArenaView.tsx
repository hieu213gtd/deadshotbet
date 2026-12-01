import {
  ArrowLeft,
  Coins,
  Copy,
  Cpu,
  Crown,
  Flame,
  HeartPulse,
  Link2,
  MessageSquareWarning,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trophy,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_ITEM_TYPES,
  BOSSES,
  ENDLESS_BUFFS,
  getRankTier,
  getTitleMeta,
  MAX_ITEMS_PER_SIDE,
  TABLE_BACKDROP_IMAGE,
} from '../data/gameConfig';
import {
  BossConfig,
  BossMood,
  CannonAim,
  EndlessBuffDef,
  GameMode,
  HighStakesConfig,
  ItemInstance,
  ItemType,
  MatchStats,
  PlayerProfile,
  RoundPhase,
  ShellType,
  SoloRoomConfig,
  TitlePassiveEffect,
  TurnOwner,
} from '../types/game';
import { QuestProgressEvent } from '../utils/quests';
import {
  createRoomBroadcastChannel,
  readRoomState,
  SyncedMatchState,
  writeRoomState,
} from '../utils/roomSync';
import { soundFX } from '../utils/sound';
import { Arena3DScene } from './Arena3DScene';
import { BossAvatar } from './BossAvatar';
import { CannonVisual } from './CannonVisual';
import { GunAvatar } from './GunAvatar';
import { HealthBar } from './HealthBar';
import { ItemCard } from './ItemCard';
import { ParticleCanvas } from './ParticleCanvas';
import { RankBadge } from './RankBadge';

interface ArenaViewProps {
  profile: PlayerProfile;
  mode: GameMode;
  initialStage: number;
  soloRoom: SoloRoomConfig | null;
  highStakesConfig: HighStakesConfig | null;
  muted: boolean;
  isCompactLandscape?: boolean;
  onToggleMute: () => void;
  onStageCleared: (clearedStage: number, rewardCoins: number) => void;
  onEndlessWaveCleared: (waveCleared: number, rewardCoins: number) => void;
  onMatchFinished: (stats: MatchStats) => void;
  onQuestEvent: (ev: QuestProgressEvent) => void;
  onRequestReviveAd: (onRevived: () => void, onAbandon: () => void) => void;
  onSpendHighStakesBet: (betAmount: number) => boolean;
  onOpenHighStakes: () => void;
  onExitToLobby: () => void;
  onOpenShop: () => void;
}

const BLUFF_PHRASES = [
  'Viên này xịt chắc!',
  'Vĩnh biệt nhé!',
  'Dám cược không?',
] as const;

const BOSS_BLUFF_COUNTERS = [
  'Đừng hòng lừa được ta!',
  'Ngươi run tay rồi đấy à?',
  'Cứ bóp cò đi xem nào!',
  'Miệng thì cứng lắm...',
];

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildChamber(difficultyLevel: number, isChaos = false, chaosHealBoost = 0): ShellType[] {
  if (isChaos) {
    const total = 5 + Math.floor(Math.random() * 3); // 5..7 shells
    const shells: ShellType[] = ['LIVE', 'BLANK', 'REVERSE', 'HEAL'];
    const healThreshold = Math.max(0.75, 0.9 - chaosHealBoost);
    const revThreshold = Math.max(0.64, healThreshold - 0.12);
    const liveThreshold = 0.42 - chaosHealBoost * 0.5;
    while (shells.length < total) {
      const r = Math.random();
      if (r < liveThreshold) shells.push('LIVE');
      else if (r < revThreshold) shells.push('BLANK');
      else if (r < healThreshold) shells.push('REVERSE');
      else shells.push('HEAL');
    }
    for (let i = shells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shells[i], shells[j]] = [shells[j], shells[i]];
    }
    return shells;
  }

  const minTotal = difficultyLevel <= 2 ? 4 : 5;
  const maxTotal =
    difficultyLevel <= 2 ? 5 : difficultyLevel <= 6 ? 6 : difficultyLevel <= 15 ? 7 : 8;
  const total = minTotal + Math.floor(Math.random() * (maxTotal - minTotal + 1));

  // Balanced mix with at least 1 LIVE and 1 BLANK, hidden from player
  const minLive = Math.max(1, Math.floor(total * 0.35));
  const maxLive = Math.min(total - 1, Math.ceil(total * 0.65));
  const liveCount = minLive + Math.floor(Math.random() * (maxLive - minLive + 1));
  const blankCount = total - liveCount;

  const shells: ShellType[] = [
    ...Array<ShellType>(liveCount).fill('LIVE'),
    ...Array<ShellType>(blankCount).fill('BLANK'),
  ];

  for (let i = shells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shells[i], shells[j]] = [shells[j], shells[i]];
  }

  return shells;
}

function drawItems(
  existing: ItemInstance[],
  count: number,
  passive?: TitlePassiveEffect
): ItemInstance[] {
  if (count <= 0) return existing;
  const result = [...existing];
  const rareBoost = passive?.rareItemBoost ?? 0;
  const magBoost = passive?.magnifierBoost ?? 0;
  const medBoost = passive?.medkitBoost ?? 0;

  const weights = ALL_ITEM_TYPES.map((t) => {
    let w = 1;
    if (rareBoost > 0 && (t === 'OVERCHARGE' || t === 'MEDKIT' || t === 'HANDCUFFS')) {
      w += rareBoost * 3;
    }
    if (magBoost > 0 && t === 'MAGNIFIER') {
      w += magBoost * 4;
    }
    if (medBoost > 0 && t === 'MEDKIT') {
      w += medBoost * 4;
    }
    return w;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  for (let i = 0; i < count && result.length < MAX_ITEMS_PER_SIDE; i++) {
    let roll = Math.random() * totalWeight;
    let picked: ItemType = ALL_ITEM_TYPES[0];
    for (let j = 0; j < ALL_ITEM_TYPES.length; j++) {
      roll -= weights[j];
      if (roll <= 0) {
        picked = ALL_ITEM_TYPES[j];
        break;
      }
    }
    result.push({ id: uid(), type: picked });
  }
  return result;
}

function shellLabel(shell: ShellType): string {
  switch (shell) {
    case 'LIVE':
      return 'ĐẠN NỔ';
    case 'BLANK':
      return 'ĐẠN XỊT';
    case 'REVERSE':
      return 'ĐẠN ĐẢO NGƯỢC';
    case 'HEAL':
      return 'ĐẠN HỒI PHỤC';
  }
}

function pickTwoEndlessBuffs(currentMaxHp: number): EndlessBuffDef[] {
  const pool = ENDLESS_BUFFS.filter((b) => !(b.id === 'max_hp_up' && currentMaxHp >= 6));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 2);
}

export function ArenaView({
  profile,
  mode: initialMode,
  initialStage,
  soloRoom,
  highStakesConfig,
  muted,
  isCompactLandscape = false,
  onToggleMute,
  onStageCleared,
  onEndlessWaveCleared,
  onMatchFinished,
  onQuestEvent,
  onRequestReviveAd,
  onSpendHighStakesBet,
  onOpenHighStakes,
  onExitToLobby,
  onOpenShop,
}: ArenaViewProps) {
  const [activeMode, setActiveMode] = useState<GameMode>(initialMode);
  const [stageIndex, setStageIndex] = useState(() =>
    Math.max(0, Math.min(BOSSES.length - 1, initialStage - 1))
  );
  const [endlessWave, setEndlessWave] = useState(1);
  const [endlessBonusMaxHp, setEndlessBonusMaxHp] = useState(0);
  const [endlessOracleActive, setEndlessOracleActive] = useState(false);
  const [endlessFirstShotBoost, setEndlessFirstShotBoost] = useState(false);
  const [endlessBuffChoices, setEndlessBuffChoices] = useState<EndlessBuffDef[]>([]);

  // For Ranked mode: pick a secret random boss without announcing beforehand
  const [rankedBoss] = useState<BossConfig>(() => {
    const pool = BOSSES.slice(2);
    return pickRandom(pool);
  });

  // For Chaos mode: pick an entertaining boss opponent
  const [chaosBoss] = useState<BossConfig>(() => pickRandom(BOSSES.slice(2, 8)));

  const isRanked = activeMode === 'RANKED';
  const isHighStakes = activeMode === 'HIGH_STAKES';
  const isEndless = activeMode === 'ENDLESS';
  const isChaos = activeMode === 'CHAOS';
  const isPassPlay = activeMode === 'SOLO_PASS_PLAY';
  const isSyncRoom = activeMode === 'SOLO_SYNC';
  const isSoloSim = activeMode === 'SOLO_SIM';

  const currentStageBoss = isEndless
    ? BOSSES[(endlessWave - 1) % BOSSES.length]
    : BOSSES[stageIndex];

  const effectivePlayerMaxHp = isEndless
    ? Math.min(6, 4 + endlessBonusMaxHp)
    : isRanked || isChaos || isPassPlay || isSyncRoom || isSoloSim
    ? 4
    : currentStageBoss.maxHp;

  const effectiveBossMaxHp = isEndless
    ? Math.min(6, 3 + Math.floor((endlessWave - 1) / 3))
    : isRanked || isChaos || isPassPlay || isSyncRoom || isSoloSim
    ? 4
    : currentStageBoss.maxHp;

  const effectiveItemsPerReload = isRanked
    ? 0
    : isEndless
    ? 2
    : isChaos || isPassPlay || isSyncRoom || isSoloSim
    ? 3
    : currentStageBoss.itemsPerReload;

  const currentRankTier = getRankTier(profile.rankedPoints);
  const equippedTitleMeta = getTitleMeta(profile.equippedTitle);
  const equippedTitle = equippedTitleMeta.name;
  const titlePassive = equippedTitleMeta.passive;
  const passivesEnabled = !isRanked && !isPassPlay && !isSyncRoom;
  const baseTurnDuration = 10 + (passivesEnabled ? titlePassive.extraTurnSeconds ?? 0 : 0);

  const baseReward = isRanked
    ? currentRankTier.bonusCoinsOnWin
    : isHighStakes
    ? highStakesConfig?.winPayout ?? currentStageBoss.rewardCoins
    : isEndless
    ? Math.round(((100 + endlessWave * 30) * 0.987) / 2)
    : isChaos
    ? 89
    : isPassPlay || isSyncRoom || isSoloSim
    ? 59
    : currentStageBoss.rewardCoins;

  const titleBonusPct = !passivesEnabled
    ? 0
    : (titlePassive.winCoinPct ?? 0) +
      (!isRanked && !isChaos && !isSoloSim ? titlePassive.bossCoinPct ?? 0 : 0) +
      (isEndless ? titlePassive.endlessCoinPct ?? 0 : 0) +
      (isChaos ? titlePassive.chaosCoinPct ?? 0 : 0);

  const effectiveReward = Math.round(baseReward * (1 + titleBonusPct));

  const boss: BossConfig = isRanked ? rankedBoss : isChaos ? chaosBoss : currentStageBoss;

  // Player & Opponent States
  const [playerHp, setPlayerHp] = useState(effectivePlayerMaxHp);
  const [bossHp, setBossHp] = useState(effectiveBossMaxHp);
  const [playerItems, setPlayerItems] = useState<ItemInstance[]>([]);
  const [bossItems, setBossItems] = useState<ItemInstance[]>([]);

  const [chamber, setChamber] = useState<ShellType[]>([]);
  const [chamberTotalOnLoad, setChamberTotalOnLoad] = useState(0);
  const [spentShells, setSpentShells] = useState<ShellType[]>([]);

  const [phase, setPhase] = useState<RoundPhase>('LOADING_REVEAL');
  const [turnOwner, setTurnOwner] = useState<TurnOwner>('PLAYER');

  const [overcharged, setOvercharged] = useState(false);
  const [allInActive, setAllInActive] = useState(false);
  const [playerAllInUsedRound, setPlayerAllInUsedRound] = useState(false);
  const [bossAllInUsedRound, setBossAllInUsedRound] = useState(false);

  const [turnSecondsLeft, setTurnSecondsLeft] = useState(baseTurnDuration);
  const [turnSerial, setTurnSerial] = useState(1);

  const [playerBluffBubble, setPlayerBluffBubble] = useState<{ id: number; text: string } | null>(null);
  const [oppBluffBubble, setOppBluffBubble] = useState<{ id: number; text: string } | null>(null);

  const [playerCuffed, setPlayerCuffed] = useState(false);
  const [bossCuffed, setBossCuffed] = useState(false);

  const [playerPeekedShell, setPlayerPeekedShell] = useState<ShellType | null>(null);
  const [bossPeekedShell, setBossPeekedShell] = useState<ShellType | null>(null);

  const [cannonAim, setCannonAim] = useState<CannonAim>('neutral');
  const [lastShotEffect, setLastShotEffect] = useState<{
    id: number;
    shell: ShellType;
    shockwave?: boolean;
  } | null>(null);
  const [shakeMode, setShakeMode] = useState<'none' | 'light' | 'heavy' | 'crit'>('none');
  const [playerHitFlashKey, setPlayerHitFlashKey] = useState<number | null>(null);

  const [revivedInMatch, setRevivedInMatch] = useState(false);
  const [revivePromptData, setRevivePromptData] = useState<{
    pendingStats: MatchStats;
    restChamber: ShellType[];
    pItems: ItemInstance[];
    bItems: ItemInstance[];
    targetStageIdx: number;
    waveNum: number;
  } | null>(null);

  const [bossMood, setBossMood] = useState<BossMood>('idle');
  const [bossSpeech, setBossSpeech] = useState<string>(() =>
    isRanked
      ? 'Không vật phẩm. Không khoan nhượng. Bắt đầu đi.'
      : isHighStakes && highStakesConfig
      ? `Chào mừng tới ${highStakesConfig.tableName}! Cược ${highStakesConfig.betAmount} Xu trên bàn!`
      : isChaos
      ? 'Coi chừng viên Tím Đảo Ngược và Xanh Lá Hồi Phục!'
      : isEndless
      ? 'Sinh tồn vô tận: thắng không hồi đầy máu đâu nhé.'
      : isSoloSim
      ? `Đã kết nối phòng #${soloRoom?.roomCode ?? '0000'}. Chúc may mắn!`
      : pickRandom(boss.taunts.start)
  );
  const [actionBanner, setActionBanner] = useState<string>('Đang nạp đạn ngẫu nhiên...');

  // Sync Room state for BroadcastChannel / localStorage 2-tab mode
  const mySyncRole: 'P1' | 'P2' = soloRoom?.subMode === 'SYNC_GUEST' ? 'P2' : 'P1';
  const [syncWaitingGuest, setSyncWaitingGuest] = useState(
    isSyncRoom && soloRoom?.subMode === 'SYNC_HOST'
  );
  const [syncVersion, setSyncVersion] = useState(1);
  const [copiedRoom, setCopiedRoom] = useState(false);

  const [stats, setStats] = useState<MatchStats>({
    stagesCleared: 0,
    clutchPlays: 0,
    correctPredictions: 0,
    totalShotsTaken: 0,
    coinsEarned: 0,
    victory: false,
    mode: initialMode,
    endlessWavesCleared: 0,
    highStakesBet: highStakesConfig?.betAmount,
    highStakesTableName: highStakesConfig?.tableName,
  });

  const selfBlankStreakRef = useRef(false);
  const consecutiveSelfBlankCountRef = useRef(0);
  const [selfBlankStreak, setSelfBlankStreak] = useState(0);
  const cursedHandQueuedItemRef = useRef(false);
  const sessionTokenRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);
  const autoFiredTurnRef = useRef<number>(0);
  const lastHandledBluffIdRef = useRef<number>(0);
  const lastHandledShotIdRef = useRef<number>(0);
  const prevSyncMyTurnRef = useRef<boolean>(false);

  // Player look-direction tracking for Three.js Spotlight, Canvas 2D ParticleEngine & 3D perspective
  const gunAnchorRef = useRef<HTMLDivElement>(null);
  const lookOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);
  const smoothGazeX = useSpring(gazeX, { stiffness: 115, damping: 22 });
  const smoothGazeY = useSpring(gazeY, { stiffness: 115, damping: 22 });
  const gunTiltY = useTransform(smoothGazeX, [-1, 1], [-6, 6]);
  const gunTiltX = useTransform(smoothGazeY, [-1, 1], [15, 5]);
  const gunShadowX = useTransform(smoothGazeX, [-1, 1], [26, -26]);
  const gunShadowY = useTransform(smoothGazeY, [-1, 1], [28, 10]);
  const gunSheenX = useTransform(smoothGazeX, [-1, 1], [-55, 55]);

  const handleArenaPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      lookOffsetRef.current = { x: nx, y: ny };
      gazeX.set(nx);
      gazeY.set(ny);
    },
    [gazeX, gazeY]
  );

  const handleArenaPointerLeave = useCallback(() => {
    lookOffsetRef.current = { x: 0, y: 0 };
    gazeX.set(0);
    gazeY.set(0);
  }, [gazeX, gazeY]);

  const clearAllTimers = useCallback(() => {
    sessionTokenRef.current += 1;
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  const wait = useCallback((ms: number, token: number) => {
    return new Promise<boolean>((resolve) => {
      const id = window.setTimeout(() => {
        resolve(sessionTokenRef.current === token);
      }, ms);
      timeoutsRef.current.push(id);
    });
  }, []);

  const triggerShake = useCallback((mode: 'light' | 'heavy' | 'crit' | boolean) => {
    const resolved: 'light' | 'heavy' | 'crit' =
      mode === true ? 'heavy' : mode === false ? 'light' : mode;
    setShakeMode('none');
    requestAnimationFrame(() => {
      setShakeMode(resolved);
    });
    const id = window.setTimeout(() => setShakeMode('none'), resolved === 'crit' ? 620 : 520);
    timeoutsRef.current.push(id);
  }, []);

  const triggerDeviceVibrate = useCallback((pattern: number | number[]) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore if vibration unsupported or blocked
    }
  }, []);

  const triggerPlayerHitFeedback = useCallback(
    (isCrit: boolean) => {
      const flashId = Date.now();
      setPlayerHitFlashKey(flashId);
      triggerDeviceVibrate(isCrit ? [95, 35, 160] : [75, 35, 100]);
      const id = window.setTimeout(() => {
        setPlayerHitFlashKey((cur) => (cur === flashId ? null : cur));
      }, 520);
      timeoutsRef.current.push(id);
    },
    [triggerDeviceVibrate]
  );

  // Broadcast synced state helper for SOLO_SYNC mode
  const publishSyncState = useCallback(
    (overrides: Partial<SyncedMatchState>, baseVersion: number) => {
      if (!isSyncRoom || !soloRoom) return;
      const roomCode = soloRoom.roomCode;
      const existing = readRoomState(roomCode);
      const nextState: SyncedMatchState = {
        version: baseVersion + 1,
        roomCode,
        hostJoined: true,
        guestJoined: existing?.guestJoined ?? mySyncRole === 'P2',
        p1Hp: mySyncRole === 'P1' ? playerHp : bossHp,
        p2Hp: mySyncRole === 'P1' ? bossHp : playerHp,
        maxHp: effectivePlayerMaxHp,
        p1Items: mySyncRole === 'P1' ? playerItems : bossItems,
        p2Items: mySyncRole === 'P1' ? bossItems : playerItems,
        chamber,
        spentShells,
        turn: turnOwner === 'PLAYER' ? mySyncRole : mySyncRole === 'P1' ? 'P2' : 'P1',
        overcharged,
        allInActive,
        p1AllInUsedRound: mySyncRole === 'P1' ? playerAllInUsedRound : bossAllInUsedRound,
        p2AllInUsedRound: mySyncRole === 'P1' ? bossAllInUsedRound : playerAllInUsedRound,
        p1Cuffed: mySyncRole === 'P1' ? playerCuffed : bossCuffed,
        p2Cuffed: mySyncRole === 'P1' ? bossCuffed : playerCuffed,
        p1Peeked: mySyncRole === 'P1' ? playerPeekedShell : bossPeekedShell,
        p2Peeked: mySyncRole === 'P1' ? bossPeekedShell : playerPeekedShell,
        lastActionText: actionBanner,
        winner: null,
        updatedAt: Date.now(),
        ...overrides,
      };
      setSyncVersion(nextState.version);
      writeRoomState(nextState);
      const ch = createRoomBroadcastChannel(roomCode);
      ch?.postMessage({ type: 'SYNC_STATE', state: nextState });
      ch?.close();
    },
    [
      actionBanner,
      allInActive,
      bossAllInUsedRound,
      bossCuffed,
      bossHp,
      bossItems,
      bossPeekedShell,
      chamber,
      effectivePlayerMaxHp,
      isSyncRoom,
      mySyncRole,
      overcharged,
      playerAllInUsedRound,
      playerCuffed,
      playerHp,
      playerItems,
      playerPeekedShell,
      soloRoom,
      spentShells,
      turnOwner,
    ]
  );

  // Apply incoming SyncedMatchState to local UI
  const applySyncedState = useCallback(
    (st: SyncedMatchState) => {
      setSyncVersion(st.version);
      if (st.guestJoined) {
        setSyncWaitingGuest(false);
      }

      const myHp = mySyncRole === 'P1' ? st.p1Hp : st.p2Hp;
      const oppHp = mySyncRole === 'P1' ? st.p2Hp : st.p1Hp;
      const myItems = mySyncRole === 'P1' ? st.p1Items : st.p2Items;
      const oppItems = mySyncRole === 'P1' ? st.p2Items : st.p1Items;
      const myCuffed = mySyncRole === 'P1' ? st.p1Cuffed : st.p2Cuffed;
      const oppCuffed = mySyncRole === 'P1' ? st.p2Cuffed : st.p1Cuffed;
      const myPeek = mySyncRole === 'P1' ? st.p1Peeked : st.p2Peeked;
      const oppPeek = mySyncRole === 'P1' ? st.p2Peeked : st.p1Peeked;
      const myAllInUsed = mySyncRole === 'P1' ? Boolean(st.p1AllInUsedRound) : Boolean(st.p2AllInUsedRound);
      const oppAllInUsed = mySyncRole === 'P1' ? Boolean(st.p2AllInUsedRound) : Boolean(st.p1AllInUsedRound);

      setPlayerHp(myHp);
      setBossHp(oppHp);
      setPlayerItems(myItems);
      setBossItems(oppItems);
      setChamber(st.chamber);
      setChamberTotalOnLoad(st.chamber.length + st.spentShells.length);
      setSpentShells(st.spentShells);
      setOvercharged(st.overcharged);
      setAllInActive(Boolean(st.allInActive));
      setPlayerAllInUsedRound(myAllInUsed);
      setBossAllInUsedRound(oppAllInUsed);
      setPlayerCuffed(myCuffed);
      setBossCuffed(oppCuffed);
      setPlayerPeekedShell(myPeek);
      setBossPeekedShell(oppPeek);
      setActionBanner(st.lastActionText);

      if (st.lastBluff && st.lastBluff.id !== lastHandledBluffIdRef.current) {
        lastHandledBluffIdRef.current = st.lastBluff.id;
        soundFX.playBluffPing();
        const bluffObj = { id: st.lastBluff.id, text: st.lastBluff.text };
        if (st.lastBluff.sender === mySyncRole) {
          setPlayerBluffBubble(bluffObj);
        } else {
          setOppBluffBubble(bluffObj);
        }
      }

      let gotNewShot = false;
      if (st.lastShot && st.lastShot.id !== lastHandledShotIdRef.current) {
        lastHandledShotIdRef.current = st.lastShot.id;
        gotNewShot = true;
        const isCritShot = st.lastShot.shell === 'LIVE' && st.lastShot.damage >= 2;
        setLastShotEffect({
          id: st.lastShot.id,
          shell: st.lastShot.shell,
          shockwave: isCritShot,
        });
        if (st.lastShot.shell === 'LIVE') {
          soundFX.playLiveShot(isCritShot);
          if (isCritShot) soundFX.playShockwaveImpact();
          const bounceTid = window.setTimeout(() => soundFX.playShellBounce(), 120);
          timeoutsRef.current.push(bounceTid);
          triggerShake(isCritShot ? 'crit' : 'heavy');
          if (st.lastShot.target === mySyncRole) {
            triggerPlayerHitFeedback(isCritShot);
          } else if (isCritShot) {
            triggerDeviceVibrate([55, 25, 75]);
          }
        } else if (st.lastShot.shell === 'REVERSE' || st.lastShot.shell === 'HEAL') {
          const bounceTid = window.setTimeout(() => soundFX.playShellBounce(), 120);
          timeoutsRef.current.push(bounceTid);
        } else {
          soundFX.playBlankClick();
        }
      }

      if (st.winner) {
        const iWon = st.winner === mySyncRole;
        setPhase('MATCH_OVER');
        setStats((prev) => ({
          ...prev,
          victory: iWon,
          coinsEarned: iWon ? effectiveReward : 0,
          mode: 'SOLO_SYNC',
        }));
        if (iWon) {
          soundFX.playVictory();
          const coinTid = window.setTimeout(() => soundFX.playCoinReward(), 260);
          timeoutsRef.current.push(coinTid);
          onStageCleared(0, effectiveReward);
        } else {
          soundFX.playDefeat();
        }
        onMatchFinished({
          stagesCleared: iWon ? 1 : 0,
          clutchPlays: stats.clutchPlays,
          correctPredictions: stats.correctPredictions,
          totalShotsTaken: stats.totalShotsTaken,
          coinsEarned: iWon ? effectiveReward : 0,
          victory: iWon,
          mode: 'SOLO_SYNC',
        });
        return;
      }

      const myTurn = st.turn === mySyncRole;
      setTurnOwner(myTurn ? 'PLAYER' : 'BOSS');
      setPhase(myTurn ? 'PLAYER_TURN' : 'BOSS_THINKING');
      if (myTurn && (!prevSyncMyTurnRef.current || gotNewShot)) {
        setTurnSerial((s) => s + 1);
      }
      prevSyncMyTurnRef.current = myTurn;
    },
    [
      effectiveReward,
      mySyncRole,
      onMatchFinished,
      onStageCleared,
      stats.clutchPlays,
      stats.correctPredictions,
      stats.totalShotsTaken,
      triggerDeviceVibrate,
      triggerPlayerHitFeedback,
      triggerShake,
    ]
  );

  // Initialize a stage/wave or reload chamber
  const startReload = useCallback(
    (
      targetStageIndex: number,
      nextTurn: TurnOwner,
      existingPlayerItems: ItemInstance[],
      existingBossItems: ItemInstance[],
      resetPlayerHp: boolean,
      resetBossHp: boolean,
      waveOverride?: number,
      oraclePeekOnLoad?: boolean,
      maxHpOverride?: number
    ) => {
      clearAllTimers();
      const token = sessionTokenRef.current;
      const waveVal = waveOverride ?? endlessWave;
      const stageBoss = isRanked
        ? rankedBoss
        : isChaos
        ? chaosBoss
        : isEndless
        ? BOSSES[(waveVal - 1) % BOSSES.length]
        : BOSSES[targetStageIndex];

      const pMaxHp =
        typeof maxHpOverride === 'number'
          ? maxHpOverride
          : isEndless
          ? Math.min(6, 4 + endlessBonusMaxHp)
          : isRanked || isChaos || isPassPlay || isSyncRoom || isSoloSim
          ? 4
          : stageBoss.maxHp;
      const bMaxHp = isEndless
        ? Math.min(6, 3 + Math.floor((waveVal - 1) / 3))
        : isRanked || isChaos || isPassPlay || isSyncRoom || isSoloSim
        ? 4
        : stageBoss.maxHp;
      const itemDrawCount = isRanked
        ? 0
        : isEndless
        ? 2
        : isChaos || isPassPlay || isSyncRoom || isSoloSim
        ? 3
        : stageBoss.itemsPerReload;

      const shells = buildChamber(
        isRanked ? 5 : isEndless ? Math.min(10, waveVal + 1) : stageBoss.stage,
        isChaos,
        passivesEnabled ? titlePassive.chaosHealShellBoost ?? 0 : 0
      );

      if (resetPlayerHp) {
        setPlayerHp(pMaxHp);
      }
      if (resetBossHp) {
        setBossHp(bMaxHp);
        setPlayerCuffed(false);
        setBossCuffed(false);
        if (!isRanked && !isPassPlay && !isSyncRoom && !isSoloSim && !isChaos && !isEndless) {
          setBossSpeech(pickRandom(stageBoss.taunts.start));
        }
      }

      let playerExtraItems = 0;
      let bonusItemFromTitle = false;
      if (!isRanked && passivesEnabled && itemDrawCount > 0) {
        if (cursedHandQueuedItemRef.current) {
          playerExtraItems += 1;
          cursedHandQueuedItemRef.current = false;
          bonusItemFromTitle = true;
        }
        if (titlePassive.bonusItemChance && Math.random() < titlePassive.bonusItemChance) {
          playerExtraItems += 1;
          bonusItemFromTitle = true;
        }
      }

      const nextPlayerItems = drawItems(
        existingPlayerItems,
        itemDrawCount + playerExtraItems,
        passivesEnabled ? titlePassive : undefined
      );
      const nextBossItems = drawItems(existingBossItems, itemDrawCount);

      setPlayerItems(nextPlayerItems);
      setBossItems(nextBossItems);
      setChamber(shells);
      setChamberTotalOnLoad(shells.length);
      setSpentShells([]);
      setOvercharged(false);
      setAllInActive(false);
      setPlayerAllInUsedRound(false);
      setBossAllInUsedRound(false);
      setPlayerPeekedShell(null);
      setBossPeekedShell(null);
      setCannonAim('neutral');
      setBossMood('idle');
      setPhase('LOADING_REVEAL');
      setActionBanner(`Đã nạp ngẫu nhiên ${shells.length} viên đạn vào ổ!`);

      for (let i = 0; i < Math.min(shells.length, 4); i++) {
        const tid = window.setTimeout(() => soundFX.playLoadShell(i), i * 130);
        timeoutsRef.current.push(tid);
      }

      const shouldOracle = Boolean(oraclePeekOnLoad ?? endlessOracleActive);
      const shouldTitlePeek =
        !shouldOracle &&
        passivesEnabled &&
        !isRanked &&
        nextTurn === 'PLAYER' &&
        Boolean(titlePassive.startPeekChance) &&
        Math.random() < (titlePassive.startPeekChance ?? 0);

      const tid = window.setTimeout(() => {
        if (sessionTokenRef.current !== token) return;
        setTurnOwner(nextTurn);
        setTurnSerial((s) => s + 1);
        if ((shouldOracle || shouldTitlePeek) && shells.length > 0) {
          setPlayerPeekedShell(shells[0]);
          if (shouldOracle) setEndlessOracleActive(false);
          soundFX.playMagnifier();
        }
        if (nextTurn === 'PLAYER') {
          setPhase('PLAYER_TURN');
          setActionBanner(
            shouldOracle && shells.length > 0
              ? `👁️ Con Mắt Thấu Thị: Viên đầu là ${shellLabel(shells[0])}!`
              : shouldTitlePeek && shells.length > 0
              ? `✨ Nội tại ${equippedTitleMeta.passiveName}: Soi trước viên đầu là ${shellLabel(shells[0])}!`
              : bonusItemFromTitle
              ? `✨ Nội tại ${equippedTitleMeta.passiveName}: Nhận thêm +${playerExtraItems} vật phẩm!`
              : isPassPlay
              ? 'Lượt Người Chơi 1 — Chọn mục tiêu'
              : 'Lượt Của Bạn — Chọn mục tiêu hoặc dùng vật phẩm'
          );
        } else {
          setPhase(isPassPlay ? 'PLAYER_TURN' : 'BOSS_THINKING');
          setActionBanner(
            isPassPlay
              ? 'Lượt Người Chơi 2 — Chọn mục tiêu'
              : `Lượt ${isRanked ? 'Đối Thủ Bí Ẩn' : stageBoss.name}...`
          );
        }

        if (isSyncRoom && mySyncRole === 'P1' && soloRoom) {
          const initSync: SyncedMatchState = {
            version: syncVersion + 1,
            roomCode: soloRoom.roomCode,
            hostJoined: true,
            guestJoined: !syncWaitingGuest,
            p1Hp: resetPlayerHp ? pMaxHp : playerHp,
            p2Hp: resetBossHp ? bMaxHp : bossHp,
            maxHp: pMaxHp,
            p1Items: nextPlayerItems,
            p2Items: nextBossItems,
            chamber: shells,
            spentShells: [],
            turn: nextTurn === 'PLAYER' ? 'P1' : 'P2',
            overcharged: false,
            allInActive: false,
            p1AllInUsedRound: false,
            p2AllInUsedRound: false,
            p1Cuffed: false,
            p2Cuffed: false,
            p1Peeked: null,
            p2Peeked: null,
            lastActionText: `Đã nạp ngẫu nhiên ${shells.length} viên đạn vào ổ!`,
            winner: null,
            updatedAt: Date.now(),
          };
          setSyncVersion(initSync.version);
          writeRoomState(initSync);
          const ch = createRoomBroadcastChannel(soloRoom.roomCode);
          ch?.postMessage({ type: 'SYNC_STATE', state: initSync });
          ch?.close();
        }
      }, 1700);
      timeoutsRef.current.push(tid);
    },
    [
      bossHp,
      chaosBoss,
      clearAllTimers,
      endlessBonusMaxHp,
      endlessOracleActive,
      endlessWave,
      equippedTitleMeta.passiveName,
      isChaos,
      isEndless,
      isPassPlay,
      isRanked,
      isSoloSim,
      isSyncRoom,
      mySyncRole,
      passivesEnabled,
      playerHp,
      rankedBoss,
      soloRoom,
      syncVersion,
      syncWaitingGuest,
      titlePassive,
    ]
  );

  // Setup Sync Room listener or initial mount reload
  useEffect(() => {
    if (isSyncRoom && soloRoom) {
      if (soloRoom.subMode === 'SYNC_GUEST') {
        const existing = readRoomState(soloRoom.roomCode);
        if (existing) {
          const joined: SyncedMatchState = {
            ...existing,
            guestJoined: true,
            version: existing.version + 1,
            lastActionText: `Người Chơi 2 đã vào phòng #${soloRoom.roomCode}!`,
            updatedAt: Date.now(),
          };
          writeRoomState(joined);
          const ch = createRoomBroadcastChannel(soloRoom.roomCode);
          ch?.postMessage({ type: 'SYNC_STATE', state: joined });
          ch?.close();
          applySyncedState(joined);
        }
      } else {
        startReload(stageIndex, 'PLAYER', [], [], true, true, 1);
      }

      const channel = createRoomBroadcastChannel(soloRoom.roomCode);
      const onChannelMsg = (ev: MessageEvent) => {
        if (ev.data?.type === 'SYNC_STATE' && ev.data.state) {
          const st = ev.data.state as SyncedMatchState;
          if (st.version > syncVersion) {
            applySyncedState(st);
          }
        }
      };
      channel?.addEventListener('message', onChannelMsg);

      const onStorage = (ev: StorageEvent) => {
        if (ev.key === `van_cuoc_room_${soloRoom.roomCode}` && ev.newValue) {
          try {
            const st = JSON.parse(ev.newValue) as SyncedMatchState;
            applySyncedState(st);
          } catch {
            // ignore
          }
        }
      };
      window.addEventListener('storage', onStorage);

      return () => {
        channel?.removeEventListener('message', onChannelMsg);
        channel?.close();
        window.removeEventListener('storage', onStorage);
        clearAllTimers();
      };
    }

    startReload(stageIndex, 'PLAYER', [], [], true, true, 1);
    return () => {
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Finish stage/wave or match
  const handleVictoryOrDefeat = useCallback(
    (
      outcome: 'BOSS_DEFEATED' | 'PLAYER_DEFEATED',
      updatedStats: MatchStats,
      currentPlayerItems?: ItemInstance[]
    ) => {
      clearAllTimers();
      setCannonAim('neutral');

      if (outcome === 'BOSS_DEFEATED') {
        const oneHpBonus =
          passivesEnabled && playerHp === 1 && titlePassive.oneHpWinBonusPct
            ? Math.round(effectiveReward * titlePassive.oneHpWinBonusPct)
            : 0;
        const earnedNow = effectiveReward + oneHpBonus;
        const rankedDelta = isRanked ? 40 : undefined;
        const nextStats: MatchStats = {
          ...updatedStats,
          stagesCleared: isEndless ? endlessWave : stageIndex + 1,
          coinsEarned: updatedStats.coinsEarned + earnedNow,
          rankedDelta,
          endlessWavesCleared: isEndless ? endlessWave : updatedStats.endlessWavesCleared,
        };
        setStats(nextStats);
        setBossMood('defeated');
        soundFX.playVictory();
        const coinTid = window.setTimeout(() => soundFX.playCoinReward(), 240);
        timeoutsRef.current.push(coinTid);

        if (isEndless) {
          // Endless Mode: grant coins + 1 random item + offer 2 support buffs (no auto full HP refill!)
          const bonusItemPool = drawItems(
            currentPlayerItems ?? playerItems,
            1,
            passivesEnabled ? titlePassive : undefined
          );
          setPlayerItems(bonusItemPool);
          setEndlessBuffChoices(pickTwoEndlessBuffs(effectivePlayerMaxHp));
          onEndlessWaveCleared(endlessWave, earnedNow);
          onQuestEvent({
            bossDefeated: true,
            endlessWaveCleared: true,
          });
          setPhase('STAGE_CLEAR');
          setActionBanner(
            `Vượt Vòng ${endlessWave}! Nhận +${earnedNow} Xu${
              oneHpBonus > 0 ? ` (gồm +${oneHpBonus} Xu 1 HP)` : ''
            } · Chọn 1 Buff hỗ trợ bên dưới`
          );
          return;
        }

        onStageCleared(
          isRanked || isHighStakes || isChaos || isPassPlay || isSyncRoom || isSoloSim
            ? 0
            : stageIndex + 1,
          earnedNow
        );
        onQuestEvent({
          bossDefeated: true,
          stage10Cleared:
            !isRanked &&
            !isHighStakes &&
            !isChaos &&
            !isPassPlay &&
            !isSyncRoom &&
            !isSoloSim &&
            stageIndex >= 9,
        });

        if (
          !isRanked &&
          !isHighStakes &&
          !isChaos &&
          !isPassPlay &&
          !isSyncRoom &&
          !isSoloSim &&
          stageIndex < BOSSES.length - 1
        ) {
          setPhase('STAGE_CLEAR');
          setActionBanner(
            boss.isMajorBoss
              ? `Chinh phục ẢI LỚN ${boss.stage}: ${boss.name}! Mở khóa Ải ${stageIndex + 2}`
              : `Hạ gục ${boss.name}! Mở khóa Ải ${stageIndex + 2}`
          );
        } else {
          const finalStats: MatchStats = {
            ...nextStats,
            victory: true,
            opponentName: isRanked ? rankedBoss.name : boss.name,
            opponentBossId: isRanked ? rankedBoss.id : boss.id,
            playerHpLeft: playerHp,
          };
          setStats(finalStats);
          setPhase('MATCH_OVER');
          setActionBanner(
            isPassPlay
              ? 'NGƯỜI CHƠI 1 CHIẾN THẮNG!'
              : isHighStakes
              ? `THẮNG LỚN SẢNH CƯỢC CAO! NHẬN +${earnedNow} XU!`
              : isChaos
              ? 'BẠN ĐÃ LÀM CHỦ CƠN HỖN LOẠN!'
              : !isRanked && stageIndex === BOSSES.length - 1
              ? 'CHIẾN THẮNG TUYỆT ĐỐI · CHINH PHỤC 30 ẢI!'
              : 'CHIẾN THẮNG TUYỆT ĐỐI!'
          );
          onMatchFinished(finalStats);
          onQuestEvent({
            matchCompleted: true,
            rankedWin: isRanked,
            chaosWin: isChaos,
          });
        }
      } else {
        const rankProtected = isRanked && profile.rankProtectionCards > 0;
        const rankedDelta = isRanked ? (rankProtected ? 0 : -20) : undefined;
        const finalStats: MatchStats = {
          ...updatedStats,
          victory: false,
          rankedDelta,
          rankProtected,
          endlessWavesCleared: isEndless ? Math.max(0, endlessWave - 1) : updatedStats.endlessWavesCleared,
          opponentName: isRanked ? rankedBoss.name : boss.name,
          opponentBossId: isRanked ? rankedBoss.id : boss.id,
          playerHpLeft: 0,
        };
        setStats(finalStats);
        soundFX.playDefeat();
        setPhase('MATCH_OVER');
        setActionBanner(
          isPassPlay
            ? 'NGƯỜI CHƠI 2 CHIẾN THẮNG!'
            : rankProtected
            ? 'THẺ BẢO HỘ RANK ĐÃ CỨU ĐIỂM CỦA BẠN!'
            : isHighStakes
            ? `MẤT CƯỢC ${highStakesConfig?.betAmount ?? 0} XU TRÊN BÀN VIP!`
            : 'BẠN ĐÃ GỤC NGÃ TRÊN BÀN CƯỢC'
        );
        onMatchFinished(finalStats);
        onQuestEvent({ matchCompleted: true });
      }
    },
    [
      boss.id,
      boss.name,
      clearAllTimers,
      effectivePlayerMaxHp,
      effectiveReward,
      endlessWave,
      highStakesConfig?.betAmount,
      isChaos,
      isEndless,
      isHighStakes,
      isPassPlay,
      isRanked,
      isSoloSim,
      isSyncRoom,
      onEndlessWaveCleared,
      onMatchFinished,
      onQuestEvent,
      onStageCleared,
      passivesEnabled,
      playerHp,
      playerItems,
      profile.rankProtectionCards,
      rankedBoss.id,
      rankedBoss.name,
      stageIndex,
      titlePassive,
    ]
  );

  // Core Shot Execution
  const executeShot = useCallback(
    async (
      shooter: TurnOwner,
      target: TurnOwner,
      snapshot: {
        chamber: ShellType[];
        spentShells: ShellType[];
        playerHp: number;
        bossHp: number;
        overcharged: boolean;
        allInActive: boolean;
        playerAllInUsedRound: boolean;
        bossAllInUsedRound: boolean;
        playerCuffed: boolean;
        bossCuffed: boolean;
        playerItems: ItemInstance[];
        bossItems: ItemInstance[];
        stats: MatchStats;
        timedOutAutoSelf?: boolean;
        firstShotBoost?: boolean;
      }
    ) => {
      const token = sessionTokenRef.current;
      const [firedShell, ...restChamber] = snapshot.chamber;
      if (!firedShell) return;

      setPhase('RESOLVING_SHOT');
      setCannonAim(target === 'BOSS' ? 'boss' : 'player');

      const ready = await wait(480, token);
      if (!ready) return;

      const isAllInBet = snapshot.allInActive && target !== shooter;
      const hasFirstShotBonus = Boolean(
        snapshot.firstShotBoost && firedShell === 'LIVE' && shooter === 'PLAYER' && target === 'BOSS'
      );
      if (hasFirstShotBonus) {
        setEndlessFirstShotBoost(false);
      }
      const isShockwaveShot =
        firedShell === 'LIVE' &&
        (snapshot.overcharged ||
          isAllInBet ||
          hasFirstShotBonus ||
          (shooter === 'PLAYER' && consecutiveSelfBlankCountRef.current >= 2));
      const damage =
        firedShell === 'LIVE'
          ? 1 + (snapshot.overcharged ? 1 : 0) + (isAllInBet ? 1 : 0) + (hasFirstShotBonus ? 1 : 0)
          : 0;
      const nextSpent = [...snapshot.spentShells, firedShell];
      const shotId = Date.now();

      setLastShotEffect({ id: shotId, shell: firedShell, shockwave: isShockwaveShot });
      setChamber(restChamber);
      setSpentShells(nextSpent);
      setOvercharged(false);
      setAllInActive(false);
      setPlayerPeekedShell(null);
      setBossPeekedShell(null);

      let nextPlayerHp = snapshot.playerHp;
      let nextBossHp = snapshot.bossHp;

      if (firedShell === 'LIVE') {
        soundFX.playLiveShot(snapshot.overcharged || isAllInBet);
        if (isShockwaveShot) {
          soundFX.playShockwaveImpact();
        }
        const bounceTid = window.setTimeout(() => soundFX.playShellBounce(), 120);
        timeoutsRef.current.push(bounceTid);
        triggerShake(isShockwaveShot ? 'crit' : 'heavy');
        if (target === 'BOSS') {
          nextBossHp = Math.max(0, snapshot.bossHp - damage);
          setBossHp(nextBossHp);
          setBossMood('hurt');
          if (isShockwaveShot) {
            triggerDeviceVibrate([55, 25, 75]);
          }
        } else {
          nextPlayerHp = Math.max(0, snapshot.playerHp - damage);
          setPlayerHp(nextPlayerHp);
          setBossMood('smug');
          triggerPlayerHitFeedback(isShockwaveShot);
        }
      } else if (firedShell === 'REVERSE') {
        // Chaos Purple Shell: Swap current HP of both sides!
        soundFX.playReverseShell();
        const bounceTid = window.setTimeout(() => soundFX.playShellBounce(), 120);
        timeoutsRef.current.push(bounceTid);
        triggerShake('light');
        nextPlayerHp = Math.min(effectivePlayerMaxHp, snapshot.bossHp);
        nextBossHp = Math.min(effectiveBossMaxHp, snapshot.playerHp);
        setPlayerHp(nextPlayerHp);
        setBossHp(nextBossHp);
        setBossMood('hurt');
      } else if (firedShell === 'HEAL') {
        // Chaos Green Shell: Heal target +1 HP!
        soundFX.playHeal();
        const bounceTid = window.setTimeout(() => soundFX.playShellBounce(), 120);
        timeoutsRef.current.push(bounceTid);
        if (target === 'BOSS') {
          nextBossHp = Math.min(effectiveBossMaxHp, snapshot.bossHp + 1);
          setBossHp(nextBossHp);
          setBossMood('smug');
        } else {
          nextPlayerHp = Math.min(effectivePlayerMaxHp, snapshot.playerHp + 1);
          setPlayerHp(nextPlayerHp);
          setBossMood('idle');
        }
      } else {
        // BLANK shell
        soundFX.playBlankClick();
        if (isAllInBet) {
          triggerShake('light');
          if (shooter === 'PLAYER') {
            nextPlayerHp = Math.max(0, snapshot.playerHp - 1);
            setPlayerHp(nextPlayerHp);
            setBossMood('smug');
            triggerPlayerHitFeedback(false);
          } else {
            nextBossHp = Math.max(0, snapshot.bossHp - 1);
            setBossHp(nextBossHp);
            setBossMood('hurt');
          }
        } else {
          setBossMood(target === 'BOSS' ? 'idle' : 'smug');
        }
      }

      // Stats & Quest tracking
      let nextStats = { ...snapshot.stats };
      if (shooter === 'PLAYER') {
        const isCorrect =
          (target === 'BOSS' && firedShell === 'LIVE') ||
          (target === 'PLAYER' && (firedShell === 'BLANK' || firedShell === 'HEAL'));
        const isClutch =
          (target === 'BOSS' &&
            firedShell === 'LIVE' &&
            (snapshot.playerHp === 1 || selfBlankStreakRef.current || isAllInBet)) ||
          (target === 'PLAYER' && firedShell === 'BLANK' && snapshot.playerHp === 1);

        nextStats = {
          ...nextStats,
          totalShotsTaken: nextStats.totalShotsTaken + 1,
          correctPredictions: nextStats.correctPredictions + (isCorrect ? 1 : 0),
          clutchPlays: nextStats.clutchPlays + (isClutch ? 1 : 0),
        };
        setStats(nextStats);
        selfBlankStreakRef.current = target === 'PLAYER' && firedShell === 'BLANK';

        if (target === 'PLAYER' && firedShell === 'BLANK') {
          consecutiveSelfBlankCountRef.current += 1;
          setSelfBlankStreak(consecutiveSelfBlankCountRef.current);
          onQuestEvent({
            selfBlankHit: true,
            selfBlankStreakInMatch: consecutiveSelfBlankCountRef.current,
          });
        } else {
          consecutiveSelfBlankCountRef.current = 0;
          setSelfBlankStreak(0);
          if (target === 'PLAYER' && firedShell === 'LIVE') {
            onQuestEvent({ selfLiveHit: true });
          }
        }

        if (isAllInBet && firedShell === 'LIVE') {
          onQuestEvent({ allInWin: true });
        }
      } else {
        selfBlankStreakRef.current = false;
        consecutiveSelfBlankCountRef.current = 0;
        setSelfBlankStreak(0);
      }

      // Title passives triggered on shot resolution
      let passiveShotNote = '';
      if (passivesEnabled && shooter === 'PLAYER') {
        if (target === 'PLAYER' && firedShell === 'LIVE' && titlePassive.selfLiveBonusCoins) {
          const cBonus = titlePassive.selfLiveBonusCoins;
          onStageCleared(0, cBonus);
          nextStats = { ...nextStats, coinsEarned: nextStats.coinsEarned + cBonus };
          setStats(nextStats);
          cursedHandQueuedItemRef.current = true;
          passiveShotNote = ` · ✨ +${cBonus} Xu & +1 Vật phẩm lượt sau`;
        } else if (isAllInBet && firedShell === 'LIVE' && titlePassive.allInWinBonusCoins) {
          const aBonus = titlePassive.allInWinBonusCoins;
          onStageCleared(0, aBonus);
          nextStats = { ...nextStats, coinsEarned: nextStats.coinsEarned + aBonus };
          setStats(nextStats);
          passiveShotNote = ` · ✨ +${aBonus} Xu All-In`;
        }
      }

      const oppLabel = isPassPlay
        ? 'Người Chơi 2'
        : isRanked
        ? 'Đối Thủ Bí Ẩn'
        : isSyncRoom || isSoloSim
        ? `Đối Thủ #${soloRoom?.roomCode ?? '0000'}`
        : boss.name;

      const p1Label = isPassPlay ? 'Người Chơi 1' : 'Bạn';
      const targetLabel = target === 'BOSS' ? oppLabel : p1Label;

      let bannerMsg = '';
      if (firedShell === 'LIVE') {
        bannerMsg = snapshot.timedOutAutoSelf
          ? `HẾT ${baseTurnDuration} GIÂY! ĐẠN NỔ cướp cò — ${targetLabel} mất ${damage} HP`
          : isAllInBet
          ? `CƯỢC GẤP ĐÔI TRÚNG LỚN! ĐẠN NỔ — ${targetLabel} mất ${damage} HP!`
          : `ĐẠN NỔ! ${targetLabel} mất ${damage} HP`;
        if (!isRanked && !isPassPlay && !isSyncRoom && !isSoloSim && !isChaos) {
          if (shooter === 'PLAYER' && target === 'PLAYER') {
            setBossSpeech(pickRandom(boss.taunts.playerSelfLive));
          } else if (shooter === 'BOSS' && target === 'PLAYER') {
            setBossSpeech(pickRandom(boss.taunts.bossHitPlayer));
          } else if (shooter === 'BOSS' && target === 'BOSS') {
            setBossSpeech(pickRandom(boss.taunts.bossSelfLive));
          } else if (nextBossHp === 1) {
            setBossSpeech(pickRandom(boss.taunts.lowHp));
          }
        }
      } else if (firedShell === 'REVERSE') {
        bannerMsg = `ĐẠN ĐẢO NGƯỢC (TÍM)! Hoán đổi máu: ${p1Label} ${nextPlayerHp} HP ⇄ ${oppLabel} ${nextBossHp} HP!`;
        if (isChaos) setBossSpeech('Máu đổi chủ rồi kìa! Hỗn loạn thật sự!');
      } else if (firedShell === 'HEAL') {
        bannerMsg = `ĐẠN HỒI PHỤC (XANH LÁ)! ${targetLabel} hồi +1 HP!`;
        if (isChaos) setBossSpeech('Viên đạn chữa lành xuất hiện đúng lúc đấy!');
      } else {
        if (isAllInBet) {
          const bettorLabel = shooter === 'PLAYER' ? p1Label : oppLabel;
          bannerMsg = `CƯỢC GẤP ĐÔI HỤT! Đạn Xịt — ${bettorLabel} tự mất 1 HP vì đoán sai!`;
        } else if (shooter === target) {
          bannerMsg = snapshot.timedOutAutoSelf
            ? `HẾT ${baseTurnDuration} GIÂY! Súng tự cướp cò ĐẠN XỊT — ${shooter === 'PLAYER' ? p1Label : oppLabel} may mắn giữ lượt!`
            : shooter === 'PLAYER'
            ? `ĐẠN XỊT! ${p1Label} an toàn và được THÊM 1 LƯỢT!`
            : `ĐẠN XỊT! ${oppLabel} thoát nạn và được thêm lượt!`;
          if (!isRanked && !isPassPlay && !isSyncRoom && !isSoloSim && !isChaos) {
            setBossSpeech(
              shooter === 'PLAYER'
                ? pickRandom(boss.taunts.playerSelfBlank)
                : pickRandom(boss.taunts.bossSelfBlank)
            );
          }
        } else {
          bannerMsg = 'ĐẠN XỊT! Không có sát thương.';
          if (shooter === 'BOSS' && !isRanked && !isPassPlay && !isSyncRoom && !isSoloSim && !isChaos) {
            setBossSpeech(pickRandom(boss.taunts.bossBlankPlayer));
          }
        }
      }
      if (passiveShotNote) {
        bannerMsg += passiveShotNote;
      }
      setActionBanner(bannerMsg);

      const settled = await wait(850, token);
      if (!settled) return;

      // Win / Loss check
      if (nextBossHp <= 0) {
        if (isSyncRoom) {
          publishSyncState(
            {
              p1Hp: mySyncRole === 'P1' ? nextPlayerHp : nextBossHp,
              p2Hp: mySyncRole === 'P1' ? nextBossHp : nextPlayerHp,
              chamber: restChamber,
              spentShells: nextSpent,
              overcharged: false,
              allInActive: false,
              p1AllInUsedRound: mySyncRole === 'P1' ? snapshot.playerAllInUsedRound : snapshot.bossAllInUsedRound,
              p2AllInUsedRound: mySyncRole === 'P1' ? snapshot.bossAllInUsedRound : snapshot.playerAllInUsedRound,
              winner: mySyncRole,
              lastActionText: bannerMsg,
              lastShot: {
                id: shotId,
                shooter: mySyncRole,
                target: target === 'BOSS' ? (mySyncRole === 'P1' ? 'P2' : 'P1') : mySyncRole,
                shell: firedShell,
                damage,
              },
            },
            syncVersion
          );
        }
        handleVictoryOrDefeat('BOSS_DEFEATED', nextStats, snapshot.playerItems);
        return;
      }

      if (nextPlayerHp <= 0) {
        if (isSyncRoom) {
          const oppRole = mySyncRole === 'P1' ? 'P2' : 'P1';
          publishSyncState(
            {
              p1Hp: mySyncRole === 'P1' ? nextPlayerHp : nextBossHp,
              p2Hp: mySyncRole === 'P1' ? nextBossHp : nextPlayerHp,
              chamber: restChamber,
              spentShells: nextSpent,
              overcharged: false,
              allInActive: false,
              p1AllInUsedRound: mySyncRole === 'P1' ? snapshot.playerAllInUsedRound : snapshot.bossAllInUsedRound,
              p2AllInUsedRound: mySyncRole === 'P1' ? snapshot.bossAllInUsedRound : snapshot.playerAllInUsedRound,
              winner: oppRole,
              lastActionText: bannerMsg,
              lastShot: {
                id: shotId,
                shooter: mySyncRole,
                target: mySyncRole,
                shell: firedShell,
                damage,
              },
            },
            syncVersion
          );
          handleVictoryOrDefeat('PLAYER_DEFEATED', nextStats);
          return;
        }

        // Revive via Ad check: NEVER allowed in Ranked, Pass&Play, or High Stakes!
        const canOfferRevive = !revivedInMatch && !isRanked && !isPassPlay && !isHighStakes;
        if (canOfferRevive) {
          clearAllTimers();
          setCannonAim('neutral');
          setRevivePromptData({
            pendingStats: nextStats,
            restChamber,
            pItems: snapshot.playerItems,
            bItems: snapshot.bossItems,
            targetStageIdx: stageIndex,
            waveNum: endlessWave,
          });
          return;
        }

        handleVictoryOrDefeat('PLAYER_DEFEATED', nextStats);
        return;
      }

      // Next turn owner
      let nextOwner: TurnOwner;
      let nextPlayerCuffed = snapshot.playerCuffed;
      let nextBossCuffed = snapshot.bossCuffed;

      if (shooter === target && firedShell === 'BLANK') {
        nextOwner = shooter;
      } else {
        const naturalNext: TurnOwner = shooter === 'PLAYER' ? 'BOSS' : 'PLAYER';
        if (naturalNext === 'BOSS' && nextBossCuffed) {
          nextBossCuffed = false;
          setBossCuffed(false);
          nextOwner = 'PLAYER';
          bannerMsg = `${oppLabel} bị khóa lượt! ${p1Label} đi tiếp.`;
          setActionBanner(bannerMsg);
        } else if (naturalNext === 'PLAYER' && nextPlayerCuffed) {
          nextPlayerCuffed = false;
          setPlayerCuffed(false);
          nextOwner = 'BOSS';
          bannerMsg = `${p1Label} bị khóa lượt! ${oppLabel} đi tiếp.`;
          setActionBanner(bannerMsg);
        } else {
          nextOwner = naturalNext;
        }
      }

      // Sync room update after shot
      if (isSyncRoom) {
        const oppRole = mySyncRole === 'P1' ? 'P2' : 'P1';
        const nextSyncTurn = nextOwner === 'PLAYER' ? mySyncRole : oppRole;

        if (restChamber.length === 0) {
          const reloadedShells = buildChamber(5, false);
          const nextP1Items = drawItems(
            mySyncRole === 'P1' ? snapshot.playerItems : snapshot.bossItems,
            effectiveItemsPerReload
          );
          const nextP2Items = drawItems(
            mySyncRole === 'P1' ? snapshot.bossItems : snapshot.playerItems,
            effectiveItemsPerReload
          );
          publishSyncState(
            {
              p1Hp: mySyncRole === 'P1' ? nextPlayerHp : nextBossHp,
              p2Hp: mySyncRole === 'P1' ? nextBossHp : nextPlayerHp,
              p1Items: nextP1Items,
              p2Items: nextP2Items,
              chamber: reloadedShells,
              spentShells: [],
              turn: nextSyncTurn,
              overcharged: false,
              allInActive: false,
              p1AllInUsedRound: false,
              p2AllInUsedRound: false,
              p1Cuffed: mySyncRole === 'P1' ? nextPlayerCuffed : nextBossCuffed,
              p2Cuffed: mySyncRole === 'P1' ? nextBossCuffed : nextPlayerCuffed,
              p1Peeked: null,
              p2Peeked: null,
              lastActionText: `Đã nạp ngẫu nhiên ${reloadedShells.length} viên đạn mới vào ổ!`,
              lastShot: {
                id: shotId,
                shooter: mySyncRole,
                target: target === 'BOSS' ? oppRole : mySyncRole,
                shell: firedShell,
                damage: firedShell === 'BLANK' && isAllInBet ? 1 : damage,
              },
            },
            syncVersion
          );
        } else {
          publishSyncState(
            {
              p1Hp: mySyncRole === 'P1' ? nextPlayerHp : nextBossHp,
              p2Hp: mySyncRole === 'P1' ? nextBossHp : nextPlayerHp,
              chamber: restChamber,
              spentShells: nextSpent,
              turn: nextSyncTurn,
              overcharged: false,
              allInActive: false,
              p1AllInUsedRound: mySyncRole === 'P1' ? snapshot.playerAllInUsedRound : snapshot.bossAllInUsedRound,
              p2AllInUsedRound: mySyncRole === 'P1' ? snapshot.bossAllInUsedRound : snapshot.playerAllInUsedRound,
              p1Cuffed: mySyncRole === 'P1' ? nextPlayerCuffed : nextBossCuffed,
              p2Cuffed: mySyncRole === 'P1' ? nextBossCuffed : nextPlayerCuffed,
              p1Peeked: null,
              p2Peeked: null,
              lastActionText: bannerMsg,
              lastShot: {
                id: shotId,
                shooter: mySyncRole,
                target: target === 'BOSS' ? oppRole : mySyncRole,
                shell: firedShell,
                damage: firedShell === 'BLANK' && isAllInBet ? 1 : damage,
              },
            },
            syncVersion
          );
        }
      }

      if (restChamber.length === 0) {
        startReload(
          stageIndex,
          nextOwner,
          snapshot.playerItems,
          snapshot.bossItems,
          false,
          false
        );
        return;
      }

      setCannonAim('neutral');
      setBossMood(nextBossCuffed ? 'cuffed' : 'idle');
      setTurnOwner(nextOwner);
      setTurnSerial((s) => s + 1);
      if (nextOwner === 'PLAYER') {
        setPhase('PLAYER_TURN');
        setActionBanner(
          isPassPlay
            ? 'Lượt Người Chơi 1 — Chọn mục tiêu'
            : 'Lượt Của Bạn — Chọn mục tiêu hoặc dùng vật phẩm'
        );
      } else {
        setPhase(isPassPlay ? 'PLAYER_TURN' : 'BOSS_THINKING');
        setActionBanner(
          isPassPlay ? 'Lượt Người Chơi 2 — Chọn mục tiêu' : `Lượt ${oppLabel}...`
        );
      }
    },
    [
      baseTurnDuration,
      boss,
      clearAllTimers,
      effectiveBossMaxHp,
      effectiveItemsPerReload,
      effectivePlayerMaxHp,
      endlessWave,
      handleVictoryOrDefeat,
      isChaos,
      isHighStakes,
      isPassPlay,
      isRanked,
      isSoloSim,
      isSyncRoom,
      mySyncRole,
      onQuestEvent,
      onStageCleared,
      passivesEnabled,
      publishSyncState,
      revivedInMatch,
      soloRoom?.roomCode,
      stageIndex,
      startReload,
      syncVersion,
      titlePassive.allInWinBonusCoins,
      titlePassive.selfLiveBonusCoins,
      triggerDeviceVibrate,
      triggerPlayerHitFeedback,
      triggerShake,
      wait,
    ]
  );

  // Active player shoot handler
  const handleActiveHumanShoot = (shootTarget: 'OPPONENT' | 'SELF') => {
    if (phase !== 'PLAYER_TURN' || chamber.length === 0 || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    if (isSyncRoom && syncWaitingGuest) return;
    if (allInActive && shootTarget === 'SELF') return;

    const shooter = turnOwner;
    const actualTarget: TurnOwner =
      shootTarget === 'SELF' ? shooter : shooter === 'PLAYER' ? 'BOSS' : 'PLAYER';

    executeShot(shooter, actualTarget, {
      chamber,
      spentShells,
      playerHp,
      bossHp,
      overcharged,
      allInActive,
      playerAllInUsedRound,
      bossAllInUsedRound,
      playerCuffed,
      bossCuffed,
      playerItems,
      bossItems,
      stats,
      firstShotBoost: endlessFirstShotBoost,
    });
  };

  // Toggle Cược Gấp Đôi (All-In) once per reload round
  const handleToggleAllIn = () => {
    if (phase !== 'PLAYER_TURN' || chamber.length === 0 || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    if (isSyncRoom && syncWaitingGuest) return;
    if (allInActive) return;

    const isP1Acting = turnOwner === 'PLAYER';
    const alreadyUsed = isP1Acting ? playerAllInUsedRound : bossAllInUsedRound;
    if (alreadyUsed) return;

    soundFX.playAllInArm();
    setAllInActive(true);
    const nextP1Used = isP1Acting ? true : playerAllInUsedRound;
    const nextP2Used = !isP1Acting ? true : bossAllInUsedRound;
    if (isP1Acting) {
      setPlayerAllInUsedRound(true);
    } else {
      setBossAllInUsedRound(true);
    }

    const bannerMsg =
      isPassPlay && !isP1Acting
        ? 'NGƯỜI CHƠI 2 CƯỢC GẤP ĐÔI (ALL-IN)! Phải bắn đối thủ!'
        : '🔥 CƯỢC GẤP ĐÔI (ALL-IN)! Trúng Nổ gây 2x ST — Hụt tự mất 1 HP!';
    setActionBanner(bannerMsg);

    if (isSyncRoom) {
      publishSyncState(
        {
          allInActive: true,
          p1AllInUsedRound: mySyncRole === 'P1' ? nextP1Used : nextP2Used,
          p2AllInUsedRound: mySyncRole === 'P1' ? nextP2Used : nextP1Used,
          lastActionText: 'Đối thủ vừa kích hoạt 🔥 CƯỢC GẤP ĐÔI (ALL-IN)!',
        },
        syncVersion
      );
    }
  };

  // Quick Bluff Chat ("Tung Hỏa Mù")
  const handleSendBluff = (text: string) => {
    if (phase !== 'PLAYER_TURN' || (isSyncRoom && syncWaitingGuest) || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;

    const bluffId = Date.now();
    soundFX.playBluffPing();
    const isP1Acting = turnOwner === 'PLAYER';

    if (isP1Acting || !isPassPlay) {
      setPlayerBluffBubble({ id: bluffId, text });
    } else {
      setOppBluffBubble({ id: bluffId, text });
    }

    if (isSyncRoom) {
      publishSyncState(
        {
          lastBluff: {
            id: bluffId,
            sender: mySyncRole,
            text,
          },
        },
        syncVersion
      );
    } else if (!isPassPlay && Math.random() < 0.65) {
      const replyId = bluffId + 1;
      const tid = window.setTimeout(() => {
        soundFX.playBluffPing();
        setOppBluffBubble({ id: replyId, text: pickRandom(BOSS_BLUFF_COUNTERS) });
      }, 650);
      timeoutsRef.current.push(tid);
    }
  };

  // Active player item handler (memoized so ItemCard memo stays intact during countdown ticks)
  const handleActiveHumanUseItem = useCallback(
    (item: ItemInstance) => {
      if (phase !== 'PLAYER_TURN' || chamber.length === 0 || revivePromptData) return;
      if (!isPassPlay && turnOwner !== 'PLAYER') return;
      if (isRanked) return;

      const isP1Acting = turnOwner === 'PLAYER';
      const currentPeek = isP1Acting ? playerPeekedShell : bossPeekedShell;
      const currentOppCuffed = isP1Acting ? bossCuffed : playerCuffed;
      const currentSelfHp = isP1Acting ? playerHp : bossHp;
      const currentSelfMaxHp = isP1Acting ? effectivePlayerMaxHp : effectiveBossMaxHp;

      const removeItem = () => {
        if (isP1Acting) {
          setPlayerItems((prev) => prev.filter((it) => it.id !== item.id));
        } else {
          setBossItems((prev) => prev.filter((it) => it.id !== item.id));
        }
        if (!isPassPlay || isP1Acting) {
          onQuestEvent({
            itemUsed: true,
            magnifierUsed: item.type === 'MAGNIFIER',
          });
        }
      };

      switch (item.type) {
        case 'MAGNIFIER': {
          if (currentPeek !== null) return;
          removeItem();
          soundFX.playMagnifier();
          const peek = chamber[0];
          if (isP1Acting) setPlayerPeekedShell(peek);
          else setBossPeekedShell(peek);
          setActionBanner(`Kính Lúp: Viên hiện tại là ${shellLabel(peek)}!`);
          break;
        }
        case 'OVERCHARGE': {
          if (overcharged) return;
          removeItem();
          soundFX.playOvercharge();
          setOvercharged(true);
          setActionBanner('Nhân Đôi Kích Hoạt: Đạn Nổ tiếp theo gây 2 HP!');
          break;
        }
        case 'HANDCUFFS': {
          if (currentOppCuffed) return;
          removeItem();
          soundFX.playHandcuffs();
          if (isP1Acting) {
            setBossCuffed(true);
            setBossMood('cuffed');
            setActionBanner('Đã khóa lượt đối thủ cho lượt kế tiếp!');
          } else {
            setPlayerCuffed(true);
            setActionBanner('Người Chơi 2 đã khóa lượt Người Chơi 1!');
          }
          break;
        }
        case 'ENERGY_DRINK': {
          const nextP1 = isP1Acting ? playerItems.filter((it) => it.id !== item.id) : playerItems;
          const nextP2 = !isP1Acting ? bossItems.filter((it) => it.id !== item.id) : bossItems;
          setPlayerItems(nextP1);
          setBossItems(nextP2);
          if (!isPassPlay || isP1Acting) {
            onQuestEvent({ itemUsed: true });
          }
          soundFX.playEject();
          const [ejected, ...restChamber] = chamber;
          const nextSpent = [...spentShells, ejected];
          setChamber(restChamber);
          setSpentShells(nextSpent);
          setPlayerPeekedShell(null);
          setBossPeekedShell(null);
          setActionBanner(`Nước Tăng Lực: Đã tháo bỏ 1 viên ${shellLabel(ejected)}!`);
          if (restChamber.length === 0) {
            startReload(stageIndex, turnOwner, nextP1, nextP2, false, false);
          }
          break;
        }
        case 'MEDKIT': {
          if (currentSelfHp >= currentSelfMaxHp) return;
          removeItem();
          soundFX.playHeal();
          if (isP1Acting) {
            setPlayerHp((hp) => Math.min(effectivePlayerMaxHp, hp + 1));
          } else {
            setBossHp((hp) => Math.min(effectiveBossMaxHp, hp + 1));
          }
          setActionBanner('Hộp Cứu Thương: Hồi phục +1 HP!');
          break;
        }
      }
    },
    [
      bossCuffed,
      bossHp,
      bossItems,
      bossPeekedShell,
      chamber,
      effectiveBossMaxHp,
      effectivePlayerMaxHp,
      isPassPlay,
      isRanked,
      onQuestEvent,
      overcharged,
      phase,
      playerCuffed,
      playerHp,
      playerItems,
      playerPeekedShell,
      revivePromptData,
      spentShells,
      stageIndex,
      startReload,
      turnOwner,
    ]
  );

  // Smart Fair AI Boss Turn Effect
  useEffect(() => {
    if (
      isPassPlay ||
      isSyncRoom ||
      revivePromptData ||
      phase !== 'BOSS_THINKING' ||
      turnOwner !== 'BOSS' ||
      chamber.length === 0
    ) {
      return;
    }

    const token = sessionTokenRef.current;

    const runBossStep = async () => {
      setBossMood('thinking');
      const paused = await wait(850, token);
      if (!paused) return;

      let curChamber = [...chamber];
      let curSpent = [...spentShells];
      let curBossHp = bossHp;
      let curBossItems = [...bossItems];
      let curOvercharged = overcharged;
      let curPlayerCuffed = playerCuffed;
      let curKnown: ShellType | null = bossPeekedShell;

      if (!isRanked) {
        // 1. Heal if wounded and has Medkit
        const medIdx = curBossItems.findIndex((i) => i.type === 'MEDKIT');
        if (medIdx !== -1 && curBossHp < effectiveBossMaxHp) {
          curBossItems.splice(medIdx, 1);
          curBossHp = Math.min(effectiveBossMaxHp, curBossHp + 1);
          setBossItems([...curBossItems]);
          setBossHp(curBossHp);
          soundFX.playHeal();
          setActionBanner(`${boss.name} dùng Hộp Cứu Thương (+1 HP)`);
          if (!(await wait(750, token))) return;
        }

        // 2. Use Magnifier fairly
        const magIdx = curBossItems.findIndex((i) => i.type === 'MAGNIFIER');
        if (curKnown === null && magIdx !== -1) {
          curBossItems.splice(magIdx, 1);
          setBossItems([...curBossItems]);
          curKnown = curChamber[0];
          setBossPeekedShell(curKnown);
          soundFX.playMagnifier();
          setBossMood('smug');
          setActionBanner(`${boss.name} dùng Kính Lúp soi ổ đạn...`);
          if (!isSoloSim && !isChaos) {
            setBossSpeech(
              curKnown === 'LIVE'
                ? pickRandom(boss.taunts.bossMagnifierLive)
                : pickRandom(boss.taunts.bossMagnifierBlank)
            );
          }
          if (!(await wait(900, token))) return;
        }

        // 3. Consider Energy Drink if unknown (>1 shells) or unhelpful Reverse/Heal peek
        const drinkIdx = curBossItems.findIndex((i) => i.type === 'ENERGY_DRINK');
        const shouldEjectReverse = curKnown === 'REVERSE' && curBossHp > playerHp;
        if (
          drinkIdx !== -1 &&
          curChamber.length > 1 &&
          (shouldEjectReverse || (curKnown === null && Math.random() < 0.35))
        ) {
          curBossItems.splice(drinkIdx, 1);
          setBossItems([...curBossItems]);
          const [ejected, ...rest] = curChamber;
          curChamber = rest;
          curSpent = [...curSpent, ejected];
          curKnown = null;
          setChamber(curChamber);
          setSpentShells(curSpent);
          setBossPeekedShell(null);
          setPlayerPeekedShell(null);
          soundFX.playEject();
          setActionBanner(`${boss.name} uống Nước Tăng Lực: Tháo bỏ 1 viên ${shellLabel(ejected)}`);
          if (curChamber.length === 0) {
            startReload(stageIndex, 'BOSS', playerItems, curBossItems, false, false);
            return;
          }
          if (!(await wait(800, token))) return;
        }
      }

      // 4. Decide Target fairly
      let target: TurnOwner;
      if (curKnown === 'BLANK' || curKnown === 'HEAL') {
        target = 'BOSS';
      } else if (curKnown === 'LIVE' || curKnown === 'REVERSE') {
        target = 'PLAYER';
      } else {
        const spentLive = curSpent.filter((s) => s === 'LIVE').length;
        const spentBlank = curSpent.filter((s) => s === 'BLANK').length;
        const shootSelfProb = spentLive > spentBlank ? 0.45 : 0.25;
        target = Math.random() < shootSelfProb ? 'BOSS' : 'PLAYER';
      }

      let curAllIn = allInActive;
      let curBossAllInUsed = bossAllInUsedRound;

      // 5. Tactical Handcuffs, Overcharge & All-In before shooting Player
      if (target === 'PLAYER') {
        if (!isRanked) {
          const cuffIdx = curBossItems.findIndex((i) => i.type === 'HANDCUFFS');
          if (cuffIdx !== -1 && !curPlayerCuffed && playerHp > 1 && (curKnown === 'LIVE' || Math.random() < 0.5)) {
            curBossItems.splice(cuffIdx, 1);
            curPlayerCuffed = true;
            setBossItems([...curBossItems]);
            setPlayerCuffed(true);
            soundFX.playHandcuffs();
            setActionBanner(`${boss.name} dùng Khóa Lượt lên bạn!`);
            if (!(await wait(750, token))) return;
          }

          const overIdx = curBossItems.findIndex((i) => i.type === 'OVERCHARGE');
          if (overIdx !== -1 && !curOvercharged && playerHp > 1 && (curKnown === 'LIVE' || Math.random() < 0.45)) {
            curBossItems.splice(overIdx, 1);
            curOvercharged = true;
            setBossItems([...curBossItems]);
            setOvercharged(true);
            soundFX.playOvercharge();
            setActionBanner(`${boss.name} kích hoạt Nhân Đôi sát thương!`);
            if (!(await wait(750, token))) return;
          }
        }

        const blankCountSpent = curSpent.filter((s) => s === 'BLANK').length;
        const shouldBossAllIn =
          !curAllIn &&
          !curBossAllInUsed &&
          playerHp >= 2 &&
          ((curKnown === 'LIVE' && Math.random() < 0.8) ||
            (curKnown === null && blankCountSpent >= 2 && Math.random() < 0.35));

        if (shouldBossAllIn) {
          curAllIn = true;
          curBossAllInUsed = true;
          setAllInActive(true);
          setBossAllInUsedRound(true);
          soundFX.playAllInArm();
          const label = isRanked
            ? 'Đối Thủ Bí Ẩn'
            : isSoloSim
            ? `Đối Thủ #${soloRoom?.roomCode ?? '0000'}`
            : boss.name;
          setActionBanner(`${label} kích hoạt 🔥 CƯỢC GẤP ĐÔI (ALL-IN)!`);
          if (!(await wait(750, token))) return;
        }
      }

      executeShot('BOSS', target, {
        chamber: curChamber,
        spentShells: curSpent,
        playerHp,
        bossHp: curBossHp,
        overcharged: curOvercharged,
        allInActive: curAllIn,
        playerAllInUsedRound,
        bossAllInUsedRound: curBossAllInUsed,
        playerCuffed: curPlayerCuffed,
        bossCuffed,
        playerItems,
        bossItems: curBossItems,
        stats,
      });
    };

    runBossStep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnOwner, revivePromptData]);

  // Auto-hide bluff bubbles
  useEffect(() => {
    if (!playerBluffBubble) return;
    const id = window.setTimeout(() => setPlayerBluffBubble(null), 3200);
    return () => window.clearTimeout(id);
  }, [playerBluffBubble]);

  useEffect(() => {
    if (!oppBluffBubble) return;
    const id = window.setTimeout(() => setOppBluffBubble(null), 3200);
    return () => window.clearTimeout(id);
  }, [oppBluffBubble]);

  // Reset turn timer whenever a new active turn starts
  useEffect(() => {
    if (phase !== 'PLAYER_TURN' || (isSyncRoom && syncWaitingGuest) || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    setTurnSecondsLeft(baseTurnDuration);
  }, [phase, turnOwner, isPassPlay, isSyncRoom, syncWaitingGuest, turnSerial, revivePromptData, baseTurnDuration]);

  // 1s countdown tick
  useEffect(() => {
    if (phase !== 'PLAYER_TURN' || (isSyncRoom && syncWaitingGuest) || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    const id = window.setInterval(() => {
      setTurnSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, turnOwner, isPassPlay, isSyncRoom, syncWaitingGuest, turnSerial, revivePromptData]);

  // Accelerating heartbeat audio from 3s down to 1s
  useEffect(() => {
    if (phase !== 'PLAYER_TURN' || (isSyncRoom && syncWaitingGuest) || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    if (turnSecondsLeft <= 0 || turnSecondsLeft > 3) return;

    const intensity = 4 - turnSecondsLeft;
    const beatMs = turnSecondsLeft === 3 ? 680 : turnSecondsLeft === 2 ? 460 : 310;
    soundFX.playHeartbeat(intensity);
    const id = window.setInterval(() => {
      soundFX.playHeartbeat(intensity);
    }, beatMs);
    return () => window.clearInterval(id);
  }, [phase, turnOwner, isPassPlay, isSyncRoom, syncWaitingGuest, turnSecondsLeft, revivePromptData]);

  // Timeout at 0s -> Auto shoot self!
  useEffect(() => {
    if (turnSecondsLeft !== 0) return;
    if (phase !== 'PLAYER_TURN' || chamber.length === 0 || revivePromptData) return;
    if (isSyncRoom && syncWaitingGuest) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    if (autoFiredTurnRef.current === turnSerial) return;

    autoFiredTurnRef.current = turnSerial;
    setAllInActive(false);
    setActionBanner(`HẾT ${baseTurnDuration} GIÂY! Súng tự động cướp cò vào chính người cầm!`);
    executeShot(turnOwner, turnOwner, {
      chamber,
      spentShells,
      playerHp,
      bossHp,
      overcharged,
      allInActive: false,
      playerAllInUsedRound,
      bossAllInUsedRound,
      playerCuffed,
      bossCuffed,
      playerItems,
      bossItems,
      stats,
      timedOutAutoSelf: true,
    });
  }, [
    baseTurnDuration,
    bossCuffed,
    bossHp,
    bossItems,
    bossAllInUsedRound,
    chamber,
    executeShot,
    isPassPlay,
    isSyncRoom,
    overcharged,
    phase,
    playerAllInUsedRound,
    playerCuffed,
    playerHp,
    playerItems,
    revivePromptData,
    spentShells,
    stats,
    syncWaitingGuest,
    turnOwner,
    turnSecondsLeft,
    turnSerial,
  ]);

  // Keyboard shortcuts (bound once via ref to avoid re-subscribing every second)
  const keyActionRef = useRef<(key: string) => void>(() => {});
  keyActionRef.current = (key: string) => {
    if (phase !== 'PLAYER_TURN' || revivePromptData) return;
    if (!isPassPlay && turnOwner !== 'PLAYER') return;
    if (key === '1') handleActiveHumanShoot('OPPONENT');
    else if (key === '2' && !allInActive) handleActiveHumanShoot('SELF');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2') {
        keyActionRef.current(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNextStageOrWave = (chosenBuff?: EndlessBuffDef) => {
    if (isEndless) {
      let nextPlayerItems = [...playerItems];
      let nextMaxHp = effectivePlayerMaxHp;
      let nextOracle = false;

      if (chosenBuff) {
        switch (chosenBuff.id) {
          case 'heal_1':
            setPlayerHp((hp) => Math.min(nextMaxHp, hp + 1));
            soundFX.playHeal();
            break;
          case 'max_hp_up': {
            const nextBonus = Math.min(2, endlessBonusMaxHp + 1);
            nextMaxHp = 4 + nextBonus;
            setEndlessBonusMaxHp(nextBonus);
            setPlayerHp((hp) => Math.min(nextMaxHp, hp + 1));
            soundFX.playHeal();
            break;
          }
          case 'supply_2_items':
            nextPlayerItems = drawItems(
              nextPlayerItems,
              2,
              passivesEnabled ? titlePassive : undefined
            );
            setPlayerItems(nextPlayerItems);
            break;
          case 'oracle_peek':
            nextOracle = true;
            setEndlessOracleActive(true);
            break;
          case 'first_shot_boost':
            setEndlessFirstShotBoost(true);
            soundFX.playOvercharge();
            break;
          case 'gold_stash':
            onEndlessWaveCleared(endlessWave, 59);
            setStats((prev) => ({ ...prev, coinsEarned: prev.coinsEarned + 59 }));
            setPlayerHp((hp) => Math.min(nextMaxHp, hp + 1));
            soundFX.playCoinReward();
            break;
        }
      }

      setEndlessBuffChoices([]);
      const nextWave = endlessWave + 1;
      setEndlessWave(nextWave);
      const nextIdx = (nextWave - 1) % BOSSES.length;
      setStageIndex(nextIdx);
      // Do NOT auto-refill playerHp in Endless Mode (only chosen buff applies)
      startReload(nextIdx, 'PLAYER', nextPlayerItems, [], false, true, nextWave, nextOracle, nextMaxHp);
      return;
    }

    const nextIdx = stageIndex + 1;
    setStageIndex(nextIdx);
    startReload(nextIdx, 'PLAYER', [], [], true, true);
  };

  const handleReplay = () => {
    if (isHighStakes && highStakesConfig) {
      const ok = onSpendHighStakesBet(highStakesConfig.betAmount);
      if (!ok) {
        onOpenHighStakes();
        return;
      }
    }
    setRevivedInMatch(false);
    setRevivePromptData(null);
    consecutiveSelfBlankCountRef.current = 0;
    setSelfBlankStreak(0);
    setEndlessWave(1);
    setEndlessBonusMaxHp(0);
    setEndlessOracleActive(false);
    setEndlessFirstShotBoost(false);
    setEndlessBuffChoices([]);
    setStats({
      stagesCleared: 0,
      clutchPlays: 0,
      correctPredictions: 0,
      totalShotsTaken: 0,
      coinsEarned: 0,
      victory: false,
      mode: activeMode,
      endlessWavesCleared: 0,
      highStakesBet: highStakesConfig?.betAmount,
      highStakesTableName: highStakesConfig?.tableName,
    });
    startReload(isEndless ? 0 : stageIndex, 'PLAYER', [], [], true, true, 1, false, 4);
  };

  const handleTriggerReviveAd = () => {
    if (!revivePromptData) return;
    const saved = revivePromptData;
    onRequestReviveAd(
      () => {
        setRevivePromptData(null);
        setRevivedInMatch(true);
        setPlayerHp(2);
        soundFX.playHeal();
        if (saved.restChamber.length === 0) {
          startReload(
            saved.targetStageIdx,
            'PLAYER',
            saved.pItems,
            saved.bItems,
            false,
            false,
            saved.waveNum
          );
        } else {
          setTurnOwner('PLAYER');
          setTurnSerial((s) => s + 1);
          setPhase('PLAYER_TURN');
          setActionBanner('HỒI SINH THÀNH CÔNG (+2 HP)! Tới lượt bạn phản công!');
        }
      },
      () => {
        // User cancelled ad -> keep prompt open or do nothing
      }
    );
  };

  const handleDeclineRevive = () => {
    if (!revivePromptData) return;
    const pendingStats = revivePromptData.pendingStats;
    setRevivePromptData(null);
    handleVictoryOrDefeat('PLAYER_DEFEATED', pendingStats);
  };

  const handleSwitchSimFromWaiting = () => {
    setSyncWaitingGuest(false);
    setActiveMode('SOLO_SIM');
    setBossSpeech(`Đã bật chế độ Đấu Thử Bot trong phòng #${soloRoom?.roomCode ?? '0000'}.`);
    setActionBanner('Lượt Của Bạn — Đang đấu phòng mô phỏng');
  };

  const handleCopyRoomCode = async () => {
    if (!soloRoom) return;
    try {
      await navigator.clipboard.writeText(soloRoom.roomCode);
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1600);
    } catch {
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1600);
    }
  };

  const accuracyPct =
    stats.totalShotsTaken > 0
      ? Math.round((stats.correctPredictions / stats.totalShotsTaken) * 100)
      : 0;

  const isHumanInputReady =
    phase === 'PLAYER_TURN' &&
    !revivePromptData &&
    (!isSyncRoom || !syncWaitingGuest) &&
    (isPassPlay || turnOwner === 'PLAYER');

  const isP1Turn = turnOwner === 'PLAYER';

  const topAvatarId = isRanked
    ? phase === 'MATCH_OVER'
      ? boss.id
      : 'mystery'
    : isPassPlay || isSyncRoom || isSoloSim
    ? 'human_rival'
    : boss.id;

  const topName = isRanked
    ? phase === 'MATCH_OVER'
      ? boss.name
      : 'Đối Thủ Xếp Hạng Bí Ẩn'
    : isPassPlay
    ? 'Người Chơi 2'
    : isSyncRoom || isSoloSim
    ? `Đối Thủ Phòng #${soloRoom?.roomCode ?? '0000'}`
    : boss.name;

  const topSubtitle = isRanked
    ? 'Chế Độ Xếp Hạng · Cấm Vật Phẩm, Nội Tại & Không Hồi Sinh'
    : isHighStakes && highStakesConfig
    ? `${highStakesConfig.tableName} · Cược ${highStakesConfig.betAmount} Xu → Thắng ${highStakesConfig.winPayout} Xu`
    : isEndless
    ? `Sinh Tồn Vô Tận · Vòng ${endlessWave}`
    : isChaos
    ? 'Đạn Biến Dị · Đạn Tím Đảo Ngược & Xanh Lá Hồi Phục'
    : isPassPlay
    ? 'Chơi chung 1 máy (Pass & Play)'
    : isSyncRoom
    ? 'Phòng Đồng Bộ Thời Gian Thực'
    : isSoloSim
    ? 'Phòng Solo Mô Phỏng Thông Minh'
    : boss.subtitle;

  const activeHumanItems = isPassPlay && !isP1Turn ? bossItems : playerItems;
  const activeHumanPeek = isPassPlay && !isP1Turn ? bossPeekedShell : playerPeekedShell;
  const activeHumanHp = isPassPlay && !isP1Turn ? bossHp : playerHp;
  const activeOppCuffed = isPassPlay && !isP1Turn ? playerCuffed : bossCuffed;
  const activeHumanAllInUsed = isPassPlay && !isP1Turn ? bossAllInUsedRound : playerAllInUsedRound;

  const isPanicCountdown = isHumanInputReady && turnSecondsLeft > 0 && turnSecondsLeft <= 3;
  const countdownProgress = isHumanInputReady
    ? Math.max(0, Math.min(1, turnSecondsLeft / Math.max(1, baseTurnDuration)))
    : 1;
  const ringCircumference = 2 * Math.PI * 30;
  const ringOffset = ringCircumference * (1 - countdownProgress);

  const modeBadgeLabel = useMemo(() => {
    if (isRanked) return 'Xếp Hạng · Cấm Vật Phẩm & Nội Tại';
    if (isHighStakes && highStakesConfig) return `${highStakesConfig.tableName} · Cược ${highStakesConfig.betAmount} Xu`;
    if (isEndless) return `Sinh Tồn Vô Tận · Vòng ${endlessWave}`;
    if (isChaos) return 'Đạn Biến Dị · Tím & Xanh Lá';
    if (isPassPlay) return `Pass & Play · #${soloRoom?.roomCode ?? ''}`;
    if (isSyncRoom) return `Solo Phòng #${soloRoom?.roomCode ?? ''}`;
    if (isSoloSim) return `Solo Phòng #${soloRoom?.roomCode ?? ''}`;
    return `Ải ${boss.stage}/10`;
  }, [boss.stage, endlessWave, highStakesConfig, isChaos, isEndless, isHighStakes, isPassPlay, isRanked, isSoloSim, isSyncRoom, soloRoom?.roomCode]);

  const nextEndlessBoss = BOSSES[endlessWave % BOSSES.length];

  return (
    <div
      onPointerMove={handleArenaPointerMove}
      onPointerLeave={handleArenaPointerLeave}
      className={`relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#050609] select-none ${
        shakeMode === 'crit'
          ? 'animate-crit-shake'
          : shakeMode === 'heavy'
          ? 'animate-heavy-shake'
          : shakeMode === 'light'
          ? 'animate-shake'
          : ''
      }`}
    >
      {/* Fallback Styled Tabletop Backdrop (shown if WebGL unavailable) */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <img
          src={TABLE_BACKDROP_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-30 scale-105"
        />
        <div
          className={`absolute inset-0 ${
            isChaos
              ? 'bg-[radial-gradient(ellipse_at_50%_49%,rgba(168,85,247,0.22)_0%,rgba(12,14,20,0.62)_48%,rgba(5,6,9,0.97)_90%)]'
              : isHighStakes
              ? 'bg-[radial-gradient(ellipse_at_50%_49%,rgba(251,191,36,0.22)_0%,rgba(127,29,29,0.22)_34%,rgba(10,12,18,0.68)_62%,rgba(5,6,9,0.97)_92%)]'
              : 'bg-[radial-gradient(ellipse_at_50%_49%,rgba(245,158,11,0.18)_0%,rgba(12,14,20,0.60)_48%,rgba(5,6,9,0.97)_90%)]'
          }`}
        />
      </div>

      {/* Real-Time Three.js 3D Tabletop, Dynamic PCF Shadows & Gaze-Following Spotlight */}
      <Arena3DScene
        aim={cannonAim}
        turnOwner={turnOwner}
        isChaos={isChaos}
        overcharged={overcharged}
        allInActive={allInActive}
        chamberCount={chamber.length}
        spentShells={spentShells}
        lastShotEffect={lastShotEffect}
        lookOffsetRef={lookOffsetRef}
      />

      {/* Overhead Lamp Rim + Edge Vignette */}
      <div className="absolute inset-0 pointer-events-none z-[4] overflow-hidden">
        <div
          className={`absolute left-1/2 -top-2 -translate-x-1/2 rounded-b-full bg-gradient-to-b from-[#1A140E] to-[#3B2812] border-b border-amber-300/45 ${
            isCompactLandscape ? 'w-24 h-5' : 'w-36 h-7'
          }`}
        />
        <div className={`absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/35 to-transparent ${isCompactLandscape ? 'h-16' : 'h-28'}`} />
        <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/45 to-transparent ${isCompactLandscape ? 'h-24' : 'h-40'}`} />
      </div>

      {/* Canvas 2D Object-Pooled ParticleEngine Overlay (Spotlight Glow, Dust, Smoke, Flame, Sparks, Shockwaves, Bouncing Shells) */}
      <ParticleCanvas
        variant="arena"
        skin={profile.equippedSkin}
        aim={cannonAim}
        isChaos={isChaos}
        isBlazing={overcharged || allInActive || selfBlankStreak >= 2}
        allInArmed={allInActive}
        lastShotEffect={lastShotEffect}
        gunAnchorRef={gunAnchorRef}
        lookOffsetRef={lookOffsetRef}
        zIndexClass="z-[18]"
      />

      {/* Player Hit Impact Red Shock Vignette (lightweight radial gradient + border, zero heavy inset box-shadow) */}
      <AnimatePresence>
        {playerHitFlashKey && (
          <motion.div
            key={playerHitFlashKey}
            initial={{ opacity: 0.96 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0 z-30 pointer-events-none bg-[radial-gradient(circle,transparent_36%,rgba(220,38,38,0.52)_100%)] border-[6px] border-red-500/95"
          />
        )}
      </AnimatePresence>

      {/* Heartbeat Panic Red Border Vignette */}
      {isPanicCountdown && (
        <motion.div
          animate={{ opacity: [0.35, 0.95, 0.35] }}
          transition={{ duration: turnSecondsLeft === 1 ? 0.32 : turnSecondsLeft === 2 ? 0.46 : 0.65, repeat: Infinity }}
          className="absolute inset-0 z-30 pointer-events-none bg-[radial-gradient(circle,transparent_48%,rgba(239,68,68,0.34)_100%)] border-4 border-red-500/85"
        />
      )}

      {/* TOP CORNER FLOATING CONTROLS */}
      <div
        className={`relative z-20 flex items-center justify-between shrink-0 ${
          isCompactLandscape ? 'px-2.5 pt-1' : 'px-6 pt-4'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExitToLobby}
            className={`inline-flex items-center gap-1.5 rounded-full bg-[#0B0D14]/88 hover:bg-[#131722] border border-white/15 font-semibold text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'px-3 py-1 text-xs' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Rời bàn</span>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full bg-[#0B0D14]/88 border px-3 py-1 font-mono tabular-nums text-slate-200 ${
              isHighStakes
                ? 'border-amber-400/45 shadow-[0_0_14px_rgba(245,158,11,0.18)]'
                : 'border-white/12'
            } text-xs`}
          >
            {isHighStakes && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
            <span
              className={`font-bold ${
                isChaos
                  ? 'text-purple-300'
                  : isEndless
                  ? 'text-emerald-300'
                  : isHighStakes
                  ? 'text-amber-300'
                  : 'text-amber-400'
              }`}
            >
              {modeBadgeLabel}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-emerald-300 font-bold">+{effectiveReward} Xu</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full bg-[#0B0D14]/88 border border-amber-400/20 font-mono tabular-nums font-bold text-amber-300 ${
              isCompactLandscape ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins}</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className={`rounded-full flex items-center justify-center bg-[#0B0D14]/88 hover:bg-[#131722] border border-white/15 text-slate-200 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          </button>
        </div>
      </div>

      {/* OPPONENT ACROSS THE TABLE */}
      <section
        aria-label="Đối thủ phía đối diện"
        className={`relative z-20 flex items-center justify-between shrink-0 ${
          isCompactLandscape ? 'px-2.5 pt-0 gap-2' : 'px-8 pt-1 gap-6'
        }`}
      >
        <div className={`relative flex items-center ${isCompactLandscape ? 'gap-2' : 'gap-4'}`}>
          <BossAvatar bossId={topAvatarId} mood={bossMood} size={isCompactLandscape ? 'sm' : 'md'} />

          <div>
            <div className="flex items-center gap-2">
              <h2
                className={`font-[family-name:var(--font-display)] font-extrabold text-white leading-none ${
                  isCompactLandscape ? 'text-xl' : 'text-2xl'
                }`}
              >
                {topName}
              </h2>
              {isRanked && (
                <RankBadge tierId={phase === 'MATCH_OVER' ? currentRankTier.id : 'mystery'} size="xs" />
              )}
              {bossCuffed && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-300">
                  <Link2 className="w-3.5 h-3.5" />
                  Khóa lượt
                </span>
              )}
            </div>

            {!isCompactLandscape && (
              <p className="text-[11px] text-slate-400 mt-0.5">{topSubtitle}</p>
            )}

            <div className={isCompactLandscape ? 'mt-0.5' : 'mt-2'}>
              <HealthBar
                current={bossHp}
                max={effectiveBossMaxHp}
                variant="boss"
                compactLandscape={isCompactLandscape}
              />
            </div>
          </div>

          {/* Opponent Bluff Speech Bubble */}
          <AnimatePresence>
            {oppBluffBubble && (
              <motion.div
                key={oppBluffBubble.id}
                initial={{ opacity: 0, y: -8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.92 }}
                className="absolute left-12 -bottom-8 z-30 px-3 py-1 rounded-xl bg-rose-950/95 border border-rose-400/75 text-xs font-bold text-rose-100 whitespace-nowrap"
              >
                💬 “{oppBluffBubble.text}”
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Center-Top Subtle Whispered Taunt (desktop only to keep <950px clutter-free) */}
        {!isCompactLandscape && (
          <div className="text-center italic text-slate-200/95 rounded-full bg-[#090B10]/80 border border-white/8 truncate max-w-xs text-xs px-3.5 py-1">
            {isPassPlay
              ? isP1Turn
                ? 'Đang chờ Người Chơi 1...'
                : 'Lượt Người Chơi 2'
              : `“${bossSpeech}”`}
          </div>
        )}

        {/* Right: Opponent's Physical Cards Laid Face-Up on Felt */}
        <div className={`flex items-center justify-end ${isCompactLandscape ? 'min-w-[130px]' : 'min-w-[340px]'}`}>
          {isRanked ? (
            <div className="inline-flex items-center gap-1 text-xs font-semibold text-red-300/85 px-2.5 py-1 rounded-full bg-black/45 ring-1 ring-red-500/25">
              <Shield className="w-3.5 h-3.5 text-red-400" />
              <span>Cấm vật phẩm</span>
            </div>
          ) : bossItems.length === 0 ? (
            <span className="text-xs italic text-slate-500">Bàn trống</span>
          ) : (
            <div className="flex items-center gap-1.5">
              {bossItems.map((item) => (
                <ItemCard key={item.id} item={item} isBoss compactLandscape={isCompactLandscape} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CENTER TABLETOP BATTLE MAT */}
      <section
        aria-label="Mặt bàn đấu trung tâm"
        className={`relative z-10 flex-1 min-h-0 flex items-center justify-between ${
          isCompactLandscape ? 'px-2.5 gap-1.5' : 'px-8 gap-4'
        }`}
      >
        {/* LEFT ON TABLE: Physical Shell Rack & Scattered Spent Casings */}
        <div className={`flex flex-col items-start ${isCompactLandscape ? 'w-44 gap-1' : 'w-64 gap-2.5'}`}>
          <div className={`font-mono tabular-nums text-slate-300/95 ${isCompactLandscape ? 'text-xs' : 'text-[11px]'}`}>
            <span className="text-amber-300 font-bold">Trong ổ: {chamber.length}</span>
            <span className="text-slate-500 mx-1">·</span>
            <span>Nạp: {chamberTotalOnLoad}</span>
          </div>

          {/* Unfired Mystery Shells Standing on Steel Rack */}
          <div
            className={`flex items-center rounded-xl bg-black/45 ring-1 ring-white/10 ${
              isCompactLandscape ? 'gap-1 px-2 py-1.5' : 'gap-1.5 px-2.5 py-2'
            }`}
          >
            {chamber.map((_, idx) => {
              const isCurrent = idx === 0;
              const peeked = isCurrent ? activeHumanPeek : null;
              return (
                <div
                  key={`rem-${idx}`}
                  className={`relative rounded-t-md rounded-b-[2px] flex flex-col items-center justify-between py-0.5 font-mono font-extrabold transition-transform ${
                    isCompactLandscape ? 'w-4 h-7 text-[10px]' : 'w-5 h-9 text-[10px]'
                  } ${
                    peeked === 'LIVE'
                      ? 'bg-gradient-to-b from-red-500 to-red-800 text-white ring-1 ring-amber-300 -translate-y-1'
                      : peeked === 'BLANK'
                      ? 'bg-gradient-to-b from-sky-400 to-sky-800 text-white ring-1 ring-amber-300 -translate-y-1'
                      : peeked === 'REVERSE'
                      ? 'bg-gradient-to-b from-purple-500 to-purple-900 text-white ring-1 ring-fuchsia-300 -translate-y-1'
                      : peeked === 'HEAL'
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-800 text-white ring-1 ring-emerald-200 -translate-y-1'
                      : isCurrent
                      ? 'bg-gradient-to-b from-slate-600 to-slate-800 text-amber-300 ring-1 ring-amber-400/70'
                      : 'bg-gradient-to-b from-slate-700/80 to-slate-900 text-slate-400 ring-1 ring-white/15'
                  }`}
                >
                  <span>
                    {peeked
                      ? peeked === 'LIVE'
                        ? 'N'
                        : peeked === 'BLANK'
                        ? 'X'
                        : peeked === 'REVERSE'
                        ? 'Đ'
                        : 'H'
                      : '?'}
                  </span>
                  <div className="w-full h-1 bg-amber-500/80 rounded-b-[1px]" />
                </div>
              );
            })}
            {chamber.length === 0 && (
              <span className="text-[11px] text-slate-500 px-1">Đang nạp...</span>
            )}
          </div>

          {isChaos && (
            <div className="text-[10.5px] font-mono text-slate-300/90 leading-tight">
              <span className="text-purple-300 font-bold">Đ: Đảo HP</span>
              <span className="text-slate-500 mx-1">·</span>
              <span className="text-emerald-300 font-bold">H: +1 HP</span>
            </div>
          )}

          {/* Spent Casings Scattered Physically on Felt */}
          {spentShells.length > 0 && (
            <div className="flex flex-col gap-0.5">
              {!isCompactLandscape && (
                <span className="text-[10px] font-mono text-slate-400">
                  Vỏ đạn đã bắn ({spentShells.length}):
                </span>
              )}
              <div className="flex items-center gap-1.5 flex-wrap">
                {spentShells.map((shell, idx) => {
                  const tiltClass =
                    idx % 3 === 0 ? 'rotate-12' : idx % 3 === 1 ? '-rotate-12' : 'rotate-6';
                  const shellColor =
                    shell === 'LIVE'
                      ? 'bg-gradient-to-r from-amber-500 via-red-700 to-red-900 text-red-100 ring-1 ring-red-400/40'
                      : shell === 'REVERSE'
                      ? 'bg-gradient-to-r from-amber-400 via-purple-700 to-purple-950 text-purple-100 ring-1 ring-purple-400/50'
                      : shell === 'HEAL'
                      ? 'bg-gradient-to-r from-amber-400 via-emerald-700 to-emerald-950 text-emerald-100 ring-1 ring-emerald-400/50'
                      : 'bg-gradient-to-r from-amber-500 via-sky-700 to-sky-900 text-sky-100 ring-1 ring-sky-400/40';
                  const letter =
                    shell === 'LIVE' ? 'N' : shell === 'REVERSE' ? 'Đ' : shell === 'HEAL' ? 'H' : 'X';

                  return (
                    <motion.div
                      key={`spent-${idx}`}
                      initial={{ opacity: 0, y: -10, scale: 1.2 }}
                      animate={{ opacity: 0.9, y: 0, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      title={shellLabel(shell)}
                      className={`rounded-r-sm rounded-l-[2px] flex items-center justify-between px-1 text-[9px] font-mono font-bold ${
                        isCompactLandscape ? 'w-6 h-3.5' : 'w-7 h-4'
                      } ${tiltClass} ${shellColor}`}
                    >
                      <span className="w-1 h-full bg-amber-300/70 -ml-1 rounded-l-[1px]" />
                      <span>{letter}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* EXACT CENTER ON TABLE: Rotating Shotgun */}
        <div className="relative flex-1 flex flex-col items-center justify-center min-w-0">
          {(overcharged || allInActive || selfBlankStreak >= 2 || endlessFirstShotBoost || !isCompactLandscape) && (
            <div className={`${isCompactLandscape ? 'h-4' : 'h-5'} flex items-center justify-center`}>
              {(overcharged || allInActive || selfBlankStreak >= 2 || endlessFirstShotBoost) && (
                <div className="flex items-center gap-3 text-xs font-bold">
                  {overcharged && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Zap className="w-3.5 h-3.5" />
                      Nhân Đôi 2x
                    </span>
                  )}
                  {endlessFirstShotBoost && (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      Buff +1 ST Phát Đầu
                    </span>
                  )}
                  {allInActive && (
                    <span className="inline-flex items-center gap-1 text-red-400">
                      <Flame className="w-3.5 h-3.5" />
                      Cược Gấp Đôi (All-In)
                    </span>
                  )}
                  {selfBlankStreak >= 2 && !allInActive && (
                    <span className="inline-flex items-center gap-1 text-orange-300">
                      <Flame className="w-3.5 h-3.5" />
                      Bùng Nổ Nhân Phẩm ({selfBlankStreak})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Framer Motion 3D Perspective Stage for Hero Gun + Dynamic Tabletop Shadow */}
          <div style={{ perspective: 1100 }} className="relative flex items-center justify-center">
            <motion.div
              style={{
                rotateX: gunTiltX,
                rotateY: gunTiltY,
                transformStyle: 'preserve-3d',
              }}
              className="relative flex items-center justify-center will-change-transform"
            >
              {/* Gaze-Shifting Dynamic Shadow Projected onto the 3D Felt Surface */}
              <motion.div
                style={{
                  x: gunShadowX,
                  y: gunShadowY,
                  rotate: cannonAim === 'boss' ? -90 : cannonAim === 'player' ? 90 : 0,
                }}
                className={`absolute rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.88)_0%,rgba(0,0,0,0.42)_48%,transparent_75%)] pointer-events-none transition-transform duration-300 will-change-transform ${
                  isCompactLandscape ? 'w-[210px] h-[52px]' : 'w-[310px] h-[74px]'
                }`}
              />

              <div ref={gunAnchorRef} style={{ transform: 'translateZ(26px)' }} className="relative">
                <CannonVisual
                  skin={profile.equippedSkin}
                  aim={cannonAim}
                  overcharged={overcharged}
                  allInArmed={allInActive}
                  rageArmed={selfBlankStreak >= 2}
                  lastShotEffect={lastShotEffect}
                  size={isCompactLandscape ? 'compact' : 'lg'}
                />
                {/* Gaze-Responsive Overhead Specular Highlight Sweep */}
                <motion.div
                  style={{ x: gunSheenX }}
                  className="pointer-events-none absolute inset-y-6 left-1/2 -translate-x-1/2 w-24 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,250,235,0.14)_0%,transparent_72%)] mix-blend-screen will-change-transform"
                />
              </div>
            </motion.div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={actionBanner}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className={`rounded-full text-center font-bold tracking-wide max-w-full truncate ${
                isCompactLandscape ? 'mt-0.5 px-3.5 py-1 text-xs' : 'mt-2 px-5 py-1.5 text-xs'
              } ${
                actionBanner.includes('ĐẠN NỔ') || actionBanner.includes('cướp cò') || actionBanner.includes('HỤT')
                  ? 'bg-red-950/92 text-red-200 ring-1 ring-red-500/45'
                  : actionBanner.includes('ĐẢO NGƯỢC')
                  ? 'bg-purple-950/92 text-purple-200 ring-1 ring-purple-400/50'
                  : actionBanner.includes('HỒI PHỤC') || actionBanner.includes('HỒI SINH')
                  ? 'bg-emerald-950/92 text-emerald-200 ring-1 ring-emerald-400/50'
                  : actionBanner.includes('THÊM 1 LƯỢT') || actionBanner.includes('ĐẠN XỊT')
                  ? 'bg-sky-950/92 text-sky-200 ring-1 ring-sky-400/40'
                  : allInActive
                  ? 'bg-orange-950/92 text-orange-200 ring-1 ring-amber-400/50'
                  : 'bg-[#090B10]/85 text-amber-100 ring-1 ring-white/12'
              }`}
            >
              {actionBanner}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT ON TABLE: Physical 10-Second Brass Chronometer */}
        <div className={`flex items-center justify-end ${isCompactLandscape ? 'w-20' : 'w-64'}`}>
          <div
            className={`relative rounded-full flex flex-col items-center justify-center bg-[#0C0E14]/90 ring-2 transition-transform ${
              isCompactLandscape ? 'w-[74px] h-[74px]' : 'w-24 h-24'
            } ${
              isPanicCountdown
                ? 'ring-red-500 scale-105'
                : isHumanInputReady
                ? 'ring-amber-400/60'
                : 'ring-white/12 opacity-65'
            }`}
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 76 76">
              <circle
                cx="38"
                cy="38"
                r="30"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="4"
              />
              <circle
                cx="38"
                cy="38"
                r="30"
                fill="none"
                stroke={isPanicCountdown ? '#EF4444' : isHumanInputReady ? '#FBBF24' : '#475569'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="relative z-10 flex flex-col items-center">
              <span
                className={`font-mono tabular-nums font-extrabold leading-none text-white ${
                  isCompactLandscape ? 'text-xl' : 'text-2xl'
                }`}
              >
                {isHumanInputReady ? `${turnSecondsLeft}s` : '--'}
              </span>
              <span
                className={`font-bold uppercase tracking-wider mt-0.5 ${
                  isCompactLandscape ? 'text-[8.5px]' : 'text-[9px] mt-1'
                } ${isPanicCountdown ? 'text-red-300' : 'text-slate-400'}`}
              >
                {isPanicCountdown ? 'Cướp cò!' : isHumanInputReady ? 'Lượt bạn' : 'Chờ lượt'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM PLAYER EDGE */}
      <section
        aria-label="Khu vực người chơi"
        className={`relative z-20 flex items-end justify-between shrink-0 ${
          isCompactLandscape ? 'px-2.5 pb-1.5 pt-0 gap-2' : 'px-8 pb-5 pt-2 gap-6'
        }`}
      >
        {/* Player Bluff Bubble */}
        <AnimatePresence>
          {playerBluffBubble && (
            <motion.div
              key={playerBluffBubble.id}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.92 }}
              className="absolute left-12 -top-8 z-30 px-3.5 py-1.5 rounded-xl bg-amber-950/95 border border-amber-400/75 text-xs font-bold text-amber-100 whitespace-nowrap"
            >
              💬 “{playerBluffBubble.text}”
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom-Left: Physical Cards & HP */}
        <div className={`flex flex-col ${isCompactLandscape ? 'gap-1' : 'gap-3'}`}>
          {isRanked ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/50 ring-1 ring-red-500/25 text-xs text-red-200/90">
              <Shield className="w-4 h-4 text-red-400" />
              <span>Xếp Hạng: Cấm vật phẩm & nội tại</span>
            </div>
          ) : (
            <div className={`flex items-end gap-1.5 ${isCompactLandscape ? 'min-h-[84px]' : 'min-h-[96px]'}`}>
              {activeHumanItems.length === 0 ? (
                <span className="text-xs italic text-slate-500 pb-2">
                  Không có vật phẩm trên bàn
                </span>
              ) : (
                activeHumanItems.map((item) => {
                  const targetMax = isPassPlay && !isP1Turn ? effectiveBossMaxHp : effectivePlayerMaxHp;
                  const itemDisabled =
                    !isHumanInputReady ||
                    (item.type === 'MAGNIFIER' && activeHumanPeek !== null) ||
                    (item.type === 'OVERCHARGE' && overcharged) ||
                    (item.type === 'HANDCUFFS' && activeOppCuffed) ||
                    (item.type === 'MEDKIT' && activeHumanHp >= targetMax);

                  return (
                    <ItemCard
                      key={item.id}
                      item={item}
                      disabled={itemDisabled}
                      compactLandscape={isCompactLandscape}
                      onUse={handleActiveHumanUseItem}
                    />
                  );
                })
              )}
            </div>
          )}

          {/* Player Name, Gun Avatar, Title & Glowing Emerald HP Cells */}
          <div className={`flex items-center ${isCompactLandscape ? 'gap-2.5' : 'gap-4'}`}>
            <div className="flex items-center gap-2">
              {!isPassPlay && <GunAvatar skinId={profile.avatarSkinId} size="xs" />}
              {isRanked && <RankBadge tierId={currentRankTier.id} size="xs" />}
              <span
                className={`font-[family-name:var(--font-display)] font-extrabold text-white leading-none truncate max-w-[160px] ${
                  isCompactLandscape ? 'text-xl' : 'text-2xl'
                }`}
              >
                {isPassPlay
                  ? isP1Turn
                    ? 'Người Chơi 1'
                    : 'Người Chơi 2'
                  : profile.displayName || 'Bạn'}
              </span>
              {!isPassPlay && !isCompactLandscape && (
                <span
                  title={
                    isRanked
                      ? 'Đấu Xếp Hạng khóa mọi nội tại danh hiệu để công bằng tuyệt đối'
                      : `${equippedTitleMeta.passiveName}: ${equippedTitleMeta.passiveDesc}`
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400"
                >
                  <span>· {equippedTitle}</span>
                  {isRanked ? (
                    <span className="text-[10px] font-mono font-bold text-red-300/80 line-through">
                      ({equippedTitleMeta.passiveShort})
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold text-emerald-300/95">
                      ({equippedTitleMeta.passiveShort})
                    </span>
                  )}
                </span>
              )}
              {playerCuffed && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-300">
                  <Link2 className="w-3.5 h-3.5" />
                  Khóa lượt
                </span>
              )}
            </div>

            <HealthBar
              current={isPassPlay ? activeHumanHp : playerHp}
              max={effectivePlayerMaxHp}
              variant="player"
              compactLandscape={isCompactLandscape}
            />
          </div>
        </div>

        {/* Bottom-Right: Bluff Quick-Talk Chips + Enlarged Combat Trigger Buttons (<950px Mobile Landscape) */}
        <div className={`flex flex-col items-end ${isCompactLandscape ? 'gap-1' : 'gap-2.5'}`}>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300/90">
              <MessageSquareWarning className="w-3.5 h-3.5" />
              {!isCompactLandscape && <span>Hỏa mù:</span>}
            </span>
            {BLUFF_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                disabled={!isHumanInputReady}
                onClick={() => handleSendBluff(phrase)}
                className={`rounded-full font-semibold transition-colors whitespace-nowrap ${
                  isCompactLandscape ? 'px-2.5 py-1 text-xs' : 'px-3 py-1 text-[11px]'
                } ${
                  isHumanInputReady
                    ? 'bg-black/70 hover:bg-amber-950/80 ring-1 ring-amber-400/40 text-slate-100 cursor-pointer'
                    : 'bg-black/35 ring-1 ring-white/8 text-slate-500 cursor-not-allowed'
                }`}
              >
                “{phrase}”
              </button>
            ))}
          </div>

          <div className={`flex items-stretch ${isCompactLandscape ? 'gap-1.5' : 'gap-3'}`}>
            {/* All-In Bet Toggle */}
            <motion.button
              type="button"
              disabled={!isHumanInputReady || allInActive || activeHumanAllInUsed}
              whileHover={isHumanInputReady && !allInActive && !activeHumanAllInUsed ? { y: -2, scale: 1.02 } : undefined}
              whileTap={isHumanInputReady && !allInActive && !activeHumanAllInUsed ? { scale: 0.96 } : undefined}
              onClick={handleToggleAllIn}
              className={`flex flex-col items-center justify-center rounded-xl font-bold transition-colors ${
                isCompactLandscape
                  ? 'px-3 py-2 min-w-[106px] min-h-[76px]'
                  : 'px-5 py-3.5 min-w-[184px]'
              } ${
                allInActive
                  ? 'bg-amber-500/25 ring-2 ring-amber-400 text-amber-200 cursor-default'
                  : isHumanInputReady && !activeHumanAllInUsed
                  ? 'bg-gradient-to-b from-amber-600/45 to-orange-950/90 hover:from-amber-500/55 ring-1 ring-amber-400/75 text-amber-100 cursor-pointer'
                  : 'bg-black/50 ring-1 ring-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span className={`${isCompactLandscape ? 'text-sm' : 'text-sm'} font-extrabold tracking-wide whitespace-nowrap`}>
                {allInActive
                  ? '🔥 ĐÃ ALL-IN'
                  : activeHumanAllInUsed
                  ? 'Đã dùng'
                  : isCompactLandscape
                  ? '🔥 Cược x2'
                  : '🔥 Cược Gấp Đôi'}
              </span>
              <span className={`${isCompactLandscape ? 'text-[11px]' : 'text-[10px]'} font-normal text-amber-200/85 mt-0.5 whitespace-nowrap`}>
                {isCompactLandscape ? '2 ST / -1 HP' : 'Trúng: 2 ST · Hụt: -1 HP'}
              </span>
            </motion.button>

            {/* Shoot Opponent (Enlarged thumb target on <950px Mobile Landscape) */}
            <motion.button
              type="button"
              disabled={!isHumanInputReady}
              whileHover={isHumanInputReady ? { y: -3, scale: 1.03 } : undefined}
              whileTap={isHumanInputReady ? { scale: 0.96 } : undefined}
              onMouseEnter={() => isHumanInputReady && setCannonAim(isP1Turn ? 'boss' : 'player')}
              onMouseLeave={() => isHumanInputReady && setCannonAim('neutral')}
              onClick={() => handleActiveHumanShoot('OPPONENT')}
              className={`flex flex-col items-center justify-center rounded-xl font-extrabold transition-colors ${
                isCompactLandscape
                  ? 'px-5 py-2 min-w-[152px] min-h-[76px]'
                  : 'px-6 py-3.5 min-w-[188px]'
              } ${
                isHumanInputReady
                  ? 'bg-gradient-to-b from-red-500 to-red-700 hover:from-red-400 hover:to-red-600 ring-1 ring-red-300/80 shadow-[0_6px_24px_rgba(220,38,38,0.38)] text-white cursor-pointer'
                  : 'bg-black/50 ring-1 ring-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span
                className={`font-[family-name:var(--font-display)] tracking-wide leading-none whitespace-nowrap ${
                  isCompactLandscape ? 'text-[28px]' : 'text-xl'
                }`}
              >
                BẮN ĐỐI THỦ
              </span>
              <span className={`${isCompactLandscape ? 'text-[11px]' : 'text-[10px]'} font-medium opacity-90 mt-1 whitespace-nowrap`}>
                {isCompactLandscape
                  ? allInActive
                    ? 'Trúng gây 2+ ST'
                    : 'Đổi lượt sau bắn'
                  : `Phím [1] · ${allInActive ? 'Trúng gây 2+ ST' : 'Mất lượt sau bắn'}`}
              </span>
            </motion.button>

            {/* Shoot Self (Enlarged thumb target on <950px Mobile Landscape) */}
            <motion.button
              type="button"
              disabled={!isHumanInputReady || allInActive}
              whileHover={isHumanInputReady && !allInActive ? { y: -3, scale: 1.03 } : undefined}
              whileTap={isHumanInputReady && !allInActive ? { scale: 0.96 } : undefined}
              onMouseEnter={() => isHumanInputReady && !allInActive && setCannonAim(isP1Turn ? 'player' : 'boss')}
              onMouseLeave={() => isHumanInputReady && setCannonAim('neutral')}
              onClick={() => handleActiveHumanShoot('SELF')}
              className={`flex flex-col items-center justify-center rounded-xl font-extrabold transition-colors ${
                isCompactLandscape
                  ? 'px-5 py-2 min-w-[152px] min-h-[76px]'
                  : 'px-6 py-3.5 min-w-[188px]'
              } ${
                isHumanInputReady && !allInActive
                  ? 'bg-gradient-to-b from-sky-700/85 to-[#0F2138] hover:from-sky-600/90 ring-1 ring-sky-400/70 text-sky-50 cursor-pointer'
                  : 'bg-black/50 ring-1 ring-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span
                className={`font-[family-name:var(--font-display)] tracking-wide leading-none whitespace-nowrap ${
                  isCompactLandscape ? 'text-[28px]' : 'text-xl'
                }`}
              >
                BẮN BẢN THÂN
              </span>
              <span className={`${isCompactLandscape ? 'text-[11px]' : 'text-[10px]'} font-medium text-sky-200/90 mt-1 whitespace-nowrap`}>
                {allInActive
                  ? 'All-In: Bắn địch'
                  : isCompactLandscape
                  ? 'Xịt = Thêm lượt'
                  : 'Phím [2] · Xịt = Thêm lượt'}
              </span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* WAITING FOR SOLO GUEST OVERLAY */}
      <AnimatePresence>
        {isSyncRoom && syncWaitingGuest && phase !== 'LOADING_REVEAL' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          >
            <div className="rounded-2xl bg-[#12151E] border border-sky-400/40 p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto text-center space-y-4 shadow-2xl">
              <Users className="w-8 h-8 text-sky-400 mx-auto" />
              <div className="text-xs font-semibold uppercase tracking-widest text-sky-400">
                Phòng Solo Đang Mở
              </div>
              <div className="font-mono tabular-nums text-5xl font-extrabold tracking-[0.2em] text-white">
                {soloRoom?.roomCode}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Mở thêm một tab trình duyệt khác và nhập mã <strong>{soloRoom?.roomCode}</strong> để đấu đồng bộ thời gian thực, hoặc bấm đấu thử với Bot phòng ngay.
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-slate-100 bg-[#1B202E] hover:bg-[#242B3D] border border-white/15 rounded-xl cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedRoom ? 'Đã Copy!' : 'Copy Mã'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSwitchSimFromWaiting}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl cursor-pointer"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Đấu Bot Phòng</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOADING REVEAL OVERLAY */}
      <AnimatePresence>
        {phase === 'LOADING_REVEAL' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px] pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="rounded-2xl bg-[#12151E]/95 border border-amber-400/45 px-8 py-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.85)] max-w-md w-full"
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                {isChaos ? 'Nạp Đạn Biến Dị' : 'Nạp Đạn Bí Mật'}
              </div>
              <div className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-white mt-2">
                Đã nạp ngẫu nhiên {chamberTotalOnLoad} viên đạn vào ổ!
              </div>
              <div className="flex items-center justify-center gap-2.5 mt-4">
                {Array.from({ length: chamberTotalOnLoad }).map((_, i) => (
                  <div
                    key={`mystery-${i}`}
                    className={`w-6 h-10 rounded-t-sm rounded-b-[2px] bg-[#232838] border flex items-center justify-center font-mono text-xs font-bold ${
                      isChaos
                        ? 'border-purple-400/60 text-purple-300 shadow-[0_0_12px_rgba(192,132,252,0.25)]'
                        : 'border-amber-400/50 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    }`}
                  >
                    ?
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-4">
                {isChaos
                  ? 'Có xuất hiện Đạn Đảo Ngược (Tím) & Đạn Hồi Phục (Xanh Lá) trong ổ!'
                  : 'Số lượng Đạn Nổ và Đạn Xịt được giữ bí mật hoàn toàn.'}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REVIVE OFFER MODAL (ON DEFEAT OUTSIDE RANKED) */}
      <AnimatePresence>
        {revivePromptData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/84 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              className="rounded-2xl bg-[#12151E] border border-emerald-400/50 p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto text-center space-y-4 shadow-2xl"
            >
              <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <HeartPulse className="w-7 h-7" />
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-rose-400">
                  Máu Đã Về 0
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-white mt-1">
                  Hồi Sinh Lật Kèo?
                </h2>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Bạn có muốn xem 1 quảng cáo ngắn (5 giây) để hồi sinh ngay với{' '}
                  <strong className="text-emerald-300">2 HP</strong> và tiếp tục ván đấu không?
                  <span className="block text-slate-400 mt-1">
                    (Mỗi trận chỉ được hồi sinh 1 lần · Không áp dụng ở Đấu Xếp Hạng)
                  </span>
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleDeclineRevive}
                  className="flex-1 py-3 text-xs font-semibold text-slate-300 bg-[#1A1E2A] hover:bg-[#232838] border border-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  Chấp Nhận Thua
                </button>
                <button
                  type="button"
                  onClick={handleTriggerReviveAd}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors cursor-pointer shadow-[0_0_24px_rgba(16,185,129,0.35)]"
                >
                  <Tv className="w-4 h-4" />
                  <span>Xem QC Hồi Sinh</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STAGE / ENDLESS WAVE CLEAR OVERLAY */}
      <AnimatePresence>
        {phase === 'STAGE_CLEAR' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              className={`rounded-2xl bg-[#12151E] border border-amber-400/50 p-6 w-full max-h-[92dvh] overflow-y-auto text-center space-y-4 shadow-2xl ${
                isEndless ? 'max-w-xl' : 'max-w-md'
              }`}
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                {isEndless
                  ? `Sinh Tồn Vô Tận · Hoàn Thành Vòng ${endlessWave}`
                  : boss.isMajorBoss
                  ? `Chinh Phục ẢI LỚN ${boss.stage}/${BOSSES.length} · Mở Khóa Ải ${stageIndex + 2}`
                  : `Vượt Ải ${boss.stage}/${BOSSES.length} Thành Công · Đã Mở Khóa Ải ${stageIndex + 2}`}
              </div>
              <h2 className="font-[family-name:var(--font-display)] text-4xl font-extrabold text-white">
                Đã Hạ Gục {boss.name}
              </h2>
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A1E2B] border border-white/10 font-mono tabular-nums text-sm font-bold text-amber-400">
                  <Coins className="w-4 h-4" />
                  <span>+{effectiveReward} Xu</span>
                </div>
                {isEndless && (
                  <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/12 border border-emerald-400/35 text-sm font-bold text-emerald-300">
                    <Sparkles className="w-4 h-4" />
                    <span>+1 Vật Phẩm</span>
                  </div>
                )}
              </div>

              {isEndless ? (
                <div className="space-y-3 pt-1">
                  <p className="text-xs sm:text-sm text-slate-300">
                    Máu giữ nguyên: <strong className="text-emerald-400">{playerHp}/{effectivePlayerMaxHp} HP</strong>.
                    Đối thủ Vòng {endlessWave + 1}: <strong className="text-white">{nextEndlessBoss.name}</strong>.
                    Hãy chọn <strong className="text-amber-300">1 trong 2 Buff hỗ trợ</strong> để tiếp tục:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                    {endlessBuffChoices.map((buff) => (
                      <motion.button
                        key={buff.id}
                        type="button"
                        whileHover={{ y: -3, scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleNextStageOrWave(buff)}
                        className={`flex flex-col justify-between p-4 rounded-xl border transition-colors cursor-pointer ${buff.accentClass} hover:brightness-125`}
                      >
                        <div>
                          <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-black/35 border border-white/15 font-mono text-[10px] font-extrabold uppercase tracking-wider mb-2">
                            {buff.badge}
                          </div>
                          <div className="font-[family-name:var(--font-display)] text-xl font-extrabold text-white leading-tight">
                            {buff.title}
                          </div>
                          <p className="text-xs text-slate-200/90 mt-1.5 leading-relaxed">
                            {buff.desc}
                          </p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-white/10 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          Chọn Buff & Chiến Vòng {endlessWave + 1} →
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm text-slate-300">
                    {BOSSES[stageIndex + 1]?.isMajorBoss ? (
                      <span className="inline-block mb-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-[11px] font-bold uppercase tracking-wider mr-1.5">
                        Ải Lớn {stageIndex + 2}
                      </span>
                    ) : null}
                    Đối thủ tiếp theo:{' '}
                    <strong className="text-white">{BOSSES[stageIndex + 1].name}</strong> (
                    {BOSSES[stageIndex + 1].maxHp} HP, {BOSSES[stageIndex + 1].itemsPerReload} vật
                    phẩm).
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNextStageOrWave()}
                    className="w-full py-3.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer"
                  >
                    {BOSSES[stageIndex + 1]?.isMajorBoss
                      ? `Khiêu Chiến Ải Lớn ${stageIndex + 2}`
                      : `Tiếp Tục Ải ${stageIndex + 2}`}
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MATCH SUMMARY / VICTORY / GAME OVER MODAL */}
      <AnimatePresence>
        {phase === 'MATCH_OVER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              className="rounded-2xl bg-[#12151E] border border-white/15 p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto space-y-4 shadow-2xl"
            >
              <div className="text-center space-y-2">
                {stats.victory ? (
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
                    <Trophy className="w-7 h-7" />
                  </div>
                ) : (
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/40 flex items-center justify-center text-red-400">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                )}
                <h2 className="font-[family-name:var(--font-display)] text-4xl font-extrabold text-white">
                  {isPassPlay
                    ? stats.victory
                      ? 'Người Chơi 1 Thắng!'
                      : 'Người Chơi 2 Thắng!'
                    : isEndless
                    ? `Sống Sót ${Math.max(0, endlessWave - 1)} Vòng!`
                    : stats.victory
                    ? isRanked
                      ? 'Thắng Trận Xếp Hạng!'
                      : isHighStakes
                      ? 'Đại Thắng Bàn Cược Cao!'
                      : isChaos
                      ? 'Làm Chủ Đạn Biến Dị!'
                      : 'Chinh Phục Đỉnh Cao!'
                    : isHighStakes
                    ? 'Thua Bàn Cược Cao!'
                    : 'Thất Bại Trên Bàn Cược'}
                </h2>
                <p className="text-sm text-slate-400">
                  {isRanked
                    ? `Đối thủ bí ẩn của bạn là ${boss.name} (${
                        stats.rankProtected
                          ? 'Miễn trừ điểm · Bảo hộ'
                          : stats.rankedDelta && stats.rankedDelta > 0
                          ? `+${stats.rankedDelta}`
                          : stats.rankedDelta
                      } Điểm Rank · Không hồi sinh).`
                    : isHighStakes && highStakesConfig
                    ? stats.victory
                      ? `Bạn đã hạ gục ${boss.name} tại ${highStakesConfig.tableName} và bỏ túi +${stats.coinsEarned} Xu!`
                      : `Bạn đã gục trước ${boss.name} tại ${highStakesConfig.tableName} và mất ${highStakesConfig.betAmount} Xu tiền cược.`
                    : isEndless
                    ? `Bạn dừng bước tại Vòng ${endlessWave} trước ${boss.name}. Kỷ lục cao nhất: Vòng ${profile.endlessBestWave}.`
                    : stats.victory
                    ? 'Phong độ đỉnh cao! Phần thưởng Xu đã được cộng vào ví.'
                    : `Bạn dừng bước trước ${boss.name}.`}
                </p>

                {stats.rankProtected && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-500/15 border border-indigo-400/50 text-xs font-bold text-indigo-200">
                    <Shield className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Thẻ Bảo Hộ Rank đã kích hoạt! Giữ nguyên điểm xếp hạng (0 điểm bị trừ).</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#181C27] border border-white/8">
                  <div className="text-xs text-slate-400">Số pha lật kèo</div>
                  <div className="font-mono tabular-nums text-2xl font-bold text-white mt-1">
                    {stats.clutchPlays}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#181C27] border border-white/8">
                  <div className="text-xs text-slate-400">Tỷ lệ đoán trúng</div>
                  <div className="font-mono tabular-nums text-2xl font-bold text-sky-400 mt-1">
                    {accuracyPct}%
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#181C27] border border-white/8">
                  <div className="text-xs text-slate-400">Tổng Xu kiếm được</div>
                  <div className="font-mono tabular-nums text-2xl font-bold text-amber-400 mt-1">
                    +{stats.coinsEarned}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#181C27] border border-white/8">
                  <div className="text-xs text-slate-400">
                    {isRanked
                      ? `Bậc Rank (${currentRankTier.label})`
                      : isEndless
                      ? 'Kỷ lục Vô Tận'
                      : 'Chuỗi thắng hiện tại'}
                  </div>
                  <div className="inline-flex items-center gap-2 font-mono tabular-nums text-2xl font-bold text-red-400 mt-1">
                    {isRanked ? (
                      <>
                        <RankBadge tierId={currentRankTier.id} size="xs" />
                        <span className={currentRankTier.colorClass}>{profile.rankedPoints}</span>
                      </>
                    ) : isEndless ? (
                      <span className="text-emerald-400">Vòng {profile.endlessBestWave}</span>
                    ) : (
                      <>
                        <Flame className="w-5 h-5" />
                        <span>{profile.winStreak}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {isHighStakes && highStakesConfig
                      ? profile.coins >= highStakesConfig.betAmount
                        ? `Chơi Lại (-${highStakesConfig.betAmount} Xu)`
                        : 'Chọn Bàn Cược Khác'
                      : 'Chơi Lại Ngay'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="py-3 px-5 text-sm font-semibold text-slate-100 bg-[#1B1F2C] hover:bg-[#242A3B] border border-white/12 rounded-xl transition-colors cursor-pointer"
                >
                  Vào Cửa Hàng
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="py-3 px-4 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Về Sảnh
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
