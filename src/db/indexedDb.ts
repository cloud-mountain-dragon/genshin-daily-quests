import {
  ActiveDispatch,
  AppSettings,
  CommissionTask,
  LedgerEntry,
  PhotoCard,
  PlayerProfile,
  WishRecord,
} from '../types';
import { getTeyvatDateKey } from '../utils/dateUtils';
import { createDefaultPlaceholderCards } from '../utils/placeholders';

const DB_NAME = 'genshin_daily_quests_v1';
const DB_VERSION = 1;

const STORES = {
  KV: 'kv',
  TASKS: 'tasks',
  CARDS: 'cards',
  LEDGER: 'ledger',
  WISH_HISTORY: 'wishHistory',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  rate5: 5,
  rate4: 20,
  pity5Threshold: 30,
  starglitterPrice4: 30,
  starglitterPrice5: 80,
  dispatchReward25: 15,
  dispatchReward50: 35,
  dispatchDailyCapEnabled: true,
  dispatchDailyCap: 4,
  dispatchDemoMode: false,
  compressOnUpload: true,
};

export function createInitialProfile(): PlayerProfile {
  return {
    primogems: 320,
    starglitter: 0,
    pity4: 0,
    pity5: 0,
    totalPulls: 0,
    lastResetDateKey: getTeyvatDateKey(),
    dailyBonusClaimed: false,
    dailyPaidDispatches: 0,
    initialized: true,
  };
}

export function createDefaultTasks(): CommissionTask[] {
  const now = Date.now();
  return [
    {
      id: 'task-seed-1',
      title: '完成今日核心学习或深度工作 1 项',
      description: '专注推进最重要的目标，向着星辰与深渊！',
      isRecurring: true,
      completed: false,
      createdAt: now - 4000,
      order: 1,
    },
    {
      id: 'task-seed-2',
      title: '阅读专业文献或优质书籍 30 分钟',
      description: '须弥教令院的智慧源自日复一日的积累',
      isRecurring: true,
      completed: false,
      createdAt: now - 3000,
      order: 2,
    },
    {
      id: 'task-seed-3',
      title: '身体锻炼 / 户外散步 20 分钟',
      description: '保持冒险家的充沛体力，预防久坐疲惫',
      isRecurring: true,
      completed: false,
      createdAt: now - 2000,
      order: 3,
    },
    {
      id: 'task-seed-4',
      title: '整理今日笔记与明日待办清单',
      description: '睡前复盘，让明天的提瓦特旅程井井有条',
      isRecurring: true,
      completed: false,
      createdAt: now - 1000,
      order: 4,
    },
  ];
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.KV)) {
        db.createObjectStore(STORES.KV, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.TASKS)) {
        db.createObjectStore(STORES.TASKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CARDS)) {
        db.createObjectStore(STORES.CARDS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.LEDGER)) {
        db.createObjectStore(STORES.LEDGER, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.WISH_HISTORY)) {
        db.createObjectStore(STORES.WISH_HISTORY, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

async function getKV<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.KV, 'readonly');
    const req = tx.objectStore(STORES.KV).get(key);
    req.onsuccess = () => resolve(req.result?.value as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function setKV<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.KV, 'readwrite');
    tx.objectStore(STORES.KV).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

async function replaceStoreItems<T>(storeName: string, items: T[]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function putStoreItem<T>(storeName: string, item: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteStoreItem(storeName: string, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface HydratedState {
  profile: PlayerProfile;
  settings: AppSettings;
  tasks: CommissionTask[];
  cards: PhotoCard[];
  ledger: LedgerEntry[];
  wishHistory: WishRecord[];
  activeDispatch: ActiveDispatch | null;
}

export async function loadOrInitializeDatabase(): Promise<HydratedState> {
  const existingProfile = await getKV<PlayerProfile>('profile');

  if (!existingProfile || !existingProfile.initialized) {
    const profile = createInitialProfile();
    const settings = { ...DEFAULT_SETTINGS };
    const tasks = createDefaultTasks();
    const cards = createDefaultPlaceholderCards();
    const ledger: LedgerEntry[] = [
      {
        id: 'ledger-welcome-gift',
        timestamp: Date.now(),
        currency: 'primogems',
        delta: 320,
        balanceAfter: 320,
        reason: '冒险家协会入职迎新赠礼',
        category: 'welcome_gift',
      },
    ];
    const wishHistory: WishRecord[] = [];
    const activeDispatch = null;

    await Promise.all([
      setKV('profile', profile),
      setKV('settings', settings),
      setKV('activeDispatch', activeDispatch),
      replaceStoreItems(STORES.TASKS, tasks),
      replaceStoreItems(STORES.CARDS, cards),
      replaceStoreItems(STORES.LEDGER, ledger),
      replaceStoreItems(STORES.WISH_HISTORY, wishHistory),
    ]);

    return { profile, settings, tasks, cards, ledger, wishHistory, activeDispatch };
  }

  const [savedSettings, tasks, cards, ledger, wishHistory, activeDispatch] = await Promise.all([
    getKV<AppSettings>('settings'),
    getAllFromStore<CommissionTask>(STORES.TASKS),
    getAllFromStore<PhotoCard>(STORES.CARDS),
    getAllFromStore<LedgerEntry>(STORES.LEDGER),
    getAllFromStore<WishRecord>(STORES.WISH_HISTORY),
    getKV<ActiveDispatch | null>('activeDispatch'),
  ]);

  const settings: AppSettings = { ...DEFAULT_SETTINGS, ...(savedSettings ?? {}) };
  tasks.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  cards.sort((a, b) => b.rarity - a.rarity || b.createdAt - a.createdAt);
  ledger.sort((a, b) => b.timestamp - a.timestamp);
  wishHistory.sort((a, b) => b.timestamp - a.timestamp);

  return {
    profile: existingProfile,
    settings,
    tasks,
    cards,
    ledger,
    wishHistory,
    activeDispatch: activeDispatch ?? null,
  };
}

export const dbApi = {
  saveProfile: (profile: PlayerProfile) => setKV('profile', profile),
  saveSettings: (settings: AppSettings) => setKV('settings', settings),
  saveActiveDispatch: (dispatch: ActiveDispatch | null) => setKV('activeDispatch', dispatch),

  saveTask: (task: CommissionTask) => putStoreItem(STORES.TASKS, task),
  deleteTask: (id: string) => deleteStoreItem(STORES.TASKS, id),
  replaceTasks: (tasks: CommissionTask[]) => replaceStoreItems(STORES.TASKS, tasks),

  saveCard: (card: PhotoCard) => putStoreItem(STORES.CARDS, card),
  deleteCard: (id: string) => deleteStoreItem(STORES.CARDS, id),
  replaceCards: (cards: PhotoCard[]) => replaceStoreItems(STORES.CARDS, cards),

  addLedgerEntry: (entry: LedgerEntry) => putStoreItem(STORES.LEDGER, entry),
  replaceLedger: (entries: LedgerEntry[]) => replaceStoreItems(STORES.LEDGER, entries),

  addWishRecords: async (records: WishRecord[]) => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.WISH_HISTORY, 'readwrite');
      const store = tx.objectStore(STORES.WISH_HISTORY);
      for (const r of records) {
        store.put(r);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
  replaceWishHistory: (records: WishRecord[]) => replaceStoreItems(STORES.WISH_HISTORY, records),

  replaceAllState: async (state: HydratedState) => {
    await Promise.all([
      setKV('profile', state.profile),
      setKV('settings', state.settings),
      setKV('activeDispatch', state.activeDispatch),
      replaceStoreItems(STORES.TASKS, state.tasks),
      replaceStoreItems(STORES.CARDS, state.cards),
      replaceStoreItems(STORES.LEDGER, state.ledger),
      replaceStoreItems(STORES.WISH_HISTORY, state.wishHistory),
    ]);
  },
};

export async function requestPersistentStorage(): Promise<{
  persisted: boolean;
  usage?: number;
  quota?: number;
}> {
  let persisted = false;
  let usage: number | undefined;
  let quota: number | undefined;

  try {
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
      if (!persisted && navigator.storage.persist) {
        persisted = await navigator.storage.persist();
      }
    }
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usage = est.usage;
      quota = est.quota;
    }
  } catch {
    // ignore unsupported environments
  }

  return { persisted, usage, quota };
}
