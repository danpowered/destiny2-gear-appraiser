import { useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Lock,
  Sparkles,
  Swords,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type {
  ArmorStats,
  EvaluatedArmor,
  EvaluatedWeapon,
  GuardianClass,
  RollGrade,
  WeaponColumnKind,
  WeaponPerk,
  WeaponPerkColumn,
} from '../types/destiny.ts';
import type { TileEntry } from './DestinyItemTile.tsx';
import { CraftedGlyph, getTierDiamondColor } from './ItemVisual.tsx';

function formatLocationLabel(
  location: 'Postmaster' | 'Inventory' | 'Vault' | 'Equipped',
  locationClass?: GuardianClass
): string {
  if (location === 'Vault') return 'Vault';
  if (location === 'Equipped') {
    return locationClass ? `Equipped (${locationClass})` : 'Equipped';
  }
  if (location === 'Postmaster') {
    return locationClass ? `Postmaster (${locationClass})` : 'Postmaster';
  }
  return locationClass ? `${locationClass} Inventory` : 'Inventory';
}

function getGradeBadgeStyles(grade: RollGrade): {
  badge: string;
  bar: string;
} {
  const letter = grade[0];
  if (letter === 'S') {
    return {
      badge: 'bg-[#E5A93C]/20 border-[#E5A93C]/65 text-[#F5DC56]',
      bar: 'bg-[#E5A93C]/85',
    };
  }
  if (letter === 'A') {
    return {
      badge: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300',
      bar: 'bg-emerald-400/80',
    };
  }
  if (letter === 'B') {
    return {
      badge: 'bg-sky-500/20 border-sky-400/60 text-sky-300',
      bar: 'bg-sky-400/80',
    };
  }
  if (letter === 'C') {
    return {
      badge: 'bg-white/10 border-white/25 text-slate-200',
      bar: 'bg-slate-400/70',
    };
  }
  if (letter === 'D') {
    return {
      badge: 'bg-orange-500/20 border-orange-400/55 text-orange-300',
      bar: 'bg-orange-400/75',
    };
  }
  return {
    badge: 'bg-rose-500/20 border-rose-500/55 text-rose-300',
    bar: 'bg-rose-500/75',
  };
}

interface DestinyTooltipProps {
  entry: TileEntry;
  anchorRect: DOMRect;
  allArmor: EvaluatedArmor[];
  allWeapons: EvaluatedWeapon[];
}

const STAT_ORDER: Array<{ key: keyof Omit<ArmorStats, 'total'>; label: string }> = [
  { key: 'health', label: 'Health' },
  { key: 'melee', label: 'Melee' },
  { key: 'grenade', label: 'Grenade' },
  { key: 'super', label: 'Super' },
  { key: 'class', label: 'Class' },
  { key: 'weapons', label: 'Weapons' },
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
              <polygon points="5,0.4 9.6,5 5,9.6 0.4,5" fill={getTierDiamondColor(clampedTier)} />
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
  const verdictColor = isKeep
    ? 'text-emerald-400'
    : isReview
      ? 'text-sky-400'
      : 'text-rose-400';
  const VerdictIcon = isKeep
    ? CheckCircle2
    : isReview
      ? HelpCircle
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
          <span className="text-slate-400">{formatLocationLabel(item.location, item.locationClass)}</span>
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

function FallbackPerkGlyph({
  kind,
  name,
  className = 'w-5 h-5 sm:w-[22px] sm:h-[22px]',
}: {
  kind: WeaponColumnKind;
  name: string;
  className?: string;
}) {
  const lower = name.toLowerCase();

  if (kind === 'barrel') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <circle cx="12" cy="12" r="7" />
        <path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    );
  }

  if (kind === 'magazine') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <rect x="6.5" y="4" width="11" height="16" rx="1.5" />
        <path d="M9.5 8.5h5M9.5 12h5M9.5 15.5h3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'origin' || kind === 'stock') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M12 3 19 6.8v5.4c0 4.4-2.9 7.6-7 8.8-4.1-1.2-7-4.4-7-8.8V6.8L12 3Z" />
        <polygon points="12,7.8 14.8,12 12,16.2 9.2,12" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (/incandescent|scorch|solar|heal|firefly|explosive|bait/.test(lower)) {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M12 3c1.6 3.2 4.8 5.2 4.8 9a4.8 4.8 0 1 1-9.6 0c0-2.1 1.1-3.9 2.3-5.4.3 1.5 1.2 2.3 2.5 2.7-.3-2.1-.2-4.1 0-6.3Z" />
      </svg>
    );
  }

  if (/jolt|volt|eddy|arc|frenzy|onslaught|cascade/.test(lower)) {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M13.5 2.5 6 13h5.2l-1 8.5L18 11h-5.2l.7-8.5Z" strokeLinejoin="round" />
      </svg>
    );
  }

  if (/headstone|rime|chill|stasis|reconstruction|keep away|opening shot|snapshot/.test(lower)) {
    return (
      <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
        <polygon points="12,3 19.5,7.8 19.5,16.2 12,21 4.5,16.2 4.5,7.8" />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={`${className} text-white/95`} fill="none" stroke="currentColor" strokeWidth="1.75">
      <polygon points="12,3 21,12 12,21 3,12" />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function isPerkEnhanced(perk: WeaponPerk): boolean {
  return Boolean(perk.isEnhanced || /^enhanced\s+/i.test(perk.name));
}

function PerkSocketBadge({
  perk,
  kind,
  isDiff,
  forceBlue = false,
  size = 'md',
}: {
  perk: WeaponPerk;
  kind: WeaponColumnKind;
  isDiff?: boolean;
  forceBlue?: boolean;
  size?: 'md' | 'combo' | 'sm';
}) {
  const [failed, setFailed] = useState(false);
  const enhanced = isPerkEnhanced(perk);
  const showBlue = forceBlue || perk.isActive;

  const socketStyle = showBlue
    ? enhanced
      ? 'bg-[#286399] border-[#F5C542]/90 shadow-[0_0_8px_rgba(245,197,66,0.32)]'
      : 'bg-[#286399] border-[#66B7F9] shadow-[0_0_8px_rgba(102,183,249,0.28)]'
    : enhanced
      ? 'bg-[#192030] border-[#E5A93C]/60'
      : 'bg-[#192030] border-white/25';

  const diffRing = isDiff ? 'ring-2 ring-emerald-400/85 ring-offset-1 ring-offset-[#121724]' : '';

  const outerSize =
    size === 'sm'
      ? 'w-[18px] h-[18px]'
      : size === 'combo'
        ? 'w-[30px] h-[30px] sm:w-8 sm:h-8'
        : 'w-9 h-9 sm:w-10 sm:h-10';
  const imgSize =
    size === 'sm'
      ? 'w-3.5 h-3.5'
      : size === 'combo'
        ? 'w-5 h-5 sm:w-6 sm:h-6'
        : 'w-7 h-7 sm:w-8 sm:h-8';
  const svgSize =
    size === 'sm'
      ? 'w-3 h-3'
      : size === 'combo'
        ? 'w-4 h-4 sm:w-[18px] sm:h-[18px]'
        : 'w-5 h-5 sm:w-[22px] sm:h-[22px]';
  const arrowClass =
    size === 'sm'
      ? 'w-2 h-1.5 -top-[3px]'
      : size === 'combo'
        ? 'w-2.5 h-2 -top-[4px]'
        : 'w-3 h-2.5 -top-[5px]';

  const label = enhanced && !/^enhanced\s+/i.test(perk.name) ? `${perk.name} (Enhanced)` : perk.name;

  return (
    <span
      className={`${outerSize} relative inline-flex items-center justify-center shrink-0 rounded-full`}
      title={label}
      aria-label={label}
    >
      <span
        className={`w-full h-full rounded-full border relative flex items-center justify-center overflow-hidden ${socketStyle} ${diffRing}`}
      >
        {enhanced && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#F5C542]/65 via-[#E5A93C]/22 to-transparent"
          />
        )}
        <span className="relative z-10 flex items-center justify-center">
          {perk.icon && !failed ? (
            <img
              src={perk.icon}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className={`${imgSize} object-contain brightness-110`}
            />
          ) : (
            <FallbackPerkGlyph kind={kind} name={perk.name} className={svgSize} />
          )}
        </span>
      </span>

      {enhanced && (
        <svg
          viewBox="0 0 24 18"
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] ${arrowClass}`}
        >
          <polygon
            points="12,1 23,16 12,12 1,16"
            fill="#F5DC56"
            stroke="#0B0E14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

function resolveDisplayColumns(item: EvaluatedWeapon): WeaponPerkColumn[] {
  if (item.perkColumns && item.perkColumns.length > 0) {
    return item.perkColumns;
  }
  const cols: WeaponPerkColumn[] = [];
  if (item.column3Perks.length > 0) {
    cols.push({
      columnIndex: 3,
      kind: 'trait1',
      label: 'Trait 1',
      perks: item.column3Perks,
    });
  }
  if (item.column4Perks.length > 0) {
    cols.push({
      columnIndex: 4,
      kind: 'trait2',
      label: 'Trait 2',
      perks: item.column4Perks,
    });
  }
  if (item.originTrait) {
    cols.push({
      columnIndex: 5,
      kind: 'origin',
      label: 'Origin',
      perks: [{ name: item.originTrait, description: '', column: 5, isActive: true }],
    });
  }
  return cols;
}

function findPerkInColumns(
  columns: WeaponPerkColumn[],
  kind: WeaponColumnKind,
  name: string
): WeaponPerk {
  const norm = name.replace(/^enhanced\s+/i, '').trim().toLowerCase();
  const matchingCol =
    columns.find((c) => c.kind === kind) ??
    (kind === 'origin' ? columns.find((c) => c.kind === 'stock') : undefined);
  const found =
    matchingCol?.perks.find((p) => p.name.replace(/^enhanced\s+/i, '').trim().toLowerCase() === norm) ??
    columns
      .flatMap((c) => c.perks)
      .find((p) => p.name.replace(/^enhanced\s+/i, '').trim().toLowerCase() === norm);

  if (found) return found;

  const colMap: Record<WeaponColumnKind, 1 | 2 | 3 | 4 | 5> = {
    barrel: 1,
    magazine: 2,
    trait1: 3,
    trait2: 4,
    origin: 5,
    stock: 5,
  };
  return { name, description: '', column: colMap[kind], isActive: false };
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
        : item.verdict === 'Keep (Fixed Roll)'
          ? item.tierType === 'Exotic'
            ? 'text-[#F5DC56]'
            : 'text-emerald-400'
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

  const isExotic = item.tierType === 'Exotic';
  const headerBg = isExotic
    ? 'bg-[#8F6D1E] border-t-2 border-[#E5C158]'
    : 'bg-[#48295B] border-t-2 border-[#7E4D9B]';

  const displayColumns = resolveDisplayColumns(item);
  const compareColumns = compareTo ? resolveDisplayColumns(compareTo) : [];

  const activeFallbackPerks = displayColumns
    .map((col) => {
      const active = col.perks.find((p) => p.isActive) ?? col.perks[0];
      return active ? { kind: col.kind, perk: active } : null;
    })
    .filter((x): x is { kind: WeaponColumnKind; perk: WeaponPerk } => Boolean(x));

  const legendPerks: Array<{ kind: WeaponColumnKind; perk: WeaponPerk }> = [];
  const seenLegendKeys = new Set<string>();
  for (const col of displayColumns) {
    for (const perk of col.perks) {
      const key = `${col.kind}:${perk.name.replace(/^enhanced\s+/i, '').trim().toLowerCase()}`;
      if (seenLegendKeys.has(key)) continue;
      seenLegendKeys.add(key);
      legendPerks.push({ kind: col.kind, perk });
    }
  }

  const allCombos = item.selectableCombos ?? [];
  const topCombos = allCombos.slice(0, 4);

  return (
    <div className="w-[368px] sm:w-[440px] bg-[#10141E]/98 border border-white/20 rounded-md shadow-2xl overflow-hidden text-left">
      {headerLabel && (
        <div className="px-3.5 py-1.5 bg-[#0B0E14] border-b border-white/10 text-[10px] font-mono uppercase tracking-wider text-sky-300 flex items-center justify-between">
          <span>{headerLabel}</span>
          <span className="text-slate-400">{formatLocationLabel(item.location, item.locationClass)}</span>
        </div>
      )}

      {/* Destiny 2 Weapon Rarity Header */}
      <TooltipRarityHeader
        name={item.name}
        subtitle={`${isExotic ? 'Exotic · ' : ''}${item.crafted ? 'Crafted · ' : ''}${item.damageType} ${item.weaponType} · ${item.ammoType}`}
        power={item.power}
        tier={isExotic ? 0 : item.weaponTier}
        headerBg={headerBg}
      />

      {/* Metadata Bar */}
      <div className="px-3.5 py-2 bg-[#0B0E14]/90 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-slate-300">
          {item.isFixedRoll ? (
            <span className={isExotic ? 'text-[#F5DC56] font-medium' : 'text-sky-300 font-medium'}>
              Fixed Roll · Collections
            </span>
          ) : (
            <span>MW: {item.masterwork}</span>
          )}
          {item.crafted && (
            <>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#FF8566]">
                <CraftedGlyph className="w-3.5 h-3.5 shrink-0" />
                <span>Crafted</span>
              </span>
            </>
          )}
          {!item.crafted && item.enhanced && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-sky-300">Enhanced</span>
            </>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-400">
          {formatLocationLabel(item.location, item.locationClass)}
        </span>
      </div>

      {/* 1. In-Game Perk Columns (All Columns, Icons Only, Selectable Options) */}
      <div className="px-3 py-3.5 bg-[#121724]">
        <div className="flex items-stretch justify-between divide-x divide-white/[0.08]">
          {displayColumns.map((col, colArrayIdx) => {
            const compareCol =
              compareColumns.find(
                (cc) => cc.columnIndex === col.columnIndex && cc.kind === col.kind
              ) ?? compareColumns[colArrayIdx];

            return (
              <div
                key={`${col.columnIndex}-${col.kind}-${colArrayIdx}`}
                className="flex-1 flex flex-col items-center gap-2.5 px-1.5 pt-0.5"
              >
                {col.perks.map((p, idx) => {
                  const sharedWithCompare = compareCol?.perks.some(
                    (cp) =>
                      cp.name.replace(/^enhanced\s+/i, '').trim().toLowerCase() ===
                      p.name.replace(/^enhanced\s+/i, '').trim().toLowerCase()
                  );
                  const isDiff = Boolean(compareTo && compareCol && !sharedWithCompare);

                  return (
                    <PerkSocketBadge
                      key={`${p.hash ?? p.name}-${idx}`}
                      perk={p}
                      kind={col.kind}
                      isDiff={isDiff}
                      size="md"
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Top Overall Combinations (hidden for fixed-roll weapons without variations) */}
      {!item.isFixedRoll && (
      <div className="px-3.5 py-2.5 bg-[#0F1420] border-t border-white/[0.08] space-y-2">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
          <span>
            {allCombos.length > 4
              ? `Top 4 Perk Combinations (of ${allCombos.length})`
              : topCombos.length > 0
                ? `Perk Combinations (${topCombos.length})`
                : 'Current Roll'}
          </span>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            {item.bestGrade && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold rounded border leading-none ${
                  getGradeBadgeStyles(item.bestGrade).badge
                }`}
              >
                Best: {item.bestGrade}
              </span>
            )}
            <span className="text-[11px] text-slate-400">Overall</span>
          </div>
        </div>

        {topCombos.length > 0 ? (
          <div className="rounded-md border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
            {topCombos.map((combo, idx) => {
              const roleTextClass =
                combo.role === 'PvP'
                  ? 'text-rose-300'
                  : combo.role === 'PvE + PvP'
                    ? 'text-amber-300'
                    : combo.role === 'Buildcraft'
                      ? 'text-sky-300'
                      : 'text-emerald-300';

              const sharePct = combo.communitySharePct;
              const pctClass =
                typeof sharePct !== 'number'
                  ? 'text-slate-500'
                  : sharePct >= 15
                    ? 'text-emerald-300'
                    : sharePct >= 3
                      ? 'text-sky-300'
                      : sharePct > 0
                        ? 'text-amber-300/90'
                        : 'text-slate-400';

              const gradeStyle = getGradeBadgeStyles(combo.rollGrade);

              const barrelPerk = combo.barrelName
                ? findPerkInColumns(displayColumns, 'barrel', combo.barrelName)
                : undefined;
              const magPerk = combo.magName
                ? findPerkInColumns(displayColumns, 'magazine', combo.magName)
                : undefined;
              const col3Perk = findPerkInColumns(displayColumns, 'trait1', combo.col3Name);
              const col4Perk = findPerkInColumns(displayColumns, 'trait2', combo.col4Name);
              const originPerk = combo.originName
                ? findPerkInColumns(displayColumns, 'origin', combo.originName)
                : undefined;

              const comboKey = `${combo.barrelName ?? ''}-${combo.magName ?? ''}-${combo.col3Name}-${combo.col4Name}-${combo.originName ?? ''}-${idx}`;
              const fullComboLabel = [
                combo.barrelName,
                combo.magName,
                combo.col3Name,
                combo.col4Name,
                combo.originName,
              ]
                .filter(Boolean)
                .join(' · ');

              const zebraBg = idx % 2 === 0 ? 'bg-white/[0.035]' : 'bg-black/25';

              return (
                <div
                  key={comboKey}
                  className={`px-2.5 py-2 space-y-1.5 ${zebraBg}`}
                  title={
                    typeof sharePct === 'number' &&
                    typeof combo.matchingRuleCount === 'number' &&
                    typeof combo.totalWeaponRules === 'number'
                      ? `${fullComboLabel} — Overall ${combo.rollGrade} (${combo.rollScore}/100) · ${sharePct}% of DIM choosy_voltron.txt rules (${combo.matchingRuleCount}/${combo.totalWeaponRules})`
                      : combo.isDilutedWishlist && combo.isWishlistMatch
                        ? `${fullComboLabel} — Overall ${combo.rollGrade} (${combo.rollScore}/100) · Listed in DIM choosy_voltron.txt (flat multi-roll grid; score reflects crowd + 5-column synergy)`
                        : `${fullComboLabel} — Overall ${combo.rollGrade} (${combo.rollScore}/100)`
                  }
                >
                  <div className="flex items-center justify-between gap-2.5">
                    {/* Left: Full-height Perk Circles across all 5 columns */}
                    <div className="flex items-center gap-1 shrink-0">
                      {barrelPerk && <PerkSocketBadge perk={barrelPerk} kind="barrel" size="combo" forceBlue />}
                      {magPerk && <PerkSocketBadge perk={magPerk} kind="magazine" size="combo" forceBlue />}
                      {(barrelPerk || magPerk) && (
                        <span className="w-px h-5 bg-white/15 mx-0.5" aria-hidden="true" />
                      )}
                      <PerkSocketBadge perk={col3Perk} kind="trait1" size="combo" forceBlue />
                      <PerkSocketBadge perk={col4Perk} kind="trait2" size="combo" forceBlue />
                      {originPerk && (
                        <>
                          <span className="w-px h-5 bg-white/15 mx-0.5" aria-hidden="true" />
                          <PerkSocketBadge perk={originPerk} kind="origin" size="combo" forceBlue />
                        </>
                      )}
                    </div>

                    {/* Right: 2-line Stack — Info on top, Grade + Rating Bar below */}
                    <div className="flex-1 min-w-[132px] max-w-[192px] flex flex-col items-end gap-1.5">
                      <div className="flex items-center justify-end gap-1.5 text-[11px] leading-none font-mono tabular-nums whitespace-nowrap">
                        <span className={roleTextClass}>{combo.role}</span>
                        <span className="text-slate-600">·</span>
                        <span
                          className="text-slate-200 font-semibold"
                          title="Overall combo rating score out of 100 (maps to F- through S+)"
                        >
                          {combo.rollScore}/100
                        </span>
                        {typeof sharePct === 'number' ? (
                          <>
                            <span className="text-slate-600">·</span>
                            <span
                              className={pctClass}
                              title={
                                typeof combo.matchingRuleCount === 'number' &&
                                typeof combo.totalWeaponRules === 'number'
                                  ? `${combo.matchingRuleCount} of ${combo.totalWeaponRules} DIM choosy_voltron.txt rules for this weapon`
                                  : 'Share of DIM choosy_voltron.txt wishlist rules for this weapon'
                              }
                            >
                              WL {sharePct}%
                            </span>
                          </>
                        ) : (
                          combo.isWishlistMatch && (
                            <>
                              <span className="text-slate-600">·</span>
                              <span className="text-sky-300" title="Matched in DIM choosy_voltron.txt wishlist">
                                WL
                              </span>
                            </>
                          )
                        )}
                      </div>

                      <div className="w-full flex items-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center min-w-[26px] px-1 py-0.5 text-[10px] font-mono font-bold rounded border leading-none shrink-0 ${gradeStyle.badge}`}
                        >
                          {combo.rollGrade}
                        </span>
                        <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className={`h-full ${gradeStyle.bar} rounded-full`}
                            style={{ width: `${Math.min(100, Math.max(5, combo.rollScore))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {showCoaching && idx < 4 && combo.reasonSummary && (
                    <p className="text-[10.5px] text-slate-400 leading-snug">
                      {combo.reasonSummary}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-1 min-w-0">
              {activeFallbackPerks.length > 0 ? (
                activeFallbackPerks.map(({ kind, perk }, idx) => (
                  <PerkSocketBadge
                    key={`${kind}-${perk.name}-${idx}`}
                    perk={perk}
                    kind={kind}
                    size="combo"
                    forceBlue
                  />
                ))
              ) : (
                <span className="text-slate-500">No perks parsed</span>
              )}
            </div>
            <span className="font-mono tabular-nums text-slate-500 shrink-0">
              {(item.wishlistTotalRules ?? item.bestCommunityMatch?.totalWeaponRules ?? 0) > 0
                ? '0%'
                : 'Unlisted'}
            </span>
          </div>
        )}
      </div>
      )}

      {/* 3. Explanation / Coaching Underneath Combinations */}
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

          {item.isFixedRoll && (
            <div className="text-[11px] text-sky-200 bg-sky-500/10 border border-sky-400/25 rounded px-2.5 py-1.5 leading-snug">
              <span className="font-semibold text-sky-300">No perk variations:</span>{' '}
              Every copy drops with the exact same roll. You can dismantle it for Vault space and buy it back anytime from{' '}
              <strong className="text-white">Collections</strong> in your Inventory.
            </div>
          )}

          {item.scoreBreakdown && (
            <p className="text-[11px] text-slate-200 bg-white/[0.04] border border-white/[0.08] rounded px-2.5 py-1.5 leading-snug">
              {item.scoreBreakdown}
            </p>
          )}

          {item.bestCommunityMatch && (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
              <ThumbsUp className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {[
                  item.bestCommunityMatch.matchType === 'exact'
                    ? 'Community Wishlist'
                    : 'Wishlist Traits',
                  ...item.bestCommunityMatch.tags.slice(0, 3),
                ].join(' · ')}
              </span>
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

      {/* 4. Compact Perk Legend */}
      {legendPerks.length > 0 && (
        <div className="px-3.5 py-2 bg-[#090C13] border-t border-white/[0.08]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
            Perk Legend
          </div>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
            {legendPerks.map(({ kind, perk }, idx) => {
              const enhanced = isPerkEnhanced(perk);
              return (
                <div
                  key={`legend-${kind}-${perk.name}-${idx}`}
                  className="flex items-center gap-1.5 min-w-0"
                >
                  <PerkSocketBadge perk={perk} kind={kind} size="sm" forceBlue />
                  <span
                    className={`text-[10px] truncate ${
                      enhanced ? 'text-[#F5DC56] font-medium' : 'text-slate-200'
                    }`}
                  >
                    {perk.name}
                  </span>
                </div>
              );
            })}
          </div>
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
        const loc = formatLocationLabel(compareArmor.location, compareArmor.locationClass);
        compareArmorLabel =
          compareArmor.armorTier > entry.item.armorTier
            ? `Higher-Tier · ${loc}`
            : entry.item.dominatedBy.isNearDuplicate
              ? `Almost Similar · ${loc}`
              : `Better Piece · ${loc}`;
      }
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareArmor = allArmor.find((a) => a.instanceId === entry.item.replacesItems![0].instanceId);
      if (compareArmor) {
        compareArmorLabel = `Replaces Piece · ${formatLocationLabel(compareArmor.location, compareArmor.locationClass)}`;
      }
    }
  } else {
    if (entry.item.betterCopyId) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.betterCopyId);
      if (compareWeapon) {
        compareWeaponLabel = `Keeper Copy · ${formatLocationLabel(compareWeapon.location, compareWeapon.locationClass)}`;
      }
    } else if (entry.item.replacesItems && entry.item.replacesItems.length > 0) {
      compareWeapon = allWeapons.find((w) => w.instanceId === entry.item.replacesItems![0].instanceId);
      if (compareWeapon) {
        compareWeaponLabel = `Replaces Copy · ${formatLocationLabel(compareWeapon.location, compareWeapon.locationClass)}`;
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
                  showCoaching={true}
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
                  showCoaching={true}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
