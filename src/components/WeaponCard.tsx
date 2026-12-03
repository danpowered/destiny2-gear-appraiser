import { CheckCircle2, HelpCircle, Lock, Sparkles, Swords, Trash2, Unlock } from 'lucide-react';
import type { EvaluatedWeapon } from '../types/destiny.ts';
import { ItemVisual } from './ItemVisual.tsx';

interface WeaponCardProps {
  item: EvaluatedWeapon;
  coachMode: boolean;
  busyLock: boolean;
  onToggleLock: (itemId: string, nextLocked: boolean) => void;
}

export function WeaponCard({ item, coachMode, busyLock, onToggleLock }: WeaponCardProps) {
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
    <article className="bg-[#131722] border border-white/10 rounded-lg p-5 transition-colors hover:border-white/20">
      <div className="flex flex-col lg:flex-row lg:items-start gap-5">
        {/* Left: Weapon Identity */}
        <div className="flex items-start gap-4 lg:w-[340px] shrink-0">
          <ItemVisual
            icon={item.icon}
            name={item.name}
            kind="weapon"
            damageType={item.damageType}
            tier={item.weaponTier}
            masterworked={item.masterworked}
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-white truncate">{item.name}</h3>
            <p className="mt-1 text-xs text-slate-400">
              <span>{item.damageType}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.weaponType}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>{item.ammoType}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
              <span>{item.power} PWR</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>Tier {item.weaponTier}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span>MW: {item.masterwork}</span>
              {item.duplicateGroupSize > 1 && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                  <span className="text-slate-300">{item.duplicateGroupSize} copies</span>
                </>
              )}
            </p>

            {/* Verdict & Lock Control */}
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

        {/* Right: Perk Columns 3, 4 & Origin Trait */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-slate-400">
              {item.roleTags.join(' · ')}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {item.originTrait ? `Origin: ${item.originTrait}` : item.location}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-white/[0.07] bg-white/[0.02] rounded-md px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                Column 3 Traits ({item.column3Perks.length})
              </div>
              <div className="space-y-1">
                {item.column3Perks.length > 0 ? (
                  item.column3Perks.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className={p.isActive ? 'text-white font-medium' : 'text-slate-300'}>
                        {p.name}
                      </span>
                      {p.isActive && <span className="text-[11px] text-sky-400">Active</span>}
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No trait data</span>
                )}
              </div>
            </div>

            <div className="border border-white/[0.07] bg-white/[0.02] rounded-md px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                Column 4 Traits ({item.column4Perks.length})
              </div>
              <div className="space-y-1">
                {item.column4Perks.length > 0 ? (
                  item.column4Perks.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className={p.isActive ? 'text-white font-medium' : 'text-slate-300'}>
                        {p.name}
                      </span>
                      {p.isActive && <span className="text-[11px] text-[#E5A93C]">Active</span>}
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No trait data</span>
                )}
              </div>
            </div>
          </div>

          {!coachMode && (
            <p className="mt-3 text-xs text-slate-400">{item.coachHeadline}</p>
          )}
        </div>
      </div>

      {coachMode && (
        <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-2">
          <p className="text-sm font-medium text-sky-300">{item.coachHeadline}</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-300 leading-relaxed">
            {item.coachDetails.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-slate-500 select-none">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
