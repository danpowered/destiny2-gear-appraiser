import { useState } from 'react';
import { Shield } from 'lucide-react';
import type { ArmorSlot, WeaponItem } from '../types/destiny.ts';

interface ItemVisualProps {
  icon?: string;
  seasonIcon?: string;
  name: string;
  kind: 'armor' | 'weapon';
  tierType?: 'Legendary' | 'Exotic';
  slot?: ArmorSlot;
  damageType?: WeaponItem['damageType'];
  power?: number;
  tier: number;
  masterworked?: boolean;
  crafted?: boolean;
  isLegacy?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function CraftedGlyph({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {/* Destiny 2 Shaped / Crafted Relic emblem */}
      <path
        d="M4 5.5h16l-2.4 5.2L12 19.5 6.4 10.7 4 5.5Z"
        fill="#E85A3C"
        stroke="#FFB09B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon points="12,7.8 14.8,10.8 12,14.4 9.2,10.8" fill="#1C0A07" />
    </svg>
  );
}

function DestinyElementGlyph({ type }: { type?: WeaponItem['damageType'] }) {
  switch (type) {
    case 'Void':
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Void"
        >
          <circle cx="12" cy="12" r="9.5" fill="#1E102E" fillOpacity="0.6" />
          <path
            d="M12 3.5c4.5 0 8.5 3.6 8.5 8.5 0 3.7-2.4 6.8-5.8 8 1.9-1.8 2.8-4.1 2.4-6.7-.5-3.1-3-5.2-5.9-5.2-2.6 0-4.6 1.7-4.8 4.1-.2 1.8.8 3.5 2.4 4.1-2.5-.5-4.3-2.6-4.3-5.3 0-4.2 3.3-7.5 7.5-7.5Z"
            fill="#B785F5"
          />
          <circle cx="12" cy="12.5" r="2.7" fill="#160B24" stroke="#B785F5" strokeWidth="1.4" />
        </svg>
      );
    case 'Solar':
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Solar"
        >
          <path
            d="M12.5 2.5c.6 3.2-1.8 5-1.8 7.5 0 1.4.9 2.5 2.1 2.7.5-1.5 1.8-2.7 3.2-3.3-.2 2.2 1.7 4 1.7 6.8 0 3.2-2.6 5.3-5.7 5.3S6.3 19.3 6.3 16c0-2.5 1.4-4.7 3.2-6.5.9-1 2.2-3.5 3-7Z"
            fill="#F4792B"
          />
        </svg>
      );
    case 'Arc':
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Arc"
        >
          <path
            d="M13.8 2.5 5.5 13h5.4l-1.5 8.5L18.5 10.5h-5.3l.6-8Z"
            fill="#7AD3F6"
          />
        </svg>
      );
    case 'Stasis':
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Stasis"
        >
          <polygon points="12,2.5 19.5,7.5 19.5,16.5 12,21.5 4.5,16.5 4.5,7.5" fill="#4C88DF" />
          <polygon points="12,6 16,9 16,15 12,18 8,15 8,9" fill="#182C54" />
        </svg>
      );
    case 'Strand':
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Strand"
        >
          <path
            d="M5 17c3.5-7 5-10 7-10s3.5 3 7 10M7.5 19.5c2.2-4.5 3.3-6.5 4.5-6.5s2.3 2 4.5 6.5"
            stroke="#3CD578"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
          fill="none"
          aria-label="Kinetic"
        >
          <polygon points="12,3 15,9 21,12 15,15 12,21 9,15 3,12 9,9" fill="#E2E8F0" />
        </svg>
      );
  }
}

function SeasonWatermarkFallback() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[18px] h-[18px] text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M3 4.5c2.2 1.2 4 2.8 5 4.9V5.8L12 3.5l4 2.3v3.6c1-2.1 2.8-3.7 5-4.9-.5 4-2.1 7.3-4.6 9.6-.9.8-1.4 1.8-1.4 3l-3 2.4-3-2.4c0-1.2-.5-2.2-1.4-3C5.1 11.8 3.5 8.5 3 4.5Zm9 3.1a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Z" />
      <path d="M5.5 17.5c1.8 2 4.1 3 6.5 3s4.7-1 6.5-3l-1.5-1.2c-1.4 1.4-3.1 2.1-5 2.1s-3.6-.7-5-2.1L5.5 17.5Z" />
    </svg>
  );
}

function ArmorSlotGlyph({ slot }: { slot?: ArmorSlot }) {
  switch (slot) {
    case 'Helmet':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 text-slate-200/85" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 13a7 7 0 0 1 14 0v4l-3 2H8l-3-2v-4Z" />
          <path d="M8 13h8" />
        </svg>
      );
    case 'Gauntlets':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 text-slate-200/85" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M7 10V6l3-2 4 2v4l2 2v7H6v-7l1-2Z" />
          <path d="M9 12h6" />
        </svg>
      );
    case 'Chest':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 text-slate-200/85" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 6l4-2 3 2 3-2 4 2-2 5v9H7v-9L5 6Z" />
          <path d="M12 8v8" />
        </svg>
      );
    case 'Legs':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 text-slate-200/85" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M7 4h10l-1 16h-3l-1-9-1 9H8L7 4Z" />
        </svg>
      );
    default:
      return <Shield className="w-7 h-7 text-slate-200/85" />;
  }
}

export function getTierDiamondColor(tier: number): string {
  if (tier <= 2) return '#9CA3AF';
  if (tier === 3) return '#C084FC';
  return '#DFC463';
}

export function ItemVisual({
  icon,
  seasonIcon,
  name,
  kind,
  tierType,
  slot,
  damageType,
  power,
  tier,
  masterworked,
  crafted,
  isLegacy,
  size = 'lg',
}: ItemVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [seasonFailed, setSeasonFailed] = useState(false);

  const isExotic = tierType === 'Exotic';

  const frameBorder = isExotic
    ? masterworked
      ? 'border-2 border-[#F5DC56] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.45)]'
      : 'border border-[#E5C158]/80 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.45)]'
    : masterworked
      ? 'border-2 border-[#DFC463] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.45)]'
      : 'border border-white/30 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.45)]';

  const bgGradient = isExotic
    ? 'bg-gradient-to-br from-[#CEAE33] via-[#9E7C1E] to-[#4E3B0C]'
    : isLegacy
      ? 'bg-gradient-to-br from-[#2B3344] via-[#1C222E] to-[#11151D]'
      : 'bg-gradient-to-br from-[#412657] via-[#2B193A] to-[#171022]';

  const sizeClass =
    size === 'lg' ? 'w-[92px] h-[92px]' : size === 'sm' ? 'w-12 h-12' : 'w-14 h-14';

  const clampedTier = isExotic ? 0 : Math.max(0, Math.min(5, Math.round(tier)));

  return (
    <div
      className={`relative ${sizeClass} shrink-0 rounded-[2px] ${frameBorder} ${bgGradient} overflow-hidden select-none`}
    >
      {/* Item Artwork / Fallback Slot Silhouette */}
      {icon && !imgFailed ? (
        <img
          src={icon}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center pl-5 pt-2.5">
          {kind === 'armor' ? (
            <ArmorSlotGlyph slot={slot} />
          ) : (
            <div className="w-9 h-9 rounded-sm border border-white/15 bg-black/25 flex items-center justify-center">
              <DestinyElementGlyph type={damageType} />
            </div>
          )}
        </div>
      )}

      {/* Season Watermark Full-Tile Overlay (Bungie iconWatermark is a 96x96 overlay with the crest & corner gradient in top-left) */}
      {seasonIcon && !seasonFailed && (
        <img
          src={seasonIcon}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setSeasonFailed(true)}
          className="absolute inset-0 z-[1] w-full h-full object-cover pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
        />
      )}

      {/* Left Translucent Strip Background (behind season watermark so it never dims the origin crest) */}
      <div className="absolute inset-y-0 left-0 w-[24px] z-0 bg-black/45 pointer-events-none" />

      {/* Left Foreground Column: Fallback Season Badge + Tier Diamonds (above watermark gradient) */}
      <div
        className={`absolute inset-y-0 left-0 w-[24px] z-[2] flex flex-col items-center pointer-events-none ${
          seasonIcon && !seasonFailed ? 'pt-[26px]' : 'pt-[4px]'
        }`}
      >
        {(!seasonIcon || seasonFailed) && <SeasonWatermarkFallback />}

        {clampedTier > 0 && (
          <div className="mt-[4px] flex flex-col items-center gap-[3px]">
            {Array.from({ length: clampedTier }).map((_, idx) => (
              <svg
                key={idx}
                viewBox="0 0 10 10"
                className="w-[9px] h-[9px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
                aria-hidden="true"
              >
                <polygon points="5,0.4 9.6,5 5,9.6 0.4,5" fill={getTierDiamondColor(clampedTier)} />
              </svg>
            ))}
          </div>
        )}
      </div>

      {/* Top-Right: Power Level */}
      {typeof power === 'number' && power > 0 && (
        <span
          className={`absolute top-[3px] right-[5px] z-[2] font-sans font-bold leading-none text-white tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none ${
            power >= 1000 ? 'text-[14px]' : 'text-[17px]'
          }`}
        >
          {power}
        </span>
      )}

      {/* Middle-Right (Weapons): Damage Element Icon */}
      {kind === 'weapon' && damageType && (
        <div className="absolute top-[25px] right-[5px] z-[2] pointer-events-none">
          <DestinyElementGlyph type={damageType} />
        </div>
      )}

      {/* Bottom-Left (next to diamond strip): Crafted / Shaped Weapon Badge */}
      {kind === 'weapon' && crafted && (
        <div
          title="Crafted Weapon"
          aria-label="Crafted Weapon"
          className={`absolute z-[2] inline-flex items-center justify-center rounded-[2px] bg-[#1A0B08]/90 border border-[#EA5B3E]/85 shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none ${
            size === 'lg'
              ? 'bottom-[4px] left-[27px] w-[18px] h-[18px]'
              : 'bottom-[2px] left-[2px] w-[14px] h-[14px]'
          }`}
        >
          <CraftedGlyph className={size === 'lg' ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5'} />
        </div>
      )}
    </div>
  );
}
