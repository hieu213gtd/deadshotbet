import { Smartphone } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AchievementToast } from './components/AchievementToast';
import { AdRequest, AdRewardModal } from './components/AdRewardModal';
import { ArenaView } from './components/ArenaView';
import { CampaignMapModal } from './components/CampaignMapModal';
import { HighStakesModal } from './components/HighStakesModal';
import { LobbyView } from './components/LobbyView';
import { LuckyWheelModal, WheelRewardResult } from './components/LuckyWheelModal';
import { QuestsModal } from './components/QuestsModal';
import { RankModal, RankModalTab } from './components/RankModal';
import { RulesModal } from './components/RulesModal';
import { ShopView } from './components/ShopView';
import { SoloRoomModal } from './components/SoloRoomModal';
import { ACHIEVEMENTS, AchievementDef, DAILY_QUEST_POOL, WEEKLY_QUESTS } from './data/questsConfig';
import {
  CloudSession,
  fetchCloudProfile,
  loadCloudSession,
  saveCloudSession,
  syncProfileToCloud,
} from './services/playerCloud';
import {
  AchievementId,
  DailyQuestId,
  GameMode,
  HighStakesConfig,
  HighStakesTableDef,
  MatchStats,
  PlayerProfile,
  RankedMatchRecord,
  ScreenMode,
  SkinId,
  SoloRoomConfig,
  TitleId,
  WeeklyQuestId,
} from './types/game';
import { applyQuestEvent, evaluateAchievements, getTodayDateString, QuestProgressEvent } from './utils/quests';
import { soundFX } from './utils/sound';
import { loadProfile, saveProfile } from './utils/storage';

function detectCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 950 || window.innerHeight < 540;
}

function detectPortraitPhone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < window.innerHeight && window.innerWidth < 768;
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(() => loadCloudSession());
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const [screen, setScreen] = useState<ScreenMode>('LOBBY');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [soloModalOpen, setSoloModalOpen] = useState(false);
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [rankModalTab, setRankModalTab] = useState<RankModalTab>('LEADERBOARD');
  const [campaignMapOpen, setCampaignMapOpen] = useState(false);
  const [highStakesModalOpen, setHighStakesModalOpen] = useState(false);
  const [questsModalOpen, setQuestsModalOpen] = useState(false);
  const [luckyWheelOpen, setLuckyWheelOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  const [gameMode, setGameMode] = useState<GameMode>('CAMPAIGN');
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [soloRoom, setSoloRoom] = useState<SoloRoomConfig | null>(null);
  const [highStakesConfig, setHighStakesConfig] = useState<HighStakesConfig | null>(null);

  const [achievementToasts, setAchievementToasts] = useState<AchievementDef[]>([]);
  const [activeAdRequest, setActiveAdRequest] = useState<AdRequest | null>(null);
  const reviveCallbacksRef = useRef<{ onRevived: () => void; onAbandon: () => void } | null>(null);

  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(detectCompactViewport);
  const [isPortraitPhone, setIsPortraitPhone] = useState<boolean>(detectPortraitPhone);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const skipNextCloudSyncRef = useRef<boolean>(Boolean(loadCloudSession()));
  const cloudSessionRef = useRef<CloudSession | null>(cloudSession);
  const profileRef = useRef<PlayerProfile>(profile);

  useEffect(() => {
    cloudSessionRef.current = cloudSession;
  }, [cloudSession]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Initial cloud refresh on mount if already logged in
  useEffect(() => {
    const active = loadCloudSession();
    if (!active) return;
    let cancelled = false;
    void (async () => {
      setIsSyncingCloud(true);
      const res = await fetchCloudProfile(active.usernameLower);
      if (cancelled) return;
      if (res.ok) {
        skipNextCloudSyncRef.current = true;
        setProfile(res.profile);
        const refreshedSession: CloudSession = {
          username: res.username,
          usernameLower: active.usernameLower,
          lastSyncedAt: Date.now(),
        };
        saveCloudSession(refreshedSession);
        setCloudSession(refreshedSession);
      }
      setIsSyncingCloud(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist locally & auto-save to Firestore whenever profile changes while logged in
  useEffect(() => {
    saveProfile(profile);

    const active = cloudSessionRef.current;
    if (!active) return;

    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      const latestSession = cloudSessionRef.current;
      if (!latestSession) return;
      setIsSyncingCloud(true);
      void syncProfileToCloud(latestSession, profile).then((res) => {
        if (res.ok) {
          setCloudSession((prev) =>
            prev && prev.usernameLower === latestSession.usernameLower
              ? { ...prev, lastSyncedAt: res.syncedAt }
              : prev
          );
        }
        setIsSyncingCloud(false);
      });
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [profile]);

  const handleCloudAuthenticated = useCallback(
    (session: CloudSession, nextProfile: PlayerProfile) => {
      skipNextCloudSyncRef.current = true;
      setProfile(nextProfile);
      setCloudSession(session);
    },
    []
  );

  const handleCloudLogout = useCallback(() => {
    saveCloudSession(null);
    setCloudSession(null);
  }, []);

  const pushAchievementToasts = useCallback((list: AchievementDef[]) => {
    if (list.length === 0) return;
    soundFX.playAchievement();
    setAchievementToasts((prev) => {
      const existingIds = new Set(prev.map((a) => a.id));
      const fresh = list.filter((a) => !existingIds.has(a.id));
      return [...prev, ...fresh];
    });
    list.forEach((ach) => {
      window.setTimeout(() => {
        setAchievementToasts((prev) => prev.filter((item) => item.id !== ach.id));
      }, 4800);
    });
  }, []);

  // Track viewport size (< 950px width or short mobile landscape) & portrait orientation
  useEffect(() => {
    const updateViewportFlags = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsCompactLandscape(vw < 950 || vh < 540);
      const portrait = vw < vh && vw < 768;
      setIsPortraitPhone(portrait);
      if (!portrait) {
        setPortraitDismissed(false);
      }
    };

    updateViewportFlags();

    const observer = new ResizeObserver(updateViewportFlags);
    if (viewportRef.current) {
      observer.observe(viewportRef.current);
    }
    window.addEventListener('resize', updateViewportFlags);
    window.addEventListener('orientationchange', updateViewportFlags);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateViewportFlags);
      window.removeEventListener('orientationchange', updateViewportFlags);
    };
  }, []);

  // Attempt automatic landscape lock when entering fullscreen or interacting on mobile
  const requestLandscapeAndFullscreen = useCallback(async () => {
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    try {
      if (!document.fullscreenElement) {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if host iframe / browser restricts fullscreen
    }
    try {
      const orientation = window.screen?.orientation as ScreenOrientation & {
        lock?: (o: 'landscape' | 'landscape-primary') => Promise<void>;
      };
      await orientation?.lock?.('landscape');
    } catch {
      // Ignore if orientation lock is unsupported (e.g., iOS Safari or non-fullscreen tab)
    }
  }, []);

  // Unlock ambient background tension audio cleanly on first user gesture
  useEffect(() => {
    const unlockAudio = () => {
      if (!soundFX.isMuted()) {
        soundFX.ensureBgm();
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      if (!next) {
        soundFX.ensureBgm();
      }
      return next;
    });
  }, []);

  const handleStartCampaignStage = useCallback((stageNumber: number) => {
    setCampaignMapOpen(false);
    setHighStakesConfig(null);
    setGameMode('CAMPAIGN');
    setSelectedStage(stageNumber);
    setSoloRoom(null);
    setScreen('ARENA');
  }, []);

  const handleStartRanked = useCallback(() => {
    setRankModalOpen(false);
    setHighStakesConfig(null);
    setGameMode('RANKED');
    setSelectedStage(1);
    setSoloRoom(null);
    setScreen('ARENA');
  }, []);

  const handleStartEndless = useCallback(() => {
    setHighStakesConfig(null);
    setGameMode('ENDLESS');
    setSelectedStage(1);
    setSoloRoom(null);
    setScreen('ARENA');
  }, []);

  const handleStartChaos = useCallback(() => {
    setHighStakesConfig(null);
    setGameMode('CHAOS');
    setSelectedStage(1);
    setSoloRoom(null);
    setScreen('ARENA');
  }, []);

  const handleStartHighStakes = useCallback((table: HighStakesTableDef) => {
    const cur = profileRef.current;
    if (cur.rankedPoints < table.minRankedPoints || cur.coins < table.betAmount) return;
    soundFX.playAllInArm();
    setProfile((prev) => {
      if (prev.rankedPoints < table.minRankedPoints || prev.coins < table.betAmount) return prev;
      return { ...prev, coins: prev.coins - table.betAmount };
    });
    setHighStakesConfig({
      tableId: table.id,
      tableName: table.name,
      betAmount: table.betAmount,
      winPayout: table.winPayout,
      bossStage: table.bossStage,
    });
    setHighStakesModalOpen(false);
    setGameMode('HIGH_STAKES');
    setSelectedStage(table.bossStage);
    setSoloRoom(null);
    setScreen('ARENA');
  }, []);

  const handleSpendHighStakesBet = useCallback((betAmount: number): boolean => {
    if (profileRef.current.coins < betAmount) return false;
    soundFX.playAllInArm();
    setProfile((prev) => {
      if (prev.coins < betAmount) return prev;
      return { ...prev, coins: prev.coins - betAmount };
    });
    return true;
  }, []);

  const handleStartSolo = useCallback((config: SoloRoomConfig) => {
    setSoloModalOpen(false);
    setHighStakesConfig(null);
    setSoloRoom(config);
    if (config.subMode === 'PASS_PLAY') {
      setGameMode('SOLO_PASS_PLAY');
    } else if (config.subMode === 'SYNC_HOST' || config.subMode === 'SYNC_GUEST') {
      setGameMode('SOLO_SYNC');
    } else {
      setGameMode('SOLO_SIM');
    }
    setScreen('ARENA');
  }, []);

  const handleStageCleared = useCallback((clearedStage: number, earnedCoins: number) => {
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins + earnedCoins,
      highestUnlockedStage:
        clearedStage > 0
          ? Math.min(30, Math.max(prev.highestUnlockedStage, clearedStage + 1))
          : prev.highestUnlockedStage,
    }));
  }, []);

  const handleEndlessWaveCleared = useCallback(
    (waveCleared: number, rewardCoins: number) => {
      setProfile((prev) => {
        const updated: PlayerProfile = {
          ...prev,
          coins: prev.coins + rewardCoins,
          endlessBestWave: Math.max(prev.endlessBestWave, waveCleared),
        };
        const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  const handleMatchFinished = useCallback(
    (stats: MatchStats) => {
      setProfile((prev) => {
        const nextStreak = stats.victory ? prev.winStreak + 1 : 0;
        const nextBest = Math.max(prev.bestStreak, nextStreak);
        const nextRankedPoints =
          typeof stats.rankedDelta === 'number'
            ? Math.max(100, prev.rankedPoints + stats.rankedDelta)
            : prev.rankedPoints;

        let nextRankedHistory = prev.rankedHistory;
        if (stats.mode === 'RANKED') {
          const newRecord: RankedMatchRecord = {
            id: `rk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            playedAt: Date.now(),
            victory: stats.victory,
            rankProtected: Boolean(stats.rankProtected),
            pointsDelta: typeof stats.rankedDelta === 'number' ? stats.rankedDelta : 0,
            pointsAfter: nextRankedPoints,
            opponentName: stats.opponentName || 'Đối Thủ Bí Ẩn',
            opponentBossId: stats.opponentBossId || 'than_bai',
            playerHpLeft: typeof stats.playerHpLeft === 'number' ? stats.playerHpLeft : 0,
            shotsTaken: stats.totalShotsTaken,
            clutchPlays: stats.clutchPlays,
            equippedSkin: prev.equippedSkin,
          };
          nextRankedHistory = [newRecord, ...prev.rankedHistory].slice(0, 10);
        }

        const updated: PlayerProfile = {
          ...prev,
          winStreak: nextStreak,
          bestStreak: nextBest,
          trophies: prev.trophies + (stats.victory && stats.mode === 'CAMPAIGN' ? 1 : 0),
          matchesPlayed: prev.matchesPlayed + 1,
          rankedPoints: nextRankedPoints,
          rankedWins: prev.rankedWins + (stats.victory && stats.mode === 'RANKED' ? 1 : 0),
          rankedLosses: prev.rankedLosses + (!stats.victory && stats.mode === 'RANKED' ? 1 : 0),
          rankedHistory: nextRankedHistory,
          rankProtectionCards: stats.rankProtected
            ? Math.max(0, prev.rankProtectionCards - 1)
            : prev.rankProtectionCards,
          endlessBestWave:
            typeof stats.endlessWavesCleared === 'number'
              ? Math.max(prev.endlessBestWave, stats.endlessWavesCleared)
              : prev.endlessBestWave,
        };

        const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  const handleUpdateIdentity = useCallback(
    (updates: { displayName?: string; avatarSkinId?: SkinId }) => {
      setProfile((prev) => ({
        ...prev,
        ...(typeof updates.displayName === 'string'
          ? { displayName: updates.displayName.trim().slice(0, 20) }
          : {}),
        ...(updates.avatarSkinId ? { avatarSkinId: updates.avatarSkinId } : {}),
      }));
    },
    []
  );

  const handleQuestEvent = useCallback(
    (ev: QuestProgressEvent) => {
      setProfile((prev) => {
        const { nextProfile, newlyUnlocked } = applyQuestEvent(prev, ev);
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  const handleBuyOrEquipSkin = useCallback(
    (skinId: SkinId, price: number) => {
      setProfile((prev) => {
        if (prev.unlockedSkins.includes(skinId)) {
          return { ...prev, equippedSkin: skinId };
        }
        if (prev.coins < price) return prev;
        const spent: PlayerProfile = {
          ...prev,
          coins: prev.coins - price,
          unlockedSkins: [...prev.unlockedSkins, skinId],
          equippedSkin: skinId,
        };
        const { nextProfile, newlyUnlocked } = applyQuestEvent(spent, { shopCoinsSpent: price });
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  const handleBuyOrEquipTitle = useCallback(
    (titleId: TitleId, price: number) => {
      setProfile((prev) => {
        if (prev.unlockedTitles.includes(titleId)) {
          return { ...prev, equippedTitle: titleId };
        }
        if (prev.coins < price) return prev;
        const spent: PlayerProfile = {
          ...prev,
          coins: prev.coins - price,
          unlockedTitles: [...prev.unlockedTitles, titleId],
          equippedTitle: titleId,
        };
        const { nextProfile, newlyUnlocked } = applyQuestEvent(spent, { shopCoinsSpent: price });
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  // Quest & Achievement Claim Handlers
  const handleClaimDailyQuest = useCallback((questId: DailyQuestId) => {
    const def = DAILY_QUEST_POOL.find((d) => d.id === questId);
    if (!def) return;
    setProfile((prev) => {
      const target = prev.questState.dailyQuests.find((q) => q.id === questId);
      if (!target || target.claimed || target.progress < def.target) return prev;
      soundFX.playCoinReward();
      return {
        ...prev,
        coins: prev.coins + def.rewardCoins,
        questState: {
          ...prev.questState,
          dailyQuests: prev.questState.dailyQuests.map((q) =>
            q.id === questId ? { ...q, claimed: true } : q
          ),
        },
      };
    });
  }, []);

  const handleClaimDailyChest = useCallback((tier: 3 | 5) => {
    setProfile((prev) => {
      const completedCount = prev.questState.dailyQuests.filter((q) => {
        const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
        return def ? q.progress >= def.target : false;
      }).length;

      if (tier === 3) {
        if (completedCount < 3 || prev.questState.dailyChest3Claimed) return prev;
        soundFX.playCoinReward();
        return {
          ...prev,
          coins: prev.coins + 99,
          questState: { ...prev.questState, dailyChest3Claimed: true },
        };
      }
      if (completedCount < 5 || prev.questState.dailyChest5Claimed) return prev;
      soundFX.playCoinReward();
      return {
        ...prev,
        coins: prev.coins + 247,
        questState: { ...prev.questState, dailyChest5Claimed: true },
      };
    });
  }, []);

  const handleClaimWeeklyQuest = useCallback((questId: WeeklyQuestId) => {
    const def = WEEKLY_QUESTS.find((w) => w.id === questId);
    if (!def) return;
    setProfile((prev) => {
      const prog = prev.questState.weeklyProgress[questId] ?? 0;
      if (prog < def.target || prev.questState.weeklyClaimed[questId]) return prev;
      soundFX.playCoinReward();
      return {
        ...prev,
        coins: prev.coins + def.rewardCoins,
        questState: {
          ...prev.questState,
          weeklyClaimed: {
            ...prev.questState.weeklyClaimed,
            [questId]: true,
          },
        },
      };
    });
  }, []);

  const handleClaimAchievement = useCallback((achId: AchievementId) => {
    const def = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!def) return;
    setProfile((prev) => {
      if (
        !prev.questState.unlockedAchievements.includes(achId) ||
        prev.questState.claimedAchievements.includes(achId)
      ) {
        return prev;
      }
      soundFX.playAchievement();
      window.setTimeout(() => soundFX.playCoinReward(), 220);
      const nextTitles = prev.unlockedTitles.includes(def.rewardTitleId)
        ? prev.unlockedTitles
        : [...prev.unlockedTitles, def.rewardTitleId];

      return {
        ...prev,
        coins: prev.coins + def.rewardCoins,
        unlockedTitles: nextTitles,
        questState: {
          ...prev.questState,
          claimedAchievements: [...prev.questState.claimedAchievements, achId],
        },
      };
    });
  }, []);

  // Ad Reward Flow
  const handleRequestAd = useCallback((req: AdRequest) => {
    reviveCallbacksRef.current = null;
    setActiveAdRequest(req);
  }, []);

  const handleRequestReviveAd = useCallback((onRevived: () => void, onAbandon: () => void) => {
    reviveCallbacksRef.current = { onRevived, onAbandon };
    setActiveAdRequest({ purpose: 'REVIVE' });
  }, []);

  const handleCompleteAd = useCallback((req: AdRequest) => {
    setActiveAdRequest(null);
    if (req.purpose === 'COINS') {
      const reward = req.rewardCoins ?? 74;
      soundFX.playCoinReward();
      setProfile((prev) => ({
        ...prev,
        coins: prev.coins + reward,
      }));
    } else if (req.purpose === 'WHEEL_SPIN') {
      soundFX.playCoinReward();
      setProfile((prev) => ({
        ...prev,
        luckyWheelBonusSpins: prev.luckyWheelBonusSpins + 1,
      }));
    } else if (req.purpose === 'REVIVE') {
      reviveCallbacksRef.current?.onRevived();
      reviveCallbacksRef.current = null;
    }
  }, []);

  const handleSpinWheelReward = useCallback(
    (usedFreeSpin: boolean, reward: WheelRewardResult) => {
      setProfile((prev) => {
        const today = getTodayDateString();
        let nextCoins = prev.coins;
        let nextShields = prev.rankProtectionCards;
        let nextSkins = prev.unlockedSkins;
        let nextEquippedSkin = prev.equippedSkin;

        if (reward.type === 'COINS') {
          nextCoins += reward.amount;
        } else if (reward.type === 'RANK_SHIELD') {
          nextShields += reward.amount;
        } else if (reward.type === 'RARE_SKIN') {
          if (prev.unlockedSkins.includes(reward.skinId)) {
            nextCoins += reward.fallbackCoins;
          } else {
            nextSkins = [...prev.unlockedSkins, reward.skinId];
            nextEquippedSkin = reward.skinId;
          }
        }

        const updated: PlayerProfile = {
          ...prev,
          coins: nextCoins,
          rankProtectionCards: nextShields,
          unlockedSkins: nextSkins,
          equippedSkin: nextEquippedSkin,
          luckyWheelDate: today,
          luckyWheelFreeUsed: usedFreeSpin ? true : prev.luckyWheelDate === today ? prev.luckyWheelFreeUsed : false,
          luckyWheelBonusSpins: usedFreeSpin
            ? prev.luckyWheelBonusSpins
            : Math.max(0, prev.luckyWheelBonusSpins - 1),
        };

        const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => pushAchievementToasts(newlyUnlocked));
        }
        return nextProfile;
      });
    },
    [pushAchievementToasts]
  );

  const handleCancelAd = useCallback(() => {
    setActiveAdRequest(null);
    if (reviveCallbacksRef.current) {
      reviveCallbacksRef.current.onAbandon();
      reviveCallbacksRef.current = null;
    }
  }, []);

  return (
    <div
      ref={viewportRef}
      className="game-viewport fixed inset-0 w-screen h-dvh overflow-hidden bg-[#08090C] text-slate-100 flex flex-col"
    >
      <main className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
        {screen === 'LOBBY' && (
          <LobbyView
            profile={profile}
            cloudSession={cloudSession}
            isSyncingCloud={isSyncingCloud}
            muted={muted}
            isCompactLandscape={isCompactLandscape}
            onToggleMute={handleToggleMute}
            onOpenCampaignMap={() => setCampaignMapOpen(true)}
            onOpenHighStakes={() => setHighStakesModalOpen(true)}
            onStartRanked={handleStartRanked}
            onStartEndless={handleStartEndless}
            onStartChaos={handleStartChaos}
            onOpenRankModal={() => {
              setRankModalTab('TIERS');
              setRankModalOpen(true);
            }}
            onOpenLeaderboard={() => {
              setRankModalTab('LEADERBOARD');
              setRankModalOpen(true);
            }}
            onOpenSoloModal={() => setSoloModalOpen(true)}
            onOpenQuestsModal={() => setQuestsModalOpen(true)}
            onOpenShop={() => setScreen('SHOP')}
            onOpenLuckyWheel={() => setLuckyWheelOpen(true)}
            onOpenRules={() => setRulesOpen(true)}
            onOpenAccountModal={() => setAccountModalOpen(true)}
            onUpdateIdentity={handleUpdateIdentity}
          />
        )}

        {screen === 'ARENA' && (
          <ArenaView
            profile={profile}
            mode={gameMode}
            initialStage={selectedStage}
            soloRoom={soloRoom}
            highStakesConfig={highStakesConfig}
            muted={muted}
            isCompactLandscape={isCompactLandscape}
            onToggleMute={handleToggleMute}
            onStageCleared={handleStageCleared}
            onEndlessWaveCleared={handleEndlessWaveCleared}
            onMatchFinished={handleMatchFinished}
            onQuestEvent={handleQuestEvent}
            onRequestReviveAd={handleRequestReviveAd}
            onSpendHighStakesBet={handleSpendHighStakesBet}
            onOpenHighStakes={() => {
              setScreen('LOBBY');
              setHighStakesModalOpen(true);
            }}
            onExitToLobby={() => setScreen('LOBBY')}
            onOpenShop={() => setScreen('SHOP')}
          />
        )}

        {screen === 'SHOP' && (
          <ShopView
            profile={profile}
            isCompactLandscape={isCompactLandscape}
            onBuyOrEquipSkin={handleBuyOrEquipSkin}
            onBuyOrEquipTitle={handleBuyOrEquipTitle}
            onRequestAd={handleRequestAd}
            onOpenLuckyWheel={() => setLuckyWheelOpen(true)}
            onBackToLobby={() => setScreen('LOBBY')}
          />
        )}
      </main>

      <SoloRoomModal
        open={soloModalOpen}
        onClose={() => setSoloModalOpen(false)}
        onStartSolo={handleStartSolo}
      />

      <RankModal
        open={rankModalOpen}
        initialTab={rankModalTab}
        profile={profile}
        cloudSession={cloudSession}
        onClose={() => setRankModalOpen(false)}
        onStartRanked={handleStartRanked}
        onOpenAccountModal={() => setAccountModalOpen(true)}
      />

      <CampaignMapModal
        open={campaignMapOpen}
        highestUnlockedStage={profile.highestUnlockedStage}
        onClose={() => setCampaignMapOpen(false)}
        onSelectStage={handleStartCampaignStage}
      />

      <HighStakesModal
        open={highStakesModalOpen}
        profile={profile}
        onClose={() => setHighStakesModalOpen(false)}
        onSelectTable={handleStartHighStakes}
        onOpenRankModal={() => {
          setRankModalTab('TIERS');
          setRankModalOpen(true);
        }}
        onRequestAd={handleRequestAd}
      />

      <QuestsModal
        open={questsModalOpen}
        profile={profile}
        onClose={() => setQuestsModalOpen(false)}
        onClaimDailyQuest={handleClaimDailyQuest}
        onClaimDailyChest={handleClaimDailyChest}
        onClaimWeeklyQuest={handleClaimWeeklyQuest}
        onClaimAchievement={handleClaimAchievement}
      />

      <LuckyWheelModal
        open={luckyWheelOpen}
        profile={profile}
        onClose={() => setLuckyWheelOpen(false)}
        onSpinReward={handleSpinWheelReward}
        onRequestAd={handleRequestAd}
      />

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <AccountModal
        open={accountModalOpen}
        profile={profile}
        cloudSession={cloudSession}
        isSyncingCloud={isSyncingCloud}
        onClose={() => setAccountModalOpen(false)}
        onAuthenticated={handleCloudAuthenticated}
        onUpdateSession={(nextSession) => setCloudSession(nextSession)}
        onLogout={handleCloudLogout}
      />

      <AdRewardModal
        request={activeAdRequest}
        onComplete={handleCompleteAd}
        onCancel={handleCancelAd}
      />

      <AchievementToast
        achievements={achievementToasts}
        onDismiss={(id) =>
          setAchievementToasts((prev) => prev.filter((item) => item.id !== id))
        }
        onOpenQuests={() => setQuestsModalOpen(true)}
      />

      {/* Non-blocking Portrait Prompt inviting mobile users to lock landscape fullscreen */}
      {isPortraitPhone && !portraitDismissed && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-[#06070B]/92 backdrop-blur-md">
          <div className="w-full max-w-xs rounded-2xl bg-[#11151F] border border-amber-400/50 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Smartphone className="w-7 h-7 rotate-90" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white">
                Xoay Ngang Để Chơi
              </h2>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                Hãy xoay ngang điện thoại hoặc nhấn nút bên dưới để khóa màn hình ngang toàn khung hình.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={async () => {
                  await requestLandscapeAndFullscreen();
                  setPortraitDismissed(true);
                }}
                className="w-full py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer"
              >
                Xoay Ngang & Toàn Màn Hình
              </button>
              <button
                type="button"
                onClick={() => setPortraitDismissed(true)}
                className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Tiếp tục ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
