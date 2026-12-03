import { useState } from 'react';
import { Crosshair, Flame, Shield, Snowflake, Sparkles, Swords, Zap } from 'lucide-react';
import type { ArmorSlot, WeaponItem } from '../types/destiny.ts';

interface ItemVisualProps {
  icon?: string;
  name: string;
  kind: 'armor' | 'weapon';
  slot?: ArmorSlot;
  damageType?: WeaponItem['damageType'];
  tier: number;
  masterworked?: boolean;
  isLegacy?: boolean;
}

const DAMAGE_COLOR: Record<WeaponItem['damageType'], string> = {
  Kinetic: 'text-slate-300',
  Solar: 'text-amber-400',
  Arc: 'text-sky-400',
  Void: 'text-violet-400',
  Stasis: 'text-blue-300',
  Strand: 'text-emerald-400',
};

function DamageIcon({ type }: { type?: WeaponItem['damageType'] }) {
  const cls = `w-5 h-5 ${type ? DAMAGE_COLOR[type] : 'text-slate-300'}`;
  switch (type) {
    case 'Solar':
      return <Flame className={cls} />;
    case 'Arc':
      return <Zap className={cls} />;
    case 'Void':
      return <Sparkles className={cls} />;
    case 'Stasis':
      return <Snowflake className={cls} />;
    case 'Strand':
      return <Swords className={cls} />;
    default:
      return <Crosshair className={cls} />;
  }
}

function ArmorSlotGlyph({ slot }: { slot?: ArmorSlot }) {
  switch (slot) {
    case 'Helmet':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 13a7 7 0 0 1 14 0v4l-3 2H8l-3-2v-4Z" />
          <path d="M8 13h8" />
        </svg>
      );
    case 'Gauntlets':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M7 10V6l3-2 4 2v4l2 2v7H6v-7l1-2Z" />
          <path d="M9 12h6" />
        </svg>
      );
    case 'Chest':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 6l4-2 3 2 3-2 4 2-2 5v9H7v-9L5 6Z" />
          <path d="M12 8v8" />
        </svg>
      );
    case 'Legs':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M7 4h10l-1 16h-3l-1-9-1 9H8L7 4Z" />
        </svg>
      );
    default:
      return <Shield className="w-6 h-6 text-slate-200" />;
  }
}

export function ItemVisual({
  icon,
  name,
  kind,
  slot,
  damageType,
  tier,
  masterworked,
  isLegacy,
}: ItemVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const frameBorder = masterworked
    ? 'border-[#E5A93C]/80 shadow-[inset_0_0_0_1px_rgba(229,169,60,0.25)]'
    : tier === 5
      ? 'border-sky-400/60'
      : 'border-white/15';

  const bgGradient = isLegacy
    ? 'bg-gradient-to-br from-slate-800 to-slate-900'
    : 'bg-gradient-to-br from-[#1B2234] to-[#111520]';

  return (
    <div
      className={`relative w-14 h-14 shrink-0 rounded-md border ${frameBorder} ${bgGradient} flex items-center justify-center overflow-hidden`}
    >
      {icon && !imgFailed ? (
        <img
          src={icon}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center justify-center">
          {kind === 'armor' ? <ArmorSlotGlyph slot={slot} /> : <DamageIcon type={damageType} />}
        </div>
      )}

      {tier > 0 && (
        <span
          className={`absolute bottom-0.5 right-0.5 px-1 text-[10px] font-mono font-semibold tabular-nums rounded-sm ${
            tier === 5
              ? 'bg-[#E5A93C] text-[#0B0E14]'
              : tier === 4
                ? 'bg-sky-500/90 text-[#0B0E14]'
                : 'bg-black/75 text-slate-300'
          }`}
        >
          T{tier}
        </span>
      )}
    </div>
  );
}
