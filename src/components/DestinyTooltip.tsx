import { useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  HelpCircle,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type {
  ArmorStats,
  CombatMode,
  EvaluatedArmor,
  EvaluatedWeapon,
} from '../types/destiny.ts';
import type { TileEntry } from './DestinyItemTile.tsx';

interface DestinyTooltipProps {
  entry: TileEntry;
  anchorRect: DOMRect;
  pinned: boolean;
  coachMode: boolean;
  combatMode: CombatMode;
  allArmor: EvaluatedArmor[];
  allWeapons: EvaluatedWeapon[];
  busyLockIds: Set<string>;
  onToggleLock: (instanceId: string, nextLocked: boolean) => void;
  onClose: () => void;
}

const STAT_ORDER: Array<{ key: keyof Omit<ArmorStats, 'total'>; label: string }> = [
  { key: 'weapons', label: 'Weapons' },
  { key: 'health', label: 'Health' },
  { key: 'class', label: 'Class' },
  { key: 'grenade', label: 'Grenade' },
  { key: 'melee', label: 'Melee' },
  { key: 'super', label: 'Super' },
];

function ArmorTooltipCard({
  item,
  compareTo,
  headerLabel,
  coachMode,
  combatMode,
  showCoaching,
}: {
  item: EvaluatedArmor;
  compareTo?: EvaluatedArmor;
  headerLabel?: string;
  coachMode: boolean;
  combatMode: CombatMode;
  showCoaching: boolean;
}) {
  const isKeep = item.verdictCategory === 'keep';
  const isLegacy = item.verdictCategory === 'legacy';
  const verdictColor = isKeep
    ? 'text-emerald-400'
    : isLegacy
      ? 'text-amber-400'
      : 'text-rose-400';
  const VerdictIcon = isKeep ? CheckCircle2 : isLegacy ? ShieldAlert : Trash2;

  const isExotic = item.tierType === 'Exotic';
  const headerBg = isExotic
    ? 'bg-[#8F6D1E] border-t-2 border-[#E5C158]'
    : 'bg-[#48295B] border-t-2 border-[#7E4D9B]';

  const totalDelta = compareTo ? item.stats.total - compareTo.stats.total : null;

  return (
    <div className="w-[320px] sm:w-[340px] bg-[#10141E]/98 border border-white/20 rounded-md shadow-2xl overflow-hidden text-left">
      {/* Comparison context strip (if comparison card) */}
      {headerLabel && (
        <div className="px-3.5 py-1.5 bg-[#0B0E14] border-b border-white/10 text-[10px] font-mono uppercase tracking-wider text-sky-300 flex items-center justify-between">
          <span>{headerLabel}</span>
          <span className="text-slate-400">{item.location}</span>
        </div>
      )}

      {/* Destiny 2 Rarity Header */}
      <div className={`px-3.5 py-2.5 ${headerBg}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white truncate">
              {item.name}
            </h3>
            <p className="text-[11px] text-white/80">
              {item.tierType} {item.slot} · {item.guardianClass}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-base font-bold tabular-nums text-[#F5DC56] leading-none">
              {item.power}
            </div>
            <div className="text-[10px] font-mono text-white/80 mt-0.5">
              {item.isArmor3 ? `Tier ${item.armorTier}` : 'Legacy 2.0'}
            </div>
          </div>
        </div>
      </div>

      {/* Metadata Bar */}
      <div className="px-3.5 py-2 bg-[#0B0E14]/90 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="font-medium text-white">{item.archetype}</span>
          <span className="text-slate-600">·</span>
          <span>{item.setName}</span>
          {item.hasTuningSlot && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-[#E5A93C]">Tuning Slot</span>
            </>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-400">{item.location}</span>
      </div>

      {/* Destiny 6-Stat Bars (with optional inline comparison deltas) */}
      <div className="px-3.5 py-3 space-y-1.5 bg-[#121724]">
        {STAT_ORDER.map(({ key, label }) => {
          const val = item.stats[key];
          const pct = Math.min(100, Math.round((val / 35) * 100));
          const delta = compareTo ? val - compareTo.stats[key] : null;
          const isHealthWarn = combatMode === 'PvE' && key === 'health' && val >= 18;
          const isSpike = val >= 20 && !isHealthWarn;

          const barFill = isHealthWarn
            ? 'bg-amber-400'
            : isSpike
              ? item.armorTier === 5
                ? 'bg-[#E5A93C]'
                : 'bg-sky-400'
              : 'bg-slate-200';

          return (
            <div key={key} className="flex items-center gap-2 text-xs">
              <span
                className={`w-16 text-right shrink-0 ${
                  isHealthWarn ? 'text-amber-300' : 'text-slate-300'
                }`}
              >
                {label}
              </span>
              <div className="flex-1 h-2 bg-white/[0.08] overflow-hidden">
                <div className={`h-full ${barFill}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="w-6 text-right font-mono font-semibold tabular-nums text-white shrink-0">
                {val}
              </span>
              {delta !== null && (
                <span
                  className={`w-8 text-right font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                    delta > 0
                      ? 'text-emerald-400'
                      : delta < 0
                        ? 'text-rose-400'
                        : 'text-slate-500'
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta === 0 ? '0' : delta}
                </span>
              )}
            </div>
          );
        })}

        {/* Total Row */}
        <div className="pt-1.5 mt-1.5 border-t border-white/[0.08] flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium">Base Stat Total</span>
          <div className="flex items-center gap-2 font-mono font-bold tabular-nums">
            <span className="text-white">{item.stats.total}</span>
            {totalDelta !== null && (
              <span
                className={`text-[11px] ${
                  totalDelta > 0
                    ? 'text-emerald-400'
                    : totalDelta < 0
                      ? 'text-rose-400'
                      : 'text-slate-500'
                }`}
              >
                ({totalDelta > 0 ? `+${totalDelta}` : totalDelta})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Coaching Section Underneath Stats */}
      {showCoaching && (
        <div className="px-3.5 py-2.5 bg-[#0D111A] border-t border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${verdictColor}`}>
              <VerdictIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.verdict}</span>
            </span>
            {item.locked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#E5A93C]">
                <Lock className="w-2.5 h-2.5" />
                Locked
              </span>
            )}
          </div>

          <p className="text-xs font-medium text-sky-300 leading-snug">{item.coachHeadline}</p>

          {item.pveHealthWarning && (
            <p className="flex items-start gap-1.5 text-[11px] text-amber-300 leading-snug">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{item.pveHealthWarning}</span>
            </p>
          )}

          {coachMode && (
            <ul className="space-y-1 text-[11px] text-slate-300 leading-snug">
              {item.cleanupReasons?.map((reason, i) => (
                <li key={`c-${i}`} className="flex items-start gap-1.5 text-rose-300">
                  <span className="select-none">•</span>
                  <span>{reason}</span>
                </li>
              ))}
              {item.coachDetails.slice(0, 2).map((line, i) => (
                <li key={`d-${i}`} className="flex items-start gap-1.5">
                  <span className="text-slate-500 select-none">•</span>
                  <span>{line}</span>
                </li>
              ))}
              {item.thresholdInsights.slice(0, 2).map((insight, i) => (
                <li key={`t-${i}`} className="flex items-start gap-1.5 text-sky-200/90">
                  <span className="text-sky-400 select-none">•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function WeaponTooltipCard({
  item,
  headerLabel,
  coachMode,
  showCoaching,
}: {
  item: EvaluatedWeapon;
  headerLabel?: string;
  coachMode: boolean;
  showCoaching: boolean;
}) {
  const isKeep = item.verdictCategory === 'keep';
  const isReview = item.verdictCategory === 'review';

  const verdictColor =
    item.verdict === 'Keep (Multi-Perk Compression)'
      ? 'text-[#E5A93C]'
      : item.verdict === 'PvP Roll'
        ? 'text-sky-400'
        : isKeep
          ? 'text-emerald-400'
          : isReview
            ? 'text-amber-400'
            : 'text-rose-400';

  const VerdictIcon =
    item.verdict === 'Keep (Multi-Perk Compression)'
      ? Sparkles
      : item.verdict === 'PvP Roll'
        ? Swords
        : isKeep
          ? CheckCircle2
          : isReview
            ? HelpCircle
            : Trash2;

  return (
    <div className="w-[320px] sm:w-[340px] bg-[#10141E]/98 border border-white/20 rounded-md shadow-2xl overflow-hidden text-left">
      {headerLabel && (
        <div className="px-3.5 py-1.5 bg-[#0B0E14] border-b border-white/10 text-[10px] font-mono uppercase tracking-wider text-sky-300 flex items-center justify-between">
          <span>{headerLabel}</span>
          <span className="text-slate-400">{item.location}</span>
        </div>
      )}

      {/* Destiny 2 Weapon Rarity Header */}
      <div className="px-3.5 py-2.5 bg-[#48295B] border-t-2 border-[#7E4D9B]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white truncate">
              {item.name}
            </h3>
            <p className="text-[11px] text-white/80">
              {item.damageType} {item.weaponType} · {item.ammoType}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-base font-bold tabular-nums text-[#F5DC56] leading-none">
              {item.power}
            </div>
            <div className="text-[10px] font-mono text-white/80 mt-0.5">Tier {item.weaponTier}</div>
          </div>
        </div>
      </div>

      {/* Metadata Bar */}
      <div className="px-3.5 py-2 bg-[#0B0E14]/90 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-slate-300">
          <span>MW: {item.masterwork}</span>
          {item.originTrait && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-sky-300">{item.originTrait}</span>
            </>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-400">{item.location}</span>
      </div>

      {/* Perks Matrix */}
      <div className="px-3.5 py-3 bg-[#121724] grid grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Column 3
          </div>
          <div className="space-y-1">
            {item.column3Perks.map((p, i) => (
              <div
                key={i}
                className={`text-xs px-2 py-1 rounded border ${
                  p.isActive
                    ? 'bg-sky-500/15 border-sky-400/40 text-white font-medium'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-300'
                }`}
              >
                {p.name}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Column 4
          </div>
          <div className="space-y-1">
            {item.column4Perks.map((p, i) => (
              <div
                key={i}
                className={`text-xs px-2 py-1 rounded border ${
                  p.isActive
                    ? 'bg-[#E5A93C]/15 border-[#E5A93C]/40 text-white font-medium'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-300'
                }`}
              >
                {p.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Coaching Section Underneath Perks */}
      {showCoaching && (
        <div className="px-3.5 py-2.5 bg-[#0D111A] border-t border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${verdictColor}`}>
              <VerdictIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.verdict}</span>
            </span>
            {item.locked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#E5A93C]">
                <Lock className="w-2.5 h-2.5" />
                Locked
              </span>
            )}
          </div>

          <p className="text-xs font-medium text-sky-300 leading-snug">{item.coachHeadline}</p>

          {coachMode && (
            <ul className="space-y-1 text-[11px] text-slate-300 leading-snug">
              {item.cleanupReasons?.map((reason, i) => (
                <li key={`c-${i}`} className="flex items-start gap-1.5 text-rose-300">
                  <span className="select-none">•</span>
                  <span>{reason}</span>
                </li>
              ))}
              {item.coachDetails.slice(0, 3).map((line, i) => (
                <li key={`d-${i}`} className="flex items-start gap-1.5">
                  <span className="text-slate-500 select-none">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function DestinyTooltip({
  entry,
  anchorRect,
  pinned,
  coachMode,
  combatMode,
  allArmor,
  allWeapons,
  busyLockIds,
  onToggleLock,
  onClose,
}: DestinyTooltipProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: anchorRect.right + 12,
    top: anchorRect.top,
  });

  // Resolve side-by-side comparison peer if item is dominated/almost-similar OR upgrades an existing item
  let compareArmor: EvaluatedArmor | undefined;
  let compareArmorLabel: string | undefined;
  let compareWeapon: EvaluatedWeapon | undefined;
  let compareWeaponLabel: string | undefined;

  if (entry.kind === 'armor') {
    if (entry.item.dominatedBy?.instanceId) {
      compareArmor = allArmor.find((a) => a.instanceId === entry.item.dominatedBy!.instanceId);
      compareArmorLabel = entry.item.dominatedBy.isNearDuplicate
        ? 'Almost Similar in Inventory'
        : 'Better Piece in Inventory';
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareArmor = allArmor.find((a) => a.instanceId === entry.item.replacesItems![0].instanceId);
      compareArmorLabel = 'Current Inventory Piece Replaced';
    }
  } else {
    if (entry.item.betterCopyId) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.betterCopyId);
      compareWeaponLabel = 'Better Copy in Inventory';
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.replacesItems![0].instanceId);
      compareWeaponLabel = 'Current Inventory Copy Replaced';
    }
  }

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;

    let left = anchorRect.right + pad;
    if (left + rect.width > vw - pad) {
      left = anchorRect.left - rect.width - pad;
    }
    if (left < pad) {
      left = Math.max(pad, Math.min(vw - rect.width - pad, anchorRect.left));
    }

    let top = anchorRect.top - 8;
    if (top + rect.height > vh - pad) {
      top = vh - rect.height - pad;
    }
    if (top < pad) {
      top = pad;
    }

    setPos({ left, top });
  }, [
    anchorRect.left,
    anchorRect.top,
    anchorRect.right,
    anchorRect.bottom,
    entry.item.instanceId,
    Boolean(compareArmor),
    Boolean(compareWeapon),
    coachMode,
    pinned,
  ]);

  const busy = busyLockIds.has(entry.item.instanceId);
  const isUpgrade = Boolean(entry.item.replacesItems && entry.item.replacesItems.length > 0);

  return (
    <div
      ref={containerRef}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className={`fixed z-50 max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] overflow-y-auto ${
        pinned ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="space-y-2">
        {/* Pinned Action Bar */}
        {pinned && (
          <div className="bg-[#0B0E14] border border-white/20 rounded-md px-3 py-1.5 flex items-center justify-between gap-3 shadow-lg">
            <span className="text-[11px] text-slate-300 inline-flex items-center gap-1.5">
              {isUpgrade && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Inspecting {entry.item.name}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggleLock(entry.item.instanceId, !entry.item.locked)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors cursor-pointer disabled:opacity-50 ${
                  entry.item.locked
                    ? 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                    : 'bg-[#E5A93C] border-[#E5A93C] text-[#0B0E14] hover:bg-[#f0b953]'
                }`}
              >
                {entry.item.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                <span>{entry.item.locked ? 'Unlock' : 'Lock'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tooltip"
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Tooltip Body (Single or Side-by-Side Compare) */}
        <div className="flex flex-col md:flex-row items-start gap-3">
          {entry.kind === 'armor' ? (
            <>
              <ArmorTooltipCard
                item={entry.item}
                compareTo={compareArmor}
                headerLabel={compareArmor ? 'Selected Drop / Item' : undefined}
                coachMode={coachMode}
                combatMode={combatMode}
                showCoaching={true}
              />
              {compareArmor && (
                <ArmorTooltipCard
                  item={compareArmor}
                  headerLabel={compareArmorLabel}
                  coachMode={false}
                  combatMode={combatMode}
                  showCoaching={false}
                />
              )}
            </>
          ) : (
            <>
              <WeaponTooltipCard
                item={entry.item}
                headerLabel={compareWeapon ? 'Selected Weapon' : undefined}
                coachMode={coachMode}
                showCoaching={true}
              />
              {compareWeapon && (
                <WeaponTooltipCard
                  item={compareWeapon}
                  headerLabel={compareWeaponLabel}
                  coachMode={false}
                  showCoaching={false}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
