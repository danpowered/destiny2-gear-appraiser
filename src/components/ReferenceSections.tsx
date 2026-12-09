import { ARCHETYPE_INFO } from '../engine/armorEvaluator.ts';
import type { ArmorArchetype } from '../types/destiny.ts';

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

export function ReferenceSections() {
  return (
    <div className="space-y-12 pt-8 border-t border-white/[0.08]">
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

          <div className="bg-[#131722] border border-white/10 rounded-lg p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-emerald-300">
              How Weapon Combo Grades (F- to S+) Work
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Each Barrel · Magazine · Trait 1 · Trait 2 · Origin combination is scored out of <strong className="text-white">100</strong> using three plain rules:
            </p>
            <ul className="text-xs text-slate-300 space-y-1 leading-relaxed list-disc pl-4">
              <li>
                <strong className="text-white">Crowd-Sourced Trait Synergy (~50%):</strong> Measures how broadly <code className="text-sky-300">choosy_voltron.txt</code> curators endorse both the perks and their pairing across Destiny 2, using PvE/PvP loop rules as fallback when crowd data is sparse.
              </li>
              <li>
                <strong className="text-white">Barrel, Mag &amp; Origin (~25%):</strong> Support perks are ranked primarily by their community adoption rate in <code className="text-sky-300">choosy_voltron.txt</code>.
              </li>
              <li>
                <strong className="text-white">Community Wishlist (WL %):</strong> Uses DIM’s stricter <code className="text-sky-300">choosy_voltron.txt</code> (including negative trash flags). <strong className="text-white">WL %</strong> is the share of community wishlist entries for that weapon—not Light.gg’s private player-ownership %.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
