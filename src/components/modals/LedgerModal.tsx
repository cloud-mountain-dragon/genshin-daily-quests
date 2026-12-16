import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/dateUtils';
import { FourPointStar, PrimogemIcon, StarglitterIcon } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

interface LedgerModalProps {
  open: boolean;
  onClose: () => void;
}

export const LedgerModal: React.FC<LedgerModalProps> = ({ open, onClose }) => {
  const { ledger, profile } = useApp();
  const [filter, setFilter] = useState<'all' | 'primogems' | 'starglitter'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return ledger;
    return ledger.filter((item) => item.currency === filter);
  }, [ledger, filter]);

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
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-2xl parchment-card overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[#3B4255] text-[#F5EFE2] flex items-center justify-between border-b border-[#D3BC8E]/60">
              <div className="flex items-center gap-2">
                <FourPointStar className="w-4 h-4 text-[#D3BC8E]" />
                <h2 className="text-base font-bold tracking-wide">原石与星辉收支明细</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#2A3040] text-[#ECE5D8] hover:text-[#F2DDA8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary */}
            <div className="px-4 py-3 bg-[#E4DAC7] border-b border-[#D3BC8E]/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#3B4255]">
                  <PrimogemIcon className="w-4 h-4" />
                  <span>{profile.primogems.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#3B4255]">
                  <StarglitterIcon className="w-4 h-4" />
                  <span>{profile.starglitter}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-[#D8CDB8] p-0.5 rounded-lg text-xs">
                {(
                  [
                    { key: 'all', label: '全部' },
                    { key: 'primogems', label: '原石' },
                    { key: 'starglitter', label: '星辉' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFilter(item.key);
                    }}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      filter === item.key
                        ? 'bg-[#3B4255] text-[#F5DC9C]'
                        : 'text-[#4B5368] hover:text-[#2A3040]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 pb-safe">
              {filtered.length === 0 ? (
                <p className="text-center text-sm text-[#6A7185] py-10">暂无收支记录</p>
              ) : (
                filtered.map((entry) => {
                  const isPositive = entry.delta > 0;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#F7F3EA] border border-[#D3BC8E]/55"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#3B4255] truncate">
                          {entry.reason}
                        </p>
                        <p className="text-[11px] text-[#7A8194] mt-0.5">
                          {formatDateTime(entry.timestamp)} · 结余 {entry.balanceAfter}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 font-bold text-sm tabular-nums">
                        {entry.currency === 'primogems' ? (
                          <PrimogemIcon className="w-4 h-4" />
                        ) : (
                          <StarglitterIcon className="w-4 h-4" />
                        )}
                        <span className={isPositive ? 'text-[#25855A]' : 'text-[#C53030]'}>
                          {isPositive ? `+${entry.delta}` : entry.delta}
                        </span>
                      </div>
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
