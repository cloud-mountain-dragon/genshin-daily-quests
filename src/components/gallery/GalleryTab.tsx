import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Filter, Lock, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PhotoCard } from '../../types';
import { CardArtwork } from '../common/CardArtwork';
import { FourPointStar, RarityStars } from '../icons/GenshinIcons';
import { downloadCardImage, formatBytes } from '../../utils/imageUtils';
import { soundEngine } from '../../utils/soundEngine';

export const GalleryTab: React.FC = () => {
  const { cards } = useApp();

  const [query, setQuery] = useState('');
  const [characterFilter, setCharacterFilter] = useState<string>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | 5 | 4>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [previewCard, setPreviewCard] = useState<PhotoCard | null>(null);

  const characterNames = useMemo(() => {
    return Array.from(new Set(cards.map((c) => c.characterName)));
  }, [cards]);

  const unlockedCount = useMemo(() => cards.filter((c) => c.unlocked).length, [cards]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (characterFilter !== 'ALL' && c.characterName !== characterFilter) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (statusFilter === 'UNLOCKED' && !c.unlocked) return false;
      if (statusFilter === 'LOCKED' && c.unlocked) return false;
      if (
        q &&
        !c.characterName.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cards, query, characterFilter, rarityFilter, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Header Stats & Filters */}
      <section className="slate-panel rounded-2xl p-4 text-[#F6EFE0] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#D3BC8E] font-semibold">
              <FourPointStar className="w-3.5 h-3.5" />
              <span>尘歌壶 · 角色写真图鉴馆</span>
            </div>
            <p className="mt-1 text-lg font-bold">
              已收集{' '}
              <span className="text-[#FFB13F] tabular-nums">{unlockedCount}</span> / {cards.length}{' '}
              张
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#1C2130] border border-[#D3BC8E]/40 text-xs font-bold text-[#F5DC9C]">
            收集率 {cards.length > 0 ? Math.round((unlockedCount / cards.length) * 100) : 0}%
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#98A1B5] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索角色名称或写真标题..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1E2434] border border-[#D3BC8E]/35 text-xs sm:text-sm text-[#F7F1E3] placeholder:text-[#868FA5] focus:outline-none focus:border-[#4CC2F1]"
          />
        </div>

        {/* Rarity & Unlock Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Filter className="w-3.5 h-3.5 text-[#D3BC8E] mr-0.5" />
          {(
            [
              { key: 'ALL', label: '全部星级' },
              { key: 5, label: '5★ 金色' },
              { key: 4, label: '4★ 紫色' },
            ] as const
          ).map((item) => (
            <button
              key={String(item.key)}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRarityFilter(item.key);
              }}
              className={`px-2.5 py-1 rounded-full font-semibold transition ${
                rarityFilter === item.key
                  ? 'bg-[#D3BC8E] text-[#262015]'
                  : 'bg-[#252B3C] text-[#C8CFD9] border border-[#4E566E]'
              }`}
            >
              {item.label}
            </button>
          ))}

          <span className="mx-0.5 text-[#586077]">|</span>

          {(
            [
              { key: 'ALL', label: '全部状态' },
              { key: 'UNLOCKED', label: '已解锁' },
              { key: 'LOCKED', label: '未解锁' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStatusFilter(item.key);
              }}
              className={`px-2.5 py-1 rounded-full font-semibold transition ${
                statusFilter === item.key
                  ? 'bg-[#4CC2F1] text-[#142530]'
                  : 'bg-[#252B3C] text-[#C8CFD9] border border-[#4E566E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Character Filter Scrollable Chips */}
        {characterNames.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCharacterFilter('ALL');
              }}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                characterFilter === 'ALL'
                  ? 'bg-[#F5DC9C] text-[#282012]'
                  : 'bg-[#232939] text-[#B8C0D2] border border-[#485068]'
              }`}
            >
              全部角色
            </button>
            {characterNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCharacterFilter(name);
                }}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  characterFilter === name
                    ? 'bg-[#F5DC9C] text-[#282012]'
                    : 'bg-[#232939] text-[#B8C0D2] border border-[#485068]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Gallery Grid */}
      {filteredCards.length === 0 ? (
        <div className="parchment-card rounded-2xl p-10 text-center">
          <Sparkles className="w-7 h-7 mx-auto text-[#D3BC8E]" />
          <p className="mt-2 text-sm font-bold text-[#3B4255]">没有符合筛选条件的写真</p>
        </div>
      ) : (
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredCards.map((card) => {
            const borderClass =
              card.rarity === 5
                ? card.unlocked
                  ? 'border-[#FFB13F] shadow-goldGlow'
                  : 'border-[#FFB13F]/55'
                : card.unlocked
                  ? 'border-[#A256E1] shadow-purpleGlow'
                  : 'border-[#A256E1]/55';

            return (
              <motion.button
                key={card.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  soundEngine.playClick();
                  if (card.unlocked) {
                    setPreviewCard(card);
                  }
                }}
                className={`group relative aspect-[3/4.1] rounded-2xl overflow-hidden border-2 text-left transition-all ${borderClass} ${
                  card.unlocked ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <CardArtwork
                  card={card}
                  locked={!card.unlocked}
                  className="w-full h-full"
                  imgClassName={card.unlocked ? 'group-hover:scale-105' : ''}
                />

                {/* Top Left Rarity Pill */}
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141826]/80 backdrop-blur-sm border border-[#D3BC8E]/35">
                  <RarityStars rarity={card.rarity} size="sm" />
                </div>

                {/* Bottom Plate */}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#0E121F]/95 via-[#0E121F]/75 to-transparent">
                  <p className="text-sm font-bold text-[#FFF9EC] truncate flex items-center gap-1">
                    {!card.unlocked && <Lock className="w-3 h-3 text-[#C2C8D8] shrink-0" />}
                    <span className="truncate">{card.characterName}</span>
                  </p>
                  <p className="text-[11px] text-[#D3BC8E] truncate">「{card.title}」</p>
                </div>
              </motion.button>
            );
          })}
        </section>
      )}

      {/* Fullscreen HD Preview Lightbox */}
      <AnimatePresence>
        {previewCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewCard(null)}
            className="fixed inset-0 z-50 bg-[#0A0D18]/92 backdrop-blur-md flex flex-col items-center justify-between p-4 pt-safe pb-safe"
          >
            {/* Top Controls */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <RarityStars rarity={previewCard.rarity} size="md" />
                  {previewCard.imageBlob && (
                    <span className="text-[11px] text-[#A8B0C4]">
                      本地高清图 · {formatBytes(previewCard.imageBlob.size)}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#FFF9EC] truncate">
                  {previewCard.characterName} · 「{previewCard.title}」
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPreviewCard(null);
                }}
                className="w-9 h-9 rounded-full bg-[#2A3040] border border-[#D3BC8E]/50 flex items-center justify-center text-[#ECE5D8] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Center Full HD Artwork */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="my-3 flex-1 w-full max-w-2xl flex items-center justify-center overflow-hidden"
            >
              <div
                className={`max-h-[72vh] w-auto max-w-full rounded-2xl overflow-hidden border-2 ${
                  previewCard.rarity === 5
                    ? 'border-[#FFB13F] shadow-goldGlow'
                    : 'border-[#A256E1] shadow-purpleGlow'
                }`}
              >
                <CardArtwork
                  card={previewCard}
                  className="max-h-[72vh] w-auto"
                  imgClassName="max-h-[72vh] w-auto object-contain"
                />
              </div>
            </div>

            {/* Bottom Download Action */}
            <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  downloadCardImage(previewCard);
                }}
                className="genshin-btn-gold px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>一键下载原图到本地</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
