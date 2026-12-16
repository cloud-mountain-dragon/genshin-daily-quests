import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Edit3,
  Gift,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CommissionTask } from '../../types';
import { formatTimeUntilReset } from '../../utils/dateUtils';
import { FourPointStar, PrimogemIcon } from '../icons/GenshinIcons';
import { soundEngine } from '../../utils/soundEngine';

interface TaskEditorState {
  mode: 'add' | 'edit';
  taskId?: string;
  title: string;
  description: string;
  isRecurring: boolean;
}

export const CommissionsTab: React.FC = () => {
  const {
    tasks,
    profile,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    resetTodayProgress,
    claimDailyBonus,
  } = useApp();

  const [editor, setEditor] = useState<TaskEditorState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const completedCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const totalCount = tasks.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const canClaimAllClear =
    totalCount > 0 && completedCount === totalCount && !profile.dailyBonusClaimed;

  const openAdd = () => {
    soundEngine.playClick();
    setEditor({ mode: 'add', title: '', description: '', isRecurring: true });
  };

  const openEdit = (task: CommissionTask) => {
    soundEngine.playClick();
    setEditor({
      mode: 'edit',
      taskId: task.id,
      title: task.title,
      description: task.description ?? '',
      isRecurring: task.isRecurring,
    });
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || !editor.title.trim()) return;
    if (editor.mode === 'add') {
      await addTask(editor.title, editor.description, editor.isRecurring);
    } else if (editor.taskId) {
      await updateTask(editor.taskId, {
        title: editor.title,
        description: editor.description,
        isRecurring: editor.isRecurring,
      });
    }
    setEditor(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Adventure Handbook Summary Banner */}
      <section className="slate-panel rounded-2xl p-4 text-[#F5EFE2] relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-[#D3BC8E]/10 blur-2xl pointer-events-none" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#D3BC8E] font-medium">
              <FourPointStar className="w-3.5 h-3.5" />
              <span>冒险之证 · 今日委托进度</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#F9F3E5] tabular-nums">
                {completedCount} / {totalCount}
              </span>
              <span className="text-xs text-[#B9C1D4]">每完成 1 项委托即获 10 原石</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setConfirmReset(true);
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#272D3D] border border-[#D3BC8E]/40 text-[#DCD5C7] hover:border-[#D3BC8E] flex items-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置今日</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="genshin-btn-cream px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新增委托</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3.5">
          <div className="h-2 rounded-full bg-[#1C2130] overflow-hidden border border-[#D3BC8E]/25">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#4CC2F1] via-[#D3BC8E] to-[#FFB13F]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#AEB6C8]">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#D3BC8E]" />
              每日凌晨 04:00 自动刷新（{formatTimeUntilReset()}）
            </span>
            <span className="font-semibold text-[#F2DDA8]">{progressPct}%</span>
          </div>
        </div>
      </section>

      {/* Commission Cards List */}
      <section className="space-y-2.5">
        {tasks.length === 0 ? (
          <div className="parchment-card rounded-2xl p-8 text-center">
            <FourPointStar className="w-7 h-7 mx-auto text-[#D3BC8E]" />
            <p className="mt-2 text-sm font-bold text-[#3B4255]">当前没有每日委托</p>
            <p className="mt-1 text-xs text-[#6A7185]">点击右上角「新增委托」创建你的今日冒险目标</p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-4 genshin-btn-cream px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>添加第一条委托</span>
            </button>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {tasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className={`parchment-card rounded-2xl p-3.5 transition-all ${
                  task.completed ? 'opacity-85 border-[#95B89A]' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Genshin Diamond Checkbox */}
                  <button
                    type="button"
                    onClick={() => void toggleTaskComplete(task.id)}
                    aria-label={task.completed ? `取消完成 ${task.title}` : `完成委托 ${task.title}`}
                    className={`mt-0.5 w-7 h-7 rounded-lg shrink-0 flex items-center justify-center border-2 transition-all active:scale-90 ${
                      task.completed
                        ? 'bg-gradient-to-br from-[#D3BC8E] to-[#B08A47] border-[#F6E2AC] text-[#231D12] shadow-md'
                        : 'bg-[#FBF8F1] border-[#BBA57B] text-transparent hover:border-[#4CC2F1]'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>

                  {/* Task Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span
                        className={`text-sm font-bold leading-snug break-words ${
                          task.completed ? 'line-through text-[#7B8294]' : 'text-[#2E3547]'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-0.5 ${
                          task.isRecurring
                            ? 'bg-[#3B4255]/12 text-[#3B4255] border border-[#3B4255]/20'
                            : 'bg-[#4CC2F1]/18 text-[#1D6B8C] border border-[#4CC2F1]/35'
                        }`}
                      >
                        {task.isRecurring ? (
                          <>
                            <Repeat className="w-2.5 h-2.5" />
                            每日循环
                          </>
                        ) : (
                          '仅今日'
                        )}
                      </span>
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-[#676F82] leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    {/* Bottom Meta & Actions */}
                    <div className="mt-2.5 flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                          task.completed
                            ? 'bg-[#2C7A52]/12 text-[#236B46]'
                            : 'bg-[#3B4255]/8 text-[#46516B]'
                        }`}
                      >
                        <PrimogemIcon className="w-3.5 h-3.5" />
                        {task.completed ? '已获 +10 原石' : '+10 原石'}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(task)}
                          aria-label="编辑委托"
                          className="p-1.5 rounded-lg text-[#6A7185] hover:text-[#2E3547] hover:bg-[#DDD3BF]/60 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTask(task.id)}
                          aria-label="删除委托"
                          className="p-1.5 rounded-lg text-[#6A7185] hover:text-[#C53030] hover:bg-[#F5D3D3]/60 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </section>

      {/* Katheryne Full-Clear Bonus Card */}
      <section className="slate-panel rounded-2xl p-4 text-[#F5EFE2] relative overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center border-2 shrink-0 ${
                canClaimAllClear
                  ? 'bg-gradient-to-br from-[#FFB13F] to-[#D39E3B] border-[#FFF1C4] text-[#281E0F] shadow-goldGlow'
                  : 'bg-[#262C3C] border-[#D3BC8E]/40 text-[#D3BC8E]'
              }`}
            >
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F9F3E5] flex items-center gap-1.5">
                <span>凯瑟琳 · 全清委托奖励</span>
                <span className="inline-flex items-center gap-0.5 text-xs text-[#4CC2F1] font-bold">
                  <PrimogemIcon className="w-3.5 h-3.5" />
                  +20
                </span>
              </p>
              <p className="text-xs text-[#B5BDD0] mt-0.5">
                {profile.dailyBonusClaimed
                  ? '今日额外奖励已领取，明天凌晨 04:00 刷新'
                  : totalCount === 0
                    ? '添加并完成全部今日委托后即可领取'
                    : canClaimAllClear
                      ? '「向着星辰与深渊！」今日全部委托已完成，点击领奖！'
                      : `还差 ${totalCount - completedCount} 项委托即可向凯瑟琳领取额外奖励`}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canClaimAllClear}
          onClick={() => void claimDailyBonus()}
          className={`mt-3.5 w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            canClaimAllClear
              ? 'genshin-btn-gold animate-gold-shimmer'
              : profile.dailyBonusClaimed
                ? 'bg-[#2A3B36] border border-[#5AA885]/50 text-[#9FE0BE] cursor-not-allowed'
                : 'bg-[#2A3040] border border-[#555D73]/60 text-[#8D95A8] cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {profile.dailyBonusClaimed
              ? '今日全部委托奖励已领取'
              : '领取全部委托完成奖励 (+20 原石)'}
          </span>
        </button>
      </section>

      {/* Add / Edit Task Modal */}
      <AnimatePresence>
        {editor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setEditor(null)}
          >
            <motion.form
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveEditor}
              className="w-full sm:max-w-md parchment-card rounded-t-2xl sm:rounded-2xl overflow-hidden pb-safe"
            >
              <div className="px-4 py-3 bg-[#3B4255] text-[#F5EFE2] flex items-center justify-between border-b border-[#D3BC8E]/60">
                <span className="font-bold text-sm">
                  {editor.mode === 'add' ? '发布新的每日委托' : '编辑委托内容'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-[#2A3040] text-[#ECE5D8]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#3B4255] mb-1">委托名称</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={80}
                    value={editor.title}
                    onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                    placeholder="例如：背诵 30 个英语单词 / 完成算法题 2 道"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#C9B387] text-sm text-[#2E3547] focus:outline-none focus:border-[#4CC2F1]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3B4255] mb-1">
                    委托备注（可选）
                  </label>
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={editor.description}
                    onChange={(e) => setEditor({ ...editor, description: e.target.value })}
                    placeholder="写一句鼓励自己的提瓦特风味备注..."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#C9B387] text-sm text-[#2E3547] focus:outline-none focus:border-[#4CC2F1] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3B4255] mb-1.5">循环类型</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditor({ ...editor, isRecurring: true })}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                        editor.isRecurring
                          ? 'bg-[#3B4255] text-[#F5DC9C] border-[#D3BC8E]'
                          : 'bg-[#F8F4EC] text-[#5F677A] border-[#CFC1A5]'
                      }`}
                    >
                      每日固定循环
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditor({ ...editor, isRecurring: false })}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                        !editor.isRecurring
                          ? 'bg-[#3B4255] text-[#F5DC9C] border-[#D3BC8E]'
                          : 'bg-[#F8F4EC] text-[#5F677A] border-[#CFC1A5]'
                      }`}
                    >
                      仅今日一次性
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C6477] bg-[#E2D8C5]"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="genshin-btn-gold px-5 py-2 rounded-xl text-xs font-bold"
                  >
                    {editor.mode === 'add' ? '确认发布' : '保存修改'}
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {confirmReset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121622]/75 backdrop-blur-sm p-4"
            onClick={() => setConfirmReset(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm parchment-card rounded-2xl p-5 text-center"
            >
              <h3 className="text-base font-bold text-[#2E3547]">重置今日委托进度？</h3>
              <p className="mt-2 text-xs text-[#646C7E] leading-relaxed">
                所有委托将恢复为未勾选状态，凯瑟琳全清奖励将重新开放（已获得的原石不会扣除）。
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="py-2 rounded-xl text-xs font-bold bg-[#DFD5C2] text-[#464E62]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await resetTodayProgress();
                    setConfirmReset(false);
                  }}
                  className="genshin-btn-gold py-2 rounded-xl text-xs font-bold"
                >
                  确认重置
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
