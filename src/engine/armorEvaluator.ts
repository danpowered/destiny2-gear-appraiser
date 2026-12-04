import type {
  ArmorArchetype,
  ArmorCleanupOptions,
  ArmorItem,
  ArmorStats,
  CombatMode,
  EvaluatedArmor,
} from '../types/destiny.ts';

export const DEFAULT_ARMOR_CLEANUP_OPTIONS: ArmorCleanupOptions = {
  statTolerance: 2,
  minBaseTotal: 60,
  minArmorTier: 4,
  targetArchetypes: [],
  shardNonTargetArchetypes: false,
  compareAcrossSets: false,
  protectSoleSetPiece: true,
};

const HIGH_PRIORITY_SETS = new Set([
  'bushido',
  'techsec',
  'last discipline',
  'aion renewal',
  'collective psyche',
  'twofold crown',
]);

export const ARCHETYPE_INFO: Record<
  ArmorArchetype,
  { primary: keyof Omit<ArmorStats, 'total'>; secondary: keyof Omit<ArmorStats, 'total'>; summary: string }
> = {
  Gunner: {
    primary: 'weapons',
    secondary: 'grenade',
    summary: 'Spikes Weapons & Grenade — top-tier PvE damage and ability uptime archetype.',
  },
  Brawler: {
    primary: 'melee',
    secondary: 'health',
    summary: 'Spikes Melee & Health — strong for melee-focused or Crucible brawling builds.',
  },
  Specialist: {
    primary: 'class',
    secondary: 'weapons',
    summary: 'Spikes Class & Weapons — ideal for builds chaining class abilities and gunplay.',
  },
  Paragon: {
    primary: 'super',
    secondary: 'melee',
    summary: 'Spikes Super & Melee — premier boss-damage Super cycling and melee uptime.',
  },
  Grenadier: {
    primary: 'grenade',
    secondary: 'super',
    summary: 'Spikes Grenade & Super — powerhouse caster archetype for PvE endgame.',
  },
  Bulwark: {
    primary: 'health',
    secondary: 'class',
    summary: 'Spikes Health & Class — PvP survivability specialist, low priority in PvE.',
  },
  Balanced: {
    primary: 'weapons',
    secondary: 'super',
    summary: 'Mixed stat distribution without a sharp dual-stat archetype spike.',
  },
  Legacy: {
    primary: 'weapons',
    secondary: 'health',
    summary: 'Pre-Armor 3.0 gear using deprecated stat buckets and lacking set bonuses.',
  },
};

export const SET_COACH_DESCRIPTIONS: Record<
  string,
  { twoPiece: string; fourPiece: string; priorityNote: string }
> = {
  Bushido: {
    twoPiece: '2pc (Iaido): Freshly drawn or reloaded weapons grant brief bonus handling and healing on final blows.',
    fourPiece: '4pc (Unrelenting Edge): Weapon final blows shortly after swapping grant sustained damage resistance.',
    priorityNote: 'Top-tier everyday PvE and PvP sustain set; worth keeping 2–4 high-tier pieces.',
  },
  Techsec: {
    twoPiece: '2pc (Kinetic Overcharge): Kinetic weapons deal bonus damage to combatant shields and constructs.',
    fourPiece: '4pc (Disruptive Payload): Breaking shields or defeating majors with Kinetic weapons emits a disorienting shockwave.',
    priorityNote: 'High-value PvE workhorse set for Kinetic primary/special loadouts.',
  },
  'Last Discipline': {
    twoPiece: '2pc (Tactical Cadence): Reloading after a final blow grants a temporary burst of reload speed and handling.',
    fourPiece: '4pc (Ammo Economy): Multikills have a high chance to generate bonus Special or Heavy ammo progress.',
    priorityNote: 'Must-keep endgame PvE set for ammo generation in Raids and Grandmasters.',
  },
  'Aion Renewal': {
    twoPiece: '2pc (Kinetic Momentum): Rapid defeats grant a burst of sprint speed and weapon handling.',
    fourPiece: '4pc (Kinetic Surge): Splash and explosive final blows periodically grant restoration energy.',
    priorityNote: 'Strong mobility and survivability set for aggressive rocket-sidearm or GL builds.',
  },
};

const STAT_LABELS: Array<{ key: keyof Omit<ArmorStats, 'total'>; label: string }> = [
  { key: 'weapons', label: 'Weapons' },
  { key: 'health', label: 'Health' },
  { key: 'class', label: 'Class' },
  { key: 'grenade', label: 'Grenade' },
  { key: 'melee', label: 'Melee' },
  { key: 'super', label: 'Super' },
];

function computeArmorScore(item: ArmorItem, mode: CombatMode): number {
  if (!item.isArmor3 || item.armorTier === 0) {
    return item.stats.total * 0.4;
  }

  const s = item.stats;
  if (mode === 'PvE') {
    const pveWeighted =
      s.weapons * 1.45 +
      s.super * 1.35 +
      s.grenade * 1.3 +
      s.melee * 1.15 +
      s.class * 1.1 +
      s.health * 0.45;
    return pveWeighted + item.armorTier * 12 + (item.hasTuningSlot ? 8 : 0);
  }

  const pvpWeighted =
    s.health * 1.45 +
    s.weapons * 1.4 +
    s.class * 1.25 +
    s.super * 1.25 +
    s.grenade * 1.0 +
    s.melee * 0.95;
  return pvpWeighted + item.armorTier * 12 + (item.hasTuningSlot ? 8 : 0);
}

function outranks(better: ArmorItem, candidate: ArmorItem, mode: CombatMode): boolean {
  const sB = computeArmorScore(better, mode);
  const sC = computeArmorScore(candidate, mode);
  if (Math.abs(sB - sC) > 0.001) return sB > sC;
  if (better.armorTier !== candidate.armorTier) return better.armorTier > candidate.armorTier;
  if (better.stats.total !== candidate.stats.total) return better.stats.total > candidate.stats.total;
  return better.instanceId > candidate.instanceId;
}

function isDominatedWithThreshold(
  candidate: ArmorItem,
  better: ArmorItem,
  mode: CombatMode,
  statTolerance: number
): {
  dominated: boolean;
  isNearDuplicate: boolean;
  diffSummary: string;
} {
  if (candidate.instanceId === better.instanceId) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  const diffs: Array<{ label: string; delta: number }> = STAT_LABELS.map(({ key, label }) => ({
    label,
    delta: better.stats[key] - candidate.stats[key],
  }));

  // 1. Strict Pareto dominance across all 6 stats
  const allGe = diffs.every((d) => d.delta >= 0);
  const anyGt = diffs.some((d) => d.delta > 0);
  if (allGe && anyGt) {
    const gains = diffs
      .filter((d) => d.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 3)
      .map((d) => `+${d.delta} ${d.label}`);
    return { dominated: true, isNearDuplicate: false, diffSummary: gains.join(', ') };
  }

  // If user selected Strict Pareto only (tolerance === 0), stop here
  if (statTolerance <= 0) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  // Ensure acyclic dominance ordering for near-duplicate checks
  if (!outranks(better, candidate, mode)) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  // 2. Near-duplicate thinning using exposed statTolerance
  const arch = ARCHETYPE_INFO[candidate.archetype];
  const focusSlack = Math.floor(statTolerance / 2);
  const totalDelta = better.stats.total - candidate.stats.total;
  const healthIgnored = mode === 'PvE' && arch.primary !== 'health' && arch.secondary !== 'health';

  const withinTolerance = STAT_LABELS.every(({ key }) => {
    if (healthIgnored && key === 'health') return true;
    if (key === arch.primary || key === arch.secondary) {
      return better.stats[key] >= candidate.stats[key] - focusSlack;
    }
    return better.stats[key] >= candidate.stats[key] - statTolerance;
  });

  if (
    better.armorTier >= candidate.armorTier &&
    totalDelta >= -focusSlack &&
    withinTolerance
  ) {
    const gains = diffs
      .filter((d) => d.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 2)
      .map((d) => `+${d.delta} ${d.label}`);
    const totalNote = totalDelta >= 0 ? `+${totalDelta} Total` : `${totalDelta} Total`;
    const summaryParts = gains.length > 0 ? [...gains, totalNote] : [totalNote];
    return {
      dominated: true,
      isNearDuplicate: true,
      diffSummary: summaryParts.join(', '),
    };
  }

  return { dominated: false, isNearDuplicate: false, diffSummary: '' };
}

function buildThresholdInsights(item: ArmorItem, mode: CombatMode): string[] {
  const insights: string[] = [];
  const s = item.stats;

  if (s.weapons >= 22) {
    insights.push(
      `${s.weapons} Weapons spike accelerates pushing past 100 Weapons for bonus combatant weapon damage and reload speed.`
    );
  }
  if (s.grenade >= 22) {
    insights.push(
      `${s.grenade} Grenade spike helps cross 100+ Grenade, boosting both grenade recharge rate and grenade ability damage.`
    );
  }
  if (s.super >= 22) {
    insights.push(
      `${s.super} Super spike helps reach 100+ Super for faster Super gain and enhanced Super damage scaling.`
    );
  }
  if (s.melee >= 22) {
    insights.push(
      `${s.melee} Melee spike supports 100+ Melee builds for empowered melee damage and rapid melee regeneration.`
    );
  }
  if (s.class >= 22) {
    insights.push(
      `${s.class} Class spike helps push 100+ Class for frequent class ability activation and overshield/utility loops.`
    );
  }
  if (mode === 'PvP' && s.health >= 20) {
    insights.push(
      `${s.health} Health spike is strong in PvP for faster shield recovery, flinch resistance, and duel survivability.`
    );
  }

  if (item.hasTuningSlot) {
    insights.push(
      'Includes a Tier 5 Tuning Slot (+5/-5 stat shift) so you can fine-tune breakpoints without wasting stat points.'
    );
  }

  return insights;
}

export function evaluateArmorVault(
  items: ArmorItem[],
  mode: CombatMode,
  options: ArmorCleanupOptions = DEFAULT_ARMOR_CLEANUP_OPTIONS
): EvaluatedArmor[] {
  const eligible = items.filter(
    (item) => item.slot !== 'Class Item' || item.stats.total > 0 || Boolean(item.setBonus)
  );

  // Build peer groups either by Class+Slot+Set or Class+Slot (when compareAcrossSets is enabled)
  const setGroups = new Map<string, ArmorItem[]>();
  const compareGroups = new Map<string, ArmorItem[]>();

  for (const item of eligible) {
    if (!item.isArmor3 || item.armorTier === 0) continue;
    const setKey = `${item.guardianClass}::${item.slot}::${item.setName.toLowerCase()}`;
    const setList = setGroups.get(setKey) ?? [];
    setList.push(item);
    setGroups.set(setKey, setList);

    const cmpKey = options.compareAcrossSets
      ? `${item.guardianClass}::${item.slot}`
      : setKey;
    const cmpList = compareGroups.get(cmpKey) ?? [];
    cmpList.push(item);
    compareGroups.set(cmpKey, cmpList);
  }

  // Pass 1: find best dominator for every Armor 3.0 piece & record what winners replace
  const dominatorByInstance = new Map<
    string,
    { item: ArmorItem; diffSummary: string; isNearDuplicate: boolean }
  >();
  const replacesMap = new Map<
    string,
    Array<{ instanceId: string; name: string; armorTier: number; total: number; location: string }>
  >();

  for (const item of eligible) {
    if (!item.isArmor3 || item.armorTier === 0) continue;
    const cmpKey = options.compareAcrossSets
      ? `${item.guardianClass}::${item.slot}`
      : `${item.guardianClass}::${item.slot}::${item.setName.toLowerCase()}`;
    const peers = compareGroups.get(cmpKey) ?? [item];

    let bestDominator: { item: ArmorItem; diffSummary: string; isNearDuplicate: boolean } | null = null;
    for (const peer of peers) {
      if (peer.instanceId === item.instanceId) continue;
      const check = isDominatedWithThreshold(item, peer, mode, options.statTolerance);
      if (check.dominated) {
        if (!bestDominator || outranks(peer, bestDominator.item, mode)) {
          bestDominator = {
            item: peer,
            diffSummary: check.diffSummary,
            isNearDuplicate: check.isNearDuplicate,
          };
        }
      }
    }

    if (bestDominator) {
      dominatorByInstance.set(item.instanceId, bestDominator);
      const list = replacesMap.get(bestDominator.item.instanceId) ?? [];
      list.push({
        instanceId: item.instanceId,
        name: item.name,
        armorTier: item.armorTier,
        total: item.stats.total,
        location: item.location,
      });
      replacesMap.set(bestDominator.item.instanceId, list);
    }
  }

  return eligible.map((item) => {
    const score = computeArmorScore(item, mode);
    const thresholdInsights = buildThresholdInsights(item, mode);
    const replacesItems = replacesMap.get(item.instanceId);

    // 1. Legacy Armor 2.0 check
    if (!item.isArmor3 || item.armorTier === 0) {
      const topStat = STAT_LABELS.reduce((best, cur) =>
        item.stats[cur.key] > item.stats[best.key] ? cur : best
      );
      const hasNicheSpike = item.stats[topStat.key] >= 28 || item.stats.total >= 67;
      const coachDetails = [
        'Pre-Armor 3.0 gear uses old stat buckets and cannot trigger Armor 3.0 2-piece or 4-piece set bonuses.',
        hasNicheSpike
          ? `Holds a niche ${item.stats[topStat.key]} ${topStat.label} spike (${item.stats.total} total) — keep only if needed for a specific legacy build until a Tier 4/5 piece drops.`
          : 'No Armor 3.0 Tuning Slot or set synergy; safe to dismantle for vault space and enhancement materials.',
      ];

      return {
        ...item,
        verdict: 'Legacy 2.0 — Safe to Shard',
        verdictCategory: 'legacy',
        coachHeadline: 'Legacy 2.0 — Safe to Shard (unless holding a niche stat spike)',
        coachDetails,
        thresholdInsights,
        cleanupReasons: ['Legacy Armor 2.0 piece without Armor 3.0 set bonuses or Tuning Slot'],
        score,
      };
    }

    // 2. PvE Health Spike Warning
    let pveHealthWarning: string | undefined;
    if (mode === 'PvE' && (item.stats.health >= 18 || item.archetype === 'Bulwark')) {
      pveHealthWarning = `Health Spike Warning (${item.stats.health} Health): In PvE, Health has much lower value than Weapons, Super, Grenade, Melee, or Class. Prefer Gunner, Grenadier, or Paragon rolls.`;
    }

    const setKey = `${item.guardianClass}::${item.slot}::${item.setName.toLowerCase()}`;
    const setPeers = setGroups.get(setKey) ?? [item];
    const isHighPrioritySet = HIGH_PRIORITY_SETS.has(item.setName.toLowerCase());
    const isSolePieceInSet = setPeers.length === 1;
    const isSoleHighTierInSet = setPeers.filter((p) => p.armorTier >= options.minArmorTier).length === 1;
    const hasHigherTierInSet = setPeers.some((p) => p.armorTier > item.armorTier);

    const setCoach = SET_COACH_DESCRIPTIONS[item.setName];
    const setDescLines: string[] = [];
    if (item.setBonus) {
      setDescLines.push(`2pc (${item.setBonus.twoPieceName}): ${item.setBonus.twoPieceDesc}`);
      setDescLines.push(`4pc (${item.setBonus.fourPieceName}): ${item.setBonus.fourPieceDesc}`);
    } else if (setCoach) {
      setDescLines.push(setCoach.twoPiece, setCoach.fourPiece);
    }

    // 3. Dominance / Near-Duplicate Check
    const bestDominator = dominatorByInstance.get(item.instanceId);
    if (bestDominator) {
      const dom = bestDominator.item;
      const isSameSet = dom.setName.toLowerCase() === item.setName.toLowerCase();
      // If comparing across sets and protectSoleSetPiece is active, protect sole priority-set anchors
      if (!isSameSet && options.protectSoleSetPiece && isSolePieceInSet && (item.setBonus || isHighPrioritySet)) {
        return {
          ...item,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Protected ${item.setName} ${item.slot} anchor (even though ${dom.name} scores higher)`,
          coachDetails: [
            `Sole ${item.setName} ${item.slot} for ${item.guardianClass}; kept to preserve set bonus despite cross-set comparison.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      const reason = bestDominator.isNearDuplicate
        ? `Almost the same as Tier ${dom.armorTier} ${dom.name} (${dom.location}) within ±${options.statTolerance} stat tolerance (${bestDominator.diffSummary})`
        : `Strictly dominated by Tier ${dom.armorTier} ${dom.name} (${dom.location}) (${bestDominator.diffSummary})`;

      return {
        ...item,
        verdict: bestDominator.isNearDuplicate ? 'Almost Same — Safe to Shard' : 'Safe to Shard (Dominated)',
        verdictCategory: 'shard',
        dominatedBy: {
          instanceId: dom.instanceId,
          name: dom.name,
          armorTier: dom.armorTier,
          diffSummary: bestDominator.diffSummary,
          isNearDuplicate: bestDominator.isNearDuplicate,
        },
        replacesItems,
        pveHealthWarning,
        coachHeadline: bestDominator.isNearDuplicate
          ? `Almost the same as your Tier ${dom.armorTier} ${dom.name} (${bestDominator.diffSummary})`
          : `Replaced by your Tier ${dom.armorTier} ${dom.name} (${bestDominator.diffSummary})`,
        coachDetails: [
          options.compareAcrossSets
            ? `Outclassed in your ${item.guardianClass} ${item.slot} pool (cross-set comparison active).`
            : `Outclassed within your ${item.guardianClass} ${item.slot} ${item.setName} pool.`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        cleanupReasons: [reason],
        score,
      };
    }

    // 4. Target Archetype Enforcement (when enabled in Cleanup mode)
    const isOffTargetArchetype =
      options.targetArchetypes.length > 0 &&
      options.shardNonTargetArchetypes &&
      !options.targetArchetypes.includes(item.archetype);

    if (isOffTargetArchetype) {
      if (options.protectSoleSetPiece && isSolePieceInSet && (item.setBonus || isHighPrioritySet)) {
        return {
          ...item,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Protected sole ${item.setName} ${item.slot} (off-target ${item.archetype} archetype)`,
          coachDetails: [
            `Held only because "Protect Sole Set Piece" is enabled while targeting ${options.targetArchetypes.join(', ')}.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      return {
        ...item,
        verdict: 'Off-Archetype — Safe to Shard',
        verdictCategory: 'shard',
        replacesItems,
        pveHealthWarning,
        coachHeadline: `${item.archetype} archetype excluded — targeting ${options.targetArchetypes.join(', ')}`,
        coachDetails: [
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        cleanupReasons: [
          `Archetype "${item.archetype}" is not in targeted archetypes (${options.targetArchetypes.join(', ')})`,
        ],
        score,
      };
    }

    // 5. Minimum Tier & Minimum Base Total Threshold Checks
    const belowTier = item.armorTier < options.minArmorTier;
    const belowTotal = item.stats.total < options.minBaseTotal;

    if (belowTier || belowTotal) {
      if (options.protectSoleSetPiece && isSolePieceInSet && (item.setBonus || isHighPrioritySet)) {
        return {
          ...item,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Only ${item.setName} ${item.slot} for your ${item.guardianClass} — hold for set bonus`,
          coachDetails: [
            `Tier ${item.armorTier} (${item.stats.total} base) is below threshold, but this is your sole ${item.setName} ${item.slot} so keeping it preserves 2pc/4pc set activation.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      const reasons: string[] = [];
      if (belowTier) {
        reasons.push(`Tier ${item.armorTier} is below minimum Tier ${options.minArmorTier} threshold`);
      }
      if (belowTotal) {
        reasons.push(`${item.stats.total} base stats is below minimum ${options.minBaseTotal} total threshold`);
      }

      return {
        ...item,
        verdict: belowTier && item.armorTier <= 3 ? 'Low Tier — Replace Later' : 'Below Threshold — Safe to Shard',
        verdictCategory: 'shard',
        replacesItems,
        pveHealthWarning,
        coachHeadline: belowTier
          ? `Below Tier ${options.minArmorTier} threshold (Tier ${item.armorTier}, ${item.stats.total} stats)`
          : `Below ${options.minBaseTotal} base total threshold (${item.stats.total} stats, Tier ${item.armorTier})`,
        coachDetails: [
          hasHigherTierInSet
            ? `You already own a higher-tier ${item.setName} ${item.slot}, making this roll redundant.`
            : `Flagged by your active cleanup thresholds (Min Tier ${options.minArmorTier}, Min Total ${options.minBaseTotal}).`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        cleanupReasons: reasons,
        score,
      };
    }

    // 6. Keepers (High Tier / Sole Set Anchor)
    if (isSoleHighTierInSet && (item.setBonus || isHighPrioritySet)) {
      return {
        ...item,
        verdict: 'Keep — Set Bonus Piece',
        verdictCategory: 'keep',
        replacesItems,
        pveHealthWarning,
        coachHeadline: `Sole Tier ${item.armorTier} ${item.setName} ${item.slot} — core set-bonus anchor`,
        coachDetails: [
          `Tier ${item.armorTier} (${item.stats.total} stats) ${item.archetype} roll. Essential for activating ${item.setName} set bonuses.`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    return {
      ...item,
      verdict: 'Keep — High Tier',
      verdictCategory: 'keep',
      replacesItems,
      pveHealthWarning,
      coachHeadline: `Tier ${item.armorTier} ${item.archetype} roll (${item.stats.total} base stats) — endgame keeper`,
      coachDetails: [
        ARCHETYPE_INFO[item.archetype].summary,
        ...setDescLines,
      ],
      thresholdInsights,
      score,
    };
  });
}
