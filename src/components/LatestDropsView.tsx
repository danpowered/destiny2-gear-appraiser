import { useMemo, useState } from 'react';
import {
  GraduationCap,
  Lock,
  Search,
  ShieldCheck,
  Swords,
  Unlock,
} from 'lucide-react';
import type {
  CombatMode,
  EvaluatedArmor,
  EvaluatedWeapon,
} from '../types/destiny.ts';
import { GearDecisionBoard } from './GearDecisionBoard.tsx';

type DropScope = 'postmaster_inventory' | 'postmaster' | 'unlocked_all';

interface LatestDropsViewProps {
  evaluatedArmor: EvaluatedArmor[];
  evaluatedWeapons: EvaluatedWeapon[];
  combatMode: CombatMode;
  onCombatModeChange: (mode: CombatMode) => void;
  coachMode: boolean;
  onCoachModeChange: (next: boolean) => void;
  loadingProfile: boolean;
  busyLockIds: Set<string>;
  batchBusy: boolean;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onBatchLock: (items: Array<{ instanceId: string; nextLocked: boolean }>) => Promise<void>;
}

const LOCATION_RANK: Record<string, number> = {
  Postmaster: 0,
  Inventory: 1,
  Vault: 2,
  Equipped: 3,
};

function compareInstanceRecency(aId: string, bId: string): number {
  try {
    const aBig = BigInt(aId);
    const bBig = BigInt(bId);
    if (bBig > aBig) return 1;
    if (bBig < aBig) return -1;
    return 0;
  } catch {
    return bId.localeCompare(aId);
  }
}

export function LatestDropsView({
  evaluatedArmor,
  evaluatedWeapons,
  combatMode,
  onCombatModeChange,
  coachMode,
  onCoachModeChange,
  loadingProfile,
  busyLockIds,
  batchBusy,
  onToggleLock,
  onBatchLock,
}: LatestDropsViewProps) {
  const [scope, setScope] = useState<DropScope>('postmaster_inventory');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const postmasterCount = useMemo(() => {
    return (
      evaluatedArmor.filter((a) => a.location === 'Postmaster').length +
      evaluatedWeapons.filter((w) => w.location === 'Postmaster').length
    );
  }, [evaluatedArmor, evaluatedWeapons]);

  const matchesScope = (item: { location: string; locked: boolean }) => {
    if (onlyUnlocked && item.locked) return false;
    if (scope === 'postmaster') return item.location === 'Postmaster';
    if (scope === 'postmaster_inventory') {
      return item.location === 'Postmaster' || item.location === 'Inventory';
    }
    return item.location === 'Postmaster' || item.location === 'Inventory' || !item.locked;
  };

  const scopedWeapons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedWeapons
      .filter((w) => {
        if (!matchesScope(w)) return false;
        if (q) {
          const perks = [...w.column3Perks, ...w.column4Perks].map((p) => p.name).join(' ');
          const hay = `${w.name} ${w.weaponType} ${w.damageType} ${w.location} ${perks}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const locDiff = (LOCATION_RANK[a.location] ?? 9) - (LOCATION_RANK[b.location] ?? 9);
        if (locDiff !== 0) return locDiff;
        if (a.locked !== b.locked) return a.locked ? 1 : -1;
        return compareInstanceRecency(a.instanceId, b.instanceId);
      });
  }, [evaluatedWeapons, scope, onlyUnlocked, searchQuery]);

  const scopedArmor = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedArmor
      .filter((a) => {
        if (!matchesScope(a)) return false;
        if (q) {
          const hay = `${a.name} ${a.setName} ${a.archetype} ${a.slot} ${a.guardianClass} ${a.location}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const locDiff = (LOCATION_RANK[a.location] ?? 9) - (LOCATION_RANK[b.location] ?? 9);
        if (locDiff !== 0) return locDiff;
        if (a.locked !== b.locked) return a.locked ? 1 : -1;
        return compareInstanceRecency(a.instanceId, b.instanceId);
      });
  }, [evaluatedArmor, scope, onlyUnlocked, searchQuery]);

  const batchQueues = useMemo(() => {
    const allScoped = [...scopedWeapons, ...scopedArmor];
    const unlockedKeepers = allScoped
      .filter((i) => i.verdictCategory === 'keep' && !i.locked)
      .map((i) => ({ instanceId: i.instanceId, nextLocked: true }));
    const lockedShards = allScoped
      .filter((i) => (i.verdictCategory === 'shard' || i.verdictCategory === 'legacy') && i.locked)
      .map((i) => ({ instanceId: i.instanceId, nextLocked: false }));
    return { unlockedKeepers, lockedShards };
  }, [scopedWeapons, scopedArmor]);

  return (
    <div className="space-y-4">
      {/* Fast-Call Toolbar */}
      <div className="bg-[#131722] border border-white/10 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Source Scope */}
            <div className="inline-flex items-center p-1 bg-[#0B0E14] border border-white/10 rounded-md">
              {(
                [
                  { id: 'postmaster_inventory', label: 'Postmaster & Inventory' },
                  { id: 'postmaster', label: `Postmaster (${postmasterCount})` },
                  { id: 'unlocked_all', label: 'All Unlocked Drops' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === opt.id
                      ? 'bg-[#1F2738] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* PvE vs PvP */}
            <div className="inline-flex items-center p-1 bg-[#0B0E14] border border-white/10 rounded-md">
              <button
                type="button"
                onClick={() => onCombatModeChange('PvE')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  combatMode === 'PvE'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>PvE</span>
              </button>
              <button
                type="button"
                onClick={() => onCombatModeChange('PvP')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  combatMode === 'PvP'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>PvP</span>
              </button>
            </div>

            {/* Coach Mode */}
            <button
              type="button"
              onClick={() => onCoachModeChange(!coachMode)}
              aria-pressed={coachMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                coachMode
                  ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                  : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Coach: {coachMode ? 'On' : 'Off'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-300 bg-[#0B0E14] border border-white/10 rounded-md cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyUnlocked}
                onChange={(e) => setOnlyUnlocked(e.target.checked)}
                className="rounded accent-sky-400"
              />
              <span>Unlocked only</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, perk, set..."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              disabled={batchQueues.unlockedKeepers.length === 0 || batchBusy}
              onClick={() => onBatchLock(batchQueues.unlockedKeepers)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Keepers ({batchQueues.unlockedKeepers.length})</span>
            </button>

            <button
              type="button"
              disabled={batchQueues.lockedShards.length === 0 || batchBusy}
              onClick={() => onBatchLock(batchQueues.lockedShards)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-500/15 border border-rose-500/40 text-rose-200 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock Trash ({batchQueues.lockedShards.length})</span>
            </button>
          </div>
        </div>
      </div>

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
          weapons={scopedWeapons}
          armor={scopedArmor}
          allWeapons={evaluatedWeapons}
          allArmor={evaluatedArmor}
          coachMode={coachMode}
          combatMode={combatMode}
          busyLockIds={busyLockIds}
          onToggleLock={onToggleLock}
          onBatchLock={onBatchLock}
          batchBusy={batchBusy}
          emptyWeaponsMessage="No weapons in this drop filter."
          emptyArmorMessage="No armor pieces in this drop filter."
        />
      )}
    </div>
  );
}
