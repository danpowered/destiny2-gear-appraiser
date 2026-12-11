import { useMemo, useState, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ARCHETYPE_INFO,
  DEFAULT_ARMOR_CLEANUP_OPTIONS,
  itemMatchesTargetArchetypes,
} from '../engine/armorEvaluator.ts';
import { DEFAULT_WEAPON_CLEANUP_OPTIONS } from '../engine/weaponEvaluator.ts';
import type {
  ArmorArchetype,
  ArmorCleanupOptions,
  EvaluatedArmor,
  EvaluatedWeapon,
  GuardianClass,
  RollGrade,
  WeaponCleanupOptions,
} from '../types/destiny.ts';
import { GearDecisionBoard } from './GearDecisionBoard.tsx';

const REVIEW_GRADE_OPTIONS: RollGrade[] = ['D', 'C-', 'C+', 'B-', 'B+', 'A-'];

const TARGETABLE_ARCHETYPES: ArmorArchetype[] = [
  'Gunner',
  'Grenadier',
  'Paragon',
  'Specialist',
  'Brawler',
  'Bulwark',
];

interface InventoryCleanupViewProps {
  evaluatedArmor: EvaluatedArmor[];
  evaluatedWeapons: EvaluatedWeapon[];
  assumeMasterworked: boolean;
  onAssumeMasterworkedChange: (next: boolean) => void;
  shardOffTargetRolls: boolean;
  onShardOffTargetChange: (next: boolean) => void;
  hasEnabledTargets: boolean;
  statTargetsPanel?: ReactNode;
  keepSetsPanel?: ReactNode;
  armorOptions: ArmorCleanupOptions;
  onArmorOptionsChange: (next: ArmorCleanupOptions) => void;
  weaponOptions: WeaponCleanupOptions;
  onWeaponOptionsChange: (next: WeaponCleanupOptions) => void;
  loadingProfile: boolean;
  busyLockIds: Set<string>;
  retainedLockedIds?: Set<string>;
  batchBusy: boolean;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onBatchLock: (items: Array<{ instanceId: string; nextLocked: boolean }>) => Promise<void>;
  membershipType: number;
  defaultCharacterId: string;
  onBulkUnlockItems: (
    queue: Array<{
      kind: 'armor' | 'weapon';
      instanceId: string;
      characterId: string;
      membershipType: number;
      name: string;
    }>
  ) => Promise<void>;
  bulkProgress: { done: number; total: number } | null;
}

export function InventoryCleanupView({
  evaluatedArmor,
  evaluatedWeapons,
  assumeMasterworked,
  onAssumeMasterworkedChange,
  shardOffTargetRolls,
  onShardOffTargetChange,
  hasEnabledTargets,
  statTargetsPanel,
  keepSetsPanel,
  armorOptions,
  onArmorOptionsChange,
  weaponOptions,
  onWeaponOptionsChange,
  loadingProfile,
  busyLockIds,
  retainedLockedIds,
  batchBusy,
  onToggleLock,
  onBatchLock,
  membershipType,
  defaultCharacterId,
  onBulkUnlockItems,
  bulkProgress,
}: InventoryCleanupViewProps) {
  const [classFilter, setClassFilter] = useState<'All' | GuardianClass>('All');
  const [setFilter, setSetFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showThresholds, setShowThresholds] = useState(true);
  const [showRulesExplain, setShowRulesExplain] = useState(false);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [copiedDimQuery, setCopiedDimQuery] = useState(false);

  const availableSets = useMemo(() => {
    const sets = new Set<string>();
    for (const item of evaluatedArmor) {
      sets.add(item.setName);
    }
    return ['All', ...Array.from(sets).sort((a, b) => a.localeCompare(b))];
  }, [evaluatedArmor]);

  const filteredArmor = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedArmor
      .filter((item) => {
        if (classFilter !== 'All' && item.guardianClass !== classFilter) return false;
        if (setFilter !== 'All' && item.setName !== setFilter) return false;
        if (
          armorOptions.targetArchetypes.length > 0 &&
          !armorOptions.shardNonTargetArchetypes &&
          !itemMatchesTargetArchetypes(item, armorOptions.targetArchetypes)
        ) {
          return false;
        }
        if (q) {
          const hay = `${item.name} ${item.setName} ${item.archetype} ${item.slot} ${item.guardianClass} ${item.verdict} ${(item.cleanupReasons ?? []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);
  }, [
    evaluatedArmor,
    classFilter,
    setFilter,
    armorOptions.targetArchetypes,
    armorOptions.shardNonTargetArchetypes,
    searchQuery,
  ]);

  const filteredWeapons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedWeapons
      .filter((item) => {
        if (q) {
          const allCols = item.perkColumns?.flatMap((c) => c.perks) ?? [...item.column3Perks, ...item.column4Perks];
          const perks = allCols.map((p) => p.name).join(' ');
          const hay = `${item.name} ${item.tierType ?? ''} ${item.crafted ? 'crafted shaped' : ''} ${item.isFixedRoll ? 'fixed roll collections' : ''} ${item.weaponType} ${item.damageType} ${item.originTrait ?? ''} ${item.bestGrade ?? ''} ${perks} ${item.verdict} ${(item.cleanupReasons ?? []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);
  }, [evaluatedWeapons, searchQuery]);

  const lockedTrashItems = useMemo(() => {
    return [
      ...evaluatedArmor
        .filter((a) => a.verdictCategory === 'shard' && a.locked)
        .map((a) => ({
          kind: 'armor' as const,
          instanceId: a.instanceId,
          characterId: a.characterId || defaultCharacterId,
          membershipType: a.membershipType ?? membershipType,
          name: a.name,
        })),
      ...evaluatedWeapons
        .filter((w) => w.verdictCategory === 'shard' && w.locked)
        .map((w) => ({
          kind: 'weapon' as const,
          instanceId: w.instanceId,
          characterId: w.characterId || defaultCharacterId,
          membershipType: w.membershipType ?? membershipType,
          name: w.name,
        })),
    ];
  }, [evaluatedArmor, evaluatedWeapons, membershipType, defaultCharacterId]);

  const toggleArchetype = (arch: ArmorArchetype) => {
    const exists = armorOptions.targetArchetypes.includes(arch);
    const next = exists
      ? armorOptions.targetArchetypes.filter((a) => a !== arch)
      : [...armorOptions.targetArchetypes, arch];
    onArmorOptionsChange({ ...armorOptions, targetArchetypes: next });
  };

  const activePreset = useMemo<'conservative' | 'balanced' | 'aggressive' | null>(() => {
    if (
      armorOptions.statTolerance === 0 &&
      armorOptions.minBaseTotal === 54 &&
      armorOptions.minArmorTier === 3 &&
      armorOptions.targetArchetypes.length === 0 &&
      !armorOptions.shardNonTargetArchetypes &&
      !armorOptions.compareAcrossSets &&
      armorOptions.protectSoleSetPiece &&
      weaponOptions.groupBy === 'name' &&
      weaponOptions.minWeaponTier === 1 &&
      weaponOptions.keepSeparatePvpRoll &&
      !weaponOptions.shardNeedsReview &&
      weaponOptions.minReviewGrade === 'C+'
    ) {
      return 'conservative';
    }
    if (
      armorOptions.statTolerance === DEFAULT_ARMOR_CLEANUP_OPTIONS.statTolerance &&
      armorOptions.minBaseTotal === DEFAULT_ARMOR_CLEANUP_OPTIONS.minBaseTotal &&
      armorOptions.minArmorTier === DEFAULT_ARMOR_CLEANUP_OPTIONS.minArmorTier &&
      armorOptions.targetArchetypes.length === 0 &&
      !armorOptions.shardNonTargetArchetypes &&
      armorOptions.compareAcrossSets === DEFAULT_ARMOR_CLEANUP_OPTIONS.compareAcrossSets &&
      armorOptions.protectSoleSetPiece === DEFAULT_ARMOR_CLEANUP_OPTIONS.protectSoleSetPiece &&
      weaponOptions.groupBy === DEFAULT_WEAPON_CLEANUP_OPTIONS.groupBy &&
      weaponOptions.minWeaponTier === DEFAULT_WEAPON_CLEANUP_OPTIONS.minWeaponTier &&
      weaponOptions.keepSeparatePvpRoll === DEFAULT_WEAPON_CLEANUP_OPTIONS.keepSeparatePvpRoll &&
      weaponOptions.shardNeedsReview === DEFAULT_WEAPON_CLEANUP_OPTIONS.shardNeedsReview &&
      weaponOptions.minReviewGrade === DEFAULT_WEAPON_CLEANUP_OPTIONS.minReviewGrade
    ) {
      return 'balanced';
    }
    if (
      armorOptions.statTolerance === 5 &&
      armorOptions.minBaseTotal === 66 &&
      armorOptions.minArmorTier === 4 &&
      armorOptions.compareAcrossSets &&
      !armorOptions.protectSoleSetPiece &&
      weaponOptions.groupBy === 'archetype_element' &&
      weaponOptions.minWeaponTier === 3 &&
      !weaponOptions.keepSeparatePvpRoll &&
      weaponOptions.shardNeedsReview &&
      weaponOptions.minReviewGrade === 'A-'
    ) {
      return 'aggressive';
    }
    return null;
  }, [armorOptions, weaponOptions]);

  const applyPreset = (preset: 'conservative' | 'balanced' | 'aggressive') => {
    if (preset === 'conservative') {
      onArmorOptionsChange({
        ...armorOptions,
        statTolerance: 0,
        minBaseTotal: 54,
        minArmorTier: 3,
        targetArchetypes: [],
        shardNonTargetArchetypes: false,
        compareAcrossSets: false,
        protectSoleSetPiece: true,
      });
      onWeaponOptionsChange({
        groupBy: 'name',
        minWeaponTier: 1,
        keepSeparatePvpRoll: true,
        shardNeedsReview: false,
        useCommunityWishlist: weaponOptions.useCommunityWishlist,
        minReviewGrade: 'C+',
      });
    } else if (preset === 'balanced') {
      onArmorOptionsChange({
        ...DEFAULT_ARMOR_CLEANUP_OPTIONS,
        statTargets: armorOptions.statTargets,
        keepSets: armorOptions.keepSets,
        shardOffTargetRolls: armorOptions.shardOffTargetRolls,
        assumeMasterworked: armorOptions.assumeMasterworked,
      });
      onWeaponOptionsChange({
        ...DEFAULT_WEAPON_CLEANUP_OPTIONS,
        useCommunityWishlist: weaponOptions.useCommunityWishlist,
      });
    } else {
      onArmorOptionsChange({
        ...armorOptions,
        statTolerance: 5,
        minBaseTotal: 66,
        minArmorTier: 4,
        targetArchetypes: armorOptions.targetArchetypes,
        shardNonTargetArchetypes: armorOptions.targetArchetypes.length > 0,
        compareAcrossSets: true,
        protectSoleSetPiece: false,
      });
      onWeaponOptionsChange({
        groupBy: 'archetype_element',
        minWeaponTier: 3,
        keepSeparatePvpRoll: false,
        shardNeedsReview: true,
        useCommunityWishlist: weaponOptions.useCommunityWishlist,
        minReviewGrade: 'A-',
      });
    }
  };

  const copyDimFilter = async () => {
    try {
      await navigator.clipboard.writeText('is:unlocked');
      setCopiedDimQuery(true);
      setTimeout(() => setCopiedDimQuery(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-4">
      {/* Primary Cleanup Toolbar */}
      <div className="bg-[#131722] border border-white/10 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Thresholds drawer toggle */}
            <button
              type="button"
              onClick={() => setShowThresholds((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#0B0E14] border border-white/10 text-slate-200 hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
              <span>Thresholds</span>
              {showThresholds ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Class Filter (Armor) */}
            <div className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded-md">
              {(['All', 'Titan', 'Hunter', 'Warlock'] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    classFilter === cls
                      ? 'bg-[#222B3E] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            {/* Armor Set Filter */}
            <select
              aria-label="Filter by Armor Set"
              value={setFilter}
              onChange={(e) => setSetFilter(e.target.value)}
              className="bg-[#0B0E14] border border-white/10 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
            >
              {availableSets.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Armor Sets' : `${s} Set`}
                </option>
              ))}
            </select>
          </div>

          {/* Search & Bulk Unlock */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gear, perk, set..."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              disabled={lockedTrashItems.length === 0 || Boolean(bulkProgress)}
              onClick={() => setShowBulkConfirm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-rose-500/15 border border-rose-500/40 text-rose-200 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock Trash ({lockedTrashItems.length})</span>
            </button>
          </div>
        </div>

        {/* Armor Evaluation Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            aria-pressed={assumeMasterworked}
            onClick={() => onAssumeMasterworkedChange(!assumeMasterworked)}
            title="Project masterwork stats (+5 to 3 lowest stats on Armor 3.0, +2 all on Legacy 2.0) onto unmasterworked armor so drops compare fairly against masterworked gear"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              assumeMasterworked
                ? 'bg-[#E5A93C]/15 border-[#E5A93C]/50 text-[#F5DC56]'
                : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Assume Masterworked Armor</span>
          </button>

          <button
            type="button"
            aria-pressed={shardOffTargetRolls}
            disabled={!hasEnabledTargets}
            onClick={() => onShardOffTargetChange(!shardOffTargetRolls)}
            title="Flag Armor 3.0 pieces that don't match any enabled 3-stat target as Safe to Dismantle"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              shardOffTargetRolls && hasEnabledTargets
                ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Shard off-target stats rolls</span>
          </button>
        </div>
      </div>

      {/* Collapsible Side-by-Side Thresholds Panel (Weapons Left | Armor Right) */}
      {showThresholds && (
        <section className="bg-[#131722] border border-white/10 rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-white/[0.07]">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-slate-200">
                Comparison Thresholds &amp; Archetype Targeting
              </span>
              <button
                type="button"
                aria-expanded={showRulesExplain}
                onClick={() => setShowRulesExplain((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-white/10 bg-[#0B0E14] text-sky-300 hover:border-sky-400/50 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3 h-3" />
                <span>{showRulesExplain ? 'Hide explanation' : 'Explain settings & ratings'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1">Presets:</span>
              <button
                type="button"
                aria-pressed={activePreset === 'conservative'}
                onClick={() => applyPreset('conservative')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  activePreset === 'conservative'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 font-semibold'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                Conservative
              </button>
              <button
                type="button"
                aria-pressed={activePreset === 'balanced'}
                onClick={() => applyPreset('balanced')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  activePreset === 'balanced'
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-semibold'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                Balanced
              </button>
              <button
                type="button"
                aria-pressed={activePreset === 'aggressive'}
                onClick={() => applyPreset('aggressive')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  activePreset === 'aggressive'
                    ? 'bg-rose-500/20 border-rose-400/60 text-rose-200 font-semibold'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-rose-200'
                }`}
              >
                Aggressive Purge
              </button>
            </div>
          </div>

          {showRulesExplain && (
            <div className="bg-[#0B0E14] border border-sky-500/25 rounded-lg p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[11px] text-slate-300 leading-relaxed">
              <div className="space-y-1.5">
                <div className="font-semibold text-sky-300">How Weapon Roll Grades (F- to S+) Work</div>
                <p className="text-slate-400">
                  <strong className="text-slate-200">1. Crowd-Sourced Traits (~50%):</strong> Combines how often <code className="text-sky-300">choosy_voltron.txt</code> curators pair the main traits across weapons with fallback PvE/PvP loop synergy.
                </p>
                <p className="text-slate-400">
                  <strong className="text-slate-200">2. Barrel, Mag &amp; Origin (~25%):</strong> Ranks support perks primarily by community adoption in <code className="text-sky-300">choosy_voltron.txt</code>.
                </p>
                <p className="text-slate-400">
                  <strong className="text-slate-200">3. Community Wishlist (WL %):</strong> Checks DIM’s stricter <code className="text-sky-300">choosy_voltron.txt</code> (including trash flags). <strong className="text-slate-200">WL %</strong> is the share of curator rules for that gun—not Light.gg’s private player-ownership %.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-[#E5A93C]">How Cleanup Settings Decide Keep vs. Dismantle</div>
                <p className="text-slate-400">
                  <strong className="text-slate-200">Weapons:</strong> Keeps your best roll per group (plus a separate PvP roll if enabled). Extra copies are marked <strong className="text-rose-300">Safe to Dismantle</strong> if all perks are already covered on a keeper, or if their top combo grades below <strong className="text-slate-200">{weaponOptions.minReviewGrade}</strong>.
                </p>
                <p className="text-slate-400">
                  <strong className="text-slate-200">Armor:</strong> Uses Pareto comparison—an armor piece is only Safe to Shard if another piece of equal/higher tier beats or ties it across your prioritized stats (within <strong className="text-slate-200">{armorOptions.statTolerance === 0 ? 'Strict' : `±${armorOptions.statTolerance}`}</strong> tolerance).
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Weapon Thinning Controls (Left) */}
            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-300">Weapon Thinning Rules</span>
                <span className="text-[10.5px] text-slate-500">
                  Keeps best roll per group; reviews {weaponOptions.minReviewGrade}+ extras
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400">Duplicate Grouping</div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onWeaponOptionsChange({ ...weaponOptions, groupBy: 'name' })}
                      className={`px-2 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                        weaponOptions.groupBy === 'name'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-medium'
                          : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      Same Name
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onWeaponOptionsChange({ ...weaponOptions, groupBy: 'archetype_element' })
                      }
                      className={`px-2 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                        weaponOptions.groupBy === 'archetype_element'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-medium'
                          : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      Type + Element
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    {weaponOptions.groupBy === 'name'
                      ? 'Compares copies of the exact same weapon.'
                      : 'Compares weapons sharing frame & element (e.g., Arc LMGs).'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Min Weapon Tier</span>
                    <span className="font-mono text-sky-400">T{weaponOptions.minWeaponTier}+</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {([1, 2, 3, 4, 5] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          onWeaponOptionsChange({ ...weaponOptions, minWeaponTier: tier })
                        }
                        className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                          weaponOptions.minWeaponTier === tier
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                            : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        T{tier}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Prefers T{weaponOptions.minWeaponTier}+ / Crafted rolls over lower-tier drops.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className="text-slate-400"
                    title="Non-covered duplicates whose best roll grade (F- to S+) meets or exceeds this threshold stay in Needs Review instead of Safe to Dismantle"
                  >
                    Min Roll Grade to Review
                  </span>
                  <span className="font-mono text-[#F5DC56] font-semibold">
                    {weaponOptions.minReviewGrade}+
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {REVIEW_GRADE_OPTIONS.map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      onClick={() =>
                        onWeaponOptionsChange({
                          ...weaponOptions,
                          minReviewGrade: grade,
                        })
                      }
                      className={`py-1 text-[11px] font-mono font-semibold rounded border transition-colors cursor-pointer ${
                        weaponOptions.minReviewGrade === grade
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {grade}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Unique extra copies graded <strong className="text-slate-300">{weaponOptions.minReviewGrade}+</strong> stay in Needs Review; weaker duplicates go to Safe to Dismantle.
                </p>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap gap-4 text-[11px]">
                  <label
                    className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none"
                    title="Uses DIM's stricter choosy_voltron.txt wishlist & crowd-sourced perk popularity"
                  >
                    <input
                      type="checkbox"
                      checked={weaponOptions.useCommunityWishlist}
                      onChange={(e) =>
                        onWeaponOptionsChange({
                          ...weaponOptions,
                          useCommunityWishlist: e.target.checked,
                        })
                      }
                      className="rounded accent-emerald-400"
                    />
                    <span>Use Community Wishlist (choosy_voltron.txt)</span>
                  </label>

                  <label
                    className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none"
                    title="Protects your best PvP roll separately if your top keeper only covers PvE"
                  >
                    <input
                      type="checkbox"
                      checked={weaponOptions.keepSeparatePvpRoll}
                      onChange={(e) =>
                        onWeaponOptionsChange({
                          ...weaponOptions,
                          keepSeparatePvpRoll: e.target.checked,
                        })
                      }
                      className="rounded accent-sky-400"
                    />
                    <span>Keep separate PvP copy</span>
                  </label>

                  <label
                    className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none"
                    title="Moves lone copies with no strong PvE/PvP synergy or wishlist match into Safe to Dismantle"
                  >
                    <input
                      type="checkbox"
                      checked={weaponOptions.shardNeedsReview}
                      onChange={(e) =>
                        onWeaponOptionsChange({
                          ...weaponOptions,
                          shardNeedsReview: e.target.checked,
                        })
                      }
                      className="rounded accent-rose-400"
                    />
                    <span>Flag off-meta singletons</span>
                  </label>
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  {weaponOptions.shardNeedsReview
                    ? 'Lone rolls without strong synergy or wishlist matches are marked Safe to Dismantle.'
                    : 'Lone copies without synergy stay safely in Needs Review so you never accidentally shard a 1-of-1.'}
                </p>
              </div>
            </div>

            {/* Armor Thresholds & Target Archetypes (Right) */}
            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#E5A93C]">
                  Armor Thresholds &amp; Target Archetypes
                </span>
                <span className="text-[10.5px] text-slate-500">
                  Keeps stat-dominant &amp; target-set pieces
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor="stat-tolerance-slider" className="text-slate-400">
                      Stat Tolerance
                    </label>
                    <span className="font-mono text-sky-400 tabular-nums">
                      {armorOptions.statTolerance === 0
                        ? 'Strict'
                        : `±${armorOptions.statTolerance}`}
                    </span>
                  </div>
                  <input
                    id="stat-tolerance-slider"
                    type="range"
                    min={0}
                    max={8}
                    step={1}
                    value={armorOptions.statTolerance}
                    onChange={(e) =>
                      onArmorOptionsChange({
                        ...armorOptions,
                        statTolerance: Number(e.target.value),
                      })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500 leading-snug">
                    {armorOptions.statTolerance === 0
                      ? 'Shards only if strictly worse in every stat.'
                      : `Shards near-duplicates within ±${armorOptions.statTolerance} pts.`}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor="min-total-slider" className="text-slate-400">
                      Min Total
                    </label>
                    <span className="font-mono text-sky-400 tabular-nums">
                      {armorOptions.minBaseTotal}+
                    </span>
                  </div>
                  <input
                    id="min-total-slider"
                    type="range"
                    min={50}
                    max={72}
                    step={1}
                    value={armorOptions.minBaseTotal}
                    onChange={(e) =>
                      onArmorOptionsChange({
                        ...armorOptions,
                        minBaseTotal: Number(e.target.value),
                      })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Minimum stat total before flagging as low-roll.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Min Tier</span>
                    <span className="font-mono text-sky-400 tabular-nums">
                      T{armorOptions.minArmorTier}+
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {([1, 2, 3, 4, 5] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          onArmorOptionsChange({ ...armorOptions, minArmorTier: tier })
                        }
                        className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                          armorOptions.minArmorTier === tier
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                            : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        T{tier}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Flags drops below Tier {armorOptions.minArmorTier} if superseded.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Archetypes:</span>
                  {TARGETABLE_ARCHETYPES.map((arch) => {
                    const active = armorOptions.targetArchetypes.includes(arch);
                    return (
                      <button
                        key={arch}
                        type="button"
                        onClick={() => toggleArchetype(arch)}
                        title={ARCHETYPE_INFO[arch].summary}
                        className={`px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-medium'
                            : 'bg-[#131722] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {arch}
                      </button>
                    );
                  })}
                  {armorOptions.targetArchetypes.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onArmorOptionsChange({
                          ...armorOptions,
                          targetArchetypes: [],
                          shardNonTargetArchetypes: false,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white ml-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap gap-4 text-[11px]">
                    <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={armorOptions.shardNonTargetArchetypes}
                        disabled={armorOptions.targetArchetypes.length === 0}
                        onChange={(e) =>
                          onArmorOptionsChange({
                            ...armorOptions,
                            shardNonTargetArchetypes: e.target.checked,
                          })
                        }
                        className="rounded accent-rose-400 disabled:opacity-40"
                      />
                      <span className={armorOptions.targetArchetypes.length === 0 ? 'text-slate-500' : ''}>
                        Shard non-target archetypes
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={armorOptions.compareAcrossSets}
                        onChange={(e) =>
                          onArmorOptionsChange({
                            ...armorOptions,
                            compareAcrossSets: e.target.checked,
                          })
                        }
                        className="rounded accent-sky-400"
                      />
                      <span>Compare across sets</span>
                    </label>

                    <label
                      className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none"
                      title="Protect at least the best/sole piece per slot for each set in your Keep Armor Sets list, even when stats or cross-set comparisons wouldn't keep it"
                    >
                      <input
                        type="checkbox"
                        checked={armorOptions.protectSoleSetPiece}
                        onChange={(e) =>
                          onArmorOptionsChange({
                            ...armorOptions,
                            protectSoleSetPiece: e.target.checked,
                          })
                        }
                        className="rounded accent-emerald-400"
                      />
                      <span>Protect kept set anchors</span>
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    {armorOptions.compareAcrossSets
                      ? 'Compares stats across different armor sets too (kept set anchors stay protected if checked).'
                      : 'Only compares pieces within the same armor set so set bonuses never get overwritten.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Multi-Target 3-Main-Stat Armor Profiles & Keep Armor Sets */}
      {statTargetsPanel}
      {keepSetsPanel}

      {/* Bulk Unlock Confirmation Panel */}
      {showBulkConfirm && (
        <div className="bg-[#161B29] border border-rose-500/40 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
              Unlock {lockedTrashItems.length} Safe-to-Shard Items?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              Unlocks dominated, near-duplicate, and off-target Safe-to-Dismantle items while keeping Keep and Needs Review gear locked. Search{' '}
              <code className="font-mono text-sky-300 bg-[#0B0E14] px-1.5 py-0.5 rounded">is:unlocked</code>{' '}
              in DIM to dismantle safely.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyDimFilter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0E14] border border-white/15 rounded-md text-slate-200 hover:border-white/30 cursor-pointer"
            >
              {copiedDimQuery ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedDimQuery ? 'Copied is:unlocked' : 'Copy is:unlocked'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBulkConfirm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={Boolean(bulkProgress)}
              onClick={async () => {
                await onBulkUnlockItems(lockedTrashItems);
                setShowBulkConfirm(false);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-rose-500 text-white rounded-md hover:bg-rose-400 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {bulkProgress
                ? `Unlocking ${bulkProgress.done} / ${bulkProgress.total}...`
                : 'Confirm Unlock'}
            </button>
          </div>
        </div>
      )}

      {/* Two-Column Decision Board: Weapons (Left) & Armor (Right) */}
      {loadingProfile ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="bg-[#131722] border border-white/10 rounded-xl p-5 h-64 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <GearDecisionBoard
          weapons={filteredWeapons}
          armor={filteredArmor}
          allWeapons={evaluatedWeapons}
          allArmor={evaluatedArmor}
          busyLockIds={busyLockIds}
          retainedLockedIds={retainedLockedIds}
          onToggleLock={onToggleLock}
          onBatchLock={onBatchLock}
          batchBusy={batchBusy}
        />
      )}
    </div>
  );
}
