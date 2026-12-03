import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, Trash2, Unlock } from 'lucide-react';
import type { ArmorStats, CombatMode, EvaluatedArmor } from '../types/destiny.ts';
import { ItemVisual } from './ItemVisual.tsx';

interface ArmorCardProps {
  item: EvaluatedArmor;
  coachMode: boolean;
  combatMode: CombatMode;
  busyLock: boolean;
  onToggleLock: (itemId: string, nextLocked: boolean) => void;
}

const STAT_ORDER: Array<{ key: keyof Omit<ArmorStats, 'total'>; label: string }> = [
  { key: 'weapons', label: 'Weapons' },
  { key: 'health', label: 'Health' },
  { key: 'class', label: 'Class' },
  { key: 'grenade', label: 'Grenade' },
  { key: 'melee', label: 'Melee' },
  { key: 'super', label: 'Super' },
];

export function ArmorCard({
  item,
  coachMode,
  combatMode,
  busyLock,
  onToggleLock,
}: ArmorCardProps) {
  const isKeep = item.verdictCategory === 'keep';
  const isLegacy = item.verdictCategory === 'legacy';

  const verdictColor = isKeep
    ? 'text-emerald-400'
    : isLegacy
      ? 'text-amber-400'
      : 'text-rose-400';

  const VerdictIcon = isKeep ? CheckCircle2 : isLegacy ? ShieldAlert : Trash2;

  return (
    <article className="bg-[#131722] border border-white/10 rounded-lg p-5 transition-colors hover:border-white/20">
      <div className="flex flex-col lg:flex-row lg:items-start gap-5">
        {/* Left: Item Identity & Metadata */}
        <div className="flex items-start gap-4 lg:w-[340px] shrink-0">
          <ItemVisual
            icon={item.icon}
            name={item.name}
            kind="armor"
            slot={item.slot}
            tier={item.armorTier}
            masterworked={item.masterworked}
            isLegacy={!item.isArmor3}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-white truncate">{item.name}</h3>
            </div>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              <span>{item.guardianClass}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.slot}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span className="text-slate-300">{item.setName}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
              <span>{item.power} PWR</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.isArmor3 ? `Tier ${item.armorTier}` : 'Legacy 2.0'}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.archetype}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.location}</span>
            </p>

            {/* Verdict & Lock Row */}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${verdictColor}`}>
                <VerdictIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.verdict}</span>
              </span>

              <button
                type="button"
                disabled={busyLock}
                onClick={() => onToggleLock(item.instanceId, !item.locked)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  item.locked
                    ? 'bg-white/[0.04] border-white/15 text-slate-200 hover:bg-white/[0.08]'
                    : 'bg-transparent border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
                } disabled:opacity-50`}
              >
                {item.locked ? <Lock className="w-3 h-3 text-[#E5A93C]" /> : <Unlock className="w-3 h-3" />}
                <span>{item.locked ? 'Locked' : 'Unlocked'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Armor 3.0 6-Stat Bars */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-slate-400">
              Armor 3.0 Stat Distribution
              {item.hasTuningSlot ? ' · Tuning Slot Ready' : ''}
            </span>
            <span className="text-xs font-mono font-semibold tabular-nums text-white">
              {item.stats.total} Base Total
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-2.5">
            {STAT_ORDER.map(({ key, label }) => {
              const val = item.stats[key];
              const pct = Math.min(100, Math.round((val / 35) * 100));
              const isHealthWarn = combatMode === 'PvE' && key === 'health' && val >= 18;
              const isSpike = val >= 20 && !isHealthWarn;

              const barColor = isHealthWarn
                ? 'bg-amber-500'
                : isSpike
                  ? item.armorTier === 5
                    ? 'bg-[#E5A93C]'
                    : 'bg-sky-400'
                  : 'bg-slate-500';

              return (
                <div key={key}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={isHealthWarn ? 'text-amber-300 font-medium' : 'text-slate-400'}>
                      {label}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isHealthWarn
                          ? 'text-amber-300'
                          : isSpike
                            ? 'text-white'
                            : 'text-slate-300'
                      }`}
                    >
                      {val}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-white/[0.06] rounded-sm overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-sm transition-transform duration-200`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Concise non-Coach summary if Coach Mode is OFF */}
          {!coachMode && (item.dominatedBy || item.pveHealthWarning) && (
            <p className="mt-3 text-xs text-slate-400">
              {item.dominatedBy ? item.coachHeadline : item.pveHealthWarning}
            </p>
          )}
        </div>
      </div>

      {/* Coach Mode Drawer */}
      {coachMode && (
        <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-2">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-medium text-sky-300">{item.coachHeadline}</p>
          </div>

          {item.pveHealthWarning && (
            <p className="flex items-start gap-2 text-xs text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{item.pveHealthWarning}</span>
            </p>
          )}

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-300 leading-relaxed">
            {item.coachDetails.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-slate-500 select-none">•</span>
                <span>{line}</span>
              </li>
            ))}
            {item.thresholdInsights.map((insight, i) => (
              <li key={`t-${i}`} className="flex items-start gap-2 text-sky-200/90">
                <span className="text-sky-400 select-none">•</span>
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
