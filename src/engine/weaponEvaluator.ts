import type {
  CombatMode,
  EvaluatedWeapon,
  WeaponCleanupOptions,
  WeaponItem,
} from '../types/destiny.ts';

export const DEFAULT_WEAPON_CLEANUP_OPTIONS: WeaponCleanupOptions = {
  groupBy: 'name',
  minWeaponTier: 1,
  keepSeparatePvpRoll: true,
  shardNeedsReview: false,
};

interface PerkMeta {
  category: 'reload_energy' | 'damage_verb' | 'pvp_duel';
  plainEnglish: string;
}

const PERK_DB: Record<string, PerkMeta> = {
  // PvE Reload / Energy / Economy (Col 3)
  outlaw: { category: 'reload_energy', plainEnglish: 'Precision kills grant lightning-fast reload speed.' },
  subsistence: { category: 'reload_energy', plainEnglish: 'Kills partially refill the magazine straight from reserves.' },
  'envious assassin': { category: 'reload_energy', plainEnglish: 'Kills with other weapons overflow this weapon’s magazine.' },
  'envious arsenal': { category: 'reload_energy', plainEnglish: 'Dealing damage with both other weapons reloads this gun from reserves.' },
  demolitionist: { category: 'reload_energy', plainEnglish: 'Kills recharge your grenade; throwing a grenade reloads this weapon.' },
  pugilist: { category: 'reload_energy', plainEnglish: 'Kills restore melee energy; melee hits grant bonus handling.' },
  strategist: { category: 'reload_energy', plainEnglish: 'Kills restore class ability energy; using class ability improves stability.' },
  'rapid hit': { category: 'reload_energy', plainEnglish: 'Rapid precision hits stack stability and reload speed.' },
  reconstruction: { category: 'reload_energy', plainEnglish: 'Slowly auto-reloads up to double the magazine capacity over time.' },
  'auto-loading holster': { category: 'reload_energy', plainEnglish: 'Automatically reloads the weapon after a brief time stowed.' },
  'heal clip': { category: 'reload_energy', plainEnglish: 'Reloading shortly after a kill heals you and nearby allies with Cure.' },
  overflow: { category: 'reload_energy', plainEnglish: 'Picking up Special or Heavy ammo doubles the magazine size.' },
  'stats for all': { category: 'reload_energy', plainEnglish: 'Hitting 3 separate targets boosts handling, stability, range, and reload.' },
  'enlightened action': { category: 'reload_energy', plainEnglish: 'Dealing damage stacks faster reload speed and handling.' },
  'rewind rounds': { category: 'reload_energy', plainEnglish: 'Refills the magazine from reserves based on shots landed.' },
  'triple tap': { category: 'reload_energy', plainEnglish: 'Rapid precision hits return 1 round to the magazine for free.' },
  "fourth time's the charm": { category: 'reload_energy', plainEnglish: 'Four rapid precision hits refund 2 rounds straight to the magazine.' },
  rimestealer: { category: 'reload_energy', plainEnglish: 'Destroying Stasis crystals or frozen targets grants Frost Armor.' },
  'attritional orbs': { category: 'reload_energy', plainEnglish: 'Sustained weapon hits spawn an Orb of Power right at the target.' },
  'eddy current': { category: 'reload_energy', plainEnglish: 'Sprinting or being Amplified grants a massive reload and handling boost.' },
  'clown cartridge': { category: 'reload_energy', plainEnglish: 'Reloading randomly overflows the magazine up to 150% capacity.' },

  // PvE Damage / Subclass Verb (Col 4)
  'bait and switch': { category: 'damage_verb', plainEnglish: 'Hit a target with all 3 weapons to gain a massive +30% boss damage boost.' },
  frenzy: { category: 'damage_verb', plainEnglish: 'Stay in combat for 12s to gain +15% damage plus maxed reload and handling.' },
  'one for all': { category: 'damage_verb', plainEnglish: 'Hitting 3 separate enemies grants +35% weapon damage for 10 seconds.' },
  incandescent: { category: 'damage_verb', plainEnglish: 'Solar kills spread Scorch to nearby enemies, triggering Ignitions.' },
  'destabilizing rounds': { category: 'damage_verb', plainEnglish: 'Void kills pulse Volatile onto nearby targets for chain explosions.' },
  'jolting feedback': { category: 'damage_verb', plainEnglish: 'Sustained hits automatically apply Arc Jolt without needing a reload.' },
  voltshot: { category: 'damage_verb', plainEnglish: 'Reloading after a kill charges your next shot with Arc Jolt.' },
  hatchling: { category: 'damage_verb', plainEnglish: 'Precision kills or rapid hits spawn Strand Threadlings to seek enemies.' },
  headstone: { category: 'damage_verb', plainEnglish: 'Precision kills spawn a Stasis crystal for shatter damage and cooldowns.' },
  'kill clip': { category: 'damage_verb', plainEnglish: 'Reloading after a kill grants +25% weapon damage.' },
  rampage: { category: 'damage_verb', plainEnglish: 'Rapid kills stack up to +33% weapon damage.' },
  surrounded: { category: 'damage_verb', plainEnglish: 'Grants +40% damage when 3 or more enemies are close by.' },
  'precision instrument': { category: 'damage_verb', plainEnglish: 'Sustained hits stack precision damage up to +25% on bosses.' },
  'explosive payload': { category: 'damage_verb', plainEnglish: 'Splits damage into an AoE blast with no range falloff on the explosion.' },
  'kinetic tremors': { category: 'damage_verb', plainEnglish: 'Sustained Kinetic hits emit damaging shockwaves around the target.' },
  'chill clip': { category: 'damage_verb', plainEnglish: 'Top-half magazine direct hits apply Stasis Slow and freeze Champions.' },
  'master of arms': { category: 'damage_verb', plainEnglish: 'Kills with any weapon grant a quick +15% damage buff.' },
  'vorpal weapon': { category: 'damage_verb', plainEnglish: 'Permanent bonus damage against bosses, vehicles, and Champions.' },
  'desperate measures': { category: 'damage_verb', plainEnglish: 'Weapon or ability kills stack up to +30% bonus weapon damage.' },
  'chaos reshaped': { category: 'damage_verb', plainEnglish: 'Staying in combat grants up to +35% damage and periodic healing pulses.' },
  'rolling storm': { category: 'damage_verb', plainEnglish: 'Final blows build Bolt Charge stacks for explosive Arc lightning strikes.' },
  'elemental honing': { category: 'damage_verb', plainEnglish: 'Dealing multiple elemental damage types stacks high bonus weapon damage.' },

  // PvP Duelling
  'keep away': { category: 'pvp_duel', plainEnglish: 'When no enemies are within 15m, grants +10 Range and faster reload.' },
  'lone wolf': { category: 'pvp_duel', plainEnglish: 'Boosts aim assist and Airborne Effectiveness; doubles when away from allies.' },
  'zen moment': { category: 'pvp_duel', plainEnglish: 'Landing hits removes recoil and drastically cuts incoming flinch in duels.' },
  'moving target': { category: 'pvp_duel', plainEnglish: 'Boosts aim assist and strafe speed while aiming down sights.' },
  'opening shot': { category: 'pvp_duel', plainEnglish: 'Greatly increases range and accuracy on the opening shot of a duel.' },
  'eye of the storm': { category: 'pvp_duel', plainEnglish: 'Boosts accuracy and handling as your health gets lower mid-gunfight.' },
  headseeker: { category: 'pvp_duel', plainEnglish: 'Body shots increase precision damage and aim assist on the rest of the burst.' },
  'snapshot sights': { category: 'pvp_duel', plainEnglish: 'Near-instant Aim Down Sights speed for snappy Crucible picks.' },
  slideways: { category: 'pvp_duel', plainEnglish: 'Sliding partially reloads and boosts stability and handling.' },
  slideshot: { category: 'pvp_duel', plainEnglish: 'Sliding reloads and grants a big burst of range and stability.' },
  'dynamic sway reduction': { category: 'pvp_duel', plainEnglish: 'Continuously tightens accuracy and stability while holding the trigger.' },
  rangefinder: { category: 'pvp_duel', plainEnglish: 'Increases zoom velocity and aim-assist falloff distance.' },
  'closing time': { category: 'pvp_duel', plainEnglish: 'Bottom half of the magazine gains massive range, accuracy, and handling.' },
  'target lock': { category: 'pvp_duel', plainEnglish: 'Staying on target increases damage to tighten TTK in PvP duels.' },
  'tap the trigger': { category: 'pvp_duel', plainEnglish: 'Grants huge stability and accuracy on the initial trigger pull.' },
  'to the pain': { category: 'pvp_duel', plainEnglish: 'Taking damage builds handling and aim assist until stowed.' },
};

function normalizePerk(name: string): string {
  return name.replace(/^enhanced\s+/i, '').trim().toLowerCase();
}

function lookupPerk(name: string): PerkMeta | undefined {
  return PERK_DB[normalizePerk(name)];
}

interface ComboAnalysis {
  hasPveSynergy: boolean;
  hasPvpDuelling: boolean;
  hasMultiPerkCompression: boolean;
  pveScore: number;
  pvpScore: number;
  bestPveLabel?: string;
  bestPvpLabel?: string;
  roleTags: string[];
  perkNotes: string[];
}

function analyzeWeaponPerks(weapon: WeaponItem): ComboAnalysis {
  const c3 = weapon.column3Perks;
  const c4 = weapon.column4Perks;

  let bestPveScore = 0;
  let bestPveLabel: string | undefined;
  let bestPvpScore = 0;
  let bestPvpLabel: string | undefined;

  let pveCombosCount = 0;
  let pvpCombosCount = 0;

  for (const p3 of c3) {
    const m3 = lookupPerk(p3.name);
    for (const p4 of c4) {
      const m4 = lookupPerk(p4.name);

      let pvePts = 0;
      if (m3?.category === 'reload_energy' && m4?.category === 'damage_verb') {
        pvePts = 95;
        pveCombosCount++;
      } else if (m3?.category === 'reload_energy' || m4?.category === 'damage_verb') {
        pvePts = 55;
      }

      if (pvePts > bestPveScore) {
        bestPveScore = pvePts;
        bestPveLabel = `${p3.name} + ${p4.name}`;
      }

      let pvpPts = 0;
      if (m3?.category === 'pvp_duel' && m4?.category === 'pvp_duel') {
        pvpPts = 92;
        pvpCombosCount++;
      } else if (m3?.category === 'pvp_duel' || m4?.category === 'pvp_duel') {
        pvpPts = 50;
      }

      if (pvpPts > bestPvpScore) {
        bestPvpScore = pvpPts;
        bestPvpLabel = `${p3.name} + ${p4.name}`;
      }
    }
  }

  const tierBonus = weapon.weaponTier * 8 + (weapon.enhanced || weapon.crafted ? 6 : 0);
  const hasMultiPerkCompression =
    (weapon.weaponTier >= 4 || c3.length >= 2 || c4.length >= 2) &&
    c3.length + c4.length >= 4 &&
    (pveCombosCount >= 1 || pvpCombosCount >= 1) &&
    (bestPveScore >= 90 || bestPvpScore >= 90);

  const roleTags: string[] = [];
  if (bestPveScore >= 90) {
    roleTags.push('PvE Workhorse');
    const hasVerb = c4.some((p) =>
      ['incandescent', 'destabilizing rounds', 'jolting feedback', 'voltshot', 'hatchling', 'headstone', 'chill clip', 'rolling storm'].includes(
        normalizePerk(p.name)
      )
    );
    if (hasVerb) roleTags.push('Subclass Synergy');
  }
  if (bestPvpScore >= 90) {
    roleTags.push('PvP Duelling');
  }
  if (hasMultiPerkCompression) {
    roleTags.push(`Tier ${weapon.weaponTier} Multi-Perk`);
  }

  const perkNotes: string[] = [];
  const seenNote = new Set<string>();
  for (const p of [...c3, ...c4]) {
    const clean = p.name;
    if (seenNote.has(clean)) continue;
    seenNote.add(clean);
    const meta = lookupPerk(p.name);
    if (meta) {
      perkNotes.push(`${clean}: ${meta.plainEnglish}`);
    } else if (p.description) {
      perkNotes.push(`${clean}: ${p.description}`);
    }
  }

  return {
    hasPveSynergy: bestPveScore >= 90,
    hasPvpDuelling: bestPvpScore >= 90,
    hasMultiPerkCompression,
    pveScore: bestPveScore + tierBonus + (hasMultiPerkCompression ? 25 : 0),
    pvpScore: bestPvpScore + tierBonus + (hasMultiPerkCompression ? 20 : 0),
    bestPveLabel,
    bestPvpLabel,
    roleTags,
    perkNotes: perkNotes.slice(0, 4),
  };
}

export function evaluateWeaponVault(
  weapons: WeaponItem[],
  mode: CombatMode,
  options: WeaponCleanupOptions = DEFAULT_WEAPON_CLEANUP_OPTIONS
): EvaluatedWeapon[] {
  const groups = new Map<string, Array<{ weapon: WeaponItem; analysis: ComboAnalysis }>>();

  for (const weapon of weapons) {
    const key =
      options.groupBy === 'archetype_element'
        ? `${weapon.damageType.toLowerCase()}::${weapon.weaponType.toLowerCase()}`
        : weapon.name.trim().toLowerCase();
    const list = groups.get(key) ?? [];
    list.push({ weapon, analysis: analyzeWeaponPerks(weapon) });
    groups.set(key, list);
  }

  const results: EvaluatedWeapon[] = [];

  for (const group of groups.values()) {
    const groupSize = group.length;

    const sortedByMode = [...group].sort((a, b) => {
      const scoreA = mode === 'PvE' ? a.analysis.pveScore : a.analysis.pvpScore;
      const scoreB = mode === 'PvE' ? b.analysis.pveScore : b.analysis.pvpScore;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.weapon.weaponTier - a.weapon.weaponTier;
    });

    const bestPrimary = sortedByMode[0];
    const bestPvpCopy = options.keepSeparatePvpRoll
      ? [...group]
          .filter((g) => g.analysis.hasPvpDuelling)
          .sort((a, b) => b.analysis.pvpScore - a.analysis.pvpScore)[0]
      : undefined;

    const bestPveCopy = options.keepSeparatePvpRoll
      ? [...group]
          .filter((g) => g.analysis.hasPveSynergy)
          .sort((a, b) => b.analysis.pveScore - a.analysis.pveScore)[0]
      : undefined;

    // Collect items that will be sharded in favor of bestPrimary
    const dominatedInGroup: Array<{
      instanceId: string;
      name: string;
      weaponTier: number;
      location: string;
    }> = [];

    const groupDrafts: Array<{
      entry: { weapon: WeaponItem; analysis: ComboAnalysis };
      evaluated: EvaluatedWeapon;
    }> = [];

    for (const entry of group) {
      const { weapon, analysis } = entry;
      const activeScore = mode === 'PvE' ? analysis.pveScore : analysis.pvpScore;
      const belowMinTier = !weapon.crafted && weapon.weaponTier < options.minWeaponTier;

      // Single copy (not a duplicate)
      if (groupSize === 1) {
        if (belowMinTier && !analysis.hasPveSynergy && !analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Duplicate — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: 1,
              roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Below Tier Threshold'],
              coachHeadline: `Tier ${weapon.weaponTier} off-meta roll is below your Tier ${options.minWeaponTier} minimum threshold.`,
              coachDetails: analysis.perkNotes,
              cleanupReasons: [`Tier ${weapon.weaponTier} is below minimum Tier ${options.minWeaponTier} threshold`],
              score: activeScore,
            },
          });
          continue;
        }

        if (analysis.hasMultiPerkCompression) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Multi-Perk Compression)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel:
                mode === 'PvP' && analysis.bestPvpLabel
                  ? analysis.bestPvpLabel
                  : analysis.bestPveLabel ?? analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Tier ${weapon.weaponTier} multi-perk drop compresses multiple rolls into one vault slot.`,
              coachDetails: [
                `Highlight combo: ${analysis.bestPveLabel || analysis.bestPvpLabel}.`,
                ...analysis.perkNotes,
              ],
              score: activeScore,
            },
          });
        } else if (mode === 'PvE' && analysis.hasPveSynergy) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (God Roll / Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Strong PvE synergy (${analysis.bestPveLabel}) — reliable workhorse roll.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPvpDuelling && (mode === 'PvP' || !analysis.hasPveSynergy)) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'PvP Roll',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Crucible duelling roll (${analysis.bestPvpLabel}) — built for consistency & range.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (God Roll / Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Strong PvE synergy (${analysis.bestPveLabel}) — worth keeping even if you focus PvP.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (options.shardNeedsReview) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Duplicate — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: 1,
              roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Off-Meta / Niche'],
              coachHeadline: 'Off-meta singleton flagged for cleanup (no Reload + Damage/Verb or PvP duelling synergy).',
              coachDetails: analysis.perkNotes,
              cleanupReasons: ['No meta perk synergy ("Flag Off-Meta Singletons" enabled)'],
              score: activeScore,
            },
          });
        } else {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Needs Review',
              verdictCategory: 'review',
              duplicateGroupSize: 1,
              roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Off-Meta / Niche'],
              coachHeadline: 'Only copy in your vault, but lacks a classic Reload + Damage/Verb or PvP duelling pair.',
              coachDetails: [
                'Keep temporarily if you need this elemental damage type, or replace once a Synergy roll drops.',
                ...analysis.perkNotes,
              ],
              score: activeScore,
            },
          });
        }
        continue;
      }

      // Duplicate group handling (groupSize > 1)
      const isBestPrimary = entry.weapon.instanceId === bestPrimary.weapon.instanceId;
      const isSeparatePvpKeeper =
        bestPvpCopy &&
        entry.weapon.instanceId === bestPvpCopy.weapon.instanceId &&
        bestPrimary.weapon.instanceId !== bestPvpCopy.weapon.instanceId &&
        !bestPrimary.analysis.hasPvpDuelling;
      const isSeparatePveKeeper =
        bestPveCopy &&
        entry.weapon.instanceId === bestPveCopy.weapon.instanceId &&
        bestPrimary.weapon.instanceId !== bestPveCopy.weapon.instanceId &&
        !bestPrimary.analysis.hasPveSynergy;

      if (isBestPrimary) {
        if (analysis.hasMultiPerkCompression) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Multi-Perk Compression)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPveLabel ?? analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Best of ${groupSize} ${options.groupBy === 'archetype_element' ? `${weapon.damageType} ${weapon.weaponType}s` : 'copies'} — Tier ${weapon.weaponTier} multi-perk roll replaces your extra duplicates.`,
              coachDetails: [
                `Top combo: ${analysis.bestPveLabel ?? analysis.bestPvpLabel}.`,
                ...analysis.perkNotes,
              ],
              score: activeScore,
            },
          });
        } else if (mode === 'PvP' && analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'PvP Roll',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Best PvP copy out of ${groupSize} (${analysis.bestPvpLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (God Roll / Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Best PvE roll out of ${groupSize} (${analysis.bestPveLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'PvP Roll',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Best Crucible roll out of ${groupSize} (${analysis.bestPvpLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (options.shardNeedsReview) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Duplicate — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: groupSize,
              roleTags: ['Off-Meta Best Copy'],
              coachHeadline: 'Highest-scoring copy in group, but flagged because it lacks meta perk synergy.',
              coachDetails: analysis.perkNotes,
              cleanupReasons: ['No meta perk synergy ("Flag Off-Meta Singletons" enabled)'],
              score: activeScore,
            },
          });
        } else {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Needs Review',
              verdictCategory: 'review',
              duplicateGroupSize: groupSize,
              roleTags: ['Best Available Copy'],
              coachHeadline: `Highest-scoring copy of ${groupSize}, though none have top-tier perk synergy yet.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        }
      } else if (isSeparatePvpKeeper && !belowMinTier) {
        groupDrafts.push({
          entry,
          evaluated: {
            ...weapon,
            verdict: 'PvP Roll',
            verdictCategory: 'keep',
            duplicateGroupSize: groupSize,
            bestComboLabel: analysis.bestPvpLabel,
            roleTags: analysis.roleTags,
            coachHeadline: `Dedicated Crucible roll (${analysis.bestPvpLabel}) — keep alongside your PvE copy.`,
            coachDetails: analysis.perkNotes,
            score: activeScore,
          },
        });
      } else if (isSeparatePveKeeper && !belowMinTier) {
        groupDrafts.push({
          entry,
          evaluated: {
            ...weapon,
            verdict: 'Keep (God Roll / Synergy)',
            verdictCategory: 'keep',
            duplicateGroupSize: groupSize,
            bestComboLabel: analysis.bestPveLabel,
            roleTags: analysis.roleTags,
            coachHeadline: `Dedicated PvE synergy roll (${analysis.bestPveLabel}) — keep alongside your PvP copy.`,
            coachDetails: analysis.perkNotes,
            score: activeScore,
          },
        });
      } else {
        const betterCombo =
          bestPrimary.analysis.bestPveLabel ?? bestPrimary.analysis.bestPvpLabel ?? 'stronger perks';
        dominatedInGroup.push({
          instanceId: weapon.instanceId,
          name: weapon.name,
          weaponTier: weapon.weaponTier,
          location: weapon.location,
        });

        const reasons = [
          options.groupBy === 'archetype_element'
            ? `Outclassed in ${weapon.damageType} ${weapon.weaponType} pool by Tier ${bestPrimary.weapon.weaponTier} ${bestPrimary.weapon.name} (${betterCombo})`
            : `Outclassed by Tier ${bestPrimary.weapon.weaponTier} ${bestPrimary.weapon.name} (${bestPrimary.weapon.location})`,
        ];
        if (belowMinTier) {
          reasons.push(`Tier ${weapon.weaponTier} is below minimum Tier ${options.minWeaponTier} threshold`);
        }

        groupDrafts.push({
          entry,
          evaluated: {
            ...weapon,
            verdict: 'Duplicate — Safe to Shard',
            verdictCategory: 'shard',
            duplicateGroupSize: groupSize,
            betterCopyId: bestPrimary.weapon.instanceId,
            betterCopyName: bestPrimary.weapon.name,
            betterCopyLocation: bestPrimary.weapon.location,
            roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Redundant Duplicate'],
            coachHeadline: `Outclassed by your Tier ${bestPrimary.weapon.weaponTier} ${bestPrimary.weapon.name} (${betterCombo}).`,
            coachDetails: [
              `Compared against ${groupSize} ${options.groupBy === 'archetype_element' ? `${weapon.damageType} ${weapon.weaponType}` : weapon.name} copies; weaker perk synergy or lower tier compression than your keeper.`,
              ...analysis.perkNotes,
            ],
            cleanupReasons: reasons,
            score: activeScore,
          },
        });
      }
    }

    for (const draft of groupDrafts) {
      if (draft.entry.weapon.instanceId === bestPrimary.weapon.instanceId && dominatedInGroup.length > 0) {
        results.push({
          ...draft.evaluated,
          replacesItems: dominatedInGroup,
        });
      } else {
        results.push(draft.evaluated);
      }
    }
  }

  return results;
}
