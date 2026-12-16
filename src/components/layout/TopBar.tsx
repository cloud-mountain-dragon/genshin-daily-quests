import React from 'react';
import { ReceiptText, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GuildCrestIcon, PrimogemIcon, StarglitterIcon } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

interface TopBarProps {
  onOpenLedger: () => void;
}

const TAB_TITLES = {
  commissions: '每日委托',
  dispatch: '探索派遣',
  wish: '祈愿',
  gallery: '角色图鉴',
  admin: '图库与设置',
} as const;

export const TopBar: React.FC<TopBarProps> = ({ onOpenLedger }) => {
  const { activeTab, profile, soundEnabled, toggleSound } = useApp();

  return (
    <header className="sticky top-0 z-30 pt-safe bg-[#282E3F]/92 backdrop-blur-md border-b border-[#D3BC8E]/35 shadow-lg">
      <div className="max-w-4xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Left Title */}
        <div className="flex items-center gap-2 min-w-0">
          <GuildCrestIcon className="w-7 h-7 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-base font-bold tracking-wide text-[#F6EFE0] truncate leading-tight">
              {TAB_TITLES[activeTab]}
            </h1>
            <p className="text-[10px] text-[#D3BC8E]/80 tracking-widest uppercase hidden sm:block">
              Adventurers&apos; Guild · Teyvat
            </p>
          </div>
        </div>

        {/* Right Currency & Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Primogems Pill */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLedger();
            }}
            title="查看原石与星辉收支明细"
            className="flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-[#1C2130]/90 border border-[#D3BC8E]/45 hover:border-[#4CC2F1]/80 transition-colors active:scale-95"
          >
            <PrimogemIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            <span className="text-xs sm:text-sm font-bold text-[#F7F2E7] tabular-nums">
              {profile.primogems.toLocaleString()}
            </span>
          </button>

          {/* Starglitter Pill */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLedger();
            }}
            title="无主的星辉数量（点击查看明细）"
            className="flex items-center gap-1 pl-1.5 pr-2 py-1 rounded-full bg-[#1C2130]/90 border border-[#D3BC8E]/45 hover:border-[#FFB13F]/80 transition-colors active:scale-95"
          >
            <StarglitterIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            <span className="text-xs sm:text-sm font-bold text-[#F5D692] tabular-nums">
              {profile.starglitter}
            </span>
          </button>

          {/* Ledger Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLedger();
            }}
            aria-label="原石收支明细"
            title="原石收支明细"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#3B4255]/85 border border-[#D3BC8E]/40 text-[#ECE5D8] hover:text-[#F5D692] hover:border-[#D3BC8E] transition-colors active:scale-95"
          >
            <ReceiptText className="w-4 h-4" />
          </button>

          {/* Global Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? '关闭音效' : '开启音效'}
            title={soundEnabled ? '音效已开启（点击静音）' : '音效已静音（点击开启）'}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors active:scale-95 ${
              soundEnabled
                ? 'bg-[#3B4255]/90 border-[#D3BC8E]/60 text-[#F2DDA8]'
                : 'bg-[#1F2433]/90 border-[#6A7185]/50 text-[#8D95A8]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
