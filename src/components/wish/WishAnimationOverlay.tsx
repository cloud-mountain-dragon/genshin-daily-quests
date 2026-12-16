import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Download, FastForward, Sparkles, X } from 'lucide-react';
import { WishSessionState } from '../../context/AppContext';
import { PhotoCard, Rarity } from '../../types';
import { soundEngine } from '../../utils/soundEngine';
import { CardArtwork } from '../common/CardArtwork';
import { FourPointStar, RarityStars, StarglitterIcon } from '../icons/GenshinIcons';
import { downloadCardImage } from '../../utils/imageUtils';

interface WishAnimationOverlayProps {
  session: WishSessionState | null;
  onClose: () => void;
}

type Phase = 'meteor' | 'reveal' | 'summary';

function getRarityPalette(rarity: Rarity) {
  if (rarity === 5) {
    return {
      core: '#FFF8D6',
      glow: '#FFB13F',
      trail: '#FFCF6E',
      ring: 'border-[#FFB13F] shadow-goldGlow',
      bgGlow: 'radial-gradient(circle, rgba(255,177,63,0.45) 0%, rgba(255,177,63,0.08) 55%, transparent 75%)',
      label: '五星金色传说',
    };
  }
  if (rarity === 4) {
    return {
      core: '#F4E3FF',
      glow: '#A256E1',
      trail: '#CA8BFF',
      ring: 'border-[#A256E1] shadow-purpleGlow',
      bgGlow: 'radial-gradient(circle, rgba(162,86,225,0.45) 0%, rgba(162,86,225,0.08) 55%, transparent 75%)',
      label: '四星紫色史诗',
    };
  }
  return {
    core: '#E0EEFF',
    glow: '#4E7CFF',
    trail: '#7BA5FF',
    ring: 'border-[#4E7CFF] shadow-cyanGlow',
    bgGlow: 'radial-gradient(circle, rgba(78,124,255,0.42) 0%, rgba(78,124,255,0.06) 55%, transparent 75%)',
    label: '三星星光赠礼',
  };
}

export const WishAnimationOverlay: React.FC<WishAnimationOverlayProps> = ({
  session,
  onClose,
}) => {
  const [phase, setPhase] = useState<Phase>('meteor');
  const [bursting, setBursting] = useState(false);
  const [revealIndex, setRevealIndex] = useState(0);
  const [previewCard, setPreviewCard] = useState<PhotoCard | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const palette = useMemo(
    () => getRarityPalette(session?.highestRarity ?? 3),
    [session?.highestRarity]
  );

  // Start meteor animation & strictly synced Web Audio sound sequence
  useEffect(() => {
    if (!session) return;
    setPhase('meteor');
    setBursting(false);
    setRevealIndex(0);
    setPreviewCard(null);

    soundEngine.playWishMeteor();

    const burstTimer = window.setTimeout(() => {
      setBursting(true);
      if (session.highestRarity === 5) {
        soundEngine.playWishReveal5();
      } else if (session.highestRarity === 4) {
        soundEngine.playWishReveal4();
      } else {
        soundEngine.playWishReveal3();
      }
    }, 1150);

    const endTimer = window.setTimeout(
      () => {
        setPhase('reveal');
      },
      session.highestRarity === 5 ? 1950 : 1700
    );

    return () => {
      window.clearTimeout(burstTimer);
      window.clearTimeout(endTimer);
    };
  }, [session]);

  // Starlit night-sky & meteor particle Canvas during meteor phase
  useEffect(() => {
    if (!session || phase !== 'meteor') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const w = () => window.innerWidth;
    const h = () => window.innerHeight;

    const stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * w(),
      y: Math.random() * h(),
      r: Math.random() * 1.6 + 0.4,
      twinkle: Math.random() * Math.PI * 2,
    }));

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      color: string;
    }

    const particles: Particle[] = [];
    const startTs = performance.now();
    let rafId = 0;
    let burstSpawned = false;

    const render = (now: number) => {
      const elapsed = now - startTs;
      const cw = w();
      const ch = h();

      // Deep night sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
      skyGrad.addColorStop(0, '#090D1C');
      skyGrad.addColorStop(0.55, '#121933');
      skyGrad.addColorStop(1, '#1C2240');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Twinkling background stars
      for (const s of stars) {
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(now * 0.002 + s.twinkle));
        ctx.fillStyle = `rgba(240, 245, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Meteor flight progress (0 -> 1 over 1150ms)
      const t = Math.min(1, elapsed / 1150);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const startX = cw * 0.12;
      const startY = ch * 0.12;
      const endX = cw * 0.52;
      const endY = ch * 0.5;
      const mx = startX + (endX - startX) * eased;
      const my = startY + (endY - startY) * eased + Math.sin(t * Math.PI) * -42;

      if (t < 1) {
        // Spawn trail sparkles
        for (let i = 0; i < 4; i++) {
          particles.push({
            x: mx + (Math.random() - 0.5) * 14,
            y: my + (Math.random() - 0.5) * 14,
            vx: -1.4 - Math.random() * 2.2,
            vy: -0.9 - Math.random() * 1.8,
            life: 0,
            maxLife: 320 + Math.random() * 340,
            size: Math.random() * 3.4 + 1.2,
            color: i % 2 === 0 ? palette.glow : palette.core,
          });
        }

        // Long glowing comet tail
        const tailGrad = ctx.createLinearGradient(mx - 190, my - 130, mx, my);
        tailGrad.addColorStop(0, 'rgba(255,255,255,0)');
        tailGrad.addColorStop(0.65, `${palette.glow}88`);
        tailGrad.addColorStop(1, palette.core);
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = session.highestRarity === 5 ? 9 : 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx - 190 * Math.min(1, t * 2.2), my - 130 * Math.min(1, t * 2.2));
        ctx.lineTo(mx, my);
        ctx.stroke();

        // Meteor head halo
        const halo = ctx.createRadialGradient(mx, my, 2, mx, my, 44);
        halo.addColorStop(0, '#FFFFFF');
        halo.addColorStop(0.32, palette.trail);
        halo.addColorStop(0.7, `${palette.glow}44`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(mx, my, 44, 0, Math.PI * 2);
        ctx.fill();
      } else if (!burstSpawned) {
        burstSpawned = true;
        const burstCount = session.highestRarity === 5 ? 85 : session.highestRarity === 4 ? 55 : 32;
        for (let i = 0; i < burstCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2.2 + Math.random() * (session.highestRarity === 5 ? 9.5 : 6.5);
          particles.push({
            x: endX,
            y: endY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 500 + Math.random() * 500,
            size: Math.random() * 4.5 + 1.5,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? palette.glow : palette.trail,
          });
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 16;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [session, phase, palette]);

  if (!session) return null;

  const currentPull = session.results[revealIndex];
  const totalStarglitter = session.results.reduce(
    (sum, r) => sum + r.record.starglitterAwarded,
    0
  );

  const handleSkipMeteor = () => {
    soundEngine.fadeOutWishSounds(0.14);
    soundEngine.playClick();
    if (session.count === 10) {
      setPhase('summary');
    } else {
      setPhase('reveal');
    }
  };

  const handleSkipToSummary = () => {
    soundEngine.fadeOutWishSounds(0.12);
    soundEngine.playClick();
    setPhase('summary');
  };

  const handleAdvanceReveal = () => {
    if (session.count === 1) {
      soundEngine.playClick();
      onClose();
      return;
    }

    if (revealIndex + 1 < session.results.length) {
      const nextIdx = revealIndex + 1;
      setRevealIndex(nextIdx);
      const nextRarity = session.results[nextIdx].record.rarity;
      if (nextRarity === 5) {
        soundEngine.playWishReveal5();
      } else if (nextRarity === 4) {
        soundEngine.playWishReveal4();
      } else {
        soundEngine.playClick();
      }
    } else {
      soundEngine.playClick();
      setPhase('summary');
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#0B0F1E] text-[#F7F1E3] flex flex-col overflow-hidden"
      >
        {/* PHASE 1: METEOR ANIMATION */}
        {phase === 'meteor' && (
          <div className="relative w-full h-full flex items-center justify-center">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

            {/* Flash Burst Overlay */}
            <AnimatePresence>
              {bursting && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.3 }}
                  animate={{ opacity: [0, 0.95, 0.25], scale: [0.3, 1.8, 2.4] }}
                  transition={{ duration: 0.72, ease: 'easeOut' }}
                  className="pointer-events-none absolute w-80 h-80 rounded-full"
                  style={{
                    background: `radial-gradient(circle, #FFFFFF 0%, ${palette.trail} 32%, ${palette.glow} 60%, transparent 78%)`,
                  }}
                />
              )}
            </AnimatePresence>

            {/* Rarity Callout on Burst */}
            {bursting && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="relative z-10 text-center pointer-events-none"
              >
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#13182B]/75 border border-[#D3BC8E]/60 backdrop-blur-md">
                  <Sparkles className="w-4 h-4" style={{ color: palette.glow }} />
                  <span className="text-sm font-bold tracking-widest">{palette.label}</span>
                </div>
              </motion.div>
            )}

            {/* Top-Right Skip Button */}
            <button
              type="button"
              onClick={handleSkipMeteor}
              className="absolute top-4 right-4 pt-safe z-20 px-4 py-1.5 rounded-full bg-[#1C2235]/80 border border-[#D3BC8E]/55 text-xs font-bold text-[#F5EFE2] hover:bg-[#2C344E] flex items-center gap-1 active:scale-95 transition"
            >
              <span>跳过</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* PHASE 2: SINGLE / STEP-BY-STEP CARD FLIP REVEAL */}
        {phase === 'reveal' && currentPull && (
          <div
            className="relative flex-1 flex flex-col items-center justify-between px-4 py-6 pt-safe pb-safe cursor-pointer select-none"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #242B47 0%, #111526 62%, #090C18 100%)',
            }}
            onClick={handleAdvanceReveal}
          >
            {/* Top Bar */}
            <div className="w-full max-w-md flex items-center justify-between">
              <div className="text-xs font-semibold text-[#D3BC8E] flex items-center gap-1.5">
                <FourPointStar className="w-3.5 h-3.5" />
                <span>
                  {session.count === 10
                    ? `祈愿揭晓 ${revealIndex + 1} / ${session.results.length}`
                    : '祈愿结果'}
                </span>
              </div>
              {session.count === 10 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSkipToSummary();
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#1D2337]/85 border border-[#D3BC8E]/55 text-xs font-bold text-[#F5EFE2] flex items-center gap-1"
                >
                  <span>跳过至总览</span>
                  <FastForward className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Center Card Reveal */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPull.record.id}
                initial={{ opacity: 0, rotateY: -65, scale: 0.85 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="relative w-full max-w-[300px] sm:max-w-[320px] flex flex-col items-center"
              >
                {/* Radial Glow */}
                <div
                  className="absolute -inset-12 rounded-full pointer-events-none blur-xl"
                  style={{ background: getRarityPalette(currentPull.record.rarity).bgGlow }}
                />

                {currentPull.card ? (
                  <div
                    className={`relative w-full aspect-[3/4.1] rounded-2xl overflow-hidden border-2 ${
                      getRarityPalette(currentPull.record.rarity).ring
                    }`}
                  >
                    <CardArtwork card={currentPull.card} className="w-full h-full" />

                    {/* NEW! Golden Badge */}
                    {currentPull.record.isNew && (
                      <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFB13F] to-[#FFE28A] text-[#281E0E] text-xs font-extrabold tracking-wider shadow-lg">
                        NEW!
                      </div>
                    )}

                    {/* Duplicate Starglitter Conversion Badge */}
                    {currentPull.record.isDuplicate && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#1C2130]/90 border border-[#F2DDA8] text-[#F5DC9C] text-[11px] font-bold flex items-center gap-1">
                        <StarglitterIcon className="w-3.5 h-3.5" />
                        <span>已拥有 · 转化 +{currentPull.record.starglitterAwarded} 星辉</span>
                      </div>
                    )}

                    {/* Bottom Info Overlay */}
                    <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#101423]/95 via-[#101423]/75 to-transparent">
                      <RarityStars rarity={currentPull.record.rarity} size="md" />
                      <h3 className="text-xl font-bold text-[#FFF9EC] mt-0.5">
                        {currentPull.card.characterName}
                      </h3>
                      <p className="text-xs text-[#D3BC8E] truncate">
                        「{currentPull.card.title}」
                      </p>
                    </div>
                  </div>
                ) : (
                  /* 3★ Starglitter Card */
                  <div className="relative w-full aspect-[3/4.1] rounded-2xl border-2 border-[#4E7CFF] shadow-cyanGlow bg-gradient-to-b from-[#1C2A52] via-[#1B2340] to-[#12162A] p-6 flex flex-col items-center justify-center text-center">
                    <div className="w-24 h-24 rounded-full bg-[#4E7CFF]/20 border border-[#7BA5FF]/60 flex items-center justify-center shadow-lg">
                      <StarglitterIcon className="w-14 h-14" />
                    </div>
                    <div className="mt-5">
                      <RarityStars rarity={currentPull.record.rarity} size="md" />
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#F5F8FF]">
                      {currentPull.record.itemName}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B0C4E8] leading-relaxed">
                      集齐指定数量无主的星辉，可在「星辉兑换所」直接解锁任意未拥有的珍藏写真。
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Bottom Prompt */}
            <div className="w-full max-w-md text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdvanceReveal();
                }}
                className="genshin-btn-cream px-6 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>
                  {session.count === 1
                    ? '收入图鉴'
                    : revealIndex + 1 < session.results.length
                      ? '点击翻开下一张'
                      : '查看十连总览'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: 10-PULL RESPONSIVE 2x5 SUMMARY WALL */}
        {phase === 'summary' && (
          <div
            className="flex-1 flex flex-col px-3 sm:px-6 py-4 pt-safe pb-safe overflow-y-auto"
            style={{
              background:
                'radial-gradient(circle at 50% 20%, #242C48 0%, #13182A 65%, #0A0E1B 100%)',
            }}
          >
            <div className="max-w-4xl w-full mx-auto flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#F8F2E4] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FFB13F]" />
                  <span>十连祈愿结果总览</span>
                </h2>
                {totalStarglitter > 0 && (
                  <p className="text-xs text-[#D3BC8E] mt-0.5 flex items-center gap-1">
                    <span>本次共获得无主的星辉</span>
                    <StarglitterIcon className="w-3.5 h-3.5 inline" />
                    <span className="font-bold text-[#FFE19C]">+{totalStarglitter}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="genshin-btn-gold px-4 py-1.5 rounded-full text-xs font-bold"
              >
                确认关闭
              </button>
            </div>

            {/* 2x5 on Mobile Portrait, 5x2 on Desktop */}
            <div className="max-w-4xl w-full mx-auto grid grid-cols-2 sm:grid-cols-5 gap-2.5 my-auto py-1">
              {session.results.map((item, idx) => {
                const pal = getRarityPalette(item.record.rarity);
                return (
                  <motion.div
                    key={item.record.id}
                    initial={{ opacity: 0, y: 16, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => {
                      if (item.card) {
                        soundEngine.playClick();
                        setPreviewCard(item.card);
                      }
                    }}
                    className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 ${pal.ring} ${
                      item.card ? 'cursor-pointer active:scale-97 transition-transform' : ''
                    }`}
                  >
                    {item.card ? (
                      <CardArtwork card={item.card} className="w-full h-full" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-b from-[#1D2B54] to-[#12172B] flex flex-col items-center justify-center p-2 text-center">
                        <StarglitterIcon className="w-10 h-10 mb-2" />
                        <p className="text-xs font-bold text-[#DCE8FF]">无主的星辉 ×5</p>
                      </div>
                    )}

                    {item.record.isNew && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-[#FFB13F] to-[#FFE28A] text-[#281E0E] text-[10px] font-extrabold shadow">
                        NEW!
                      </span>
                    )}

                    {item.record.isDuplicate && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#1C2130]/90 border border-[#D3BC8E]/70 text-[#F5DC9C] text-[10px] font-bold">
                        +{item.record.starglitterAwarded}星辉
                      </span>
                    )}

                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-[#0D111E]/95 via-[#0D111E]/70 to-transparent">
                      <RarityStars rarity={item.record.rarity} size="sm" />
                      <p className="text-xs font-bold text-[#F7F1E3] truncate">
                        {item.card ? item.card.characterName : '陪伴券'}
                      </p>
                      <p className="text-[10px] text-[#C8D0E0] truncate">
                        {item.card ? item.card.title : '无主的星辉 ×5'}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Fullscreen Preview Modal inside Wish Summary */}
        <AnimatePresence>
          {previewCard && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewCard(null)}
              className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm flex flex-col items-center gap-3"
              >
                <div className="w-full flex items-center justify-between">
                  <div>
                    <RarityStars rarity={previewCard.rarity} size="md" />
                    <h3 className="text-base font-bold text-[#FFF9EC]">
                      {previewCard.characterName} · {previewCard.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewCard(null)}
                    className="w-8 h-8 rounded-full bg-[#2A3040] flex items-center justify-center text-[#ECE5D8]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="w-full aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[#D3BC8E]">
                  <CardArtwork card={previewCard} className="w-full h-full" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    downloadCardImage(previewCard);
                  }}
                  className="genshin-btn-cream px-5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>下载高清原图</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
};
