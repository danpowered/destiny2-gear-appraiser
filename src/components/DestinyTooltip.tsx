import { useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type {
  ArmorStats,
  EvaluatedArmor,
  EvaluatedWeapon,
} from '../types/destiny.ts';
import type { TileEntry } from './DestinyItemTile.tsx';

interface DestinyTooltipProps {
  entry: TileEntry;
  anchorRect: DOMRect;
  allArmor: EvaluatedArmor[];
  allWeapons: EvaluatedWeapon[];
}

const STAT_ORDER: Array<{ key: keyof Omit<ArmorStats, 'total'>; label: string }> = [
  { key: 'weapons', label: 'Weapons' },
  { key: 'health', label: 'Health' },
  { key: 'class', label: 'Class' },
  { key: 'grenade', label: 'Grenade' },
  { key: 'melee', label: 'Melee' },
  { key: 'super', label: 'Super' },
];

function TooltipRarityHeader({
  name,
  subtitle,
  power,
  tier,
  isLegacy,
  headerBg,
}: {
  name: string;
  subtitle: string;
  power: number;
  tier: number;
  isLegacy?: boolean;
  headerBg: string;
}) {
  const clampedTier = Math.max(0, Math.min(5, Math.round(tier)));
  const isHighTier = clampedTier >= 4;

  return (
    <div className={`${headerBg} flex items-stretch min-h-[56px]`}>
      {/* Left Tier Diamond Strip matching the square slot visual language */}
      {clampedTier > 0 && (
        <div
          className="w-[22px] shrink-0 bg-black/40 border-r border-white/10 flex flex-col items-center justify-center gap-[2.5px] py-1.5"
          title={`Tier ${clampedTier}`}
          aria-label={`Tier ${clampedTier}`}
        >
          {Array.from({ length: clampedTier }).map((_, idx) => (
            <svg
              key={idx}
              viewBox="0 0 10 10"
              className="w-[7px] h-[7px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
              aria-hidden="true"
            >
              <polygon points="5,0.4 9.6,5 5,9.6 0.4,5" fill="#DFC463" />
            </svg>
          ))}
        </div>
      )}

      <div className="flex-1 min-w-0 px-3 py-2 flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h3
            className={`font-display font-bold uppercase tracking-wide text-white leading-tight ${
              isHighTier ? 'text-[16px]' : 'text-[18px]'
            }`}
          >
            {name}
          </h3>
          <p className="text-[11px] text-white/80 mt-0.5 truncate">{subtitle}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="font-mono text-base font-bold tabular-nums text-[#F5DC56] leading-none">
            {power}
          </div>
          {isLegacy && (
            <div className="text-[10px] font-mono text-white/80 mt-1">Legacy 2.0</div>
          )}
        </div>
      </div>
    </div>
  );
}

function ArmorTooltipCard({
  item,
  compareTo,
  headerLabel,
  showCoaching,
}: {
  item: EvaluatedArmor;
  compareTo?: EvaluatedArmor;
  headerLabel?: string;
  showCoaching: boolean;
}) {
  const isKeep = item.verdictCategory === 'keep';
  const isReview = item.verdictCategory === 'review';
  const isLegacy = item.verdictCategory === 'legacy';
  const verdictColor = isKeep
    ? 'text-emerald-400'
    : isReview
      ? 'text-sky-400'
      : isLegacy
        ? 'text-amber-400'
        : 'text-rose-400';
  const VerdictIcon = isKeep
    ? CheckCircle2
    : isReview
      ? HelpCircle
      : isLegacy
        ? ShieldAlert
        : Trash2;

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
      <TooltipRarityHeader
        name={item.name}
        subtitle={`${item.tierType} ${item.slot} · ${item.guardianClass}`}
        power={item.power}
        tier={item.isArmor3 ? item.armorTier : 0}
        isLegacy={!item.isArmor3}
        headerBg={headerBg}
      />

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
          const isTargetStat = item.matchedTargets?.some((t) => t.stats.includes(key)) ?? false;
          const isSpike = val >= 20;

          const barFill = isTargetStat
            ? 'bg-[#E5A93C]'
            : isSpike
              ? item.armorTier === 5
                ? 'bg-[#E5A93C]'
                : 'bg-sky-400'
              : 'bg-slate-200';

          return (
            <div key={key} className="flex items-center gap-2 text-xs">
              <span
                className={`w-16 text-right shrink-0 ${
                  isTargetStat
                    ? 'text-[#F5DC56] font-medium'
                    : 'text-slate-300'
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
          <span className="text-slate-400 font-medium">
            {item.rawStats && item.rawStats.total !== item.stats.total
              ? 'Projected MW Total'
              : item.masterworked
                ? 'Masterwork Total'
                : 'Base Stat Total'}
          </span>
          <div className="flex items-center gap-2 font-mono font-bold tabular-nums">
            <span className="text-white">{item.stats.total}</span>
            {item.rawStats && item.rawStats.total !== item.stats.total && (
              <span className="text-[10px] font-normal text-slate-400">
                (Base {item.rawStats.total})
              </span>
            )}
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
        </div>
      )}
    </div>
  );
}

function WeaponTooltipCard({
  item,
  compareTo,
  headerLabel,
  showCoaching,
}: {
  item: EvaluatedWeapon;
  compareTo?: EvaluatedWeapon;
  headerLabel?: string;
  showCoaching: boolean;
}) {
  const isKeep = item.verdictCategory === 'keep';
  const isReview = item.verdictCategory === 'review';

  const verdictColor =
    item.verdict === 'Keep (Community God Roll)'
      ? 'text-emerald-300'
      : item.verdict === 'Keep (Multi-Perk Compression)'
        ? 'text-[#E5A93C]'
        : item.verdict === 'PvP Roll'
          ? 'text-sky-400'
          : isKeep
            ? 'text-emerald-400'
            : isReview
              ? 'text-amber-400'
              : 'text-rose-400';

  const VerdictIcon =
    item.verdict === 'Keep (Community God Roll)'
      ? ThumbsUp
      : item.verdict === 'Keep (Multi-Perk Compression)'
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
      <TooltipRarityHeader
        name={item.name}
        subtitle={`${item.damageType} ${item.weaponType} · ${item.ammoType}`}
        power={item.power}
        tier={item.weaponTier}
        headerBg="bg-[#48295B] border-t-2 border-[#7E4D9B]"
      />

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
            {item.column3Perks.map((p, i) => {
              const sharedWithCompare = compareTo?.column3Perks.some(
                (cp) => cp.name.toLowerCase() === p.name.toLowerCase()
              );
              return (
                <div
                  key={i}
                  className={`text-xs px-2 py-1 rounded border flex items-center justify-between gap-1 ${
                    compareTo && !sharedWithCompare
                      ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100 font-medium'
                      : p.isActive
                        ? 'bg-sky-500/15 border-sky-400/40 text-white font-medium'
                        : 'bg-white/[0.02] border-white/[0.06] text-slate-300'
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  {compareTo && !sharedWithCompare && (
                    <span className="text-[9px] font-mono text-emerald-300 shrink-0">DIFF</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Column 4
          </div>
          <div className="space-y-1">
            {item.column4Perks.map((p, i) => {
              const sharedWithCompare = compareTo?.column4Perks.some(
                (cp) => cp.name.toLowerCase() === p.name.toLowerCase()
              );
              return (
                <div
                  key={i}
                  className={`text-xs px-2 py-1 rounded border flex items-center justify-between gap-1 ${
                    compareTo && !sharedWithCompare
                      ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100 font-medium'
                      : p.isActive
                        ? 'bg-[#E5A93C]/15 border-[#E5A93C]/40 text-white font-medium'
                        : 'bg-white/[0.02] border-white/[0.06] text-slate-300'
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  {compareTo && !sharedWithCompare && (
                    <span className="text-[9px] font-mono text-emerald-300 shrink-0">DIFF</span>
                  )}
                </div>
              );
            })}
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

          {item.bestCommunityMatch && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-medium">
                <ThumbsUp className="w-2.5 h-2.5" />
                <span>
                  {item.bestCommunityMatch.matchType === 'exact'
                    ? 'Community Wishlist'
                    : 'Wishlist Traits'}
                </span>
              </span>
              {item.bestCommunityMatch.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-slate-300 font-mono"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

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
        </div>
      )}
    </div>
  );
}

export function DestinyTooltip({
  entry,
  anchorRect,
  allArmor,
  allWeapons,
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
      if (compareArmor) {
        compareArmorLabel =
          compareArmor.armorTier > entry.item.armorTier
            ? `Higher-Tier in ${compareArmor.location}`
            : entry.item.dominatedBy.isNearDuplicate
              ? `Almost Similar in ${compareArmor.location}`
              : `Better Piece in ${compareArmor.location}`;
      }
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareArmor = allArmor.find((a) => a.instanceId === entry.item.replacesItems![0].instanceId);
      if (compareArmor) {
        compareArmorLabel = `Replaces Piece in ${compareArmor.location}`;
      }
    }
  } else {
    if (entry.item.betterCopyId) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.betterCopyId);
      if (compareWeapon) {
        compareWeaponLabel = `Keeper Copy in ${compareWeapon.location}`;
      }
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.replacesItems![0].instanceId);
      if (compareWeapon) {
        compareWeaponLabel = `Replaces Copy in ${compareWeapon.location}`;
      }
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
  ]);

  return (
    <div
      ref={containerRef}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className="fixed z-50 max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] overflow-y-auto pointer-events-none"
    >
      <div className="space-y-2">
        {/* Tooltip Body (Single or Side-by-Side Compare) */}
        <div className="flex flex-col md:flex-row items-start gap-3">
          {entry.kind === 'armor' ? (
            <>
              <ArmorTooltipCard
                item={entry.item}
                compareTo={compareArmor}
                headerLabel={compareArmor ? 'Selected Drop / Item' : undefined}
                showCoaching={true}
              />
              {compareArmor && (
                <ArmorTooltipCard
                  item={compareArmor}
                  headerLabel={compareArmorLabel}
                  showCoaching={false}
                />
              )}
            </>
          ) : (
            <>
              <WeaponTooltipCard
                item={entry.item}
                compareTo={compareWeapon}
                headerLabel={compareWeapon ? 'Selected Weapon' : undefined}
                showCoaching={true}
              />
              {compareWeapon && (
                <WeaponTooltipCard
                  item={compareWeapon}
                  compareTo={entry.item}
                  headerLabel={compareWeaponLabel}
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
