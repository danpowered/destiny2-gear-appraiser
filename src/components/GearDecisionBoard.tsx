import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldCheck,
  Swords,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  ArmorSlot,
  EvaluatedArmor,
  EvaluatedWeapon,
  GuardianClass,
} from '../types/destiny.ts';
import { DestinyItemTile, type TileEntry } from './DestinyItemTile.tsx';
import { DestinyTooltip } from './DestinyTooltip.tsx';

export type WeaponSortOption =
  | 'type_name'
  | 'name'
  | 'grade_score'
  | 'power_tier'
  | 'recent';

export type ArmorSortOption =
  | 'slot_score'
  | 'stats_total'
  | 'score'
  | 'set_slot'
  | 'tier_power'
  | 'recent';

interface GearDecisionBoardProps {
  weapons: EvaluatedWeapon[];
  armor: EvaluatedArmor[];
  allWeapons: EvaluatedWeapon[];
  allArmor: EvaluatedArmor[];
  busyLockIds: Set<string>;
  retainedLockedIds?: Set<string>;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onBatchLock?: (items: Array<{ instanceId: string; nextLocked: boolean }>) => Promise<void>;
  batchBusy?: boolean;
  defaultWeaponSort?: WeaponSortOption;
  defaultArmorSort?: ArmorSortOption;
  emptyWeaponsMessage?: string;
  emptyArmorMessage?: string;
}

const EMPTY_ID_SET = new Set<string>();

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

const ARMOR_SLOT_ORDER: Record<ArmorSlot, number> = {
  Helmet: 0,
  Gauntlets: 1,
  Chest: 2,
  Legs: 3,
  'Class Item': 4,
};

const ARMOR_SLOT_SHORT: Array<{ value: 'All' | ArmorSlot; label: string }> = [
  { value: 'All', label: 'All' },
  { value: 'Helmet', label: 'Helm' },
  { value: 'Gauntlets', label: 'Arms' },
  { value: 'Chest', label: 'Chest' },
  { value: 'Legs', label: 'Legs' },
  { value: 'Class Item', label: 'Class' },
];

function compareRecency(
  a: { instanceId: string; lootedAt?: string },
  b: { instanceId: string; lootedAt?: string }
): number {
  const ta = a.lootedAt ? Date.parse(a.lootedAt) : 0;
  const tb = b.lootedAt ? Date.parse(b.lootedAt) : 0;
  if (tb !== ta) return tb - ta;
  try {
    const aBig = BigInt(a.instanceId);
    const bBig = BigInt(b.instanceId);
    if (bBig > aBig) return 1;
    if (bBig < aBig) return -1;
    return 0;
  } catch {
    return b.instanceId.localeCompare(a.instanceId);
  }
}

function sortWeapons(list: EvaluatedWeapon[], sortBy: WeaponSortOption): EvaluatedWeapon[] {
  const arr = [...list];
  arr.sort((a, b) => {
    const aScore = a.bestRollScore ?? a.score;
    const bScore = b.bestRollScore ?? b.score;
    switch (sortBy) {
      case 'type_name': {
        const typeCmp = a.weaponType.localeCompare(b.weaponType);
        if (typeCmp !== 0) return typeCmp;
        const nameCmp = a.name.localeCompare(b.name);
        if (nameCmp !== 0) return nameCmp;
        if (bScore !== aScore) return bScore - aScore;
        return b.power - a.power;
      }
      case 'name': {
        const nameCmp = a.name.localeCompare(b.name);
        if (nameCmp !== 0) return nameCmp;
        if (bScore !== aScore) return bScore - aScore;
        return b.power - a.power;
      }
      case 'grade_score': {
        if (bScore !== aScore) return bScore - aScore;
        if (b.score !== a.score) return b.score - a.score;
        return a.name.localeCompare(b.name);
      }
      case 'power_tier': {
        if (b.weaponTier !== a.weaponTier) return b.weaponTier - a.weaponTier;
        if (b.power !== a.power) return b.power - a.power;
        if (bScore !== aScore) return bScore - aScore;
        return a.name.localeCompare(b.name);
      }
      case 'recent': {
        const rec = compareRecency(a, b);
        if (rec !== 0) return rec;
        return a.name.localeCompare(b.name);
      }
    }
  });
  return arr;
}

function sortArmor(list: EvaluatedArmor[], sortBy: ArmorSortOption): EvaluatedArmor[] {
  const arr = [...list];
  arr.sort((a, b) => {
    const slotDiff = (ARMOR_SLOT_ORDER[a.slot] ?? 9) - (ARMOR_SLOT_ORDER[b.slot] ?? 9);
    switch (sortBy) {
      case 'slot_score': {
        if (slotDiff !== 0) return slotDiff;
        const clsCmp = a.guardianClass.localeCompare(b.guardianClass);
        if (clsCmp !== 0) return clsCmp;
        if (b.armorTier !== a.armorTier) return b.armorTier - a.armorTier;
        if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
        return b.score - a.score;
      }
      case 'stats_total': {
        if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
        if (b.armorTier !== a.armorTier) return b.armorTier - a.armorTier;
        return b.score - a.score;
      }
      case 'score': {
        if (b.score !== a.score) return b.score - a.score;
        if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
        return slotDiff;
      }
      case 'set_slot': {
        const setCmp = a.setName.localeCompare(b.setName);
        if (setCmp !== 0) return setCmp;
        if (slotDiff !== 0) return slotDiff;
        if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
        return b.score - a.score;
      }
      case 'tier_power': {
        if (b.armorTier !== a.armorTier) return b.armorTier - a.armorTier;
        if (b.power !== a.power) return b.power - a.power;
        if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
        return slotDiff;
      }
      case 'recent': {
        const rec = compareRecency(a, b);
        if (rec !== 0) return rec;
        return slotDiff;
      }
    }
  });
  return arr;
}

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
  retainedLockedIds = EMPTY_ID_SET,
  onToggleLock,
  onBatchLock,
  batchBusy = false,
  defaultWeaponSort = 'type_name',
  defaultArmorSort = 'slot_score',
  emptyWeaponsMessage = 'No weapons match your active filters.',
  emptyArmorMessage = 'No armor pieces match your active filters.',
}: GearDecisionBoardProps) {
  const [tooltip, setTooltip] = useState<ActiveTooltipState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const hoverCloseTimer = useRef<number | null>(null);

  // Weapons sort & quick filters
  const [weaponSort, setWeaponSort] = useState<WeaponSortOption>(defaultWeaponSort);
  const [weaponAmmoFilter, setWeaponAmmoFilter] = useState<'All' | 'Primary' | 'Special' | 'Heavy'>('All');
  const [weaponElementFilter, setWeaponElementFilter] = useState<string>('All');
  const [weaponTypeFilter, setWeaponTypeFilter] = useState<string>('All');
  const [weaponUnlockedOnly, setWeaponUnlockedOnly] = useState(false);
  const [weaponDupesOnly, setWeaponDupesOnly] = useState(false);

  // Armor sort & quick filters
  const [armorSort, setArmorSort] = useState<ArmorSortOption>(defaultArmorSort);
  const [armorSlotFilter, setArmorSlotFilter] = useState<'All' | ArmorSlot>('All');
  const [armorClassFilter, setArmorClassFilter] = useState<'All' | GuardianClass>('All');
  const [armorTierFilter, setArmorTierFilter] = useState<'All' | 'T5' | 'T4+' | 'T3+' | 'Exotic'>('All');
  const [armorUnlockedOnly, setArmorUnlockedOnly] = useState(false);

  const availableWeaponTypes = useMemo(() => {
    const types = new Set<string>();
    for (const w of weapons) {
      if (w.weaponType) types.add(w.weaponType);
    }
    if (weaponTypeFilter !== 'All') types.add(weaponTypeFilter);
    return ['All', ...Array.from(types).sort((a, b) => a.localeCompare(b))];
  }, [weapons, weaponTypeFilter]);

  const availableWeaponElements = useMemo(() => {
    const elements = new Set<string>();
    for (const w of weapons) {
      if (w.damageType) elements.add(w.damageType);
    }
    if (weaponElementFilter !== 'All') elements.add(weaponElementFilter);
    const order = ['Kinetic', 'Stasis', 'Strand', 'Arc', 'Solar', 'Void'];
    return [
      'All',
      ...Array.from(elements).sort((a, b) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }),
    ];
  }, [weapons, weaponElementFilter]);

  const hasWeaponQuickFilters =
    weaponAmmoFilter !== 'All' ||
    weaponElementFilter !== 'All' ||
    weaponTypeFilter !== 'All' ||
    weaponUnlockedOnly ||
    weaponDupesOnly;

  const resetWeaponQuickFilters = () => {
    setWeaponAmmoFilter('All');
    setWeaponElementFilter('All');
    setWeaponTypeFilter('All');
    setWeaponUnlockedOnly(false);
    setWeaponDupesOnly(false);
  };

  const hasArmorQuickFilters =
    armorSlotFilter !== 'All' ||
    armorClassFilter !== 'All' ||
    armorTierFilter !== 'All' ||
    armorUnlockedOnly;

  const resetArmorQuickFilters = () => {
    setArmorSlotFilter('All');
    setArmorClassFilter('All');
    setArmorTierFilter('All');
    setArmorUnlockedOnly(false);
  };

  const visibleWeapons = useMemo(() => {
    const filtered = weapons.filter((w) => {
      if (weaponAmmoFilter !== 'All' && w.ammoType !== weaponAmmoFilter) return false;
      if (weaponElementFilter !== 'All' && w.damageType !== weaponElementFilter) return false;
      if (weaponTypeFilter !== 'All' && w.weaponType !== weaponTypeFilter) return false;
      if (weaponUnlockedOnly && w.locked && !retainedLockedIds.has(w.instanceId)) return false;
      if (weaponDupesOnly && w.duplicateGroupSize <= 1) return false;
      return true;
    });
    return sortWeapons(filtered, weaponSort);
  }, [
    weapons,
    weaponAmmoFilter,
    weaponElementFilter,
    weaponTypeFilter,
    weaponUnlockedOnly,
    weaponDupesOnly,
    weaponSort,
    retainedLockedIds,
  ]);

  const visibleArmor = useMemo(() => {
    const filtered = armor.filter((a) => {
      if (armorSlotFilter !== 'All' && a.slot !== armorSlotFilter) return false;
      if (armorClassFilter !== 'All' && a.guardianClass !== armorClassFilter) return false;
      if (armorUnlockedOnly && a.locked && !retainedLockedIds.has(a.instanceId)) return false;
      if (armorTierFilter === 'T5' && a.armorTier < 5) return false;
      if (armorTierFilter === 'T4+' && a.armorTier < 4) return false;
      if (armorTierFilter === 'T3+' && a.armorTier < 3) return false;
      if (armorTierFilter === 'Exotic' && a.tierType !== 'Exotic') return false;
      return true;
    });
    return sortArmor(filtered, armorSort);
  }, [
    armor,
    armorSlotFilter,
    armorClassFilter,
    armorTierFilter,
    armorUnlockedOnly,
    armorSort,
    retainedLockedIds,
  ]);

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
    const keep = visibleWeapons.filter((w) => w.verdictCategory === 'keep');
    const review = visibleWeapons.filter((w) => w.verdictCategory === 'review');
    const shard = visibleWeapons.filter((w) => w.verdictCategory === 'shard');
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
  }, [visibleWeapons]);

  const armorGroups = useMemo(() => {
    const keep = visibleArmor.filter((a) => a.verdictCategory === 'keep');
    const review = visibleArmor.filter((a) => a.verdictCategory === 'review');
    const shard = visibleArmor.filter((a) => a.verdictCategory === 'shard');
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
    ].filter((g) => g.items.length > 0);
  }, [visibleArmor]);

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* LEFT COLUMN: WEAPONS */}
        <section className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="space-y-2.5 border-b border-white/[0.08] pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-sky-400" />
                <h2 className="font-display text-base font-bold text-white">Weapons</h2>
                <span className="px-2 py-0.5 text-xs font-mono bg-white/[0.06] text-slate-300 rounded tabular-nums">
                  {hasWeaponQuickFilters
                    ? `${visibleWeapons.length} / ${weapons.length}`
                    : weapons.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-slate-500">
                  Middle-click: light.gg
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ArrowUpDown className="w-3 h-3 text-sky-400" />
                  <select
                    aria-label="Sort Weapons"
                    value={weaponSort}
                    onChange={(e) => setWeaponSort(e.target.value as WeaponSortOption)}
                    className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    <option value="type_name">Sort: Type &amp; Name</option>
                    <option value="name">Sort: Name (A–Z)</option>
                    <option value="grade_score">Sort: Grade &amp; Score</option>
                    <option value="power_tier">Sort: Tier &amp; Power</option>
                    <option value="recent">Sort: Newest Drops</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Weapons Quick Filters */}
            {weapons.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded">
                  {(
                    [
                      { value: 'All', label: 'All' },
                      { value: 'Primary', label: 'Pri' },
                      { value: 'Special', label: 'Spc' },
                      { value: 'Heavy', label: 'Hvy' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWeaponAmmoFilter(opt.value)}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                        weaponAmmoFilter === opt.value
                          ? 'bg-[#222B3E] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Quick filter weapon element"
                  value={weaponElementFilter}
                  onChange={(e) => setWeaponElementFilter(e.target.value)}
                  className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                >
                  {availableWeaponElements.map((el) => (
                    <option key={el} value={el}>
                      {el === 'All' ? 'All Elements' : el}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Quick filter weapon type"
                  value={weaponTypeFilter}
                  onChange={(e) => setWeaponTypeFilter(e.target.value)}
                  className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer max-w-[140px]"
                >
                  {availableWeaponTypes.map((wt) => (
                    <option key={wt} value={wt}>
                      {wt === 'All' ? 'All Types' : wt}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  aria-pressed={weaponDupesOnly}
                  onClick={() => setWeaponDupesOnly((v) => !v)}
                  title="Show only weapons where you have 2 or more copies in the group"
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    weaponDupesOnly
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  Dupes
                </button>

                <button
                  type="button"
                  aria-pressed={weaponUnlockedOnly}
                  onClick={() => setWeaponUnlockedOnly((v) => !v)}
                  title="Show only unlocked weapons"
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    weaponUnlockedOnly
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <Unlock className="w-2.5 h-2.5" />
                  <span>Unlocked</span>
                </button>

                {hasWeaponQuickFilters && (
                  <button
                    type="button"
                    onClick={resetWeaponQuickFilters}
                    className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            )}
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
          ) : hasWeaponQuickFilters && weapons.length > 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-slate-400">No weapons match the active quick filters.</p>
              <button
                type="button"
                onClick={resetWeaponQuickFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#0B0E14] border border-white/15 rounded text-sky-300 hover:border-sky-400/50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear quick filters</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">{emptyWeaponsMessage}</p>
          )}
        </section>

        {/* RIGHT COLUMN: ARMOR */}
        <section className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="space-y-2.5 border-b border-white/[0.08] pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#E5A93C]" />
                <h2 className="font-display text-base font-bold text-white">Armor</h2>
                <span className="px-2 py-0.5 text-xs font-mono bg-white/[0.06] text-slate-300 rounded tabular-nums">
                  {hasArmorQuickFilters
                    ? `${visibleArmor.length} / ${armor.length}`
                    : armor.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-slate-500">
                  Middle-click: light.gg
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ArrowUpDown className="w-3 h-3 text-[#E5A93C]" />
                  <select
                    aria-label="Sort Armor"
                    value={armorSort}
                    onChange={(e) => setArmorSort(e.target.value as ArmorSortOption)}
                    className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    <option value="slot_score">Sort: Slot &amp; Best Roll</option>
                    <option value="stats_total">Sort: Stat Total</option>
                    <option value="score">Sort: Build Score</option>
                    <option value="set_slot">Sort: Set &amp; Slot</option>
                    <option value="tier_power">Sort: Tier &amp; Power</option>
                    <option value="recent">Sort: Newest Drops</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Armor Quick Filters */}
            {armor.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded">
                  {ARMOR_SLOT_SHORT.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setArmorSlotFilter(opt.value)}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                        armorSlotFilter === opt.value
                          ? 'bg-[#222B3E] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Quick filter armor class"
                  value={armorClassFilter}
                  onChange={(e) => setArmorClassFilter(e.target.value as 'All' | GuardianClass)}
                  className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                >
                  <option value="All">All Classes</option>
                  <option value="Titan">Titan</option>
                  <option value="Hunter">Hunter</option>
                  <option value="Warlock">Warlock</option>
                </select>

                <select
                  aria-label="Quick filter armor tier"
                  value={armorTierFilter}
                  onChange={(e) =>
                    setArmorTierFilter(e.target.value as 'All' | 'T5' | 'T4+' | 'T3+' | 'Exotic')
                  }
                  className="bg-[#0B0E14] border border-white/10 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                >
                  <option value="All">All Tiers</option>
                  <option value="T5">Tier 5</option>
                  <option value="T4+">Tier 4+</option>
                  <option value="T3+">Tier 3+</option>
                  <option value="Exotic">Exotic</option>
                </select>

                <button
                  type="button"
                  aria-pressed={armorUnlockedOnly}
                  onClick={() => setArmorUnlockedOnly((v) => !v)}
                  title="Show only unlocked armor"
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    armorUnlockedOnly
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <Unlock className="w-2.5 h-2.5" />
                  <span>Unlocked</span>
                </button>

                {hasArmorQuickFilters && (
                  <button
                    type="button"
                    onClick={resetArmorQuickFilters}
                    className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            )}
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
          ) : hasArmorQuickFilters && armor.length > 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-slate-400">No armor pieces match the active quick filters.</p>
              <button
                type="button"
                onClick={resetArmorQuickFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#0B0E14] border border-white/15 rounded text-sky-300 hover:border-sky-400/50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear quick filters</span>
              </button>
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
