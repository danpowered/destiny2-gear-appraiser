import { useMemo, useState, type ReactNode } from 'react';
import {
  Lock,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  EvaluatedArmor,
  EvaluatedWeapon,
  PlaySessionInfo,
} from '../types/destiny.ts';
import { GearDecisionBoard } from './GearDecisionBoard.tsx';

type TimeSpanPreset = 'session' | '6h' | '24h' | '3d' | '7d' | '30d' | 'postmaster_only';

interface LatestDropsViewProps {
  evaluatedArmor: EvaluatedArmor[];
  evaluatedWeapons: EvaluatedWeapon[];
  lastSession?: PlaySessionInfo;
  hasSnapshotHistory?: boolean;
  snapshotBaselineAt?: string;
  vaultSource: 'demo' | 'live';
  assumeMasterworked: boolean;
  onAssumeMasterworkedChange: (next: boolean) => void;
  shardOffTargetRolls: boolean;
  onShardOffTargetChange: (next: boolean) => void;
  hasEnabledTargets: boolean;
  statTargetsPanel?: ReactNode;
  keepSetsPanel?: ReactNode;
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

function formatRelativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - Date.parse(iso));
  const mins = Math.round(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return remMins > 0 ? `${hrs}h ${remMins}m ago` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h ago`;
}

export function LatestDropsView({
  evaluatedArmor,
  evaluatedWeapons,
  lastSession,
  hasSnapshotHistory = true,
  snapshotBaselineAt,
  vaultSource,
  assumeMasterworked,
  onAssumeMasterworkedChange,
  shardOffTargetRolls,
  onShardOffTargetChange,
  hasEnabledTargets,
  statTargetsPanel,
  keepSetsPanel,
  loadingProfile,
  busyLockIds,
  batchBusy,
  onToggleLock,
  onBatchLock,
}: LatestDropsViewProps) {
  const [timeSpan, setTimeSpan] = useState<TimeSpanPreset>('session');
  const [includeLockedInventory, setIncludeLockedInventory] = useState<boolean>(false);
  const [includePreSyncVault, setIncludePreSyncVault] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  const postmasterCount = useMemo(() => {
    return (
      evaluatedArmor.filter(
        (a) => a.location === 'Postmaster' && (includeLockedInventory || !a.locked)
      ).length +
      evaluatedWeapons.filter(
        (w) => w.location === 'Postmaster' && (includeLockedInventory || !w.locked)
      ).length
    );
  }, [evaluatedArmor, evaluatedWeapons, includeLockedInventory]);

  const cutoffMs = useMemo(() => {
    const now = Date.now();
    switch (timeSpan) {
      case 'session':
        return lastSession?.startedAt
          ? Date.parse(lastSession.startedAt)
          : now - 3 * 3600_000;
      case '6h':
        return now - 6 * 3600_000;
      case '24h':
        return now - 24 * 3600_000;
      case '3d':
        return now - 3 * 24 * 3600_000;
      case '7d':
        return now - 7 * 24 * 3600_000;
      case '30d':
        return now - 30 * 24 * 3600_000;
      case 'postmaster_only':
        return Number.POSITIVE_INFINITY;
    }
  }, [timeSpan, lastSession?.startedAt]);

  const baselineMs = snapshotBaselineAt ? Date.parse(snapshotBaselineAt) : Number.NaN;
  const snapshotCoversWindow =
    vaultSource === 'demo' ||
    timeSpan === 'postmaster_only' ||
    (hasSnapshotHistory && Number.isFinite(baselineMs) && baselineMs <= cutoffMs);

  const preSyncVaultCount = useMemo(() => {
    const countMatching = (items: Array<{ location: string; locked: boolean; isBaseline?: boolean }>) =>
      items.filter(
        (i) => i.location === 'Vault' && Boolean(i.isBaseline) && (includeLockedInventory || !i.locked)
      ).length;
    return countMatching(evaluatedArmor) + countMatching(evaluatedWeapons);
  }, [evaluatedArmor, evaluatedWeapons, includeLockedInventory]);

  const matchesLatestWindow = (item: {
    location: string;
    locked: boolean;
    lootedAt?: string;
    isBaseline?: boolean;
  }) => {
    // Hide locked (already managed) items by default so players only appraise undecided drops
    if (!includeLockedInventory && item.locked) return false;

    // Postmaster items are ALWAYS "latest" as they haven't been decided on
    if (item.location === 'Postmaster') return true;
    if (timeSpan === 'postmaster_only') return false;

    // Observed timestamp inside selected window (from Play Session / snapshot history / demo)
    if (item.lootedAt && !item.isBaseline) {
      const ts = Date.parse(item.lootedAt);
      return Number.isFinite(ts) && ts >= cutoffMs;
    }

    // Pre-sync items lack Bungie acquisition timestamps:
    // Character Inventory items are un-vaulted drops right on the Guardian, so always include them
    if (item.isBaseline && item.location === 'Inventory') {
      return true;
    }

    // Optionally surface pre-sync Vault items (sorted newest-first by Bungie instanceId)
    if (includePreSyncVault && item.isBaseline && item.location === 'Vault') {
      return true;
    }

    return false;
  };

  const scopedWeapons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedWeapons
      .filter((w) => {
        if (!matchesLatestWindow(w)) return false;
        if (q) {
          const allCols = w.perkColumns?.flatMap((c) => c.perks) ?? [...w.column3Perks, ...w.column4Perks];
          const perks = allCols.map((p) => p.name).join(' ');
          const hay = `${w.name} ${w.tierType ?? ''} ${w.isFixedRoll ? 'fixed roll collections' : ''} ${w.weaponType} ${w.damageType} ${w.location} ${w.originTrait ?? ''} ${perks}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const locDiff = (LOCATION_RANK[a.location] ?? 9) - (LOCATION_RANK[b.location] ?? 9);
        if (locDiff !== 0) return locDiff;
        return compareRecency(a, b);
      });
  }, [evaluatedWeapons, cutoffMs, timeSpan, includeLockedInventory, includePreSyncVault, searchQuery]);

  const scopedArmor = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedArmor
      .filter((a) => {
        if (!matchesLatestWindow(a)) return false;
        if (q) {
          const hay = `${a.name} ${a.setName} ${a.archetype} ${a.slot} ${a.guardianClass} ${a.location}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const locDiff = (LOCATION_RANK[a.location] ?? 9) - (LOCATION_RANK[b.location] ?? 9);
        if (locDiff !== 0) return locDiff;
        return compareRecency(a, b);
      });
  }, [evaluatedArmor, cutoffMs, timeSpan, includeLockedInventory, includePreSyncVault, searchQuery]);

  const activeWindowSummary = useMemo(() => {
    if (timeSpan === 'postmaster_only') {
      return 'Showing Postmaster items only';
    }
    if (timeSpan === 'session' && lastSession) {
      const timeFormatted = new Date(lastSession.startedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `Last play session started ${formatRelativeTime(lastSession.startedAt)} (${timeFormatted}, ${lastSession.durationMinutes}m${lastSession.characterClass ? ` · ${lastSession.characterClass}` : ''}) → Now · Postmaster always included`;
    }
    const labelMap: Record<TimeSpanPreset, string> = {
      session: 'Most recent play session → Now',
      '6h': 'Last 6 hours',
      '24h': 'Last 24 hours',
      '3d': 'Last 3 days',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      postmaster_only: 'Postmaster only',
    };
    return `${labelMap[timeSpan]} · Postmaster always included`;
  }, [timeSpan, lastSession]);

  return (
    <div className="space-y-4">
      {/* Session & Time-Span Toolbar */}
      <div className="bg-[#131722] border border-white/10 rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Time Span Presets */}
            <div className="inline-flex flex-wrap items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded-md">
              {(
                [
                  { id: 'session', label: 'Last Session → Now' },
                  { id: '6h', label: '6h' },
                  { id: '24h', label: '24h' },
                  { id: '3d', label: '3d' },
                  { id: '7d', label: '7d' },
                  { id: '30d', label: '30d' },
                  { id: 'postmaster_only', label: `Postmaster (${postmasterCount})` },
                ] as const
              ).map((opt) => {
                const isActive = timeSpan === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTimeSpan(opt.id)}
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#1F2738] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Filter Toggle Buttons on the same line */}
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
              title="Flag Armor 3.0 drops that don't match any enabled 3-stat target as Safe to Dismantle"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                shardOffTargetRolls && hasEnabledTargets
                  ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Shard off-target stats rolls</span>
            </button>

            <button
              type="button"
              aria-pressed={includeLockedInventory}
              onClick={() => setIncludeLockedInventory((v) => !v)}
              title="Include already-locked items from your inventory, Postmaster, and recent drops (unchecked by default so only undecided drops appear)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                includeLockedInventory
                  ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                  : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Include locked inventory</span>
            </button>
          </div>

          <div className="relative w-full sm:w-48 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, perk, set..."
              className="w-full bg-[#0B0E14] border border-white/10 rounded-md pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Active Session & Time-Window Info Row */}
        <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sky-300 font-medium">{activeWindowSummary}</span>
            {vaultSource === 'live' && timeSpan !== 'postmaster_only' && !snapshotCoversWindow && (
              <span className="text-amber-300/90">
                · Drop tracking started{' '}
                {Number.isFinite(baselineMs) && snapshotBaselineAt
                  ? formatRelativeTime(snapshotBaselineAt)
                  : 'this sync'}{' '}
                (Bungie API does not expose acquisition dates for older Vault gear). Showing Postmaster &amp; Character Inventory.
              </span>
            )}
          </div>
          {vaultSource === 'live' && timeSpan !== 'postmaster_only' && !snapshotCoversWindow && preSyncVaultCount > 0 && (
            <button
              type="button"
              aria-pressed={includePreSyncVault}
              onClick={() => setIncludePreSyncVault((v) => !v)}
              title="Include pre-sync Vault items sorted newest-first by Bungie item ID"
              className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                includePreSyncVault
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-[#0B0E14] border-white/15 text-slate-300 hover:text-white hover:border-white/30'
              }`}
            >
              {includePreSyncVault
                ? `Hiding pre-sync Vault`
                : `Include ${includeLockedInventory ? '' : 'unlocked '}Vault (${preSyncVaultCount})`}
            </button>
          )}
        </div>
      </div>

      {/* Multi-Target 3-Main-Stat Armor Profiles & Keep Armor Sets */}
      {statTargetsPanel}
      {keepSetsPanel}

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
          busyLockIds={busyLockIds}
          onToggleLock={onToggleLock}
          onBatchLock={onBatchLock}
          batchBusy={batchBusy}
          defaultWeaponSort="recent"
          defaultArmorSort="recent"
          emptyWeaponsMessage={
            includeLockedInventory
              ? 'No weapons in Postmaster or the selected time span.'
              : 'No unlocked weapons in Postmaster or the selected time span.'
          }
          emptyArmorMessage={
            includeLockedInventory
              ? 'No armor pieces in Postmaster or the selected time span.'
              : 'No unlocked armor pieces in Postmaster or the selected time span.'
          }
        />
      )}
    </div>
  );
}
