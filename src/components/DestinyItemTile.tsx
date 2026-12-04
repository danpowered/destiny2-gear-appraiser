import { ArrowUpRight, Lock, Unlock } from 'lucide-react';
import type { EvaluatedArmor, EvaluatedWeapon } from '../types/destiny.ts';
import { ItemVisual } from './ItemVisual.tsx';

export type TileEntry =
  | { kind: 'armor'; item: EvaluatedArmor }
  | { kind: 'weapon'; item: EvaluatedWeapon };

interface DestinyItemTileProps {
  entry: TileEntry;
  isPinned: boolean;
  busyLock: boolean;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onHoverStart: (entry: TileEntry, rect: DOMRect) => void;
  onHoverEnd: () => void;
  onPinToggle: (entry: TileEntry, rect: DOMRect) => void;
}

export function DestinyItemTile({
  entry,
  isPinned,
  busyLock,
  onToggleLock,
  onHoverStart,
  onHoverEnd,
  onPinToggle,
}: DestinyItemTileProps) {
  const { item } = entry;
  const tier = entry.kind === 'armor' ? entry.item.armorTier : entry.item.weaponTier;
  const isLegacy = entry.kind === 'armor' && !entry.item.isArmor3;
  const isUpgrade = Boolean(item.replacesItems && item.replacesItems.length > 0);

  const subLabel =
    entry.kind === 'armor'
      ? `${entry.item.archetype} · ${entry.item.stats.total}`
      : `${entry.item.damageType} · ${entry.item.weaponType.split(' ')[0]}`;

  return (
    <div
      className={`group relative w-[88px] flex flex-col items-center p-1.5 rounded-lg border transition-colors select-none cursor-pointer ${
        isPinned
          ? 'bg-[#1D2538] border-sky-400/70'
          : 'bg-[#0B0E14]/70 border-white/[0.07] hover:bg-[#161C2C] hover:border-white/25'
      }`}
      tabIndex={0}
      role="button"
      aria-label={`${item.name} (${item.verdict})`}
      onMouseEnter={(e) => onHoverStart(entry, e.currentTarget.getBoundingClientRect())}
      onMouseLeave={onHoverEnd}
      onFocus={(e) => onHoverStart(entry, e.currentTarget.getBoundingClientRect())}
      onBlur={onHoverEnd}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPinToggle(entry, e.currentTarget.getBoundingClientRect());
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        onPinToggle(entry, e.currentTarget.getBoundingClientRect());
      }}
    >
      {/* Square Destiny Item Icon */}
      <div className="relative">
        <ItemVisual
          icon={item.icon}
          seasonIcon={item.seasonIcon}
          name={item.name}
          kind={entry.kind}
          slot={entry.kind === 'armor' ? entry.item.slot : undefined}
          damageType={entry.kind === 'weapon' ? entry.item.damageType : undefined}
          power={item.power}
          tier={tier}
          masterworked={item.masterworked}
          isLegacy={isLegacy}
          size="lg"
        />

        {/* Bottom-right: Quick Lock Toggle */}
        <button
          type="button"
          disabled={busyLock}
          aria-label={item.locked ? `Unlock ${item.name}` : `Lock ${item.name}`}
          title={item.locked ? 'Locked (click to unlock)' : 'Unlocked (click to lock)'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLock(item.instanceId, !item.locked);
          }}
          className={`absolute bottom-[3px] right-[3px] p-1 rounded-[2px] transition-opacity cursor-pointer disabled:opacity-50 ${
            item.locked
              ? 'bg-black/65 text-[#DFC463] opacity-100'
              : 'bg-black/65 text-slate-300 opacity-0 group-hover:opacity-100 hover:text-white'
          }`}
        >
          {item.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
        </button>
      </div>

      {/* Compact 2-line label underneath icon */}
      <div className="w-full mt-1.5 text-center">
        <div className="text-[11px] font-medium text-slate-200 truncate leading-tight">
          {item.name}
        </div>
        <div className="text-[10px] text-slate-400 font-mono tabular-nums truncate leading-tight mt-0.5 flex items-center justify-center gap-0.5">
          {isUpgrade && (
            <ArrowUpRight
              className="w-2.5 h-2.5 text-emerald-400 shrink-0"
              aria-label="Upgrade over existing Vault gear"
            />
          )}
          <span className="truncate">{subLabel}</span>
        </div>
      </div>
    </div>
  );
}
