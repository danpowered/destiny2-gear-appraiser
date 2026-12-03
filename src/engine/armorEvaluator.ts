import type {
  ArmorArchetype,
  ArmorItem,
  ArmorStats,
  CombatMode,
  EvaluatedArmor,
} from '../types/destiny.ts';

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
    // PvE values Weapons, Super, Grenade, Melee, Class; penalizes Health over-investment
    const pveWeighted =
      s.weapons * 1.45 +
      s.super * 1.35 +
      s.grenade * 1.3 +
      s.melee * 1.15 +
      s.class * 1.1 +
      s.health * 0.45;
    return pveWeighted + item.armorTier * 12 + (item.hasTuningSlot ? 8 : 0);
  }

  // PvP values Health, Weapons, Class, Super heavily
  const pvpWeighted =
    s.health * 1.45 +
    s.weapons * 1.4 +
    s.class * 1.25 +
    s.super * 1.25 +
    s.grenade * 1.0 +
    s.melee * 0.95;
  return pvpWeighted + item.armorTier * 12 + (item.hasTuningSlot ? 8 : 0);
}

function isStrictlyDominatedBy(candidate: ArmorItem, better: ArmorItem, mode: CombatMode): {
  dominated: boolean;
  diffSummary: string;
} {
  if (candidate.instanceId === better.instanceId) {
    return { dominated: false, diffSummary: '' };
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
    return { dominated: true, diffSummary: gains.join(', ') };
  }

  // 2. Archetype + Total dominance (same or higher tier, equal/higher total, strictly better primary/secondary stats)
  const arch = ARCHETYPE_INFO[candidate.archetype];
  const primaryDelta = better.stats[arch.primary] - candidate.stats[arch.primary];
  const secondaryDelta = better.stats[arch.secondary] - candidate.stats[arch.secondary];
  const totalDelta = better.stats.total - candidate.stats.total;

  // In PvE, ignore small Health deficits when better piece has higher Weapons/Grenade/Super
  const healthIgnored = mode === 'PvE' && arch.primary !== 'health' && arch.secondary !== 'health';
  const relevantGe = STAT_LABELS.every(({ key }) => {
    if (healthIgnored && key === 'health') return true;
    if (key === arch.primary || key === arch.secondary) {
      return better.stats[key] >= candidate.stats[key];
    }
    return better.stats[key] >= candidate.stats[key] - 2;
  });

  if (
    better.armorTier >= candidate.armorTier &&
    totalDelta >= 0 &&
    primaryDelta >= 0 &&
    secondaryDelta >= 0 &&
    (primaryDelta > 0 || secondaryDelta > 0 || totalDelta >= 3) &&
    relevantGe
  ) {
    const gains = diffs
      .filter((d) => d.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 3)
      .map((d) => `+${d.delta} ${d.label}`);
    return {
      dominated: true,
      diffSummary: gains.length > 0 ? gains.join(', ') : `+${totalDelta} Total`,
    };
  }

  return { dominated: false, diffSummary: '' };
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

export function evaluateArmorVault(items: ArmorItem[], mode: CombatMode): EvaluatedArmor[] {
  // Exclude Class Items unless they have stats or set bonuses
  const eligible = items.filter(
    (item) => item.slot !== 'Class Item' || item.stats.total > 0 || Boolean(item.setBonus)
  );

  // Group Armor 3.0 pieces by Class + Slot + SetName
  const groups = new Map<string, ArmorItem[]>();
  for (const item of eligible) {
    if (!item.isArmor3 || item.armorTier === 0) continue;
    const key = `${item.guardianClass}::${item.slot}::${item.setName.toLowerCase()}`;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  return eligible.map((item) => {
    const score = computeArmorScore(item, mode);
    const thresholdInsights = buildThresholdInsights(item, mode);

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
        score,
      };
    }

    // 2. PvE Health Spike Warning
    let pveHealthWarning: string | undefined;
    if (mode === 'PvE' && (item.stats.health >= 18 || item.archetype === 'Bulwark')) {
      pveHealthWarning = `Health Spike Warning (${item.stats.health} Health): In PvE, Health has much lower value than Weapons, Super, Grenade, Melee, or Class. Prefer Gunner, Grenadier, or Paragon rolls.`;
    }

    // 3. Pareto Dominance Check within same Class + Slot + Set
    const groupKey = `${item.guardianClass}::${item.slot}::${item.setName.toLowerCase()}`;
    const peers = groups.get(groupKey) ?? [item];
    const isHighPrioritySet = HIGH_PRIORITY_SETS.has(item.setName.toLowerCase());
    const hasHighTierPeer = peers.some((p) => p.armorTier >= 4);

    let bestDominator: { item: ArmorItem; diffSummary: string } | null = null;
    for (const peer of peers) {
      if (peer.instanceId === item.instanceId) continue;
      const check = isStrictlyDominatedBy(item, peer, mode);
      if (check.dominated) {
        if (!bestDominator || computeArmorScore(peer, mode) > computeArmorScore(bestDominator.item, mode)) {
          bestDominator = { item: peer, diffSummary: check.diffSummary };
        }
      }
    }

    const setCoach = SET_COACH_DESCRIPTIONS[item.setName];
    const setDescLines: string[] = [];
    if (item.setBonus) {
      setDescLines.push(`2pc (${item.setBonus.twoPieceName}): ${item.setBonus.twoPieceDesc}`);
      setDescLines.push(`4pc (${item.setBonus.fourPieceName}): ${item.setBonus.fourPieceDesc}`);
    } else if (setCoach) {
      setDescLines.push(setCoach.twoPiece, setCoach.fourPiece);
    }

    if (bestDominator) {
      const dom = bestDominator.item;
      return {
        ...item,
        verdict: 'Safe to Shard (Dominated)',
        verdictCategory: 'shard',
        dominatedBy: {
          instanceId: dom.instanceId,
          name: dom.name,
          armorTier: dom.armorTier,
          diffSummary: bestDominator.diffSummary,
        },
        pveHealthWarning,
        coachHeadline: `Replaced by your Tier ${dom.armorTier} ${dom.name} (${bestDominator.diffSummary})`,
        coachDetails: [
          `Strictly outclassed within your ${item.guardianClass} ${item.slot} ${item.setName} pool.`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    // 4. Low Tier (Tier 1–3) vs Sole Set Piece Protection
    if (item.armorTier <= 3) {
      const isOnlyPieceInSetAndSlot = peers.length === 1;
      if (isOnlyPieceInSetAndSlot && isHighPrioritySet) {
        return {
          ...item,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          pveHealthWarning,
          coachHeadline: `Only ${item.setName} ${item.slot} for your ${item.guardianClass} — hold for set bonus`,
          coachDetails: [
            `Tier ${item.armorTier} (${item.stats.total} base) is transitional, but this is your sole ${item.setName} ${item.slot} so keeping it preserves 2pc/4pc set activation.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      return {
        ...item,
        verdict: 'Low Tier — Replace Later',
        verdictCategory: 'shard',
        pveHealthWarning,
        coachHeadline: `Low Tier (Tier ${item.armorTier}, ${item.stats.total} stats) — Replace once Tier 4/5 drops`,
        coachDetails: [
          hasHighTierPeer
            ? `You already own a Tier 4/5 ${item.setName} ${item.slot}, making this Tier ${item.armorTier} roll redundant.`
            : `Tier ${item.armorTier} armor caps out well below Tier 4 (65–72) and Tier 5 (73–75 + Tuning Slot).`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    // 5. Tier 4 or Tier 5 non-dominated keepers
    const isSoleHighTierInSet = peers.filter((p) => p.armorTier >= 4).length === 1;
    if (isSoleHighTierInSet && (item.setBonus || isHighPrioritySet)) {
      return {
        ...item,
        verdict: 'Keep — Set Bonus Piece',
        verdictCategory: 'keep',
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
