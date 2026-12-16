import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CardArtwork } from '../common/CardArtwork';
import { RarityStars, StarglitterIcon } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

interface StarglitterShopModalProps {
  open: boolean;
  onClose: () => void;
}

export const StarglitterShopModal: React.FC<StarglitterShopModalProps> = ({ open, onClose }) => {
  const { cards, profile, settings, exchangeCardWithStarglitter } = useApp();

  const lockedCards = useMemo(
    () => cards.filter((c) => !c.unlocked).sort((a, b) => b.rarity - a.rarity),
    [cards]
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-2xl parchment-card overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-[#3B4255] text-[#F5EFE2] flex items-center justify-between border-b border-[#D3BC8E]/60">
              <div className="flex items-center gap-2">
                <StarglitterIcon className="w-5 h-5" />
                <h2 className="text-base font-bold">星辉兑换所</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#2A3040] text-[#ECE5D8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2.5 bg-[#E4DAC7] border-b border-[#D3BC8E]/50 flex items-center justify-between text-xs">
              <span className="text-[#4B5368]">
                指定解锁未拥有写真（4★ = {settings.starglitterPrice4} / 5★ ={' '}
                {settings.starglitterPrice5}）
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#3B4255] px-2.5 py-1 rounded-full bg-[#F7F3EA] border border-[#D3BC8E]">
                <StarglitterIcon className="w-3.5 h-3.5" />
                <span>{profile.starglitter}</span>
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 pb-safe">
              {lockedCards.length === 0 ? (
                <div className="py-12 text-center">
                  <Sparkles className="w-8 h-8 mx-auto text-[#D3BC8E]" />
                  <p className="mt-2 text-sm font-bold text-[#3B4255]">当前卡池写真已全部解锁！</p>
                  <p className="mt-1 text-xs text-[#6A7185]">
                    可在「管理」页继续从手机相册上传新的 5★ / 4★ 写真
                  </p>
                </div>
              ) : (
                lockedCards.map((card) => {
                  const price =
                    card.rarity === 5 ? settings.starglitterPrice5 : settings.starglitterPrice4;
                  const canAfford = profile.starglitter >= price;
                  return (
                    <div
                      key={card.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F7F3EA] border border-[#D3BC8E]/60"
                    >
                      <div
                        className={`w-14 h-18 aspect-[3/4] rounded-lg overflow-hidden border-2 shrink-0 ${
                          card.rarity === 5 ? 'border-[#FFB13F]' : 'border-[#A256E1]'
                        }`}
                      >
                        <CardArtwork
                          card={card}
                          locked
                          showLockBadge={false}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <RarityStars rarity={card.rarity} size="sm" />
                        <p className="text-sm font-bold text-[#2E3547] truncate">
                          {card.characterName}
                        </p>
                        <p className="text-xs text-[#6A7185] truncate">「{card.title}」</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => void exchangeCardWithStarglitter(card.id)}
                        className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                          canAfford
                            ? 'genshin-btn-gold'
                            : 'bg-[#DDD3BF] text-[#8A8F9E] cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <StarglitterIcon className="w-3.5 h-3.5" />
                        )}
                        <span>{price} 兑换</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
