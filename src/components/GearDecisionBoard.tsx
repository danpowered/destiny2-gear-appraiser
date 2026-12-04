import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  EvaluatedArmor,
  EvaluatedWeapon,
} from '../types/destiny.ts';
import { DestinyItemTile, type TileEntry } from './DestinyItemTile.tsx';
import { DestinyTooltip } from './DestinyTooltip.tsx';

interface GearDecisionBoardProps {
  weapons: EvaluatedWeapon[];
  armor: EvaluatedArmor[];
  allWeapons: EvaluatedWeapon[];
  allArmor: EvaluatedArmor[];
  busyLockIds: Set<string>;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onBatchLock?: (items: Array<{ instanceId: string; nextLocked: boolean }>) => Promise<void>;
  batchBusy?: boolean;
  emptyWeaponsMessage?: string;
  emptyArmorMessage?: string;
}

interface ActiveTooltipState {
  entry: TileEntry;
  rect: DOMRect;
}

type ItemLocation = 'Postmaster' | 'Inventory' | 'Equipped' | 'Vault';

const LOCATION_SUBCATEGORIES: Array<{
  id: ItemLocation;
  label: string;
  dotClass: string;
  textClass: string;
}> = [
  { id: 'Postmaster', label: 'Postmaster', dotClass: 'bg-[#E5A93C]', textClass: 'text-[#E5A93C]' },
  { id: 'Inventory', label: 'Inventory', dotClass: 'bg-sky-400', textClass: 'text-sky-300' },
  { id: 'Equipped', label: 'Equipped', dotClass: 'bg-emerald-400', textClass: 'text-emerald-300' },
  { id: 'Vault', label: 'Vault', dotClass: 'bg-slate-400', textClass: 'text-slate-300' },
];

function groupByLocation<T extends { location: ItemLocation }>(items: T[]) {
  return LOCATION_SUBCATEGORIES.map((loc) => ({
    ...loc,
    items: items.filter((item) => item.location === loc.id),
  })).filter((sub) => sub.items.length > 0);
}

export function GearDecisionBoard({
  weapons,
  armor,
  allWeapons,
  allArmor,
  busyLockIds,
  onToggleLock,
  onBatchLock,
  batchBusy = false,
  emptyWeaponsMessage = 'No weapons match your active filters.',
  emptyArmorMessage = 'No armor pieces match your active filters.',
}: GearDecisionBoardProps) {
  const [tooltip, setTooltip] = useState<ActiveTooltipState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const hoverCloseTimer = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };

  // Escape clears current selection
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIds(new Set());
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIds.size]);

  // Keep hovered tooltip item fresh after lock/mode updates
  const activeTooltipEntry = useMemo<TileEntry | null>(() => {
    if (!tooltip) return null;
    if (tooltip.entry.kind === 'armor') {
      const fresh = armor.find((a) => a.instanceId === tooltip.entry.item.instanceId)
        ?? allArmor.find((a) => a.instanceId === tooltip.entry.item.instanceId);
      return fresh ? { kind: 'armor', item: fresh } : tooltip.entry;
    }
    const fresh = weapons.find((w) => w.instanceId === tooltip.entry.item.instanceId)
      ?? allWeapons.find((w) => w.instanceId === tooltip.entry.item.instanceId);
    return fresh ? { kind: 'weapon', item: fresh } : tooltip.entry;
  }, [tooltip, armor, weapons, allArmor, allWeapons]);

  const handleHoverStart = (entry: TileEntry, rect: DOMRect) => {
    clearHoverTimer();
    setTooltip({ entry, rect });
  };

  const handleHoverEnd = () => {
    clearHoverTimer();
    hoverCloseTimer.current = window.setTimeout(() => {
      setTooltip(null);
    }, 60);
  };

  const handleToggleSelect = (instanceId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(instanceId)) {
        next.delete(instanceId);
      } else {
        next.add(instanceId);
      }
      return next;
    });
  };

  const handleSelectGroup = (ids: string[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  };

  const handleClearGroup = (ids: string[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  };

  const handleApplyBatch = async (items: Array<{ instanceId: string; nextLocked: boolean }>) => {
    if (!onBatchLock || items.length === 0) return;
    await onBatchLock(items);
    handleClearGroup(items.map((i) => i.instanceId));
  };

  const weaponGroups = useMemo(() => {
    const keep = weapons.filter((w) => w.verdictCategory === 'keep');
    const review = weapons.filter((w) => w.verdictCategory === 'review');
    const shard = weapons.filter((w) => w.verdictCategory === 'shard');
    return [
      {
        id: 'keep',
        title: 'Keep',
        accent: 'text-emerald-400',
        border: 'border-emerald-500/25',
        icon: CheckCircle2,
        items: keep,
        locations: groupByLocation(keep),
        unlockedCount: keep.filter((i) => !i.locked).length,
        lockedCount: keep.filter((i) => i.locked).length,
      },
      {
        id: 'review',
        title: 'Needs Review',
        accent: 'text-amber-400',
        border: 'border-amber-500/25',
        icon: HelpCircle,
        items: review,
        locations: groupByLocation(review),
        unlockedCount: review.filter((i) => !i.locked).length,
        lockedCount: review.filter((i) => i.locked).length,
      },
      {
        id: 'shard',
        title: 'Safe to Dismantle',
        accent: 'text-rose-400',
        border: 'border-rose-500/25',
        icon: Trash2,
        items: shard,
        locations: groupByLocation(shard),
        unlockedCount: shard.filter((i) => !i.locked).length,
        lockedCount: shard.filter((i) => i.locked).length,
      },
    ].filter((g) => g.items.length > 0);
  }, [weapons]);

  const armorGroups = useMemo(() => {
    const keep = armor.filter((a) => a.verdictCategory === 'keep');
    const review = armor.filter((a) => a.verdictCategory === 'review');
    const shard = armor.filter((a) => a.verdictCategory === 'shard');
    const legacy = armor.filter((a) => a.verdictCategory === 'legacy');
    return [
      {
        id: 'keep',
        title: 'Keep',
        accent: 'text-emerald-400',
        border: 'border-emerald-500/25',
        icon: CheckCircle2,
        items: keep,
        locations: groupByLocation(keep),
        unlockedCount: keep.filter((i) => !i.locked).length,
        lockedCount: keep.filter((i) => i.locked).length,
      },
      {
        id: 'review',
        title: 'Needs Review',
        accent: 'text-sky-400',
        border: 'border-sky-500/25',
        icon: HelpCircle,
        items: review,
        locations: groupByLocation(review),
        unlockedCount: review.filter((i) => !i.locked).length,
        lockedCount: review.filter((i) => i.locked).length,
      },
      {
        id: 'shard',
        title: 'Safe to Dismantle',
        accent: 'text-rose-400',
        border: 'border-rose-500/25',
        icon: Trash2,
        items: shard,
        locations: groupByLocation(shard),
        unlockedCount: shard.filter((i) => !i.locked).length,
        lockedCount: shard.filter((i) => i.locked).length,
      },
      {
        id: 'legacy',
        title: 'Legacy 2.0 — Safe to Shard',
        accent: 'text-amber-400',
        border: 'border-amber-500/25',
        icon: ShieldAlert,
        items: legacy,
        locations: groupByLocation(legacy),
        unlockedCount: legacy.filter((i) => !i.locked).length,
        lockedCount: legacy.filter((i) => i.locked).length,
      },
    ].filter((g) => g.items.length > 0);
  }, [armor]);

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* LEFT COLUMN: WEAPONS */}
        <section className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-sky-400" />
              <h2 className="font-display text-base font-bold text-white">Weapons</h2>
              <span className="px-2 py-0.5 text-xs font-mono bg-white/[0.06] text-slate-300 rounded tabular-nums">
                {weapons.length}
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Hover to inspect · Click to select</span>
          </div>

          {weaponGroups.length > 0 ? (
            <div className="space-y-4">
              {weaponGroups.map((group) => {
                const Icon = group.icon;
                const selectedInGroup = group.items.filter((i) => selectedIds.has(i.instanceId));
                const selectedUnlocked = selectedInGroup.filter((i) => !i.locked);
                const selectedLocked = selectedInGroup.filter((i) => i.locked);

                return (
                  <div
                    key={group.id}
                    className={`rounded-lg border ${group.border} bg-[#0E121B] p-3 space-y-3`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${group.accent}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{group.title}</span>
                        <span className="font-mono text-slate-400 font-normal tabular-nums">
                          ({group.items.length})
                        </span>
                      </div>

                      {onBatchLock && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {selectedInGroup.length > 0 ? (
                            <>
                              {selectedUnlocked.length > 0 && (
                                <button
                                  type="button"
                                  disabled={batchBusy}
                                  onClick={() =>
                                    handleApplyBatch(
                                      selectedUnlocked.map((i) => ({
                                        instanceId: i.instanceId,
                                        nextLocked: true,
                                      }))
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 rounded hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Lock selection ({selectedUnlocked.length})</span>
                                </button>
                              )}
                              {selectedLocked.length > 0 && (
                                <button
                                  type="button"
                                  disabled={batchBusy}
                                  onClick={() =>
                                    handleApplyBatch(
                                      selectedLocked.map((i) => ({
                                        instanceId: i.instanceId,
                                        nextLocked: false,
                                      }))
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                                >
                                  <Unlock className="w-2.5 h-2.5" />
                                  <span>Unlock selection ({selectedLocked.length})</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleClearGroup(selectedInGroup.map((i) => i.instanceId))
                                }
                                className="px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                              >
                                Clear
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectGroup(group.items.map((i) => i.instanceId))
                              }
                              className="px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                            >
                              Select all
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {group.locations.map((loc) => (
                        <div key={loc.id} className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium border-b border-white/[0.06] pb-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${loc.dotClass}`} />
                            <span className={loc.textClass}>{loc.label}</span>
                            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                              ({loc.items.length})
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {loc.items.map((w) => (
                              <DestinyItemTile
                                key={w.instanceId}
                                entry={{ kind: 'weapon', item: w }}
                                isSelected={selectedIds.has(w.instanceId)}
                                busyLock={busyLockIds.has(w.instanceId)}
                                onToggleLock={onToggleLock}
                                onHoverStart={handleHoverStart}
                                onHoverEnd={handleHoverEnd}
                                onToggleSelect={handleToggleSelect}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">{emptyWeaponsMessage}</p>
          )}
        </section>

        {/* RIGHT COLUMN: ARMOR */}
        <section className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="font-display text-base font-bold text-white">Armor</h2>
              <span className="px-2 py-0.5 text-xs font-mono bg-white/[0.06] text-slate-300 rounded tabular-nums">
                {armor.length}
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Hover to compare · Click to select</span>
          </div>

          {armorGroups.length > 0 ? (
            <div className="space-y-4">
              {armorGroups.map((group) => {
                const Icon = group.icon;
                const selectedInGroup = group.items.filter((i) => selectedIds.has(i.instanceId));
                const selectedUnlocked = selectedInGroup.filter((i) => !i.locked);
                const selectedLocked = selectedInGroup.filter((i) => i.locked);

                return (
                  <div
                    key={group.id}
                    className={`rounded-lg border ${group.border} bg-[#0E121B] p-3 space-y-3`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${group.accent}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{group.title}</span>
                        <span className="font-mono text-slate-400 font-normal tabular-nums">
                          ({group.items.length})
                        </span>
                      </div>

                      {onBatchLock && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {selectedInGroup.length > 0 ? (
                            <>
                              {selectedUnlocked.length > 0 && (
                                <button
                                  type="button"
                                  disabled={batchBusy}
                                  onClick={() =>
                                    handleApplyBatch(
                                      selectedUnlocked.map((i) => ({
                                        instanceId: i.instanceId,
                                        nextLocked: true,
                                      }))
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 rounded hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Lock selection ({selectedUnlocked.length})</span>
                                </button>
                              )}
                              {selectedLocked.length > 0 && (
                                <button
                                  type="button"
                                  disabled={batchBusy}
                                  onClick={() =>
                                    handleApplyBatch(
                                      selectedLocked.map((i) => ({
                                        instanceId: i.instanceId,
                                        nextLocked: false,
                                      }))
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                                >
                                  <Unlock className="w-2.5 h-2.5" />
                                  <span>Unlock selection ({selectedLocked.length})</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleClearGroup(selectedInGroup.map((i) => i.instanceId))
                                }
                                className="px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                              >
                                Clear
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectGroup(group.items.map((i) => i.instanceId))
                              }
                              className="px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                            >
                              Select all
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {group.locations.map((loc) => (
                        <div key={loc.id} className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium border-b border-white/[0.06] pb-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${loc.dotClass}`} />
                            <span className={loc.textClass}>{loc.label}</span>
                            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                              ({loc.items.length})
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {loc.items.map((a) => (
                              <DestinyItemTile
                                key={a.instanceId}
                                entry={{ kind: 'armor', item: a }}
                                isSelected={selectedIds.has(a.instanceId)}
                                busyLock={busyLockIds.has(a.instanceId)}
                                onToggleLock={onToggleLock}
                                onHoverStart={handleHoverStart}
                                onHoverEnd={handleHoverEnd}
                                onToggleSelect={handleToggleSelect}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">{emptyArmorMessage}</p>
          )}
        </section>
      </div>

      {/* Floating Destiny 2 Hover Tooltip */}
      {tooltip && activeTooltipEntry && (
        <DestinyTooltip
          entry={activeTooltipEntry}
          anchorRect={tooltip.rect}
          allArmor={allArmor}
          allWeapons={allWeapons}
        />
      )}
    </>
  );
}
