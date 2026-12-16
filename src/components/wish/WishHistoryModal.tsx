import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, History, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/dateUtils';
import { RarityStars } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

interface WishHistoryModalProps {
  open: boolean;
  onClose: () => void;
}

const PAGE_SIZE = 10;

export const WishHistoryModal: React.FC<WishHistoryModalProps> = ({ open, onClose }) => {
  const { wishHistory } = useApp();
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(wishHistory.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return wishHistory.slice(start, start + PAGE_SIZE);
  }, [wishHistory, safePage]);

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
                <History className="w-4 h-4 text-[#D3BC8E]" />
                <h2 className="text-base font-bold">祈愿历史记录（共 {wishHistory.length} 抽）</h2>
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

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
              {pageItems.length === 0 ? (
                <p className="text-center text-sm text-[#6A7185] py-12">暂无祈愿记录</p>
              ) : (
                pageItems.map((rec) => {
                  const nameColor =
                    rec.rarity === 5
                      ? 'text-[#B86E00]'
                      : rec.rarity === 4
                        ? 'text-[#7B33B8]'
                        : 'text-[#3B4255]';
                  return (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F7F3EA] border border-[#D3BC8E]/55"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <RarityStars rarity={rec.rarity} size="sm" />
                          <span className={`text-xs font-bold truncate ${nameColor}`}>
                            {rec.characterName} · {rec.itemName}
                          </span>
                          {rec.isNew && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-[#FFB13F] text-[#2B1F0B]">
                              NEW
                            </span>
                          )}
                          {rec.isDuplicate && (
                            <span className="text-[10px] font-semibold px-1.5 rounded bg-[#3B4255]/12 text-[#4D566D]">
                              +{rec.starglitterAwarded}星辉
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#7A8194] mt-0.5">
                          {formatDateTime(rec.timestamp)}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#7B8294] shrink-0">
                        {rec.rarity}★
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-2.5 bg-[#E4DAC7] border-t border-[#D3BC8E]/50 flex items-center justify-between pb-safe">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  soundEngine.playClick();
                  setPage((p) => Math.max(1, p - 1));
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#F7F3EA] border border-[#CBB68A] text-[#3B4255] disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一页</span>
              </button>
              <span className="text-xs font-bold text-[#3B4255]">
                第 {safePage} / {totalPages} 页
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  soundEngine.playClick();
                  setPage((p) => Math.min(totalPages, p + 1));
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#F7F3EA] border border-[#CBB68A] text-[#3B4255] disabled:opacity-40 flex items-center gap-1"
              >
                <span>下一页</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
