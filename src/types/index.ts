export type TabKey = 'commissions' | 'dispatch' | 'wish' | 'gallery' | 'admin';

export type Rarity = 3 | 4 | 5;
export type CardRarity = 4 | 5;

export type TeyvatRegionId = 'mondstadt' | 'liyue' | 'inazuma' | 'sumeru' | 'fontaine';

export interface CommissionTask {
  id: string;
  title: string;
  description?: string;
  isRecurring: boolean;
  completed: boolean;
  createdAt: number;
  completedAt?: number;
  order: number;
}

export interface PlaceholderTheme {
  element: 'Hydro' | 'Electro' | 'Cryo' | 'Pyro' | 'Dendro' | 'Anemo' | 'Geo';
  primary: string;
  secondary: string;
  accent: string;
  subtitle: string;
  constellation: string;
}

export interface PhotoCard {
  id: string;
  characterName: string;
  title: string;
  rarity: CardRarity;
  unlocked: boolean;
  unlockedAt?: number;
  isPlaceholder: boolean;
  placeholderTheme?: PlaceholderTheme;
  imageBlob?: Blob;
  mimeType?: string;
  createdAt: number;
}

export interface ActiveDispatch {
  id: string;
  taskName: string;
  characterId: string;
  characterName: string;
  regionId: TeyvatRegionId;
  durationMinutes: 25 | 50;
  totalDurationMs: number;
  startTime: number;
  endTime: number;
  rewardPrimogems: number;
  isPaid: boolean;
  isDemoMode: boolean;
  status: 'running' | 'completed';
}

export type LedgerCategory =
  | 'commission'
  | 'commission_undo'
  | 'daily_bonus'
  | 'dispatch'
  | 'wish'
  | 'starglitter_gain'
  | 'starglitter_exchange'
  | 'welcome_gift'
  | 'demo_tool';

export interface LedgerEntry {
  id: string;
  timestamp: number;
  currency: 'primogems' | 'starglitter';
  delta: number;
  balanceAfter: number;
  reason: string;
  category: LedgerCategory;
}

export interface WishRecord {
  id: string;
  timestamp: number;
  rarity: Rarity;
  itemName: string;
  characterName: string;
  cardId?: string;
  isNew: boolean;
  isDuplicate: boolean;
  starglitterAwarded: number;
  pity4After: number;
  pity5After: number;
}

export interface WishPullResult {
  record: WishRecord;
  card?: PhotoCard;
}

export interface AppSettings {
  rate5: number; // percentage 0.1 - 50, default 5
  rate4: number; // percentage 1 - 60, default 20
  pity5Threshold: number; // 10 - 90, default 30
  starglitterPrice4: number; // default 30
  starglitterPrice5: number; // default 80
  dispatchReward25: number; // default 15
  dispatchReward50: number; // default 35
  dispatchDailyCapEnabled: boolean; // default true
  dispatchDailyCap: number; // default 4
  dispatchDemoMode: boolean; // default false (10 seconds countdown)
  compressOnUpload: boolean; // default true (max 1600px, quality 0.88)
}

export interface PlayerProfile {
  primogems: number;
  starglitter: number;
  pity4: number;
  pity5: number;
  totalPulls: number;
  lastResetDateKey: string;
  dailyBonusClaimed: boolean;
  dailyPaidDispatches: number;
  initialized: boolean;
}

export interface BackupCardSerialized {
  id: string;
  characterName: string;
  title: string;
  rarity: CardRarity;
  unlocked: boolean;
  unlockedAt?: number;
  isPlaceholder: boolean;
  placeholderTheme?: PlaceholderTheme;
  imageDataUrl?: string;
  mimeType?: string;
  createdAt: number;
}

export interface BackupPayload {
  schemaVersion: 1;
  mode: 'light' | 'full';
  exportedAt: number;
  profile: PlayerProfile;
  settings: AppSettings;
  tasks: CommissionTask[];
  cards: BackupCardSerialized[];
  ledger: LedgerEntry[];
  wishHistory: WishRecord[];
  activeDispatch: ActiveDispatch | null;
}

export interface ToastNotice {
  id: string;
  type: 'commission' | 'dispatch' | 'reward' | 'info' | 'warning';
  title: string;
  subtitle?: string;
  amount?: number;
  currency?: 'primogems' | 'starglitter';
}
