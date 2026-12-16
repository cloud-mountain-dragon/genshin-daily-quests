import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Compass, Flame, MapPin, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PhotoCard, TeyvatRegionId } from '../../types';
import { DEFAULT_COMPANIONS, TEYVAT_REGIONS } from '../../utils/placeholders';
import { formatCountdownHMS } from '../../utils/dateUtils';
import { CardArtwork } from '../common/CardArtwork';
import { FourPointStar, PrimogemIcon } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

const FOCUS_PRESETS = ['深度编码', '论文阅读', '复习备考', '专业写作'];

interface CompanionChoice {
  id: string;
  name: string;
  subtitle: string;
  card?: PhotoCard;
  accent: string;
  bg: string;
  initial: string;
}

export const DispatchTab: React.FC = () => {
  const {
    cards,
    profile,
    settings,
    activeDispatch,
    dispatchRemainingMs,
    startDispatch,
    abandonDispatch,
    claimDispatchReward,
  } = useApp();

  const companions = useMemo<CompanionChoice[]>(() => {
    const unlockedCards = cards.filter((c) => c.unlocked);
    const usedNames = new Set<string>();
    const list: CompanionChoice[] = [];

    for (const card of unlockedCards) {
      if (usedNames.has(card.characterName)) continue;
      usedNames.add(card.characterName);
      list.push({
        id: card.id,
        name: card.characterName,
        subtitle: `已解锁 ${card.rarity}★`,
        card,
        accent: card.rarity === 5 ? '#FFB13F' : '#C686FF',
        bg: '#2A3040',
        initial: card.characterName.slice(0, 1),
      });
    }

    for (const def of DEFAULT_COMPANIONS) {
      if (usedNames.has(def.name)) continue;
      usedNames.add(def.name);
      list.push({
        id: def.id,
        name: def.name,
        subtitle: def.title,
        accent: def.accent,
        bg: def.bg,
        initial: def.initial,
      });
    }

    return list;
  }, [cards]);

  const [taskName, setTaskName] = useState('深度专注探索');
  const [regionId, setRegionId] = useState<TeyvatRegionId>('fontaine');
  const [selectedCompanionId, setSelectedCompanionId] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<25 | 50>(25);
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const selectedCompanion = useMemo(() => {
    return companions.find((c) => c.id === selectedCompanionId) ?? companions[0];
  }, [companions, selectedCompanionId]);

  const activeCompanionCard = useMemo(() => {
    if (!activeDispatch) return undefined;
    return cards.find(
      (c) =>
        c.unlocked &&
        (c.id === activeDispatch.characterId || c.characterName === activeDispatch.characterName)
    );
  }, [activeDispatch, cards]);

  const activeRegion = useMemo(() => {
    const targetId = activeDispatch?.regionId ?? regionId;
    return TEYVAT_REGIONS.find((r) => r.id === targetId) ?? TEYVAT_REGIONS[0];
  }, [activeDispatch, regionId]);

  const remainingPaidSlots = settings.dispatchDailyCapEnabled
    ? Math.max(0, settings.dispatchDailyCap - profile.dailyPaidDispatches)
    : Infinity;

  const isPaidAvailable = !settings.dispatchDailyCapEnabled || remainingPaidSlots > 0;

  // Progress calculation for circular ring
  const progressRatio = useMemo(() => {
    if (!activeDispatch) return 0;
    if (activeDispatch.status === 'completed') return 1;
    const elapsed = activeDispatch.totalDurationMs - dispatchRemainingMs;
    return Math.max(0, Math.min(1, elapsed / activeDispatch.totalDurationMs));
  }, [activeDispatch, dispatchRemainingMs]);

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const handleStart = async () => {
    if (!selectedCompanion) return;
    await startDispatch({
      taskName,
      characterId: selectedCompanion.id,
      characterName: selectedCompanion.name,
      regionId,
      durationMinutes,
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <section
        className={`rounded-2xl p-4 text-[#F6F0E3] border border-[#D3BC8E]/50 shadow-xl bg-gradient-to-br ${activeRegion.gradient} relative overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F2DDA8]">
              <Compass className="w-3.5 h-3.5" />
              <span>冒险家协会 · 探索派遣</span>
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-wide">
              {activeRegion.name} · {activeRegion.subtitle}
            </h2>
          </div>

          <div className="text-right shrink-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#1C2130]/75 border border-[#D3BC8E]/45 text-[#F5DC9C]">
              {settings.dispatchDailyCapEnabled
                ? `带薪次数 ${profile.dailyPaidDispatches}/${settings.dispatchDailyCap}`
                : '带薪派遣不限次'}
            </span>
          </div>
        </div>

        {settings.dispatchDemoMode && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#FFB13F]/20 border border-[#FFB13F]/60 text-[#FFE1A8]">
            <Flame className="w-3.5 h-3.5 text-[#FFB13F]" />
            <span>已开启「10 秒探索演示模式」：开始派遣后 10 秒即可完成领奖</span>
          </div>
        )}
      </section>

      {/* ACTIVE / COMPLETED DISPATCH VIEW */}
      {activeDispatch ? (
        <motion.section
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="slate-panel rounded-2xl p-5 text-center text-[#F5EFE2]"
        >
          {/* Status Banner */}
          {activeDispatch.status === 'completed' ? (
            <motion.div
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="mb-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D3BC8E]/25 via-[#FFB13F]/30 to-[#D3BC8E]/25 border border-[#FFB13F] flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5 text-[#FFB13F]" />
              <span className="text-sm font-bold text-[#FFF2CE] tracking-wide">
                探索完成！{activeDispatch.characterName} 满载而归
              </span>
            </motion.div>
          ) : (
            <div className="mb-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1D2333] border border-[#4CC2F1]/45 text-xs text-[#9CE7FF]">
              <span className="w-2 h-2 rounded-full bg-[#4CC2F1] animate-ping" />
              <span>
                {activeDispatch.characterName} 正在{activeRegion.name}探索中…
              </span>
            </div>
          )}

          {/* Dual-Color Circular Progress Ring */}
          <div className="relative w-56 h-56 mx-auto my-2 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 220 220">
              <defs>
                <linearGradient id="dispatchRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D3BC8E" />
                  <stop offset="50%" stopColor="#FFB13F" />
                  <stop offset="100%" stopColor="#4CC2F1" />
                </linearGradient>
              </defs>
              {/* Track */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#1E2434"
                strokeWidth="12"
              />
              {/* Outer subtle gold hairline */}
              <circle
                cx="110"
                cy="110"
                r={radius + 11}
                fill="none"
                stroke="#D3BC8E"
                strokeOpacity="0.25"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              {/* Active progress arc */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#dispatchRingGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>

            {/* Center Avatar & Time */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#D3BC8E] shadow-lg mb-2 bg-[#23293A] flex items-center justify-center">
                {activeCompanionCard ? (
                  <CardArtwork card={activeCompanionCard} className="w-full h-full" />
                ) : (
                  <span className="text-2xl font-bold text-[#F3D89B]">
                    {activeDispatch.characterName.slice(0, 1)}
                  </span>
                )}
              </div>
              <p className="text-3xl font-bold tracking-wider tabular-nums text-[#FFF9EC]">
                {activeDispatch.status === 'completed'
                  ? '00:00'
                  : formatCountdownHMS(dispatchRemainingMs)}
              </p>
              <p className="text-xs text-[#C6CEDF] mt-1 truncate max-w-[160px]">
                {activeDispatch.taskName}
              </p>
            </div>
          </div>

          {/* Expected Reward Pill */}
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-[#D4D9E6]">
            <span>本次探索报酬：</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C2130] border border-[#D3BC8E]/45 font-bold text-[#F5DC9C]">
              <PrimogemIcon className="w-3.5 h-3.5" />
              {activeDispatch.rewardPrimogems > 0
                ? `+${activeDispatch.rewardPrimogems} 原石`
                : '0 原石（已达今日带薪上限）'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="mt-5">
            {activeDispatch.status === 'completed' ? (
              <button
                type="button"
                onClick={() => void claimDispatchReward()}
                className="w-full genshin-btn-gold py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 animate-gold-shimmer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {activeDispatch.rewardPrimogems > 0
                    ? `领取派遣奖励 (+${activeDispatch.rewardPrimogems} 原石)`
                    : '完成并结束本次探索'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setConfirmAbandon(true);
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#2B2531] border border-[#E07A7A]/55 text-[#F6B4B4] hover:bg-[#3A2B36] transition active:scale-98"
              >
                召回角色（放弃本次派遣）
              </button>
            )}
          </div>
        </motion.section>
      ) : (
        /* DISPATCH CONFIGURATION FORM */
        <section className="parchment-card rounded-2xl p-4 space-y-4">
          {/* Task Name */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B4255] mb-1.5">
              <FourPointStar className="w-3 h-3 text-[#B69457]" />
              <span>专注任务名称</span>
            </label>
            <input
              type="text"
              maxLength={40}
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="输入本次专注目标，如：深度编码、论文阅读"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#C9B387] text-sm font-medium text-[#2E3547] focus:outline-none focus:border-[#4CC2F1]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FOCUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setTaskName(preset);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[#E3D9C5] text-[#454E63] hover:bg-[#D3BC8E]/60 transition"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Teyvat Region Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B4255] mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B69457]" />
              <span>选择提瓦特探索区域</span>
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {TEYVAT_REGIONS.map((reg) => {
                const selected = regionId === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setRegionId(reg.id);
                    }}
                    className={`py-2 px-1 rounded-xl text-center border transition active:scale-95 ${
                      selected
                        ? 'bg-[#3B4255] text-[#F5DC9C] border-[#D3BC8E] shadow-md'
                        : 'bg-[#F8F4EC] text-[#4C5468] border-[#CFC2A8]'
                    }`}
                  >
                    <div
                      className="text-[10px] font-bold"
                      style={{ color: selected ? reg.accent : '#8A91A4' }}
                    >
                      {reg.elementLabel}
                    </div>
                    <div className="text-xs font-bold mt-0.5">{reg.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Companion Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B4255]">
                <Sparkles className="w-3.5 h-3.5 text-[#B69457]" />
                <span>选择随行女角色</span>
              </label>
              <span className="text-[11px] text-[#7A8194]">已解锁写真优先展示</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1.5 -mx-1 px-1">
              {companions.map((comp) => {
                const isSelected = selectedCompanion?.id === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedCompanionId(comp.id);
                    }}
                    className={`shrink-0 w-[78px] p-2 rounded-xl border text-center transition active:scale-95 ${
                      isSelected
                        ? 'bg-[#3B4255] border-[#FFB13F] text-[#F7F1E3] shadow-md'
                        : 'bg-[#F8F4EC] border-[#D3C4A8] text-[#3B4255]'
                    }`}
                  >
                    <div
                      className="w-12 h-12 mx-auto rounded-full overflow-hidden border-2 flex items-center justify-center"
                      style={{
                        borderColor: isSelected ? '#FFB13F' : comp.accent,
                        backgroundColor: comp.bg,
                      }}
                    >
                      {comp.card ? (
                        <CardArtwork card={comp.card} className="w-full h-full" />
                      ) : (
                        <span className="text-lg font-bold text-[#F7F1E3]">{comp.initial}</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-bold truncate">{comp.name}</p>
                    <p
                      className={`text-[10px] truncate ${
                        isSelected ? 'text-[#D3BC8E]' : 'text-[#7A8194]'
                      }`}
                    >
                      {comp.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration & Reward Selection */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B4255] mb-1.5">
              <FourPointStar className="w-3 h-3 text-[#B69457]" />
              <span>专注时长与原石报酬</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    mins: 25 as const,
                    label: '标准番茄钟',
                    desc: settings.dispatchDemoMode ? '演示 10 秒' : '25 分钟',
                    reward: settings.dispatchReward25,
                  },
                  {
                    mins: 50 as const,
                    label: '深度探索',
                    desc: settings.dispatchDemoMode ? '演示 10 秒' : '50 分钟',
                    reward: settings.dispatchReward50,
                  },
                ] as const
              ).map((opt) => {
                const selected = durationMinutes === opt.mins;
                return (
                  <button
                    key={opt.mins}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDurationMinutes(opt.mins);
                    }}
                    className={`p-3 rounded-xl border text-left transition active:scale-97 ${
                      selected
                        ? 'bg-[#3B4255] text-[#F7F1E3] border-[#D3BC8E] shadow-md'
                        : 'bg-[#F8F4EC] text-[#3B4255] border-[#CFC2A8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{opt.label}</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          selected ? 'text-[#4CC2F1]' : 'text-[#2C7DA0]'
                        }`}
                      >
                        {opt.desc}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-xs font-bold">
                      <PrimogemIcon className="w-4 h-4" />
                      <span className={selected ? 'text-[#F5DC9C]' : 'text-[#3B4255]'}>
                        {isPaidAvailable ? `+${opt.reward} 原石` : '0 原石（已达上限）'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {!isPaidAvailable && (
              <p className="mt-2 text-[11px] text-[#9A5B25] flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>
                  今日带薪派遣已达上限（{settings.dispatchDailyCap} 次），仍可正常开启专注计时。
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleStart()}
            className="w-full genshin-btn-gold py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              派遣 {selectedCompanion?.name ?? '角色'} 出发探索
              {settings.dispatchDemoMode ? '（10 秒演示）' : `（${durationMinutes} 分钟）`}
            </span>
          </button>
        </section>
      )}

      {/* Abandon Confirmation Modal */}
      <AnimatePresence>
        {confirmAbandon && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-4"
            onClick={() => setConfirmAbandon(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm parchment-card rounded-2xl p-5 text-center"
            >
              <AlertTriangle className="w-9 h-9 mx-auto text-[#C97A2E]" />
              <h3 className="mt-2 text-base font-bold text-[#2E3547]">确认召回探索角色？</h3>
              <p className="mt-1.5 text-xs text-[#646C7E] leading-relaxed">
                中途放弃将立即终止当前番茄钟，且不会发放本次探索的原石奖励。
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(false)}
                  className="py-2 rounded-xl text-xs font-bold bg-[#DFD5C2] text-[#464E62]"
                >
                  继续专注
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await abandonDispatch();
                    setConfirmAbandon(false);
                  }}
                  className="py-2 rounded-xl text-xs font-bold bg-[#B83B3B] text-white"
                >
                  确认召回
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
