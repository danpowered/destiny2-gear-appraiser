import type {
  ArmorArchetype,
  ArmorCleanupOptions,
  ArmorItem,
  ArmorStatKey,
  ArmorStatTarget,
  ArmorStats,
  EvaluatedArmor,
  MatchedStatTarget,
} from '../types/destiny.ts';

export const STAT_KEYS: Array<{ key: ArmorStatKey; label: string; short: string }> = [
  { key: 'health', label: 'Health', short: 'HLT' },
  { key: 'melee', label: 'Melee', short: 'MEL' },
  { key: 'grenade', label: 'Grenade', short: 'GRN' },
  { key: 'super', label: 'Super', short: 'SUP' },
  { key: 'class', label: 'Class', short: 'CLS' },
  { key: 'weapons', label: 'Weapons', short: 'WPN' },
];

export const DEFAULT_STAT_TARGETS: ArmorStatTarget[] = [
  {
    id: 'weapons-super-grenade',
    name: 'Weapons · Super · Grenade',
    stats: ['weapons', 'super', 'grenade'],
    enabled: true,
  },
  {
    id: 'weapons-class-super',
    name: 'Weapons · Class · Super',
    stats: ['weapons', 'class', 'super'],
    enabled: true,
  },
  {
    id: 'health-weapons-class',
    name: 'Health · Weapons · Class',
    stats: ['health', 'weapons', 'class'],
    enabled: true,
  },
];

export function normalizeSetName(name: string): string {
  return name.trim().toLowerCase();
}

export const DEFAULT_KEEP_ARMOR_SETS: string[] = [
  'Bushido',
  'Techsec',
  'Last Discipline',
  'AION Renewal',
  'Collective Psyche',
  'Twofold Crown',
];

export const DEFAULT_ARMOR_CLEANUP_OPTIONS: ArmorCleanupOptions = {
  statTolerance: 2,
  minBaseTotal: 60,
  minArmorTier: 4,
  targetArchetypes: [],
  shardNonTargetArchetypes: false,
  statTargets: DEFAULT_STAT_TARGETS,
  shardOffTargetRolls: false,
  assumeMasterworked: true,
  compareAcrossSets: false,
  protectSoleSetPiece: true,
  keepSets: DEFAULT_KEEP_ARMOR_SETS,
};

export const ARCHETYPE_INFO: Record<
  ArmorArchetype,
  { primary: ArmorStatKey; secondary: ArmorStatKey; summary: string }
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

const LOCATION_PRIORITY: Record<ArmorItem['location'], number> = {
  Equipped: 4,
  Vault: 3,
  Inventory: 2,
  Postmaster: 1,
};

function projectMasterworkedStats(item: ArmorItem): ArmorStats {
  if (item.masterworked) return item.stats;

  const s = { ...item.stats };
  if (!item.isArmor3 || item.armorTier === 0) {
    // Legacy Armor 2.0 Masterwork: +2 to all 6 stats (+12 total)
    s.weapons += 2;
    s.health += 2;
    s.class += 2;
    s.grenade += 2;
    s.melee += 2;
    s.super += 2;
    s.total = s.weapons + s.health + s.class + s.grenade + s.melee + s.super;
    return s;
  }

  // Armor 3.0 Masterwork: +5 to the 3 lowest stats (+15 total)
  const lowest3 = [...STAT_KEYS]
    .map(({ key }, idx) => ({ key, val: s[key], idx }))
    .sort((a, b) => a.val - b.val || a.idx - b.idx)
    .slice(0, 3);
  for (const entry of lowest3) {
    s[entry.key] += 5;
  }
  s.total = s.weapons + s.health + s.class + s.grenade + s.melee + s.super;
  return s;
}

function getTopTwoStats(stats: ArmorStats): [ArmorStatKey, ArmorStatKey] {
  const ranked = [...STAT_KEYS]
    .map(({ key }) => ({ key, val: stats[key] }))
    .sort((a, b) => b.val - a.val);
  return [ranked[0].key, ranked[1].key];
}

function getEffectiveFocusKeys(
  item: ArmorItem,
  matches: MatchedStatTarget[]
): Set<ArmorStatKey> {
  if (matches.length > 0) {
    return new Set<ArmorStatKey>(matches[0].stats);
  }
  if (item.isArmor3 && item.archetype !== 'Legacy' && item.archetype !== 'Balanced') {
    const info = ARCHETYPE_INFO[item.archetype];
    return new Set<ArmorStatKey>([info.primary, info.secondary]);
  }
  return new Set<ArmorStatKey>(getTopTwoStats(item.stats));
}

export function itemMatchesTargetArchetypes(
  item: Pick<ArmorItem, 'isArmor3' | 'archetype' | 'stats'>,
  targetArchetypes: ArmorArchetype[]
): boolean {
  if (targetArchetypes.length === 0) return true;
  if (targetArchetypes.includes(item.archetype)) return true;
  if (!item.isArmor3 || item.archetype === 'Legacy' || item.archetype === 'Balanced') {
    const [top1, top2] = getTopTwoStats(item.stats);
    return targetArchetypes.some((arch) => {
      const info = ARCHETYPE_INFO[arch];
      return (
        (info.primary === top1 && info.secondary === top2) ||
        (info.primary === top2 && info.secondary === top1)
      );
    });
  }
  return false;
}

function matchArmorToTargets(
  item: ArmorItem,
  enabledTargets: ArmorStatTarget[]
): MatchedStatTarget[] {
  if (enabledTargets.length === 0) {
    return [];
  }

  const ranked = [...STAT_KEYS]
    .map(({ key }) => ({ key, val: item.stats[key] }))
    .sort((a, b) => b.val - a.val);
  const top3Keys = new Set(ranked.slice(0, 3).map((r) => r.key));
  const total = Math.max(1, item.stats.total);

  const matches: MatchedStatTarget[] = [];
  for (const target of enabledTargets) {
    const overlapCount = target.stats.filter((k) => top3Keys.has(k)).length;
    const targetSum = target.stats.reduce((sum, k) => sum + item.stats[k], 0);
    const coverage = targetSum / total;
    const sortedTargetVals = target.stats.map((k) => item.stats[k]).sort((a, b) => b - a);
    const top2TargetSum = sortedTargetVals[0] + sortedTargetVals[1];

    // Exact 3/3 top-stat alignment OR strong 2/3 alignment where >=62% of points sit in those 3 stats
    if (overlapCount === 3 || (overlapCount === 2 && coverage >= 0.62 && top2TargetSum >= 34)) {
      matches.push({
        id: target.id,
        name: target.name,
        stats: target.stats,
        targetSum,
        overlapCount,
      });
    }
  }

  return matches.sort((a, b) => b.overlapCount - a.overlapCount || b.targetSum - a.targetSum);
}

function computeArmorScore(
  item: ArmorItem,
  matchedTargets: MatchedStatTarget[]
): number {
  const tierWeight = item.isArmor3 && item.armorTier > 0
    ? item.armorTier * 14 + (item.hasTuningSlot ? 8 : 0)
    : 0;
  if (matchedTargets.length > 0) {
    const bestMatch = matchedTargets[0];
    const priorityBias =
      item.stats[bestMatch.stats[0]] * 0.2 + item.stats[bestMatch.stats[1]] * 0.1;
    return (
      bestMatch.targetSum * 1.6 +
      priorityBias +
      item.stats.total * 0.45 +
      bestMatch.overlapCount * 8 +
      tierWeight
    );
  }

  const s = item.stats;
  const pveWeighted =
    s.weapons * 1.4 +
    s.super * 1.35 +
    s.grenade * 1.3 +
    s.melee * 1.15 +
    s.class * 1.15 +
    s.health * 0.55;
  const pvpWeighted =
    s.health * 1.4 +
    s.weapons * 1.35 +
    s.class * 1.25 +
    s.super * 1.2 +
    s.grenade * 1.0 +
    s.melee * 0.95;
  return Math.max(pveWeighted, pvpWeighted) + tierWeight;
}

function outranks(
  better: ArmorItem,
  candidate: ArmorItem,
  betterMatches: MatchedStatTarget[],
  candidateMatches: MatchedStatTarget[]
): boolean {
  // When both serve a shared target, compare directly on that shared target sum + priority order + tier
  const sharedTarget = candidateMatches.find((cm) =>
    betterMatches.some((bm) => bm.id === cm.id)
  );
  if (sharedTarget) {
    const bTargetSum = sharedTarget.stats.reduce((sum, k) => sum + better.stats[k], 0);
    const cTargetSum = sharedTarget.stats.reduce((sum, k) => sum + candidate.stats[k], 0);
    const bPriority =
      better.stats[sharedTarget.stats[0]] * 0.2 + better.stats[sharedTarget.stats[1]] * 0.1;
    const cPriority =
      candidate.stats[sharedTarget.stats[0]] * 0.2 + candidate.stats[sharedTarget.stats[1]] * 0.1;
    const bScore =
      bTargetSum * 1.6 +
      bPriority +
      better.stats.total * 0.45 +
      better.armorTier * 14 +
      (better.hasTuningSlot ? 8 : 0);
    const cScore =
      cTargetSum * 1.6 +
      cPriority +
      candidate.stats.total * 0.45 +
      candidate.armorTier * 14 +
      (candidate.hasTuningSlot ? 8 : 0);
    if (Math.abs(bScore - cScore) > 0.001) return bScore > cScore;
  } else {
    const sB = computeArmorScore(better, betterMatches);
    const sC = computeArmorScore(candidate, candidateMatches);
    if (Math.abs(sB - sC) > 0.001) return sB > sC;
  }

  if (better.armorTier !== candidate.armorTier) return better.armorTier > candidate.armorTier;
  if (better.stats.total !== candidate.stats.total) return better.stats.total > candidate.stats.total;
  if (better.masterworked !== candidate.masterworked) return better.masterworked;
  if (better.locked !== candidate.locked) return better.locked;
  if (LOCATION_PRIORITY[better.location] !== LOCATION_PRIORITY[candidate.location]) {
    return LOCATION_PRIORITY[better.location] > LOCATION_PRIORITY[candidate.location];
  }
  return better.instanceId < candidate.instanceId;
}

function isDominatedWithThreshold(
  candidate: ArmorItem,
  better: ArmorItem,
  statTolerance: number,
  candidateMatches: MatchedStatTarget[],
  betterMatches: MatchedStatTarget[],
  hasActiveTargets: boolean
): {
  dominated: boolean;
  isNearDuplicate: boolean;
  diffSummary: string;
} {
  if (candidate.instanceId === better.instanceId) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  const diffs: Array<{ key: ArmorStatKey; label: string; delta: number }> = STAT_KEYS.map(
    ({ key, label }) => ({
      key,
      label,
      delta: better.stats[key] - candidate.stats[key],
    })
  );

  // 1. Strict Pareto dominance across all 6 stats (must be >= tier so Tier 4 never dominates Tier 5 Tuning Slot)
  const allGe = diffs.every((d) => d.delta >= 0);
  const anyGt = diffs.some((d) => d.delta > 0);
  if (allGe && anyGt && better.armorTier >= candidate.armorTier) {
    const gains = diffs
      .filter((d) => d.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 3)
      .map((d) => `+${d.delta} ${d.label}`);
    return { dominated: true, isNearDuplicate: false, diffSummary: gains.join(', ') };
  }

  // Exact identical 6-stat duplicate at equal or higher tier: keep the higher-priority copy (Equipped > Vault > Inventory > Postmaster)
  const exactStatTie = diffs.every((d) => d.delta === 0) && better.armorTier >= candidate.armorTier;
  if (exactStatTie && outranks(better, candidate, betterMatches, candidateMatches)) {
    return {
      dominated: true,
      isNearDuplicate: true,
      diffSummary: 'Identical stats',
    };
  }

  // Target-safety guard: if the candidate matches configured Stat Targets, `better` may only replace it
  // if `better` covers EVERY target the candidate serves.
  if (hasActiveTargets && candidateMatches.length > 0) {
    const coversAllCandidateTargets = candidateMatches.every((cm) =>
      betterMatches.some((bm) => bm.id === cm.id)
    );
    if (!coversAllCandidateTargets) {
      return { dominated: false, isNearDuplicate: false, diffSummary: '' };
    }
  }

  // Ensure acyclic ordering
  if (better.armorTier < candidate.armorTier) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }
  if (!outranks(better, candidate, betterMatches, candidateMatches)) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  // 2. Higher-tier replacement with the same or close stat target
  if (better.armorTier > candidate.armorTier) {
    const targetKeys = getEffectiveFocusKeys(candidate, candidateMatches);
    const isCandidateLegacy = !candidate.isArmor3 || candidate.armorTier === 0;
    const sameFocusOrTarget =
      candidateMatches.length > 0 ||
      (candidate.archetype !== 'Balanced' &&
        candidate.archetype !== 'Legacy' &&
        better.archetype === candidate.archetype) ||
      isCandidateLegacy;

    if (sameFocusOrTarget) {
      const targetSumBetter = Array.from(targetKeys).reduce((s, k) => s + better.stats[k], 0);
      const targetSumCandidate = Array.from(targetKeys).reduce((s, k) => s + candidate.stats[k], 0);
      const slack = Math.max(2, statTolerance);
      const noMajorFocusDrop = Array.from(targetKeys).every(
        (k) => better.stats[k] >= candidate.stats[k] - slack
      );
      const totalDelta = better.stats.total - candidate.stats.total;
      if (targetSumBetter >= targetSumCandidate && noMajorFocusDrop && totalDelta >= -slack) {
        const allStatsClose = STAT_KEYS.every(
          ({ key }) => better.stats[key] >= candidate.stats[key] - statTolerance
        );
        const gains = diffs
          .filter((d) => d.delta > 0)
          .sort((a, b) => b.delta - a.delta)
          .slice(0, 2)
          .map((d) => `+${d.delta} ${d.label}`);
        const totalNote = totalDelta >= 0 ? `+${totalDelta} Total` : `${totalDelta} Total`;
        return {
          dominated: true,
          isNearDuplicate: allStatsClose,
          diffSummary: gains.length > 0 ? [...gains, totalNote].join(', ') : totalNote,
        };
      }
    }
  }

  // 3. Equal-tier near-duplicate thinning using exposed statTolerance
  if (statTolerance <= 0) {
    return { dominated: false, isNearDuplicate: false, diffSummary: '' };
  }

  const focusKeys = getEffectiveFocusKeys(candidate, candidateMatches);
  const focusSlack = Math.floor(statTolerance / 2);
  const totalDelta = better.stats.total - candidate.stats.total;

  const withinTolerance = STAT_KEYS.every(({ key }) => {
    if (focusKeys.has(key)) {
      return better.stats[key] >= candidate.stats[key] - focusSlack;
    }
    return better.stats[key] >= candidate.stats[key] - statTolerance;
  });

  if (totalDelta >= -focusSlack && withinTolerance) {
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

function buildThresholdInsights(item: ArmorItem): string[] {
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
  if (s.health >= 20) {
    insights.push(
      `${s.health} Health spike boosts PvP shield recovery, flinch resistance, and duel survivability.`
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
  options: ArmorCleanupOptions = DEFAULT_ARMOR_CLEANUP_OPTIONS
): EvaluatedArmor[] {
  const rawEligible = items.filter(
    (item) => item.slot !== 'Class Item' || item.stats.total > 0 || Boolean(item.setBonus)
  );

  const assumeMw = options.assumeMasterworked !== false;
  const rawStatsById = new Map<string, ArmorStats>();
  const eligible: ArmorItem[] = rawEligible.map((item) => {
    rawStatsById.set(item.instanceId, item.stats);
    if (assumeMw && !item.masterworked) {
      return {
        ...item,
        stats: projectMasterworkedStats(item),
      };
    }
    return item;
  });

  const enabledTargets = (options.statTargets ?? []).filter((t) => t.enabled);
  const hasActiveTargets = enabledTargets.length > 0;

  const matchesById = new Map<string, MatchedStatTarget[]>();
  for (const item of eligible) {
    matchesById.set(item.instanceId, matchArmorToTargets(item, enabledTargets));
  }

  const keptSetNames = new Set(
    (options.keepSets ?? []).map(normalizeSetName).filter(Boolean)
  );
  const isItemInKeptSet = (item: ArmorItem): boolean =>
    item.isArmor3 && item.armorTier > 0 && keptSetNames.has(normalizeSetName(item.setName));

  // Build peer groups: Class+Slot and Class+Slot+Set
  const setGroups = new Map<string, ArmorItem[]>();
  const slotGroups = new Map<string, ArmorItem[]>();

  for (const item of eligible) {
    const slotKey = `${item.guardianClass}::${item.slot}`;
    const slotList = slotGroups.get(slotKey) ?? [];
    slotList.push(item);
    slotGroups.set(slotKey, slotList);

    const setKey = `${slotKey}::${normalizeSetName(item.setName)}`;
    const setList = setGroups.get(setKey) ?? [];
    setList.push(item);
    setGroups.set(setKey, setList);
  }

  // Pass 1: find best dominator for every armor piece (including Legacy 2.0) & record what winners replace.
  // Kept Armor Sets always compare within their own Class+Slot+Set so another set never deletes a wanted set bonus,
  // while near-duplicates and dominated rolls inside that same set ARE still compared and sharded.
  const dominatorByInstance = new Map<
    string,
    { item: ArmorItem; diffSummary: string; isNearDuplicate: boolean }
  >();
  const replacesMap = new Map<
    string,
    Array<{ instanceId: string; name: string; armorTier: number; total: number; location: string }>
  >();

  for (const item of eligible) {
    const slotKey = `${item.guardianClass}::${item.slot}`;
    const isLegacyItem = !item.isArmor3 || item.armorTier === 0;
    const compareWithinOwnSetOnly =
      !isLegacyItem && (isItemInKeptSet(item) || !options.compareAcrossSets);
    const peers = isLegacyItem
      ? (slotGroups.get(slotKey) ?? [item])
      : compareWithinOwnSetOnly
        ? (setGroups.get(`${slotKey}::${normalizeSetName(item.setName)}`) ?? [item])
        : (slotGroups.get(slotKey) ?? [item]);
    const itemMatches = matchesById.get(item.instanceId) ?? [];

    let bestDominator: { item: ArmorItem; diffSummary: string; isNearDuplicate: boolean } | null = null;
    for (const peer of peers) {
      if (peer.instanceId === item.instanceId) continue;
      const peerMatches = matchesById.get(peer.instanceId) ?? [];
      const check = isDominatedWithThreshold(
        item,
        peer,
        options.statTolerance,
        itemMatches,
        peerMatches,
        hasActiveTargets
      );
      if (check.dominated) {
        if (
          !bestDominator ||
          outranks(
            peer,
            bestDominator.item,
            peerMatches,
            matchesById.get(bestDominator.item.instanceId) ?? []
          )
        ) {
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

  // For each Class+Slot+Set group belonging to a Kept Set, identify a protected anchor if no surviving roll qualifies on stats+tier alone.
  const setAnchorIdBySetKey = new Map<string, string>();
  for (const [setKey, group] of setGroups.entries()) {
    if (!group.some(isItemInKeptSet)) continue;
    const surviving = group.filter((p) => !dominatorByInstance.has(p.instanceId));
    if (surviving.length === 0) continue;

    const alreadyHasNaturalKeeper = surviving.some((p) => {
      const pRawTotal = rawStatsById.get(p.instanceId)?.total ?? p.stats.total;
      const pMatches = matchesById.get(p.instanceId) ?? [];
      const passesTargets = !hasActiveTargets || pMatches.length > 0;
      const passesArch =
        options.targetArchetypes.length === 0 ||
        !options.shardNonTargetArchetypes ||
        itemMatchesTargetArchetypes(p, options.targetArchetypes);
      return p.armorTier >= options.minArmorTier && pRawTotal >= options.minBaseTotal && passesTargets && passesArch;
    });

    if (!alreadyHasNaturalKeeper) {
      const sorted = [...surviving].sort((a, b) =>
        outranks(a, b, matchesById.get(a.instanceId) ?? [], matchesById.get(b.instanceId) ?? []) ? -1 : 1
      );
      setAnchorIdBySetKey.set(setKey, sorted[0].instanceId);
    }
  }

  return eligible.map((item) => {
    const rawStats = rawStatsById.get(item.instanceId);
    const matchedTargets = matchesById.get(item.instanceId) ?? [];
    const score = computeArmorScore(item, matchedTargets);
    const thresholdInsights = buildThresholdInsights(item);
    const replacesItems = replacesMap.get(item.instanceId);
    const isLegacyPiece = !item.isArmor3 || item.armorTier === 0;
    const tierBadgeLabel = isLegacyPiece ? 'Legacy 2.0' : `Tier ${item.armorTier}`;

    const pveHealthWarning: string | undefined = undefined;

    const setKey = `${item.guardianClass}::${item.slot}::${normalizeSetName(item.setName)}`;
    const setPeers = setGroups.get(setKey) ?? [item];
    const isKeptSet = isItemInKeptSet(item);
    const isSolePieceInSet = setPeers.length === 1;
    const isSetAnchor = isSolePieceInSet || setAnchorIdBySetKey.get(setKey) === item.instanceId;
    const isSoleHighTierInSet = setPeers.filter((p) => p.armorTier >= options.minArmorTier).length === 1;

    const setCoach = SET_COACH_DESCRIPTIONS[item.setName];
    const setDescLines: string[] = [];
    if (item.setBonus) {
      setDescLines.push(`2pc (${item.setBonus.twoPieceName}): ${item.setBonus.twoPieceDesc}`);
      setDescLines.push(`4pc (${item.setBonus.fourPieceName}): ${item.setBonus.fourPieceDesc}`);
    } else if (setCoach) {
      setDescLines.push(setCoach.twoPiece, setCoach.fourPiece);
    }

    const matchedTargetNames = matchedTargets.map((t) => t.name).join(', ');
    const targetSummaryLine =
      matchedTargets.length > 0
        ? `Matches stat target: ${matchedTargetNames} (${matchedTargets[0].targetSum} pts in target stats).`
        : undefined;

    // 3. Dominance / Near-Duplicate / Higher-Tier Replacement Check
    const bestDominator = dominatorByInstance.get(item.instanceId);
    if (bestDominator) {
      const dom = bestDominator.item;
      const isSameSet = normalizeSetName(dom.setName) === normalizeSetName(item.setName);
      if (!isSameSet && options.protectSoleSetPiece && isSolePieceInSet && isKeptSet) {
        return {
          ...item,
          rawStats,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          matchedTargets,
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Protected ${item.setName} ${item.slot} anchor (even though ${dom.name} scores higher)`,
          coachDetails: [
            ...(targetSummaryLine ? [targetSummaryLine] : []),
            `Sole ${item.setName} ${item.slot} for ${item.guardianClass}; kept from your Keep Armor Sets list.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      const domTierLabel = !dom.isArmor3 || dom.armorTier === 0 ? 'Legacy 2.0' : `Tier ${dom.armorTier}`;
      const higherTierNote =
        dom.armorTier > item.armorTier
          ? `Higher-tier ${domTierLabel} ${dom.name} (${dom.location}) covers the same stats`
          : bestDominator.isNearDuplicate
            ? `Almost the same as ${domTierLabel} ${dom.name} (${dom.location})`
            : `Strictly beaten by ${domTierLabel} ${dom.name} (${dom.location})`;

      return {
        ...item,
        rawStats,
        verdict: bestDominator.isNearDuplicate ? 'Almost Same — Safe to Shard' : 'Safe to Shard (Dominated)',
        verdictCategory: 'shard',
        matchedTargets,
        dominatedBy: {
          instanceId: dom.instanceId,
          name: dom.name,
          armorTier: dom.armorTier,
          diffSummary: bestDominator.diffSummary,
          isNearDuplicate: bestDominator.isNearDuplicate,
        },
        replacesItems,
        pveHealthWarning,
        coachHeadline: `${higherTierNote} (${bestDominator.diffSummary})`,
        coachDetails: [
          ...(targetSummaryLine ? [targetSummaryLine] : []),
          isLegacyPiece
            ? `Outclassed in your ${item.guardianClass} ${item.slot} pool by a roll with matching/better stats and tier.`
            : isSameSet
              ? `Compared within your ${item.guardianClass} ${item.slot} ${item.setName} set pool.`
              : `Outclassed in your ${item.guardianClass} ${item.slot} pool (cross-set comparison active).`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        cleanupReasons: [`${higherTierNote} (${bestDominator.diffSummary})`],
        score,
      };
    }

    // 4. Multi-Target Stat Matching (player-configured 3-stat targets)
    if (hasActiveTargets && matchedTargets.length === 0) {
      if (options.protectSoleSetPiece && isKeptSet && isSetAnchor) {
        return {
          ...item,
          rawStats,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          matchedTargets,
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Protected ${item.setName} ${item.slot} set anchor (off-target ${item.archetype} roll)`,
          coachDetails: [
            `${item.setName} is in your Keep Armor Sets list — kept for set bonuses even though stats don't match your active 3-stat targets.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      const activeNames = enabledTargets.map((t) => t.name).join(', ');
      if (options.shardOffTargetRolls) {
        return {
          ...item,
          rawStats,
          verdict: 'Off-Target Stats — Safe to Shard',
          verdictCategory: 'shard',
          matchedTargets,
          replacesItems,
          pveHealthWarning,
          coachHeadline: `${item.archetype} roll doesn't match your active stat targets (${activeNames})`,
          coachDetails: [
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          cleanupReasons: [`Stats do not align with any active 3-stat target (${activeNames})`],
          score,
        };
      }

      return {
        ...item,
        rawStats,
        verdict: 'Off-Target Stats',
        verdictCategory: 'review',
        matchedTargets,
        replacesItems,
        pveHealthWarning,
        coachHeadline: `${item.archetype} roll — doesn't match your active stat targets`,
        coachDetails: [
          `Active targets: ${activeNames}.`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    // 5. Legacy single-archetype filter (if enabled in Cleanup mode)
    const isOffTargetArchetype =
      options.targetArchetypes.length > 0 &&
      options.shardNonTargetArchetypes &&
      !itemMatchesTargetArchetypes(item, options.targetArchetypes);

    if (isOffTargetArchetype) {
      if (options.protectSoleSetPiece && isKeptSet && isSetAnchor) {
        return {
          ...item,
          rawStats,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          matchedTargets,
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Protected ${item.setName} ${item.slot} set anchor (kept set)`,
          coachDetails: [
            `${item.setName} is in your Keep Armor Sets list — kept despite ${item.archetype} archetype filter.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      return {
        ...item,
        rawStats,
        verdict: 'Off-Archetype — Safe to Shard',
        verdictCategory: 'shard',
        matchedTargets,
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

    // 6. Lower Tier / Below Total WITHOUT a higher-tier replacement:
    // NEVER mark Safe to Dismantle solely for being lower tier — keep safely in Needs Review!
    const baseTotal = rawStats?.total ?? item.stats.total;
    const belowTier = item.armorTier < options.minArmorTier;
    const belowTotal = baseTotal < options.minBaseTotal;

    if (belowTier || belowTotal) {
      if (options.protectSoleSetPiece && isKeptSet && isSetAnchor) {
        return {
          ...item,
          rawStats,
          verdict: 'Keep — Set Bonus Piece',
          verdictCategory: 'keep',
          matchedTargets,
          replacesItems,
          pveHealthWarning,
          coachHeadline: `Best ${item.setName} ${item.slot} for your ${item.guardianClass} — hold for set bonus`,
          coachDetails: [
            ...(targetSummaryLine ? [targetSummaryLine] : []),
            `Tier ${item.armorTier} (${baseTotal} base) is kept from your Keep Armor Sets list until a higher-tier copy drops.`,
            ARCHETYPE_INFO[item.archetype].summary,
            ...setDescLines,
          ],
          thresholdInsights,
          score,
        };
      }

      return {
        ...item,
        rawStats,
        verdict: 'Lower Tier — Keep Until Upgraded',
        verdictCategory: 'review',
        matchedTargets,
        replacesItems,
        pveHealthWarning,
        coachHeadline: matchedTargets.length > 0
          ? `${tierBadgeLabel} matches ${matchedTargetNames} — no higher-tier copy exists yet`
          : `${tierBadgeLabel} (${baseTotal} base stats) — usable until a higher-tier copy with these stats drops`,
        coachDetails: [
          ...(targetSummaryLine ? [targetSummaryLine] : []),
          isLegacyPiece
            ? `No Armor 3.0 or Legacy piece in your ${item.guardianClass} ${item.slot} pool beats both its stats and tier yet — still usable.`
            : `Not marked safe to dismantle because you don't have a higher-tier piece covering these target stats yet.`,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    // 7. Keepers (Matches Stat Target / High Tier / Sole Set Anchor)
    if (matchedTargets.length > 0) {
      return {
        ...item,
        rawStats,
        verdict: 'Keep — Matches Stat Target',
        verdictCategory: 'keep',
        matchedTargets,
        replacesItems,
        pveHealthWarning,
        coachHeadline: `Tier ${item.armorTier} ${matchedTargetNames} winner (${matchedTargets[0].targetSum} target pts, ${item.stats.total} total)`,
        coachDetails: [
          targetSummaryLine!,
          ARCHETYPE_INFO[item.archetype].summary,
          ...setDescLines,
        ],
        thresholdInsights,
        score,
      };
    }

    if (isSoleHighTierInSet && isKeptSet) {
      return {
        ...item,
        rawStats,
        verdict: 'Keep — Set Bonus Piece',
        verdictCategory: 'keep',
        matchedTargets,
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
      rawStats,
      verdict: 'Keep — High Tier',
      verdictCategory: 'keep',
      matchedTargets,
      replacesItems,
      pveHealthWarning,
      coachHeadline: `Tier ${item.armorTier} ${item.archetype} roll (${item.stats.total} stats) — endgame keeper`,
      coachDetails: [
        ARCHETYPE_INFO[item.archetype].summary,
        ...setDescLines,
      ],
      thresholdInsights,
      score,
    };
  });
}
