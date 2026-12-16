import React, { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { PhotoCard } from '../../types';
import { buildPlaceholderSvgDataUrl } from '../../utils/placeholders';

interface CardArtworkProps {
  card: PhotoCard;
  locked?: boolean;
  className?: string;
  imgClassName?: string;
  showLockBadge?: boolean;
}

export const CardArtwork: React.FC<CardArtworkProps> = ({
  card,
  locked = false,
  className = '',
  imgClassName = '',
  showLockBadge = true,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!card.imageBlob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(card.imageBlob);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [card.imageBlob]);

  const src = useMemo(() => {
    if (blobUrl) return blobUrl;
    return buildPlaceholderSvgDataUrl(card);
  }, [blobUrl, card]);

  return (
    <div className={`relative overflow-hidden bg-[#1D2231] ${className}`}>
      <img
        src={src}
        alt={`${card.characterName} - ${card.title}`}
        loading="lazy"
        className={`w-full h-full object-cover transition-transform duration-300 ${
          locked ? 'blur-xl scale-110 brightness-[0.55] saturate-75 select-none pointer-events-none' : ''
        } ${imgClassName}`}
      />
      {locked && showLockBadge && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#181C2A]/35 backdrop-blur-[2px]">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center border-2 shadow-lg ${
              card.rarity === 5
                ? 'bg-[#2B2418]/85 border-[#FFB13F] text-[#FFB13F]'
                : 'bg-[#261D36]/85 border-[#A256E1] text-[#D19BFF]'
            }`}
          >
            <Lock className="w-5 h-5" />
          </div>
          <span className="mt-2 text-[11px] font-medium tracking-wider text-[#ECE5D8]/90 px-2.5 py-0.5 rounded-full bg-[#1C2130]/75 border border-[#D3BC8E]/30">
            祈愿或星辉解锁
          </span>
        </div>
      )}
    </div>
  );
};
