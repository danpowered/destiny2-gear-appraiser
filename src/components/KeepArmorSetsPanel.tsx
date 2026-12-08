import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Search, Shield, X } from 'lucide-react';
import { DEFAULT_KEEP_ARMOR_SETS, normalizeSetName } from '../engine/armorEvaluator.ts';
import type { ArmorSetBonus } from '../types/destiny.ts';

interface KeepArmorSetsPanelProps {
  allSets: ArmorSetBonus[];
  keepSets: string[];
  onKeepSetsChange: (next: string[]) => void;
  ownedSetCounts: Map<string, number>;
  onSeeMoreInfo: () => void;
}

type PickerFilter = 'all' | 'owned' | 'kept';

export function KeepArmorSetsPanel({
  allSets,
  keepSets,
  onKeepSetsChange,
  ownedSetCounts,
  onSeeMoreInfo,
}: KeepArmorSetsPanelProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<PickerFilter>('all');

  const keptNormalized = useMemo(
    () => new Set(keepSets.map(normalizeSetName).filter(Boolean)),
    [keepSets]
  );

  const setByNormName = useMemo(() => {
    const map = new Map<string, ArmorSetBonus>();
    for (const s of allSets) {
      map.set(normalizeSetName(s.setName), s);
    }
    return map;
  }, [allSets]);

  const toggleSet = (setName: string) => {
    const norm = normalizeSetName(setName);
    if (keptNormalized.has(norm)) {
      onKeepSetsChange(keepSets.filter((s) => normalizeSetName(s) !== norm));
    } else {
      const canonical = setByNormName.get(norm)?.setName ?? setName;
      onKeepSetsChange([...keepSets, canonical]);
    }
  };

  const removeSet = (setName: string) => {
    const norm = normalizeSetName(setName);
    onKeepSetsChange(keepSets.filter((s) => normalizeSetName(s) !== norm));
  };

  const filteredPickerSets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSets.filter((s) => {
      const norm = normalizeSetName(s.setName);
      if (filterMode === 'owned' && (ownedSetCounts.get(norm) ?? 0) === 0) return false;
      if (filterMode === 'kept' && !keptNormalized.has(norm)) return false;
      if (q) {
        const hay = `${s.setName} ${s.twoPieceName} ${s.twoPieceDesc} ${s.fourPieceName} ${s.fourPieceDesc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allSets, query, filterMode, ownedSetCounts, keptNormalized]);

  const ownedCountTotal = useMemo(
    () => allSets.filter((s) => (ownedSetCounts.get(normalizeSetName(s.setName)) ?? 0) > 0).length,
    [allSets, ownedSetCounts]
  );

  return (
    <section className="bg-[#131722] border border-white/10 rounded-lg px-3.5 py-2.5 space-y-2.5">
      <div className="grid grid-cols-[1fr_auto] sm:flex sm:items-start sm:justify-between gap-x-3 gap-y-2">
        <div
          className="order-1 inline-flex items-center gap-1.5 text-xs font-semibold text-white shrink-0 py-1 whitespace-nowrap"
          title="Kept armor sets are protected from being dismantled purely for stats or cross-set comparison, while near-duplicates within the same set are still compared and sharded."
        >
          <Shield className="w-3.5 h-3.5 text-[#E5A93C]" />
          <span>Keep Armor Sets</span>
          <span className="text-[11px] font-mono text-slate-400 font-normal">
            ({keepSets.length})
          </span>
        </div>

        <div className="order-3 col-span-2 sm:order-2 sm:col-span-1 sm:flex-1 min-w-0 flex flex-wrap items-center gap-2">
          {keepSets.length === 0 ? (
            <span className="text-[11px] text-slate-500 py-1">
              No sets protected — evaluating armor purely on stats &amp; tier
            </span>
          ) : (
            keepSets.map((setName) => {
              const norm = normalizeSetName(setName);
              const meta = setByNormName.get(norm);
              const ownedCount = ownedSetCounts.get(norm) ?? 0;
              const display = meta?.setName ?? setName;
              const tooltip = meta
                ? `2pc (${meta.twoPieceName}): ${meta.twoPieceDesc}\n4pc (${meta.fourPieceName}): ${meta.fourPieceDesc}`
                : `${display} set bonus`;

              return (
                <div
                  key={norm}
                  title={tooltip}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E5A93C]/35 bg-[#0B0E14] text-[11px] text-slate-200"
                >
                  <span className="font-medium text-white/95">{display}</span>
                  {ownedCount > 0 && (
                    <span className="text-[10px] font-mono text-slate-400">
                      ({ownedCount})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeSet(display)}
                    aria-label={`Remove ${display} from kept sets`}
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
            onClick={() => setShowPicker((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{showPicker ? 'Close Sets' : `Add Armor Set (${allSets.length})`}</span>
          </button>
        </div>

        <div className="order-2 justify-self-end sm:order-3 flex items-center gap-3 shrink-0 pt-1">
          {keepSets.length > 0 && (
            <button
              type="button"
              onClick={() => onKeepSetsChange([])}
              title="Clear all kept sets (pure stat & tier comparison)"
              className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => onKeepSetsChange(DEFAULT_KEEP_ARMOR_SETS)}
            title="Reset kept sets to defaults"
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={onSeeMoreInfo}
            className="text-[11px] font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            See more info
          </button>
        </div>
      </div>

      {showPicker && (
        <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${allSets.length} Armor 3.0 sets or perk effects...`}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded-md self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: `All (${allSets.length})` },
                  { id: 'owned', label: `In Vault (${ownedCountTotal})` },
                  { id: 'kept', label: `Kept (${keepSets.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                    filterMode === tab.id
                      ? 'bg-[#222B3E] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {filteredPickerSets.map((setInfo) => {
              const norm = normalizeSetName(setInfo.setName);
              const isKept = keptNormalized.has(norm);
              const ownedCount = ownedSetCounts.get(norm) ?? 0;

              return (
                <button
                  key={setInfo.setHash ?? norm}
                  type="button"
                  onClick={() => toggleSet(setInfo.setName)}
                  className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isKept
                      ? 'bg-[#E5A93C]/10 border-[#E5A93C]/50 text-white'
                      : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">
                      {setInfo.setName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ownedCount > 0 && (
                        <span className="text-[10px] font-mono text-sky-300">
                          {ownedCount} owned
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center justify-center w-4 h-4 rounded border ${
                          isKept
                            ? 'bg-[#E5A93C] border-[#E5A93C] text-[#0B0E14]'
                            : 'border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    <strong className="text-slate-200">2pc {setInfo.twoPieceName}:</strong>{' '}
                    {setInfo.twoPieceDesc}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    <strong className="text-slate-200">4pc {setInfo.fourPieceName}:</strong>{' '}
                    {setInfo.fourPieceDesc}
                  </p>
                </button>
              );
            })}
            {filteredPickerSets.length === 0 && (
              <div className="col-span-full py-6 text-center text-xs text-slate-500">
                No armor sets match your search.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
