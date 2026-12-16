import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CardArtwork } from '../common/CardArtwork';
import { FourPointStar, PrimogemIcon, RarityStars, StarglitterIcon } from '../icons/GenshinIcons';
import { StarglitterShopModal } from './StarglitterShopModal';
import { WishHistoryModal } from './WishHistoryModal';
import { soundEngine } from '../../utils/soundEngine';

export const WishTab: React.FC = () => {
  const { profile, settings, cards, performWish } = useApp();
  const [shopOpen, setShopOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [insufficientModal, setInsufficientModal] = useState<{
    count: 1 | 10;
    missing: number;
  } | null>(null);

  const featured5 = useMemo(() => cards.filter((c) => c.rarity === 5).slice(0, 3), [cards]);
  const unlockedCount = useMemo(() => cards.filter((c) => c.unlocked).length, [cards]);

  const toPity4 = Math.max(1, 10 - profile.pity4);
  const toPity5 = Math.max(1, settings.pity5Threshold - profile.pity5);

  const handleWish = async (count: 1 | 10) => {
    soundEngine.playClick();
    const res = await performWish(count);
    if (!res.ok && res.missingPrimogems) {
      setInsufficientModal({ count, missing: res.missingPrimogems });
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Wish Banner Stage */}
      <section className="relative rounded-2xl overflow-hidden border-2 border-[#D3BC8E]/70 shadow-2xl bg-gradient-to-br from-[#1C2340] via-[#2B254A] to-[#171C30] p-4 sm:p-5 text-[#F7F1E3]">
        {/* Decorative Celestial Halos */}
        <div className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[#FFB13F]/18 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-[#4CC2F1]/18 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFB13F]/20 border border-[#FFB13F]/65 text-[#FFE09B]">
              <Sparkles className="w-3 h-3" />
              <span>珍藏写真祈愿 · 提瓦特常驻/精选</span>
            </span>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-wide text-[#FFF9EC]">
              星辰映影之愿
            </h2>
            <p className="mt-1 text-xs text-[#C6CEDF] max-w-md leading-relaxed">
              优先掉落尚未解锁的 5★ 金色珍藏与 4★ 紫色精选写真；重复写真自动转化为无主的星辉，可在兑换所自选解锁。
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="px-2.5 py-1 rounded-xl bg-[#151A2B]/80 border border-[#D3BC8E]/40 text-xs">
              <span className="text-[#AEB6C8]">已解锁 </span>
              <span className="font-bold text-[#F5DC9C]">
                {unlockedCount}/{cards.length}
              </span>
            </div>
          </div>
        </div>

        {/* Featured 5★ Showcase Preview */}
        <div className="relative z-10 mt-4 grid grid-cols-3 gap-2.5">
          {featured5.length > 0 ? (
            featured5.map((card) => (
              <div
                key={card.id}
                className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[#FFB13F]/75 shadow-lg group"
              >
                <CardArtwork
                  card={card}
                  locked={!card.unlocked}
                  showLockBadge={false}
                  className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-[#0D111F]/95 via-[#0D111F]/65 to-transparent">
                  <RarityStars rarity={5} size="sm" />
                  <p className="text-xs font-bold text-[#FFF9EC] truncate">{card.characterName}</p>
                  <p className="text-[10px] text-[#D3BC8E] truncate">
                    {card.unlocked ? '已拥有' : '未解锁'}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-3 py-8 text-center rounded-xl bg-[#161B2C]/60 border border-[#D3BC8E]/30 text-xs text-[#B5BDD0]">
              当前暂无 5★ 卡片，请前往「管理」页添加写真
            </div>
          )}
        </div>

        {/* Rates Info Strip */}
        <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="px-2 py-2 rounded-xl bg-[#14192A]/75 border border-[#FFB13F]/40">
            <p className="text-[11px] text-[#FFB13F] font-bold">5★ 金色传说</p>
            <p className="text-xs font-bold text-[#F7F1E3] mt-0.5">概率 {settings.rate5}%</p>
          </div>
          <div className="px-2 py-2 rounded-xl bg-[#14192A]/75 border border-[#A256E1]/40">
            <p className="text-[11px] text-[#CE94FF] font-bold">4★ 紫色史诗</p>
            <p className="text-xs font-bold text-[#F7F1E3] mt-0.5">概率 {settings.rate4}%</p>
          </div>
          <div className="px-2 py-2 rounded-xl bg-[#14192A]/75 border border-[#4E7CFF]/40">
            <p className="text-[11px] text-[#83B0FF] font-bold">3★ 必得星辉</p>
            <p className="text-xs font-bold text-[#F7F1E3] mt-0.5">星辉 ×5</p>
          </div>
        </div>
      </section>

      {/* Wish Action Buttons (Classic Cream + Antique Gold Border) */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void handleWish(1)}
          className="genshin-btn-cream rounded-2xl py-3.5 px-3 flex flex-col items-center justify-center gap-1"
        >
          <span className="text-sm sm:text-base font-extrabold tracking-wide text-[#2E3547]">
            祈愿 1 次
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4B556C]">
            <PrimogemIcon className="w-4 h-4" />
            <span>× 160</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleWish(10)}
          className="genshin-btn-cream rounded-2xl py-3.5 px-3 flex flex-col items-center justify-center gap-1 relative overflow-hidden ring-1 ring-[#FFB13F]/50"
        >
          <span className="absolute top-1 right-1.5 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-[#FFB13F]/25 text-[#9A5D00]">
            必出4★+
          </span>
          <span className="text-sm sm:text-base font-extrabold tracking-wide text-[#2E3547]">
            祈愿 10 次
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4B556C]">
            <PrimogemIcon className="w-4 h-4" />
            <span>× 1600</span>
          </span>
        </button>
      </section>

      {/* Pity Counters & Quick Tools */}
      <section className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-[#3B4255]">
          <span className="inline-flex items-center gap-1.5">
            <FourPointStar className="w-3.5 h-3.5 text-[#B69457]" />
            <span>保底进度实时追踪</span>
          </span>
          <span className="text-[#6E768A]">累计祈愿 {profile.totalPulls} 次</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#D3BC8E]/70">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#7A35B8]">
              <span>4★ 保底计数</span>
              <span>{profile.pity4} / 10</span>
            </div>
            <p className="mt-1 text-xs font-bold text-[#2E3547]">
              距离下次 4★ 保底还差 <span className="text-[#8E3FD1] text-sm">{toPity4}</span> 抽
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-[#E5DEC9] overflow-hidden">
              <div
                className="h-full bg-[#A256E1] rounded-full transition-all"
                style={{ width: `${Math.min(100, (profile.pity4 / 10) * 100)}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#D3BC8E]/70">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#B36B00]">
              <span>5★ 保底计数</span>
              <span>
                {profile.pity5} / {settings.pity5Threshold}
              </span>
            </div>
            <p className="mt-1 text-xs font-bold text-[#2E3547]">
              距离 5★ 保底还差 <span className="text-[#D48000] text-sm">{toPity5}</span> 抽
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-[#E5DEC9] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D3BC8E] to-[#FFB13F] rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (profile.pity5 / settings.pity5Threshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShopOpen(true);
            }}
            className="py-2.5 px-3 rounded-xl bg-[#3B4255] text-[#F5DC9C] border border-[#D3BC8E]/60 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-97 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>星辉兑换所</span>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-[#252B3B] text-[11px]">
              <StarglitterIcon className="w-3 h-3" />
              {profile.starglitter}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setHistoryOpen(true);
            }}
            className="py-2.5 px-3 rounded-xl bg-[#F8F4EC] text-[#3B4255] border border-[#C8B287] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-97 transition"
          >
            <History className="w-4 h-4" />
            <span>历史记录</span>
          </button>
        </div>
      </section>

      {/* Insufficient Primogems Modal */}
      <AnimatePresence>
        {insufficientModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-4"
            onClick={() => setInsufficientModal(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm parchment-card rounded-2xl p-5 text-center"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-[#3B4255] flex items-center justify-center border-2 border-[#D3BC8E]">
                <PrimogemIcon className="w-7 h-7" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#2E3547]">原石数量不足</h3>
              <p className="mt-1.5 text-xs text-[#5E667A] leading-relaxed">
                进行「祈愿 {insufficientModal.count} 次」还需要{' '}
                <span className="font-extrabold text-[#1E75A3] text-sm">
                  {insufficientModal.missing.toLocaleString()}
                </span>{' '}
                原石。完成每日委托或探索派遣番茄钟即可赚取更多原石！
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setInsufficientModal(null);
                }}
                className="mt-4 w-full genshin-btn-gold py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
              >
                <Star className="w-3.5 h-3.5" />
                <span>知道了</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <StarglitterShopModal open={shopOpen} onClose={() => setShopOpen(false)} />
      <WishHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </div>
  );
};
