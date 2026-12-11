import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  Download,
  Lock,
  Search,
  Sparkles,
  Trash2,
  Upload,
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
  onExportSnapshots?: () => void;
  onImportSnapshots?: (file: File) => Promise<{ importedCount: number }>;
  assumeMasterworked: boolean;
  onAssumeMasterworkedChange: (next: boolean) => void;
  shardOffTargetRolls: boolean;
  onShardOffTargetChange: (next: boolean) => void;
  hasEnabledTargets: boolean;
  statTargetsPanel?: ReactNode;
  keepSetsPanel?: ReactNode;
  loadingProfile: boolean;
  busyLockIds: Set<string>;
  retainedLockedIds?: Set<string>;
  batchBusy: boolean;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onBatchLock: (items: Array<{ instanceId: string; nextLocked: boolean }>) => Promise<void>;
}

const EMPTY_ID_SET = new Set<string>();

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
  onExportSnapshots,
  onImportSnapshots,
  assumeMasterworked,
  onAssumeMasterworkedChange,
  shardOffTargetRolls,
  onShardOffTargetChange,
  hasEnabledTargets,
  statTargetsPanel,
  keepSetsPanel,
  loadingProfile,
  busyLockIds,
  retainedLockedIds = EMPTY_ID_SET,
  batchBusy,
  onToggleLock,
  onBatchLock,
}: LatestDropsViewProps) {
  const [timeSpan, setTimeSpan] = useState<TimeSpanPreset>('session');
  const [includeLockedInventory, setIncludeLockedInventory] = useState<boolean>(false);
  const [includePreSyncGear, setIncludePreSyncGear] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSnapshots) return;
    setBackupFeedback(null);
    try {
      const { importedCount } = await onImportSnapshots(file);
      setBackupFeedback({
        kind: 'success',
        text: `Imported ${importedCount} item timestamps`,
      });
    } catch (err) {
      setBackupFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to import snapshot backup.',
      });
    }
  };

  const postmasterCount = useMemo(() => {
    return (
      evaluatedArmor.filter(
        (a) =>
          a.location === 'Postmaster' &&
          (includeLockedInventory || !a.locked || retainedLockedIds.has(a.instanceId))
      ).length +
      evaluatedWeapons.filter(
        (w) =>
          w.location === 'Postmaster' &&
          (includeLockedInventory || !w.locked || retainedLockedIds.has(w.instanceId))
      ).length
    );
  }, [evaluatedArmor, evaluatedWeapons, includeLockedInventory, retainedLockedIds]);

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

  const preSyncGearCount = useMemo(() => {
    const countMatching = (
      items: Array<{ instanceId: string; location: string; locked: boolean; isBaseline?: boolean }>
    ) =>
      items.filter(
        (i) =>
          (i.location === 'Vault' || i.location === 'Inventory') &&
          Boolean(i.isBaseline) &&
          (includeLockedInventory || !i.locked || retainedLockedIds.has(i.instanceId))
      ).length;
    return countMatching(evaluatedArmor) + countMatching(evaluatedWeapons);
  }, [evaluatedArmor, evaluatedWeapons, includeLockedInventory, retainedLockedIds]);

  const matchesLatestWindow = (item: {
    instanceId: string;
    location: string;
    locked: boolean;
    lootedAt?: string;
    isBaseline?: boolean;
  }) => {
    // Hide already-locked items by default, but keep items locked in this session visible until refresh
    if (!includeLockedInventory && item.locked && !retainedLockedIds.has(item.instanceId)) {
      return false;
    }

    // Postmaster items are ALWAYS "latest" as they haven't been decided on
    if (item.location === 'Postmaster') return true;
    if (timeSpan === 'postmaster_only') return false;

    // Observed timestamp inside selected window (from Play Session / snapshot history / demo)
    if (item.lootedAt && !item.isBaseline) {
      const ts = Date.parse(item.lootedAt);
      return Number.isFinite(ts) && ts >= cutoffMs;
    }

    // Pre-sync items lack Bungie acquisition timestamps: only surface when explicitly toggled
    if (
      includePreSyncGear &&
      item.isBaseline &&
      (item.location === 'Vault' || item.location === 'Inventory')
    ) {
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
          const hay = `${w.name} ${w.tierType ?? ''} ${w.crafted ? 'crafted shaped' : ''} ${w.isFixedRoll ? 'fixed roll collections' : ''} ${w.weaponType} ${w.damageType} ${w.location} ${w.originTrait ?? ''} ${perks}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const locDiff = (LOCATION_RANK[a.location] ?? 9) - (LOCATION_RANK[b.location] ?? 9);
        if (locDiff !== 0) return locDiff;
        return compareRecency(a, b);
      });
  }, [evaluatedWeapons, cutoffMs, timeSpan, includeLockedInventory, includePreSyncGear, searchQuery, retainedLockedIds]);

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
  }, [evaluatedArmor, cutoffMs, timeSpan, includeLockedInventory, includePreSyncGear, searchQuery, retainedLockedIds]);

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
              title="Include already-locked items from your inventory, Postmaster, and recent drops (items locked in this view stay dimmed until refresh)"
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
            {vaultSource === 'live' && timeSpan !== 'postmaster_only' && (
              <span className={snapshotCoversWindow ? 'text-slate-400' : 'text-amber-300/90'}>
                · Drop tracking started{' '}
                {Number.isFinite(baselineMs) && snapshotBaselineAt
                  ? formatRelativeTime(snapshotBaselineAt)
                  : 'this sync'}
                {!snapshotCoversWindow &&
                  ' (older Inventory & Vault items pre-date tracking; only Postmaster & newly dropped gear show by default)'}
                {' · Saved in this browser'}
              </span>
            )}
            {backupFeedback && (
              <span
                className={
                  backupFeedback.kind === 'error' ? 'text-rose-300' : 'text-emerald-300'
                }
              >
                · {backupFeedback.text}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onExportSnapshots && onImportSnapshots && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={vaultSource !== 'live'}
                  onClick={() => {
                    setBackupFeedback(null);
                    onExportSnapshots();
                    setBackupFeedback({ kind: 'success', text: 'Backup downloaded' });
                  }}
                  title={
                    vaultSource === 'live'
                      ? 'Download a JSON backup of your drop timestamps to keep or move to another browser'
                      : 'Switch to Live (Connect Bungie.net) to export your drop history'
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-white/10 bg-[#0B0E14] text-slate-300 hover:text-white hover:border-white/25 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:text-slate-300 disabled:hover:border-white/10"
                >
                  <Download className="w-3 h-3" />
                  <span>Export history</span>
                </button>
                <button
                  type="button"
                  disabled={vaultSource !== 'live'}
                  onClick={() => fileInputRef.current?.click()}
                  title={
                    vaultSource === 'live'
                      ? 'Restore or merge drop timestamps from a previously exported JSON backup'
                      : 'Switch to Live (Connect Bungie.net) to import drop history'
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-white/10 bg-[#0B0E14] text-slate-300 hover:text-white hover:border-white/25 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:text-slate-300 disabled:hover:border-white/10"
                >
                  <Upload className="w-3 h-3" />
                  <span>Import</span>
                </button>
              </>
            )}
            {vaultSource === 'live' &&
              timeSpan !== 'postmaster_only' &&
              !snapshotCoversWindow &&
              preSyncGearCount > 0 && (
                <button
                  type="button"
                  aria-pressed={includePreSyncGear}
                  onClick={() => setIncludePreSyncGear((v) => !v)}
                  title="Include pre-sync Inventory & Vault items sorted newest-first by Bungie item ID"
                  className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    includePreSyncGear
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-[#0B0E14] border-white/15 text-slate-300 hover:text-white hover:border-white/30'
                  }`}
                >
                  {includePreSyncGear
                    ? 'Hiding pre-sync Gear'
                    : `Include ${includeLockedInventory ? '' : 'unlocked '}pre-sync Gear (${preSyncGearCount})`}
                </button>
              )}
          </div>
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
          retainedLockedIds={retainedLockedIds}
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
