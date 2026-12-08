import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, Shield, X } from 'lucide-react';
import { SET_COACH_DESCRIPTIONS, normalizeSetName } from '../engine/armorEvaluator.ts';
import type { ArmorSetBonus } from '../types/destiny.ts';

interface ArmorSetsModalProps {
  open: boolean;
  onClose: () => void;
  armorSets: ArmorSetBonus[];
  keepSets: string[];
  onToggleKeepSet: (setName: string) => void;
  ownedSetCounts: Map<string, number>;
}

type SetListFilter = 'all' | 'owned' | 'kept';

export function ArmorSetsModal({
  open,
  onClose,
  armorSets,
  keepSets,
  onToggleKeepSet,
  ownedSetCounts,
}: ArmorSetsModalProps) {
  const [setQuery, setSetQuery] = useState('');
  const [setFilter, setSetFilter] = useState<SetListFilter>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const keptNormalized = useMemo(
    () => new Set(keepSets.map(normalizeSetName).filter(Boolean)),
    [keepSets]
  );

  const coachByNormName = useMemo(() => {
    const map = new Map<string, { priorityNote: string }>();
    for (const [name, info] of Object.entries(SET_COACH_DESCRIPTIONS)) {
      map.set(normalizeSetName(name), { priorityNote: info.priorityNote });
    }
    return map;
  }, []);

  const ownedCountTotal = useMemo(
    () => armorSets.filter((s) => (ownedSetCounts.get(normalizeSetName(s.setName)) ?? 0) > 0).length,
    [armorSets, ownedSetCounts]
  );

  const filteredSets = useMemo(() => {
    const q = setQuery.trim().toLowerCase();
    return armorSets.filter((s) => {
      const norm = normalizeSetName(s.setName);
      if (setFilter === 'owned' && (ownedSetCounts.get(norm) ?? 0) === 0) return false;
      if (setFilter === 'kept' && !keptNormalized.has(norm)) return false;
      if (q) {
        const hay = `${s.setName} ${s.twoPieceName} ${s.twoPieceDesc} ${s.fourPieceName} ${s.fourPieceDesc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [armorSets, setQuery, setFilter, ownedSetCounts, keptNormalized]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="armor-sets-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#131722] border border-white/15 rounded-xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#E5A93C]">
              <Shield className="w-3.5 h-3.5" />
              <span>Armor 3.0 Set Bonuses ({armorSets.length} Sets)</span>
            </div>
            <h2 id="armor-sets-modal-title" className="text-lg font-display font-bold text-white mt-0.5">
              Armor Sets &amp; 2pc / 4pc Perk Descriptions
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Kept sets are protected from stat-only dismantling while near-duplicates within the same set are still compared and flagged.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close armor sets info"
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-6 py-3 bg-[#0E121B] border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={setQuery}
              onChange={(e) => setSetQuery(e.target.value)}
              placeholder={`Search ${armorSets.length} Armor 3.0 sets or perk effects...`}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-white/10 rounded-md self-start sm:self-auto">
            {(
              [
                { id: 'all', label: `All (${armorSets.length})` },
                { id: 'owned', label: `In Vault (${ownedCountTotal})` },
                { id: 'kept', label: `Kept (${keepSets.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSetFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  setFilter === tab.id
                    ? 'bg-[#222B3E] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Set List */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSets.map((setInfo) => {
              const norm = normalizeSetName(setInfo.setName);
              const isKept = keptNormalized.has(norm);
              const ownedCount = ownedSetCounts.get(norm) ?? 0;
              const coachNote = coachByNormName.get(norm)?.priorityNote;

              return (
                <div
                  key={setInfo.setHash ?? norm}
                  className={`bg-[#0B0E14] border rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isKept ? 'border-[#E5A93C]/50' : 'border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-white truncate">
                          {setInfo.setName}
                        </h3>
                        {ownedCount > 0 && (
                          <span className="text-[11px] font-mono text-sky-300">
                            {ownedCount} {ownedCount === 1 ? 'piece' : 'pieces'} in vault
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleKeepSet(setInfo.setName)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors shrink-0 cursor-pointer ${
                          isKept
                            ? 'bg-[#E5A93C]/20 border-[#E5A93C]/60 text-[#F5DC56]'
                            : 'bg-[#131722] border-white/15 text-slate-300 hover:text-white hover:border-white/30'
                        }`}
                      >
                        {isKept ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{isKept ? 'Keeping' : 'Keep Set'}</span>
                      </button>
                    </div>

                    <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                      <strong className="text-slate-100">2pc ({setInfo.twoPieceName}):</strong>{' '}
                      {setInfo.twoPieceDesc}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                      <strong className="text-slate-100">4pc ({setInfo.fourPieceName}):</strong>{' '}
                      {setInfo.fourPieceDesc}
                    </p>
                  </div>

                  {coachNote && (
                    <p className="pt-2 border-t border-white/[0.07] text-[11px] text-sky-300">
                      {coachNote}
                    </p>
                  )}
                </div>
              );
            })}
            {filteredSets.length === 0 && (
              <div className="col-span-full bg-[#0B0E14] border border-white/10 rounded-lg p-8 text-center text-xs text-slate-500">
                No Armor 3.0 sets match your current search or filter.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#0B0E14] border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Showing {filteredSets.length} of {armorSets.length} sets · {keepSets.length} kept
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold bg-white/10 text-white rounded-md hover:bg-white/15 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
