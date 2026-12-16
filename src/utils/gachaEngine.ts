import { AppSettings, PhotoCard, Rarity, WishPullResult, WishRecord } from '../types';

export interface GachaExecutionInput {
  count: 1 | 10;
  pity4: number;
  pity5: number;
  cards: PhotoCard[];
  settings: AppSettings;
  rng?: () => number;
}

export interface GachaExecutionOutput {
  results: WishPullResult[];
  updatedCards: PhotoCard[];
  nextPity4: number;
  nextPity5: number;
  totalStarglitterGained: number;
  highestRarity: Rarity;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function executeWishPulls(input: GachaExecutionInput): GachaExecutionOutput {
  const { count, settings } = input;
  const rng = input.rng ?? Math.random;

  let pity4 = input.pity4;
  let pity5 = input.pity5;
  let totalStarglitterGained = 0;
  let highestRarity: Rarity = 3;

  // Clone cards so we accurately track newly unlocked cards inside a 10-pull
  const cardMap = new Map<string, PhotoCard>(input.cards.map((c) => [c.id, { ...c }]));
  const results: WishPullResult[] = [];
  const baseTime = Date.now();

  const rate5 = Math.max(0.1, Math.min(100, settings.rate5));
  const rate4 = Math.max(0.1, Math.min(100 - rate5, settings.rate4));
  const pity5Limit = Math.max(10, Math.min(90, Math.round(settings.pity5Threshold)));

  for (let i = 0; i < count; i++) {
    pity4 += 1;
    pity5 += 1;

    let rarity: Rarity = 3;
    const roll = rng() * 100;

    if (pity5 >= pity5Limit) {
      rarity = 5;
    } else if (roll < rate5) {
      rarity = 5;
    } else if (pity4 >= 10) {
      rarity = 4;
    } else if (roll < rate5 + rate4) {
      rarity = 4;
    } else {
      rarity = 3;
    }

    if (rarity === 5) {
      pity5 = 0;
      pity4 = 0;
    } else if (rarity === 4) {
      pity4 = 0;
    }

    if (rarity > highestRarity) {
      highestRarity = rarity;
    }

    const pullTimestamp = baseTime + i;

    if (rarity === 3) {
      const starglitterAwarded = 5;
      totalStarglitterGained += starglitterAwarded;
      const record: WishRecord = {
        id: makeId('wish'),
        timestamp: pullTimestamp,
        rarity: 3,
        itemName: '无主的星辉 ×5',
        characterName: '星尘陪伴券',
        isNew: false,
        isDuplicate: false,
        starglitterAwarded,
        pity4After: pity4,
        pity5After: pity5,
      };
      results.push({ record });
      continue;
    }

    // 4★ or 5★: anti-duplicate priority
    const pool = Array.from(cardMap.values()).filter((c) => c.rarity === rarity);
    if (pool.length === 0) {
      // Edge guard: user removed all cards of this rarity
      const fallbackStarglitter = rarity === 5 ? 25 : 10;
      totalStarglitterGained += fallbackStarglitter;
      const record: WishRecord = {
        id: makeId('wish'),
        timestamp: pullTimestamp,
        rarity,
        itemName: `${rarity}★ 星辉秘匣（卡池暂无对应写真）`,
        characterName: '冒险家协会',
        isNew: false,
        isDuplicate: true,
        starglitterAwarded: fallbackStarglitter,
        pity4After: pity4,
        pity5After: pity5,
      };
      results.push({ record });
      continue;
    }

    const unowned = pool.filter((c) => !c.unlocked);
    const candidates = unowned.length > 0 ? unowned : pool;
    const picked = candidates[Math.floor(rng() * candidates.length)];

    const isNew = !picked.unlocked;
    const isDuplicate = picked.unlocked;
    const starglitterAwarded = isDuplicate ? (rarity === 5 ? 25 : 10) : 0;
    totalStarglitterGained += starglitterAwarded;

    let finalCard = picked;
    if (isNew) {
      finalCard = {
        ...picked,
        unlocked: true,
        unlockedAt: pullTimestamp,
      };
      cardMap.set(finalCard.id, finalCard);
    }

    const record: WishRecord = {
      id: makeId('wish'),
      timestamp: pullTimestamp,
      rarity,
      itemName: finalCard.title,
      characterName: finalCard.characterName,
      cardId: finalCard.id,
      isNew,
      isDuplicate,
      starglitterAwarded,
      pity4After: pity4,
      pity5After: pity5,
    };
    results.push({ record, card: finalCard });
  }

  return {
    results,
    updatedCards: Array.from(cardMap.values()),
    nextPity4: pity4,
    nextPity5: pity5,
    totalStarglitterGained,
    highestRarity,
  };
}
