import { ARCHETYPE_INFO, SET_COACH_DESCRIPTIONS } from '../engine/armorEvaluator.ts';
import type { ArmorArchetype } from '../types/destiny.ts';

const TIER_ROWS = [
  { tier: 'Tier 1', range: '48 – 53', guidance: 'Starter drop — replace as soon as Tier 3+ drops.' },
  { tier: 'Tier 2', range: '53 – 58', guidance: 'Early leveling — replace once Tier 4/5 drops.' },
  { tier: 'Tier 3', range: '59 – 64', guidance: 'Transitional — keep only if sole piece of a priority set.' },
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

export function ReferenceSections() {
  return (
    <div className="space-y-12 pt-8 border-t border-white/[0.08]">
      {/* Section: Armor 3.0 Set Bonuses */}
      <section id="set-bonuses" className="scroll-mt-20">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-white">Armor 3.0 Set Bonuses</h2>
          <p className="mt-1 text-sm text-slate-400">
            Equipping 2 or 4 pieces from the same Armor 3.0 set unlocks passive combat perks. Destiny 2 Gear Appraiser protects your sole high-tier piece in each slot so you never accidentally break a set bonus.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(SET_COACH_DESCRIPTIONS).map(([setName, info]) => (
            <div key={setName} className="bg-[#131722] border border-white/10 rounded-lg p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{setName} Set</h3>
                <span className="text-xs text-[#E5A93C] font-medium">High-Priority Set</span>
              </div>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{info.twoPiece}</p>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{info.fourPiece}</p>
              <p className="mt-3 pt-2.5 border-t border-white/[0.07] text-xs text-sky-300">
                {info.priorityNote}
              </p>
            </div>
          ))}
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
              Every selectable perk column (barrels, magazines, Column 3 &amp; 4 traits, and origin perks) is evaluated against the community-curated <strong className="text-white">DIM voltron.txt</strong> wishlist (including Enhanced equivalence) and 135+ PvE, PvP, and buildcraft synergies. Tooltips show the in-game perk columns first, then list possible current-roll combinations with wishlist share %, and finally explain the verdict.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
