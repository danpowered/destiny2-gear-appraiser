import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, RotateCcw, Target, X } from 'lucide-react';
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

const SLOT_LABELS = ['1st Primary', '2nd Secondary', '3rd Tertiary'] as const;

export function StatTargetsPanel({
  targets,
  onTargetsChange,
}: StatTargetsPanelProps) {
  const [showBuilder, setShowBuilder] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedStats, setSelectedStats] = useState<ArmorStatKey[]>([]);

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
      // Keep 1st & 2nd locked in and replace 3rd when picking a 4th stat
      setSelectedStats([selectedStats[0], selectedStats[1], key]);
      return;
    }
    setSelectedStats([...selectedStats, key]);
  };

  const swapStatSlot = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (index < 0 || targetIdx < 0 || index >= selectedStats.length || targetIdx >= selectedStats.length) {
      return;
    }
    const next = [...selectedStats];
    [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
    setSelectedStats(next);
  };

  const removeStatSlot = (index: number) => {
    setSelectedStats(selectedStats.filter((_, idx) => idx !== index));
  };

  const openBuilderToggle = () => {
    if (!showBuilder) {
      setSelectedStats([]);
      setNewName('');
    }
    setShowBuilder((v) => !v);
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
    setSelectedStats([]);
    setShowBuilder(false);
  };

  return (
    <section className="bg-[#131722] border border-white/10 rounded-lg px-3.5 py-2.5 space-y-2.5">
      <div className="grid grid-cols-[1fr_auto] sm:flex sm:items-start sm:justify-between gap-x-3 gap-y-2">
        <div
          className="order-1 inline-flex items-center gap-1.5 text-xs font-semibold text-white shrink-0 py-1 whitespace-nowrap"
          title="Armor 3-Stat Targets are listed in priority order: 1st Primary, 2nd Secondary, 3rd Tertiary."
        >
          <Target className="w-3.5 h-3.5 text-[#E5A93C]" />
          <span>Armor 3-Stat Targets</span>
        </div>

        <div className="order-3 col-span-2 sm:order-2 sm:col-span-1 sm:flex-1 min-w-0 flex flex-wrap items-center gap-2">
          {targets.length === 0 ? (
            <span className="text-[11px] text-slate-500 py-1">
              No stat targets active — evaluating purely on stat spikes &amp; tier
            </span>
          ) : (
            targets.map((target) => {
              const statLabel = target.stats.map((s) => STAT_SHORT[s]).join(' · ');
              const hasCustomName =
                Boolean(target.name.trim()) &&
                target.name.trim().toLowerCase() !== statLabel.toLowerCase();
              const orderTitle = target.stats
                .map((s, idx) => `${SLOT_LABELS[idx]}: ${STAT_SHORT[s]}`)
                .join(' | ');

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
                    title={`${target.enabled ? 'Disable' : 'Enable'} target (${orderTitle})`}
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
            })
          )}

          <button
            type="button"
            onClick={openBuilderToggle}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{showBuilder ? 'Close Builder' : 'Add 3-Stat Target'}</span>
          </button>
        </div>

        <div className="order-2 justify-self-end sm:order-3 flex items-center gap-3 shrink-0 pt-1">
          {targets.length > 0 && (
            <button
              type="button"
              onClick={() => onTargetsChange([])}
              title="Clear all stat targets"
              className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
            >
              Clear
            </button>
          )}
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
      </div>

      {showBuilder && (
        <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1">
                Pick 3 stats in priority order:
              </span>
              {STAT_KEYS.map(({ key, label }) => {
                const pickIndex = selectedStats.indexOf(key);
                const picked = pickIndex >= 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleStatPick(key)}
                    title={
                      picked
                        ? `${label} (${SLOT_LABELS[pickIndex]}) — click to remove`
                        : selectedStats.length < 3
                          ? `Select ${label} as ${SLOT_LABELS[selectedStats.length]}`
                          : `Replace 3rd slot with ${label}`
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                      picked
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#F5DC56] font-semibold'
                        : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    {picked && (
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#E5A93C] text-[#0B0E14] text-[10px] font-bold leading-none">
                        {pickIndex + 1}
                      </span>
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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

          {/* Explicit 1st -> 2nd -> 3rd Priority Order Preview & Reorder Controls */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-400">Priority order:</span>
            {[0, 1, 2].map((slotIdx) => {
              const statKey = selectedStats[slotIdx];
              const slotLabel = SLOT_LABELS[slotIdx];
              return (
                <div key={slotIdx} className="inline-flex items-center gap-1.5">
                  {slotIdx > 0 && <span className="text-slate-600">›</span>}
                  {statKey ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#0B0E14] border border-[#E5A93C]/40 text-slate-200">
                      <span className="text-[10px] font-mono text-[#E5A93C] uppercase">
                        {slotIdx + 1}.
                      </span>
                      <span className="font-semibold text-white">{STAT_SHORT[statKey]}</span>
                      <span className="text-[10px] text-slate-500">
                        ({slotLabel.split(' ')[1]})
                      </span>
                      <div className="inline-flex items-center gap-0.5 ml-0.5">
                        {slotIdx > 0 && (
                          <button
                            type="button"
                            onClick={() => swapStatSlot(slotIdx, -1)}
                            title={`Move ${STAT_SHORT[statKey]} earlier`}
                            aria-label={`Move ${STAT_SHORT[statKey]} up in priority`}
                            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )}
                        {slotIdx < selectedStats.length - 1 && (
                          <button
                            type="button"
                            onClick={() => swapStatSlot(slotIdx, 1)}
                            title={`Move ${STAT_SHORT[statKey]} later`}
                            aria-label={`Move ${STAT_SHORT[statKey]} down in priority`}
                            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeStatSlot(slotIdx)}
                          title={`Remove ${STAT_SHORT[statKey]}`}
                          aria-label={`Remove ${STAT_SHORT[statKey]} from slot ${slotIdx + 1}`}
                          className="p-0.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <span className="px-2 py-1 rounded border border-dashed border-white/15 text-slate-500">
                      {slotIdx + 1}. {slotLabel.split(' ')[1]}
                    </span>
                  )}
                </div>
              );
            })}
            {selectedStats.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedStats([])}
                className="text-[11px] text-slate-500 hover:text-slate-300 ml-1 cursor-pointer"
              >
                Clear picks
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
