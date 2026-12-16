import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { FourPointStar, PrimogemIcon, StarglitterIcon } from '../icons/GenshinIcons';

export const ToastOverlay: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="fixed top-16 inset-x-0 z-50 pointer-events-none flex flex-col items-center gap-2 px-3 pt-safe">
      <AnimatePresence>
        {toasts.map((toast) => {
          const isGold =
            toast.type === 'commission' || toast.type === 'reward' || toast.type === 'dispatch';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -22, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onClick={() => dismissToast(toast.id)}
              className={`pointer-events-auto w-full max-w-md rounded-xl px-4 py-2.5 shadow-2xl border backdrop-blur-md cursor-pointer ${
                isGold
                  ? 'bg-gradient-to-r from-[#262C3D]/95 via-[#383D4F]/95 to-[#262C3D]/95 border-[#D3BC8E]'
                  : 'bg-[#252B3B]/95 border-[#6A7185]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FourPointStar
                    className={`w-4 h-4 shrink-0 ${
                      toast.type === 'warning' ? 'text-[#FF9E7A]' : 'text-[#F3D89B]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#F7F1E3] tracking-wide truncate">
                      {toast.title}
                    </p>
                    {toast.subtitle && (
                      <p className="text-xs text-[#C8CFD9] truncate">{toast.subtitle}</p>
                    )}
                  </div>
                </div>
                {toast.amount !== undefined && toast.amount !== 0 && (
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C2130]/90 border border-[#D3BC8E]/50 shrink-0">
                    {toast.currency === 'starglitter' ? (
                      <StarglitterIcon className="w-4 h-4" />
                    ) : (
                      <PrimogemIcon className="w-4 h-4" />
                    )}
                    <span className="text-xs font-bold text-[#F5DC9C]">
                      {toast.amount > 0 ? `+${toast.amount}` : toast.amount}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
