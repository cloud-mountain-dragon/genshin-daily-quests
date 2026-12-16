import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveDispatch,
  AppSettings,
  CardRarity,
  CommissionTask,
  LedgerCategory,
  LedgerEntry,
  PhotoCard,
  PlayerProfile,
  TabKey,
  TeyvatRegionId,
  ToastNotice,
  WishPullResult,
  WishRecord,
} from '../types';
import {
  DEFAULT_SETTINGS,
  createInitialProfile,
  dbApi,
  loadOrInitializeDatabase,
  requestPersistentStorage,
} from '../db/indexedDb';
import { formatCountdownHMS, getTeyvatDateKey } from '../utils/dateUtils';
import { executeWishPulls } from '../utils/gachaEngine';
import { soundEngine } from '../utils/soundEngine';
import { createBackupPayload, parseBackupFile, triggerJsonDownload } from '../utils/backupUtils';
import { processUploadedImage } from '../utils/imageUtils';

const TAB_STORAGE_KEY = 'genshin_daily_active_tab';

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface WishSessionState {
  results: WishPullResult[];
  highestRarity: 3 | 4 | 5;
  count: 1 | 10;
}

export interface StorageHealth {
  persisted: boolean;
  usage?: number;
  quota?: number;
}

interface AppContextValue {
  ready: boolean;
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  soundEnabled: boolean;
  toggleSound: () => void;

  profile: PlayerProfile;
  settings: AppSettings;
  tasks: CommissionTask[];
  cards: PhotoCard[];
  ledger: LedgerEntry[];
  wishHistory: WishRecord[];
  activeDispatch: ActiveDispatch | null;
  dispatchRemainingMs: number;
  storageHealth: StorageHealth;

  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;

  // Commissions
  addTask: (title: string, description: string, isRecurring: boolean) => Promise<void>;
  updateTask: (id: string, patch: { title: string; description?: string; isRecurring: boolean }) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<void>;
  resetTodayProgress: () => Promise<void>;
  claimDailyBonus: () => Promise<void>;

  // Dispatch
  startDispatch: (params: {
    taskName: string;
    characterId: string;
    characterName: string;
    regionId: TeyvatRegionId;
    durationMinutes: 25 | 50;
  }) => Promise<void>;
  abandonDispatch: () => Promise<void>;
  claimDispatchReward: () => Promise<void>;

  // Wish & Starglitter
  wishSession: WishSessionState | null;
  clearWishSession: () => void;
  performWish: (count: 1 | 10) => Promise<{ ok: boolean; missingPrimogems?: number }>;
  exchangeCardWithStarglitter: (cardId: string) => Promise<boolean>;

  // Gallery & Admin
  addUploadedCards: (
    items: Array<{ file: File; characterName: string; title: string; rarity: CardRarity }>
  ) => Promise<void>;
  updateCardMeta: (
    id: string,
    patch: { characterName: string; title: string; rarity: CardRarity }
  ) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  addDemoPrimogems: (amount: number) => Promise<void>;
  resetToZeroPrimogemsStart: () => Promise<void>;

  // Backup
  exportBackup: (mode: 'light' | 'full') => Promise<void>;
  importBackupFile: (file: File) => Promise<void>;
  refreshStorageHealth: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTabState] = useState<TabKey>(() => {
    try {
      const saved = localStorage.getItem(TAB_STORAGE_KEY) as TabKey | null;
      if (saved && ['commissions', 'dispatch', 'wish', 'gallery', 'admin'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'commissions';
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => soundEngine.isEnabled());
  const [profile, setProfile] = useState<PlayerProfile>(() => createInitialProfile());
  const [settings, setSettings] = useState<AppSettings>(() => ({ ...DEFAULT_SETTINGS }));
  const [tasks, setTasks] = useState<CommissionTask[]>([]);
  const [cards, setCards] = useState<PhotoCard[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [wishHistory, setWishHistory] = useState<WishRecord[]>([]);
  const [activeDispatch, setActiveDispatch] = useState<ActiveDispatch | null>(null);
  const [dispatchRemainingMs, setDispatchRemainingMs] = useState<number>(0);
  const [wishSession, setWishSession] = useState<WishSessionState | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [storageHealth, setStorageHealth] = useState<StorageHealth>({ persisted: false });

  const stateRef = useRef({
    profile,
    settings,
    tasks,
    cards,
    ledger,
    wishHistory,
    activeDispatch,
  });
  stateRef.current = { profile, settings, tasks, cards, ledger, wishHistory, activeDispatch };

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveTab = useCallback((tab: TabKey) => {
    soundEngine.playClick();
    setActiveTabState(tab);
    try {
      localStorage.setItem(TAB_STORAGE_KEY, tab);
    } catch {
      // ignore
    }
  }, []);

  const toggleSound = useCallback(() => {
    const next = soundEngine.toggle();
    setSoundEnabled(next);
  }, []);

  const refreshStorageHealth = useCallback(async () => {
    const health = await requestPersistentStorage();
    setStorageHealth(health);
  }, []);

  const appendLedger = useCallback(
    async (
      currency: 'primogems' | 'starglitter',
      delta: number,
      balanceAfter: number,
      reason: string,
      category: LedgerCategory
    ) => {
      if (delta === 0) return;
      const entry: LedgerEntry = {
        id: uid('ledger'),
        timestamp: Date.now(),
        currency,
        delta,
        balanceAfter,
        reason,
        category,
      };
      setLedger((prev) => [entry, ...prev]);
      await dbApi.addLedgerEntry(entry);
    },
    []
  );

  /**
   * 提瓦特凌晨 04:00 自动日切
   */
  const checkDailyReset = useCallback(
    async (currentProfile: PlayerProfile, currentTasks: CommissionTask[]) => {
      const todayKey = getTeyvatDateKey();
      if (currentProfile.lastResetDateKey === todayKey) {
        return { profile: currentProfile, tasks: currentTasks, didReset: false };
      }

      const nextProfile: PlayerProfile = {
        ...currentProfile,
        lastResetDateKey: todayKey,
        dailyBonusClaimed: false,
        dailyPaidDispatches: 0,
      };

      // Reset recurring tasks; drop completed one-time tasks from previous game day
      const nextTasks: CommissionTask[] = currentTasks
        .filter((t) => t.isRecurring || !t.completed)
        .map((t) => (t.isRecurring ? { ...t, completed: false, completedAt: undefined } : t));

      await Promise.all([dbApi.saveProfile(nextProfile), dbApi.replaceTasks(nextTasks)]);
      return { profile: nextProfile, tasks: nextTasks, didReset: true };
    },
    []
  );

  // Initial Hydration
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const hydrated = await loadOrInitializeDatabase();
        const resetOutcome = await checkDailyReset(hydrated.profile, hydrated.tasks);
        if (cancelled) return;

        setProfile(resetOutcome.profile);
        setSettings(hydrated.settings);
        setTasks(resetOutcome.tasks);
        setCards(hydrated.cards);
        setLedger(hydrated.ledger);
        setWishHistory(hydrated.wishHistory);

        // Reconcile persisted dispatch timer on load
        let disp = hydrated.activeDispatch;
        if (disp && disp.status === 'running') {
          const rem = disp.endTime - Date.now();
          if (rem <= 0) {
            disp = { ...disp, status: 'completed' };
            await dbApi.saveActiveDispatch(disp);
            setDispatchRemainingMs(0);
          } else {
            setDispatchRemainingMs(rem);
          }
        }
        setActiveDispatch(disp);
        setReady(true);

        if (resetOutcome.didReset) {
          pushToast({
            type: 'info',
            title: '新的一天开始了（04:00 日切）',
            subtitle: '每日循环委托、凯瑟琳全清奖励与带薪派遣次数已刷新',
          });
        }

        const health = await requestPersistentStorage();
        if (!cancelled) setStorageHealth(health);
      } catch (err) {
        console.error('Database initialization error:', err);
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checkDailyReset, pushToast]);

  // Periodic & visibility 04:00 reset check
  useEffect(() => {
    if (!ready) return;
    const runCheck = async () => {
      const { profile: curP, tasks: curT } = stateRef.current;
      const res = await checkDailyReset(curP, curT);
      if (res.didReset) {
        setProfile(res.profile);
        setTasks(res.tasks);
        pushToast({
          type: 'info',
          title: '凌晨 04:00 委托已刷新',
          subtitle: '今日循环任务与奖励状态已重置',
        });
      }
    };

    const interval = window.setInterval(runCheck, 60_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void runCheck();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [ready, checkDailyReset, pushToast]);

  // Anti-sleep Dispatch Timer based strictly on endTime - Date.now()
  useEffect(() => {
    const baseTitle = '冒险家协会 · 每日委托';
    if (!activeDispatch) {
      setDispatchRemainingMs(0);
      document.title = baseTitle;
      return;
    }

    if (activeDispatch.status === 'completed') {
      setDispatchRemainingMs(0);
      document.title = `✦ 探索完成 · ${activeDispatch.characterName}`;
      return;
    }

    const tick = () => {
      const remaining = activeDispatch.endTime - Date.now();
      if (remaining <= 0) {
        setDispatchRemainingMs(0);
        const finished: ActiveDispatch = { ...activeDispatch, status: 'completed' };
        setActiveDispatch(finished);
        void dbApi.saveActiveDispatch(finished);
        soundEngine.playDispatchComplete();
        document.title = `✦ 探索完成 · ${activeDispatch.characterName}`;
        pushToast({
          type: 'dispatch',
          title: '探索派遣完成！',
          subtitle: `${activeDispatch.characterName} 已完成「${activeDispatch.taskName}」，请前往领取奖励`,
        });
      } else {
        setDispatchRemainingMs(remaining);
        document.title = `[${formatCountdownHMS(remaining)}] ${activeDispatch.taskName} · 探索中`;
      }
    };

    tick();
    const timerId = window.setInterval(tick, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [activeDispatch, pushToast]);

  // --- Commissions Actions ---
  const addTask = useCallback(
    async (title: string, description: string, isRecurring: boolean) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const curTasks = stateRef.current.tasks;
      const maxOrder = curTasks.reduce((m, t) => Math.max(m, t.order), 0);
      const newTask: CommissionTask = {
        id: uid('task'),
        title: cleanTitle,
        description: description.trim() || undefined,
        isRecurring,
        completed: false,
        createdAt: Date.now(),
        order: maxOrder + 1,
      };
      setTasks((prev) => [...prev, newTask]);
      await dbApi.saveTask(newTask);
      soundEngine.playClick();
    },
    []
  );

  const updateTask = useCallback(
    async (id: string, patch: { title: string; description?: string; isRecurring: boolean }) => {
      const target = stateRef.current.tasks.find((t) => t.id === id);
      if (!target) return;
      const updated: CommissionTask = {
        ...target,
        title: patch.title.trim() || target.title,
        description: patch.description?.trim() || undefined,
        isRecurring: patch.isRecurring,
      };
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      await dbApi.saveTask(updated);
      soundEngine.playClick();
    },
    []
  );

  const deleteTask = useCallback(async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await dbApi.deleteTask(id);
    soundEngine.playClick();
  }, []);

  const toggleTaskComplete = useCallback(
    async (id: string) => {
      const { tasks: curTasks, profile: curProfile } = stateRef.current;
      const target = curTasks.find((t) => t.id === id);
      if (!target) return;

      const nextCompleted = !target.completed;
      const delta = nextCompleted ? 10 : -10;
      const nextPrimogems = Math.max(0, curProfile.primogems + delta);

      const updatedTask: CommissionTask = {
        ...target,
        completed: nextCompleted,
        completedAt: nextCompleted ? Date.now() : undefined,
      };
      const updatedProfile: PlayerProfile = {
        ...curProfile,
        primogems: nextPrimogems,
      };

      setTasks((prev) => prev.map((t) => (t.id === id ? updatedTask : t)));
      setProfile(updatedProfile);

      await Promise.all([dbApi.saveTask(updatedTask), dbApi.saveProfile(updatedProfile)]);
      await appendLedger(
        'primogems',
        delta,
        nextPrimogems,
        nextCompleted ? `完成每日委托「${target.title}」` : `撤销委托打卡「${target.title}」`,
        nextCompleted ? 'commission' : 'commission_undo'
      );

      if (nextCompleted) {
        soundEngine.playTaskComplete();
        pushToast({
          type: 'commission',
          title: '委托完成',
          subtitle: target.title,
          amount: 10,
          currency: 'primogems',
        });
      } else {
        soundEngine.playTaskUncheck();
      }
    },
    [appendLedger, pushToast]
  );

  const resetTodayProgress = useCallback(async () => {
    const { tasks: curTasks, profile: curProfile } = stateRef.current;
    const nextTasks = curTasks.map((t) => ({ ...t, completed: false, completedAt: undefined }));
    const nextProfile: PlayerProfile = {
      ...curProfile,
      dailyBonusClaimed: false,
      lastResetDateKey: getTeyvatDateKey(),
    };
    setTasks(nextTasks);
    setProfile(nextProfile);
    await Promise.all([dbApi.replaceTasks(nextTasks), dbApi.saveProfile(nextProfile)]);
    soundEngine.playClick();
    pushToast({
      type: 'info',
      title: '今日进度已重置',
      subtitle: '所有委托已恢复未完成状态',
    });
  }, [pushToast]);

  const claimDailyBonus = useCallback(async () => {
    const { tasks: curTasks, profile: curProfile } = stateRef.current;
    const allCompleted = curTasks.length > 0 && curTasks.every((t) => t.completed);
    if (!allCompleted || curProfile.dailyBonusClaimed) return;

    const bonus = 20;
    const nextPrimogems = curProfile.primogems + bonus;
    const nextProfile: PlayerProfile = {
      ...curProfile,
      primogems: nextPrimogems,
      dailyBonusClaimed: true,
    };

    setProfile(nextProfile);
    await dbApi.saveProfile(nextProfile);
    await appendLedger('primogems', bonus, nextPrimogems, '凯瑟琳每日委托全清奖励', 'daily_bonus');

    soundEngine.playPrimogemReward();
    pushToast({
      type: 'reward',
      title: '向着星辰与深渊！',
      subtitle: '已领取今日全部委托额外奖励',
      amount: bonus,
      currency: 'primogems',
    });
  }, [appendLedger, pushToast]);

  // --- Dispatch Actions ---
  const startDispatch = useCallback(
    async (params: {
      taskName: string;
      characterId: string;
      characterName: string;
      regionId: TeyvatRegionId;
      durationMinutes: 25 | 50;
    }) => {
      const { profile: curProfile, settings: curSettings } = stateRef.current;
      const isPaid =
        !curSettings.dispatchDailyCapEnabled ||
        curProfile.dailyPaidDispatches < curSettings.dispatchDailyCap;
      const baseReward =
        params.durationMinutes === 50 ? curSettings.dispatchReward50 : curSettings.dispatchReward25;
      const rewardPrimogems = isPaid ? baseReward : 0;
      const totalDurationMs = curSettings.dispatchDemoMode
        ? 10_000
        : params.durationMinutes * 60 * 1000;
      const startTime = Date.now();

      const dispatch: ActiveDispatch = {
        id: uid('dispatch'),
        taskName: params.taskName.trim() || '提瓦特专注探索',
        characterId: params.characterId,
        characterName: params.characterName,
        regionId: params.regionId,
        durationMinutes: params.durationMinutes,
        totalDurationMs,
        startTime,
        endTime: startTime + totalDurationMs,
        rewardPrimogems,
        isPaid,
        isDemoMode: curSettings.dispatchDemoMode,
        status: 'running',
      };

      setActiveDispatch(dispatch);
      setDispatchRemainingMs(totalDurationMs);
      await dbApi.saveActiveDispatch(dispatch);
      soundEngine.playClick();
    },
    []
  );

  const abandonDispatch = useCallback(async () => {
    setActiveDispatch(null);
    setDispatchRemainingMs(0);
    await dbApi.saveActiveDispatch(null);
    soundEngine.playTaskUncheck();
    pushToast({
      type: 'warning',
      title: '已召回探索角色',
      subtitle: '本次专注中断，未发放原石奖励',
    });
  }, [pushToast]);

  const claimDispatchReward = useCallback(async () => {
    const { activeDispatch: disp, profile: curProfile } = stateRef.current;
    if (!disp || disp.status !== 'completed') return;

    const reward = disp.rewardPrimogems;
    const nextPrimogems = curProfile.primogems + reward;
    const nextPaidCount = disp.isPaid
      ? curProfile.dailyPaidDispatches + 1
      : curProfile.dailyPaidDispatches;

    const nextProfile: PlayerProfile = {
      ...curProfile,
      primogems: nextPrimogems,
      dailyPaidDispatches: nextPaidCount,
    };

    setProfile(nextProfile);
    setActiveDispatch(null);
    setDispatchRemainingMs(0);
    await Promise.all([dbApi.saveProfile(nextProfile), dbApi.saveActiveDispatch(null)]);

    if (reward > 0) {
      await appendLedger(
        'primogems',
        reward,
        nextPrimogems,
        `探索派遣完成「${disp.taskName}」(${disp.characterName})`,
        'dispatch'
      );
      soundEngine.playPrimogemReward();
      pushToast({
        type: 'reward',
        title: '探索派遣奖励已入账',
        subtitle: `${disp.characterName} 圆满完成专注任务`,
        amount: reward,
        currency: 'primogems',
      });
    } else {
      soundEngine.playClick();
      pushToast({
        type: 'info',
        title: '探索完成',
        subtitle: '今日带薪派遣已达上限，但你的专注依然闪耀！',
      });
    }
  }, [appendLedger, pushToast]);

  // --- Wish & Starglitter Actions ---
  const performWish = useCallback(
    async (count: 1 | 10): Promise<{ ok: boolean; missingPrimogems?: number }> => {
      const { profile: curProfile, cards: curCards, settings: curSettings } = stateRef.current;
      const cost = count * 160;
      if (curProfile.primogems < cost) {
        return { ok: false, missingPrimogems: cost - curProfile.primogems };
      }

      const output = executeWishPulls({
        count,
        pity4: curProfile.pity4,
        pity5: curProfile.pity5,
        cards: curCards,
        settings: curSettings,
      });

      const nextPrimogems = curProfile.primogems - cost;
      const nextStarglitter = curProfile.starglitter + output.totalStarglitterGained;

      const nextProfile: PlayerProfile = {
        ...curProfile,
        primogems: nextPrimogems,
        starglitter: nextStarglitter,
        pity4: output.nextPity4,
        pity5: output.nextPity5,
        totalPulls: curProfile.totalPulls + count,
      };

      const newRecords = output.results.map((r) => r.record);
      const sortedCards = [...output.updatedCards].sort(
        (a, b) => b.rarity - a.rarity || b.createdAt - a.createdAt
      );

      setProfile(nextProfile);
      setCards(sortedCards);
      setWishHistory((prev) => [...newRecords.slice().reverse(), ...prev]);
      setWishSession({
        results: output.results,
        highestRarity: output.highestRarity,
        count,
      });

      await Promise.all([
        dbApi.saveProfile(nextProfile),
        dbApi.replaceCards(sortedCards),
        dbApi.addWishRecords(newRecords),
      ]);

      await appendLedger(
        'primogems',
        -cost,
        nextPrimogems,
        count === 10 ? '祈愿 10 次消耗' : '祈愿 1 次消耗',
        'wish'
      );

      if (output.totalStarglitterGained > 0) {
        await appendLedger(
          'starglitter',
          output.totalStarglitterGained,
          nextStarglitter,
          `祈愿 ${count} 次获得无主的星辉`,
          'starglitter_gain'
        );
      }

      return { ok: true };
    },
    [appendLedger]
  );

  const clearWishSession = useCallback(() => {
    soundEngine.fadeOutWishSounds(0.12);
    setWishSession(null);
  }, []);

  const exchangeCardWithStarglitter = useCallback(
    async (cardId: string): Promise<boolean> => {
      const { profile: curProfile, cards: curCards, settings: curSettings } = stateRef.current;
      const target = curCards.find((c) => c.id === cardId);
      if (!target || target.unlocked) return false;

      const price =
        target.rarity === 5 ? curSettings.starglitterPrice5 : curSettings.starglitterPrice4;
      if (curProfile.starglitter < price) return false;

      const nextStarglitter = curProfile.starglitter - price;
      const nextProfile: PlayerProfile = {
        ...curProfile,
        starglitter: nextStarglitter,
      };
      const unlockedCard: PhotoCard = {
        ...target,
        unlocked: true,
        unlockedAt: Date.now(),
      };

      setProfile(nextProfile);
      setCards((prev) => prev.map((c) => (c.id === cardId ? unlockedCard : c)));
      await Promise.all([dbApi.saveProfile(nextProfile), dbApi.saveCard(unlockedCard)]);
      await appendLedger(
        'starglitter',
        -price,
        nextStarglitter,
        `星辉兑换解锁 ${target.rarity}★「${target.characterName} · ${target.title}」`,
        'starglitter_exchange'
      );

      soundEngine.playPrimogemReward();
      pushToast({
        type: 'reward',
        title: '星辉兑换成功！',
        subtitle: `已解锁 ${target.rarity}★「${target.characterName} · ${target.title}」`,
      });
      return true;
    },
    [appendLedger, pushToast]
  );

  // --- Gallery & Admin Actions ---
  const addUploadedCards = useCallback(
    async (
      items: Array<{ file: File; characterName: string; title: string; rarity: CardRarity }>
    ) => {
      const compress = stateRef.current.settings.compressOnUpload;
      const created: PhotoCard[] = [];
      const now = Date.now();

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const processed = await processUploadedImage(item.file, compress);
        const card: PhotoCard = {
          id: uid('card'),
          characterName: item.characterName.trim() || '未知角色',
          title: item.title.trim() || item.file.name.replace(/\.[^.]+$/, ''),
          rarity: item.rarity,
          unlocked: false,
          isPlaceholder: false,
          imageBlob: processed.blob,
          mimeType: processed.mimeType,
          createdAt: now + i,
        };
        created.push(card);
        await dbApi.saveCard(card);
      }

      setCards((prev) =>
        [...created, ...prev].sort((a, b) => b.rarity - a.rarity || b.createdAt - a.createdAt)
      );
      soundEngine.playTaskComplete();
      pushToast({
        type: 'info',
        title: `已入库 ${created.length} 张写真卡片`,
        subtitle: '已安全保存至本地 IndexedDB，可在祈愿中抽取解锁',
      });
      await refreshStorageHealth();
    },
    [pushToast, refreshStorageHealth]
  );

  const updateCardMeta = useCallback(
    async (
      id: string,
      patch: { characterName: string; title: string; rarity: CardRarity }
    ) => {
      const target = stateRef.current.cards.find((c) => c.id === id);
      if (!target) return;
      const updated: PhotoCard = {
        ...target,
        characterName: patch.characterName.trim() || target.characterName,
        title: patch.title.trim() || target.title,
        rarity: patch.rarity,
      };
      setCards((prev) =>
        prev
          .map((c) => (c.id === id ? updated : c))
          .sort((a, b) => b.rarity - a.rarity || b.createdAt - a.createdAt)
      );
      await dbApi.saveCard(updated);
      soundEngine.playClick();
    },
    []
  );

  const deleteCard = useCallback(
    async (id: string) => {
      setCards((prev) => prev.filter((c) => c.id !== id));
      await dbApi.deleteCard(id);
      soundEngine.playClick();
      await refreshStorageHealth();
    },
    [refreshStorageHealth]
  );

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const next: AppSettings = { ...stateRef.current.settings, ...patch };
    setSettings(next);
    await dbApi.saveSettings(next);
  }, []);

  const addDemoPrimogems = useCallback(
    async (amount: number) => {
      const curProfile = stateRef.current.profile;
      const nextPrimogems = curProfile.primogems + amount;
      const nextProfile: PlayerProfile = { ...curProfile, primogems: nextPrimogems };
      setProfile(nextProfile);
      await dbApi.saveProfile(nextProfile);
      await appendLedger('primogems', amount, nextPrimogems, '后台演示调参发放原石', 'demo_tool');
      soundEngine.playPrimogemReward();
      pushToast({
        type: 'reward',
        title: '演示原石已发放',
        amount,
        currency: 'primogems',
      });
    },
    [appendLedger, pushToast]
  );

  const resetToZeroPrimogemsStart = useCallback(async () => {
    const curProfile = stateRef.current.profile;
    const nextProfile: PlayerProfile = {
      ...curProfile,
      primogems: 0,
      starglitter: 0,
      pity4: 0,
      pity5: 0,
      totalPulls: 0,
      dailyBonusClaimed: false,
      dailyPaidDispatches: 0,
      lastResetDateKey: getTeyvatDateKey(),
    };
    const resetTasks = stateRef.current.tasks.map((t) => ({
      ...t,
      completed: false,
      completedAt: undefined,
    }));
    const relockedCards = stateRef.current.cards.map((c) => ({
      ...c,
      unlocked: false,
      unlockedAt: undefined,
    }));

    setProfile(nextProfile);
    setTasks(resetTasks);
    setCards(relockedCards);
    setLedger([]);
    setWishHistory([]);
    setActiveDispatch(null);

    await dbApi.replaceAllState({
      profile: nextProfile,
      settings: stateRef.current.settings,
      tasks: resetTasks,
      cards: relockedCards,
      ledger: [],
      wishHistory: [],
      activeDispatch: null,
    });

    soundEngine.playClick();
    pushToast({
      type: 'info',
      title: '已重置为 0 原石开局',
      subtitle: '写真图库已保留，所有解锁与抽卡进度已清零',
    });
  }, [pushToast]);

  // --- Backup Actions ---
  const exportBackup = useCallback(
    async (mode: 'light' | 'full') => {
      const { profile: p, settings: s, tasks: t, cards: c, ledger: l, wishHistory: w, activeDispatch: a } =
        stateRef.current;
      const payload = await createBackupPayload(
        { profile: p, settings: s, tasks: t, cards: c, ledger: l, wishHistory: w, activeDispatch: a },
        mode
      );
      triggerJsonDownload(payload);
      soundEngine.playClick();
      pushToast({
        type: 'info',
        title: mode === 'full' ? '完整存档（含图库）已导出' : '轻量存档（仅数据）已导出',
        subtitle: '请妥善保存导出的 JSON 文件',
      });
    },
    [pushToast]
  );

  const importBackupFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      const restored = parseBackupFile(text, stateRef.current.cards);
      await dbApi.replaceAllState(restored);
      setProfile(restored.profile);
      setSettings(restored.settings);
      setTasks(restored.tasks);
      setCards(restored.cards);
      setLedger(restored.ledger);
      setWishHistory(restored.wishHistory);
      setActiveDispatch(restored.activeDispatch);
      soundEngine.playPrimogemReward();
      pushToast({
        type: 'reward',
        title: '存档恢复成功',
        subtitle: `已还原 ${restored.tasks.length} 条委托、${restored.cards.length} 张图鉴卡片`,
      });
      await refreshStorageHealth();
    },
    [pushToast, refreshStorageHealth]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      activeTab,
      setActiveTab,
      soundEnabled,
      toggleSound,
      profile,
      settings,
      tasks,
      cards,
      ledger,
      wishHistory,
      activeDispatch,
      dispatchRemainingMs,
      storageHealth,
      toasts,
      dismissToast,
      pushToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      resetTodayProgress,
      claimDailyBonus,
      startDispatch,
      abandonDispatch,
      claimDispatchReward,
      wishSession,
      clearWishSession,
      performWish,
      exchangeCardWithStarglitter,
      addUploadedCards,
      updateCardMeta,
      deleteCard,
      updateSettings,
      addDemoPrimogems,
      resetToZeroPrimogemsStart,
      exportBackup,
      importBackupFile,
      refreshStorageHealth,
    }),
    [
      ready,
      activeTab,
      setActiveTab,
      soundEnabled,
      toggleSound,
      profile,
      settings,
      tasks,
      cards,
      ledger,
      wishHistory,
      activeDispatch,
      dispatchRemainingMs,
      storageHealth,
      toasts,
      dismissToast,
      pushToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      resetTodayProgress,
      claimDailyBonus,
      startDispatch,
      abandonDispatch,
      claimDispatchReward,
      wishSession,
      clearWishSession,
      performWish,
      exchangeCardWithStarglitter,
      addUploadedCards,
      updateCardMeta,
      deleteCard,
      updateSettings,
      addDemoPrimogems,
      resetToZeroPrimogemsStart,
      exportBackup,
      importBackupFile,
      refreshStorageHealth,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
