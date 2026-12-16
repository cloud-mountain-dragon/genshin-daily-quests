import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Edit3,
  Flame,
  HardDrive,
  ImagePlus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CardRarity, PhotoCard } from '../../types';
import { CardArtwork } from '../common/CardArtwork';
import { FourPointStar, PrimogemIcon, RarityStars } from '../icons/GenshinIcons';
import { formatBytes } from '../../utils/imageUtils';
import { soundEngine } from '../../utils/soundEngine';

interface StagedUploadItem {
  tempId: string;
  file: File;
  previewUrl: string;
  characterName: string;
  title: string;
  rarity: CardRarity;
}

export const AdminTab: React.FC = () => {
  const {
    cards,
    settings,
    storageHealth,
    addUploadedCards,
    updateCardMeta,
    deleteCard,
    updateSettings,
    addDemoPrimogems,
    resetToZeroPrimogemsStart,
    exportBackup,
    importBackupFile,
    pushToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [staged, setStaged] = useState<StagedUploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    characterName: string;
    title: string;
    rarity: CardRarity;
  }>({ characterName: '', title: '', rarity: 5 });
  const [confirmZeroReset, setConfirmZeroReset] = useState(false);

  // Revoke preview URLs on unmount
  useEffect(() => {
    return () => {
      staged.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const newItems: StagedUploadItem[] = files.map((file, idx) => {
      const baseName = file.name.replace(/\.[^.]+$/, '');
      const parts = baseName.split(/[-_·\s]+/).filter(Boolean);
      return {
        tempId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        characterName: parts[0] || '芙宁娜',
        title: parts.slice(1).join(' ') || baseName || '珍藏写真',
        rarity: 5,
      };
    });

    setStaged((prev) => [...prev, ...newItems]);
    soundEngine.playClick();
    e.target.value = '';
  };

  const removeStaged = (tempId: string) => {
    setStaged((prev) => {
      const target = prev.find((i) => i.tempId === tempId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.tempId !== tempId);
    });
  };

  const handleConfirmUpload = async () => {
    if (staged.length === 0 || uploading) return;
    setUploading(true);
    try {
      await addUploadedCards(
        staged.map((s) => ({
          file: s.file,
          characterName: s.characterName,
          title: s.title,
          rarity: s.rarity,
        }))
      );
      staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      setStaged([]);
    } finally {
      setUploading(false);
    }
  };

  const startEditCard = (card: PhotoCard) => {
    soundEngine.playClick();
    setEditingCardId(card.id);
    setEditDraft({
      characterName: card.characterName,
      title: card.title,
      rarity: card.rarity,
    });
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await importBackupFile(file);
    } catch (err) {
      pushToast({
        type: 'warning',
        title: '存档导入失败',
        subtitle: err instanceof Error ? err.message : '请检查 JSON 文件是否完整',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* SECTION 1: BATCH PHOTO UPLOAD */}
      <section className="parchment-card rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4 text-[#B69457]" />
            <h2 className="text-sm font-bold text-[#2E3547]">本地写真批量上传（存入 IndexedDB）</h2>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4B5368] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.compressOnUpload}
              onChange={(e) => {
                soundEngine.playClick();
                void updateSettings({ compressOnUpload: e.target.checked });
              }}
              className="rounded accent-[#3B4255]"
            />
            <span>轻度压缩省空间</span>
          </label>
        </div>

        <p className="text-xs text-[#646C7E] leading-relaxed">
          从手机相册或电脑本地批量选取图片，照片仅保存在本机浏览器的 IndexedDB 中，绝不上传至任何服务器。
          {settings.compressOnUpload
            ? '（当前开启：最长边 1600px / 质量 0.88，清晰又省空间）'
            : '（当前关闭：原图无损存入）'}
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            fileInputRef.current?.click();
          }}
          className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#BBA47A] bg-[#FAF6EC] hover:bg-[#F3ECE0] text-xs sm:text-sm font-bold text-[#3B4255] flex items-center justify-center gap-2 transition active:scale-99"
        >
          <Upload className="w-4 h-4 text-[#B69457]" />
          <span>从相册 / 本地批量选择写真图片</span>
        </button>

        {/* Staging Queue */}
        {staged.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#3B4255]">
              <span>待入库写真配置（{staged.length} 张）</span>
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleConfirmUpload()}
                className="genshin-btn-gold px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{uploading ? '处理入库中...' : '确认全部入库'}</span>
              </button>
            </div>

            {staged.map((item) => (
              <div
                key={item.tempId}
                className="p-2.5 rounded-xl bg-[#FAF7F0] border border-[#D3BC8E] flex gap-3 items-start"
              >
                <img
                  src={item.previewUrl}
                  alt={item.title}
                  className="w-16 h-20 rounded-lg object-cover border border-[#D3BC8E] shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={item.characterName}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((s) =>
                            s.tempId === item.tempId ? { ...s, characterName: e.target.value } : s
                          )
                        )
                      }
                      placeholder="角色名"
                      className="px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs text-[#2E3547]"
                    />
                    <select
                      value={item.rarity}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((s) =>
                            s.tempId === item.tempId
                              ? { ...s, rarity: Number(e.target.value) as CardRarity }
                              : s
                          )
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs font-bold text-[#2E3547]"
                    >
                      <option value={5}>5★ 金色传说</option>
                      <option value={4}>4★ 紫色史诗</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      setStaged((prev) =>
                        prev.map((s) =>
                          s.tempId === item.tempId ? { ...s, title: e.target.value } : s
                        )
                      )
                    }
                    placeholder="写真标题"
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs text-[#2E3547]"
                  />
                  <div className="flex items-center justify-between text-[10px] text-[#7A8194]">
                    <span>原文件 {formatBytes(item.file.size)}</span>
                    <button
                      type="button"
                      onClick={() => removeStaged(item.tempId)}
                      className="text-[#C53030] font-semibold"
                    >
                      移除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2: POOL, PITY & DISPATCH SETTINGS */}
      <section className="slate-panel rounded-2xl p-4 text-[#F6EFE0] space-y-4">
        <div className="flex items-center gap-1.5 text-sm font-bold text-[#F5DC9C]">
          <Sliders className="w-4 h-4" />
          <span>卡池概率、保底与探索派遣参数</span>
        </div>

        {/* 10s Demo Mode Highlight */}
        <div className="p-3 rounded-xl bg-[#242A3A] border border-[#FFB13F]/50 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#FFE1A2] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FFB13F]" />
              <span>探索派遣「10 秒演示模式」</span>
            </p>
            <p className="text-[11px] text-[#B8C0D2] mt-0.5">
              开启后探索派遣倒计时缩短为 10 秒，便于快速体验番茄钟结束音效与领奖流程
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.dispatchDemoMode}
            onClick={() => {
              soundEngine.playClick();
              void updateSettings({ dispatchDemoMode: !settings.dispatchDemoMode });
            }}
            className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              settings.dispatchDemoMode ? 'bg-[#FFB13F]' : 'bg-[#4B5368]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                settings.dispatchDemoMode ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Numeric Settings Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">5★ 基础概率 (%)</span>
            <input
              type="number"
              min={0.5}
              max={50}
              step={0.5}
              value={settings.rate5}
              onChange={(e) =>
                void updateSettings({ rate5: Math.max(0.5, Math.min(50, Number(e.target.value) || 5)) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">4★ 基础概率 (%)</span>
            <input
              type="number"
              min={1}
              max={60}
              step={1}
              value={settings.rate4}
              onChange={(e) =>
                void updateSettings({ rate4: Math.max(1, Math.min(60, Number(e.target.value) || 20)) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">5★ 保底抽数 (10-90)</span>
            <input
              type="number"
              min={10}
              max={90}
              step={1}
              value={settings.pity5Threshold}
              onChange={(e) =>
                void updateSettings({
                  pity5Threshold: Math.max(10, Math.min(90, Number(e.target.value) || 30)),
                })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">25 分钟派遣奖励</span>
            <input
              type="number"
              min={1}
              max={300}
              value={settings.dispatchReward25}
              onChange={(e) =>
                void updateSettings({ dispatchReward25: Math.max(1, Number(e.target.value) || 15) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">50 分钟派遣奖励</span>
            <input
              type="number"
              min={1}
              max={500}
              value={settings.dispatchReward50}
              onChange={(e) =>
                void updateSettings({ dispatchReward50: Math.max(1, Number(e.target.value) || 35) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">每日带薪派遣上限</span>
            <div className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={settings.dispatchDailyCapEnabled}
                onChange={(e) => void updateSettings({ dispatchDailyCapEnabled: e.target.checked })}
                className="accent-[#4CC2F1]"
              />
              <input
                type="number"
                min={1}
                max={20}
                disabled={!settings.dispatchDailyCapEnabled}
                value={settings.dispatchDailyCap}
                onChange={(e) =>
                  void updateSettings({ dispatchDailyCap: Math.max(1, Number(e.target.value) || 4) })
                }
                className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold disabled:opacity-45"
              />
            </div>
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">4★ 星辉兑换价</span>
            <input
              type="number"
              min={5}
              max={500}
              value={settings.starglitterPrice4}
              onChange={(e) =>
                void updateSettings({ starglitterPrice4: Math.max(5, Number(e.target.value) || 30) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>

          <label className="block bg-[#252B3C] p-2.5 rounded-xl border border-[#475069]">
            <span className="text-[#C7CFDF] block mb-1">5★ 星辉兑换价</span>
            <input
              type="number"
              min={10}
              max={1000}
              value={settings.starglitterPrice5}
              onChange={(e) =>
                void updateSettings({ starglitterPrice5: Math.max(10, Number(e.target.value) || 80) })
              }
              className="w-full px-2 py-1 rounded-lg bg-[#1A1F2E] border border-[#5B647D] text-[#FFF8E8] font-bold"
            />
          </label>
        </div>

        {/* Quick Demo & Reset Tools */}
        <div className="pt-2 border-t border-[#D3BC8E]/25 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void addDemoPrimogems(1600)}
            className="px-3 py-1.5 rounded-xl bg-[#273854] border border-[#4CC2F1]/55 text-xs font-bold text-[#A5E8FF] inline-flex items-center gap-1 active:scale-95 transition"
          >
            <PrimogemIcon className="w-3.5 h-3.5" />
            <span>演示调参 +1600 原石</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setConfirmZeroReset(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#382730] border border-[#E07A7A]/50 text-xs font-bold text-[#F7B8B8] inline-flex items-center gap-1 active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置为 0 原石开局</span>
          </button>
        </div>
      </section>

      {/* SECTION 3: BACKUP & PWA STORAGE */}
      <section className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Database className="w-4 h-4 text-[#B69457]" />
            <h2 className="text-sm font-bold text-[#2E3547]">存档备份与本地存储状态</h2>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              storageHealth.persisted
                ? 'bg-[#2C7A52]/15 text-[#226845]'
                : 'bg-[#3B4255]/12 text-[#4E566B]'
            }`}
          >
            {storageHealth.persisted ? '持久化保护已启用' : 'IndexedDB 本地存储'}
          </span>
        </div>

        {storageHealth.usage !== undefined && (
          <p className="text-xs text-[#646C7E] flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-[#8A7551]" />
            <span>
              当前已用空间：{formatBytes(storageHealth.usage)}
              {storageHealth.quota ? ` / 可用上限约 ${formatBytes(storageHealth.quota)}` : ''}
            </span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void exportBackup('light')}
            className="genshin-btn-cream py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出轻量存档（仅数据）</span>
          </button>

          <button
            type="button"
            onClick={() => void exportBackup('full')}
            className="genshin-btn-gold py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出完整存档（含图库）</span>
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              backupInputRef.current?.click();
            }}
            className="py-2.5 px-3 rounded-xl bg-[#3B4255] text-[#F5DC9C] border border-[#D3BC8E]/60 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-97 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>导入 JSON 恢复</span>
          </button>
        </div>
      </section>

      {/* SECTION 4: EXISTING CARDS MANAGEMENT */}
      <section className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <FourPointStar className="w-3.5 h-3.5 text-[#B69457]" />
            <h2 className="text-sm font-bold text-[#2E3547]">当前卡池图库列表（{cards.length} 张）</h2>
          </div>
          <span className="text-[11px] text-[#7A8194]">可编辑标题、星级或删除示例卡</span>
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
          {cards.map((card) => {
            const isEditing = editingCardId === card.id;
            return (
              <div
                key={card.id}
                className="p-2.5 rounded-xl bg-[#FAF7F0] border border-[#D3BC8E]/65 flex items-center gap-3"
              >
                <div
                  className={`w-12 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                    card.rarity === 5 ? 'border-[#FFB13F]' : 'border-[#A256E1]'
                  }`}
                >
                  <CardArtwork card={card} className="w-full h-full" />
                </div>

                {isEditing ? (
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={editDraft.characterName}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, characterName: e.target.value })
                        }
                        className="px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs"
                      />
                      <select
                        value={editDraft.rarity}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            rarity: Number(e.target.value) as CardRarity,
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs font-bold"
                      >
                        <option value={5}>5★ 金色</option>
                        <option value={4}>4★ 紫色</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                        className="flex-1 px-2 py-1 rounded-lg bg-white border border-[#CFC2A8] text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await updateCardMeta(card.id, editDraft);
                          setEditingCardId(null);
                        }}
                        className="p-1.5 rounded-lg bg-[#3B4255] text-[#F5DC9C]"
                        aria-label="保存"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCardId(null)}
                        className="p-1.5 rounded-lg bg-[#DFD5C2] text-[#4A5368]"
                        aria-label="取消"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <RarityStars rarity={card.rarity} size="sm" />
                        <span className="text-xs font-bold text-[#2E3547] truncate">
                          {card.characterName}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            card.unlocked
                              ? 'bg-[#2C7A52]/12 text-[#236B46]'
                              : 'bg-[#3B4255]/10 text-[#666F84]'
                          }`}
                        >
                          {card.unlocked ? '已解锁' : '未解锁'}
                        </span>
                      </div>
                      <p className="text-xs text-[#5E667A] truncate mt-0.5">「{card.title}」</p>
                      <p className="text-[10px] text-[#8890A2]">
                        {card.isPlaceholder
                          ? '内置 SVG 占位示例卡'
                          : `本地写真 · ${card.imageBlob ? formatBytes(card.imageBlob.size) : 'Blob'}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditCard(card)}
                        aria-label="编辑卡片"
                        className="p-1.5 rounded-lg text-[#5E667A] hover:bg-[#E2D8C5]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCard(card.id)}
                        aria-label="删除卡片"
                        className="p-1.5 rounded-lg text-[#5E667A] hover:text-[#C53030] hover:bg-[#F5D3D3]/60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Confirm Zero Start Reset */}
      {confirmZeroReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-4"
          onClick={() => setConfirmZeroReset(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm parchment-card rounded-2xl p-5 text-center"
          >
            <Sparkles className="w-8 h-8 mx-auto text-[#C97A2E]" />
            <h3 className="mt-2 text-base font-bold text-[#2E3547]">重置为 0 原石纯净开局？</h3>
            <p className="mt-1.5 text-xs text-[#646C7E] leading-relaxed">
              原石、星辉、抽卡历史与保底计数将清零，卡片将恢复未解锁状态（你上传的本地写真与任务列表会保留）。
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmZeroReset(false)}
                className="py-2 rounded-xl text-xs font-bold bg-[#DFD5C2] text-[#464E62]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resetToZeroPrimogemsStart();
                  setConfirmZeroReset(false);
                }}
                className="py-2 rounded-xl text-xs font-bold bg-[#B83B3B] text-white"
              >
                确认清零开局
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
