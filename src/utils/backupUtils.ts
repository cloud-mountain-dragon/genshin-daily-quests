import { BackupCardSerialized, BackupPayload, PhotoCard } from '../types';
import { HydratedState, DEFAULT_SETTINGS } from '../db/indexedDb';
import { blobToDataUrl, dataUrlToBlob } from './imageUtils';

export async function createBackupPayload(
  state: HydratedState,
  mode: 'light' | 'full'
): Promise<BackupPayload> {
  const serializedCards: BackupCardSerialized[] = [];

  for (const card of state.cards) {
    let imageDataUrl: string | undefined;
    if (mode === 'full' && card.imageBlob) {
      imageDataUrl = await blobToDataUrl(card.imageBlob);
    }
    serializedCards.push({
      id: card.id,
      characterName: card.characterName,
      title: card.title,
      rarity: card.rarity,
      unlocked: card.unlocked,
      unlockedAt: card.unlockedAt,
      isPlaceholder: card.isPlaceholder,
      placeholderTheme: card.placeholderTheme,
      imageDataUrl,
      mimeType: card.mimeType,
      createdAt: card.createdAt,
    });
  }

  return {
    schemaVersion: 1,
    mode,
    exportedAt: Date.now(),
    profile: state.profile,
    settings: state.settings,
    tasks: state.tasks,
    cards: serializedCards,
    ledger: state.ledger,
    wishHistory: state.wishHistory,
    activeDispatch: state.activeDispatch,
  };
}

export function triggerJsonDownload(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const tag = payload.mode === 'full' ? 'full-with-photos' : 'light-data';
  const a = document.createElement('a');
  a.href = url;
  a.download = `teyvat-daily-backup-${tag}-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function parseBackupFile(
  rawText: string,
  existingCards: PhotoCard[]
): HydratedState {
  const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
  if (!parsed || parsed.schemaVersion !== 1 || !parsed.profile || !Array.isArray(parsed.tasks)) {
    throw new Error('存档文件格式无效或版本不受支持');
  }

  const existingById = new Map(existingCards.map((c) => [c.id, c]));
  const restoredCards: PhotoCard[] = (parsed.cards ?? []).map((item) => {
    let imageBlob: Blob | undefined;
    if (item.imageDataUrl) {
      imageBlob = dataUrlToBlob(item.imageDataUrl);
    } else if (!item.isPlaceholder) {
      // Preserve local image blob if user imported a light backup onto the same device
      imageBlob = existingById.get(item.id)?.imageBlob;
    }

    return {
      id: item.id,
      characterName: item.characterName,
      title: item.title,
      rarity: item.rarity === 5 ? 5 : 4,
      unlocked: Boolean(item.unlocked),
      unlockedAt: item.unlockedAt,
      isPlaceholder: Boolean(item.isPlaceholder),
      placeholderTheme: item.placeholderTheme,
      imageBlob,
      mimeType: item.mimeType,
      createdAt: item.createdAt ?? Date.now(),
    };
  });

  return {
    profile: { ...parsed.profile, initialized: true },
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    tasks: parsed.tasks,
    cards: restoredCards.length > 0 ? restoredCards : existingCards,
    ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
    wishHistory: Array.isArray(parsed.wishHistory) ? parsed.wishHistory : [],
    activeDispatch: parsed.activeDispatch ?? null,
  };
}
