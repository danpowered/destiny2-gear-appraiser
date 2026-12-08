import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import {
  ARCHETYPE_INFO,
  SET_COACH_DESCRIPTIONS,
  normalizeSetName,
} from '../engine/armorEvaluator.ts';
import type { ArmorArchetype, ArmorSetBonus } from '../types/destiny.ts';

interface ReferenceSectionsProps {
  armorSets: ArmorSetBonus[];
  keepSets: string[];
  onToggleKeepSet: (setName: string) => void;
  ownedSetCounts: Map<string, number>;
}

const TIER_ROWS = [
  { tier: 'Tier 1', range: '48 – 53', guidance: 'Starter drop — replace as soon as Tier 3+ drops.' },
  { tier: 'Tier 2', range: '53 – 58', guidance: 'Early leveling — replace once Tier 4/5 drops.' },
  { tier: 'Tier 3', range: '59 – 64', guidance: 'Transitional — keep only if sole piece of a kept set.' },
  { tier: 'Tier 4', range: '65 – 72', guidance: 'Endgame viable — strong stat spikes for 100+ builds.' },
  { tier: 'Tier 5', range: '73 – 75 + Tuning Slot', guidance: 'Pinnacle roll — includes +5/-5 Tuning Slot for zero-waste builds.' },
];

const ARCHETYPE_KEYS: ArmorArchetype[] = [
  'Gunner',
  'Grenadier',
  'Paragon',
  'Specialist',
  'Brawler',
  'Bulwark',
];

type SetListFilter = 'all' | 'owned' | 'kept';

export function ReferenceSections({
  armorSets,
  keepSets,
  onToggleKeepSet,
  ownedSetCounts,
}: ReferenceSectionsProps) {
  const [setQuery, setSetQuery] = useState('');
  const [setFilter, setSetFilter] = useState<SetListFilter>('all');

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

  return (
    <div className="space-y-12 pt-8 border-t border-white/[0.08]">
      {/* Section: Armor 3.0 Set Bonuses */}
      <section id="set-bonuses" className="scroll-mt-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Armor 3.0 Set Bonuses ({armorSets.length} Sets)
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Equipping 2 or 4 pieces from the same Armor 3.0 set unlocks combat perks. Toggle any set below to add it to your <strong className="text-slate-200">Keep Armor Sets</strong> list—kept sets are protected from stat-only dismantling while near-duplicates within the set are still compared.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={setQuery}
                onChange={(e) => setSetQuery(e.target.value)}
                placeholder="Search set or perk..."
                className="w-full bg-[#131722] border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="inline-flex items-center p-0.5 bg-[#131722] border border-white/10 rounded-md">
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSets.map((setInfo) => {
            const norm = normalizeSetName(setInfo.setName);
            const isKept = keptNormalized.has(norm);
            const ownedCount = ownedSetCounts.get(norm) ?? 0;
            const coachNote = coachByNormName.get(norm)?.priorityNote;

            return (
              <div
                key={setInfo.setHash ?? norm}
                className={`bg-[#131722] border rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isKept ? 'border-[#E5A93C]/45' : 'border-white/10'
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
                          : 'bg-[#0B0E14] border-white/15 text-slate-300 hover:text-white hover:border-white/30'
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
            <div className="col-span-full bg-[#131722] border border-white/10 rounded-lg p-6 text-center text-xs text-slate-500">
              No Armor 3.0 sets match the current filter.
            </div>
          )}
        </div>
      </section>

      {/* Section: How Scoring Works */}
      <section id="how-it-works" className="scroll-mt-20">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-white">How Armor 3.0 &amp; Weapon Scoring Works</h2>
          <p className="mt-1 text-sm text-slate-400">
            Every recommendation uses deterministic Pareto dominance and perk synergy rules—never guesswork.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tiers Table */}
          <div className="bg-[#131722] border border-white/10 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-white">Armor 3.0 Tier Ranges</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {TIER_ROWS.map((row) => (
                <div key={row.tier} className="px-5 py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="shrink-0 w-28">
                    <span className="font-semibold text-white">{row.tier}</span>
                    <div className="font-mono tabular-nums text-slate-400 mt-0.5">{row.range}</div>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-right">{row.guidance}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Archetypes Table */}
          <div className="bg-[#131722] border border-white/10 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-white">Armor 3.0 Stat Archetypes</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {ARCHETYPE_KEYS.map((arch) => {
                const meta = ARCHETYPE_INFO[arch];
                return (
                  <div key={arch} className="px-5 py-3 flex items-start justify-between gap-4 text-xs">
                    <div className="shrink-0 w-32">
                      <span className="font-semibold text-white">{arch}</span>
                      <div className="text-sky-300 capitalize mt-0.5">
                        {meta.primary} / {meta.secondary}
                      </div>
                    </div>
                    <p className="text-slate-300 leading-relaxed text-right">{meta.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recommended 3-Stat Armor Targets & Weapon Community Meta Guide */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#131722] border border-white/10 rounded-lg p-5 space-y-2">
            <h3 className="text-sm font-semibold text-sky-300">
              Recommended PvE 3-Stat Armor Targets
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Prioritize <strong className="text-white">Weapons · Super · Grenade</strong> (or{' '}
              <strong className="text-white">Weapons · Class · Super</strong>,{' '}
              <strong className="text-white">Weapons · Melee · Super</strong>) to push past 100+ breakpoints for boss weapon damage, Super cycling, and ability uptime.{' '}
              <strong className="text-slate-200">Health</strong> is generally lowest priority in PvE.
            </p>
          </div>

          <div className="bg-[#131722] border border-white/10 rounded-lg p-5 space-y-2">
            <h3 className="text-sm font-semibold text-rose-300">
              Recommended PvP 3-Stat Armor Targets
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Prioritize <strong className="text-white">Health · Weapons · Class</strong> (or{' '}
              <strong className="text-white">Health · Weapons · Super</strong>). High{' '}
              <strong className="text-slate-200">Health</strong> accelerates shield recovery and flinch resistance in Crucible duels, while{' '}
              <strong className="text-slate-200">Weapons</strong> and <strong className="text-slate-200">Class</strong> keep TTK and class-ability uptime consistent.
            </p>
          </div>

          <div className="bg-[#131722] border border-white/10 rounded-lg p-5 space-y-2">
            <h3 className="text-sm font-semibold text-emerald-300">
              Community Weapon Meta (voltron.txt)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every selectable perk column (barrels, magazines, Column 3 &amp; 4 traits, and origin perks) is evaluated against the community-curated <strong className="text-white">DIM voltron.txt</strong> wishlist (including Enhanced equivalence) and 135+ PvE, PvP, and buildcraft synergies. Tooltips show the in-game perk columns first, then grade every current-roll combination from F- to S+, and finally explain the verdict.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
