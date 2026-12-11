import { Check, Lock, Unlock } from 'lucide-react';
import type { EvaluatedArmor, EvaluatedWeapon } from '../types/destiny.ts';
import { ItemVisual } from './ItemVisual.tsx';

export type TileEntry =
  | { kind: 'armor'; item: EvaluatedArmor }
  | { kind: 'weapon'; item: EvaluatedWeapon };

interface DestinyItemTileProps {
  entry: TileEntry;
  isSelected: boolean;
  busyLock: boolean;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onHoverStart: (entry: TileEntry, rect: DOMRect) => void;
  onHoverEnd: () => void;
  onToggleSelect: (instanceId: string) => void;
}

export function DestinyItemTile({
  entry,
  isSelected,
  busyLock,
  onToggleLock,
  onHoverStart,
  onHoverEnd,
  onToggleSelect,
}: DestinyItemTileProps) {
  const { item } = entry;
  const tier = entry.kind === 'armor' ? entry.item.armorTier : entry.item.weaponTier;
  const isLegacy = entry.kind === 'armor' && !entry.item.isArmor3;
  const hasRealHash = /^\d{6,}$/.test(String(item.itemHash ?? ''));
  const lightGgUrl = hasRealHash
    ? `https://www.light.gg/db/items/${item.itemHash}`
    : `https://www.light.gg/db/search?q=${encodeURIComponent(item.name)}`;

  return (
    <div
      className={`group relative shrink-0 rounded-[3px] transition-all select-none cursor-pointer ${
        isSelected
          ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0E121B]'
          : 'hover:brightness-110'
      }`}
      tabIndex={0}
      role="checkbox"
      aria-checked={isSelected}
      aria-label={`${item.name}${entry.kind === 'weapon' && entry.item.crafted ? ', Crafted' : ''} (${item.verdict}) — middle-click for light.gg`}
      onMouseEnter={(e) => onHoverStart(entry, e.currentTarget.getBoundingClientRect())}
      onMouseLeave={onHoverEnd}
      onFocus={(e) => onHoverStart(entry, e.currentTarget.getBoundingClientRect())}
      onBlur={onHoverEnd}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleSelect(item.instanceId);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        onToggleSelect(item.instanceId);
      }}
    >
      <a
        href={lightGgUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-label={`Open ${item.name} on light.gg`}
        onClick={(e) => {
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
          } else {
            e.stopPropagation();
          }
        }}
        onAuxClick={(e) => {
          e.stopPropagation();
        }}
        className={`block ${
          item.locked && !isSelected
            ? 'opacity-45 saturate-50 group-hover:opacity-75 group-hover:saturate-75 transition-all'
            : 'transition-all'
        }`}
      >
        <ItemVisual
          icon={item.icon}
          seasonIcon={item.seasonIcon}
          name={item.name}
          kind={entry.kind}
          tierType={item.tierType}
          slot={entry.kind === 'armor' ? entry.item.slot : undefined}
          damageType={entry.kind === 'weapon' ? entry.item.damageType : undefined}
          power={item.power}
          tier={tier}
          masterworked={item.masterworked}
          crafted={entry.kind === 'weapon' ? entry.item.crafted : false}
          isLegacy={isLegacy}
          size="lg"
        />
      </a>

      {/* Top-Right Selection Checkmark */}
      {isSelected && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 z-10 w-4 h-4 rounded-full bg-sky-400 text-[#0B0E14] flex items-center justify-center shadow ring-1 ring-[#0E121B]"
        >
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      )}

      {/* Subtle Bottom-Right Lock Toggle */}
      <button
        type="button"
        disabled={busyLock}
        aria-label={item.locked ? `Unlock ${item.name}` : `Lock ${item.name}`}
        title={item.locked ? 'Locked (click to unlock)' : 'Unlocked (click to lock)'}
        onClick={(e) => {
          e.stopPropagation();
          onToggleLock(item.instanceId, !item.locked);
        }}
        className={`absolute bottom-1 right-1 p-1 rounded-[2px] transition-opacity cursor-pointer disabled:opacity-50 ${
          item.locked
            ? 'bg-black/65 text-[#DFC463] opacity-100'
            : 'bg-black/65 text-slate-300 opacity-0 group-hover:opacity-100 hover:text-white'
        }`}
      >
        {item.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
      </button>
    </div>
  );
}
