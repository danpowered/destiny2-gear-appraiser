import { useState } from 'react';
import { Plus, RotateCcw, Target, X } from 'lucide-react';
import { DEFAULT_STAT_TARGETS, STAT_KEYS } from '../engine/armorEvaluator.ts';
import type { ArmorStatKey, ArmorStatTarget } from '../types/destiny.ts';

interface StatTargetsPanelProps {
  targets: ArmorStatTarget[];
  onTargetsChange: (next: ArmorStatTarget[]) => void;
}

const STAT_SHORT: Record<ArmorStatKey, string> = {
  weapons: 'Weapons',
  health: 'Health',
  class: 'Class',
  grenade: 'Grenade',
  melee: 'Melee',
  super: 'Super',
};

export function StatTargetsPanel({
  targets,
  onTargetsChange,
}: StatTargetsPanelProps) {
  const [showBuilder, setShowBuilder] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedStats, setSelectedStats] = useState<ArmorStatKey[]>(['weapons', 'super', 'class']);

  const toggleTarget = (id: string) => {
    onTargetsChange(
      targets.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
    );
  };

  const removeTarget = (id: string) => {
    onTargetsChange(targets.filter((t) => t.id !== id));
  };

  const toggleStatPick = (key: ArmorStatKey) => {
    if (selectedStats.includes(key)) {
      setSelectedStats(selectedStats.filter((s) => s !== key));
      return;
    }
    if (selectedStats.length >= 3) {
      setSelectedStats([...selectedStats.slice(1), key]);
      return;
    }
    setSelectedStats([...selectedStats, key]);
  };

  const handleAddTarget = () => {
    if (selectedStats.length !== 3) return;
    const autoName = selectedStats.map((s) => STAT_SHORT[s]).join(' · ');
    const next: ArmorStatTarget = {
      id: `custom-${Date.now()}`,
      name: newName.trim() || autoName,
      stats: [selectedStats[0], selectedStats[1], selectedStats[2]],
      enabled: true,
    };
    onTargetsChange([...targets, next]);
    setNewName('');
    setShowBuilder(false);
  };

  return (
    <section className="bg-[#131722] border border-white/10 rounded-lg px-3.5 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white mr-1">
            <Target className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Armor 3-Stat Targets</span>
          </div>

          {targets.map((target) => {
            const statLabel = target.stats.map((s) => STAT_SHORT[s]).join(' · ');
            const hasCustomName =
              Boolean(target.name.trim()) &&
              target.name.trim().toLowerCase() !== statLabel.toLowerCase();

            return (
              <div
                key={target.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] transition-colors ${
                  target.enabled
                    ? 'bg-[#0B0E14] border-white/20 text-slate-200'
                    : 'bg-[#0B0E14]/40 border-white/[0.06] text-slate-500 line-through'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleTarget(target.id)}
                  title={`${target.enabled ? 'Disable' : 'Enable'} target: ${statLabel}`}
                  className="inline-flex items-center gap-1.5 cursor-pointer text-left"
                >
                  {hasCustomName ? (
                    <>
                      <span className="font-medium text-white/90">{target.name}</span>
                      <span className="text-slate-400">({statLabel})</span>
                    </>
                  ) : (
                    <span className="font-medium text-white/90">{statLabel}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => removeTarget(target.id)}
                  aria-label={`Remove ${target.name}`}
                  className="text-slate-500 hover:text-rose-300 cursor-pointer ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add 3-Stat Target</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onTargetsChange(DEFAULT_STAT_TARGETS)}
          title="Reset targets to defaults"
          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {showBuilder && (
        <div className="pt-2.5 border-t border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">Pick 3 main stats:</span>
            {STAT_KEYS.map(({ key, label }) => {
              const picked = selectedStats.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleStatPick(key)}
                  className={`px-2 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                    picked
                      ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#F5DC56] font-semibold'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Target name (optional)"
              className="bg-[#0B0E14] border border-white/10 rounded-md px-2.5 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-44"
            />
            <button
              type="button"
              disabled={selectedStats.length !== 3}
              onClick={handleAddTarget}
              className="px-3 py-1 text-xs font-semibold rounded-md bg-emerald-500 text-[#0B0E14] hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              Save Target ({selectedStats.length}/3)
            </button>
            <button
              type="button"
              onClick={() => setShowBuilder(false)}
              className="px-2 py-1 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
