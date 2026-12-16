import React from 'react';
import { BookImage, Compass, ScrollText, Settings2, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TabKey } from '../../types';
import { formatCountdownHMS } from '../../utils/dateUtils';

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { key: 'commissions', label: '委托', icon: ScrollText },
  { key: 'dispatch', label: '派遣', icon: Compass },
  { key: 'wish', label: '祈愿', icon: Sparkles },
  { key: 'gallery', label: '图鉴', icon: BookImage },
  { key: 'admin', label: '管理', icon: Settings2 },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, activeDispatch, dispatchRemainingMs } = useApp();

  return (
    <nav
      aria-label="主导航"
      className="fixed bottom-0 inset-x-0 z-30 pb-safe bg-[#252B3B]/95 backdrop-blur-lg border-t border-[#D3BC8E]/35 shadow-[0_-6px_24px_rgba(10,14,24,0.4)]"
    >
      <div className="max-w-4xl mx-auto grid grid-cols-5 px-1.5 pt-1.5 pb-1">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          const isDispatchRunning = key === 'dispatch' && activeDispatch?.status === 'running';
          const isDispatchDone = key === 'dispatch' && activeDispatch?.status === 'completed';

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all active:scale-95 ${
                isActive ? 'text-[#F5DC9C]' : 'text-[#A8B0C4] hover:text-[#ECE5D8]'
              }`}
            >
              {isActive && (
                <span className="absolute inset-x-2 top-0 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#F2DDA8] to-transparent" />
              )}
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`}
                />
                {isDispatchRunning && (
                  <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#4CC2F1] ring-2 ring-[#252B3B] animate-pulse" />
                )}
                {isDispatchDone && (
                  <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#FFB13F] ring-2 ring-[#252B3B] animate-bounce" />
                )}
              </div>
              <span className="mt-0.5 text-[11px] font-medium tracking-wide">
                {isDispatchRunning
                  ? formatCountdownHMS(dispatchRemainingMs)
                  : isDispatchDone
                    ? '可领奖'
                    : label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
