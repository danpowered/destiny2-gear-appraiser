import type {
  CommunityRollMatch,
  CrowdPairStat,
  CrowdPerkStat,
  CrowdWishlistStats,
  EvaluatedWeapon,
  RollGrade,
  SelectableComboInsight,
  WeaponCleanupOptions,
  WeaponItem,
} from '../types/destiny.ts';

export const ROLL_GRADE_ORDER: RollGrade[] = [
  'S+',
  'S',
  'S-',
  'A+',
  'A',
  'A-',
  'B+',
  'B',
  'B-',
  'C+',
  'C',
  'C-',
  'D+',
  'D',
  'D-',
  'F+',
  'F',
  'F-',
];

export function scoreToRollGrade(score: number): RollGrade {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  if (s >= 97) return 'S+';
  if (s >= 93) return 'S';
  if (s >= 89) return 'S-';
  if (s >= 84) return 'A+';
  if (s >= 79) return 'A';
  if (s >= 74) return 'A-';
  if (s >= 68) return 'B+';
  if (s >= 62) return 'B';
  if (s >= 56) return 'B-';
  if (s >= 50) return 'C+';
  if (s >= 44) return 'C';
  if (s >= 38) return 'C-';
  if (s >= 31) return 'D+';
  if (s >= 24) return 'D';
  if (s >= 18) return 'D-';
  if (s >= 12) return 'F+';
  if (s >= 6) return 'F';
  return 'F-';
}

export function rollGradeRank(grade: RollGrade): number {
  const idx = ROLL_GRADE_ORDER.indexOf(grade);
  return idx >= 0 ? ROLL_GRADE_ORDER.length - 1 - idx : 0;
}

export function gradeMeetsThreshold(grade: RollGrade, minGrade: RollGrade): boolean {
  return rollGradeRank(grade) >= rollGradeRank(minGrade);
}

export function formatWeaponLocation(weapon: Pick<WeaponItem, 'location' | 'locationClass'>): string {
  if (weapon.location === 'Vault') return 'Vault';
  if (weapon.location === 'Equipped') {
    return weapon.locationClass ? `Equipped (${weapon.locationClass})` : 'Equipped';
  }
  if (weapon.location === 'Postmaster') {
    return weapon.locationClass ? `Postmaster (${weapon.locationClass})` : 'Postmaster';
  }
  return weapon.locationClass ? `${weapon.locationClass} Inventory` : 'Inventory';
}

export const DEFAULT_WEAPON_CLEANUP_OPTIONS: WeaponCleanupOptions = {
  groupBy: 'name',
  minWeaponTier: 1,
  keepSeparatePvpRoll: true,
  shardNeedsReview: false,
  useCommunityWishlist: true,
  minReviewGrade: 'B-',
};

type PerkRole = 'reload_energy' | 'damage_verb' | 'pvp_duel' | 'meta_utility';

interface PerkMeta {
  roles: PerkRole[];
  tier: number; // 1..10 sandbox power weight
  plainEnglish: string;
}

const PERK_DB: Record<string, PerkMeta> = {
  // PvE Reload / Energy / Economy (Col 3 & Utility)
  outlaw: { roles: ['reload_energy'], tier: 8, plainEnglish: 'Precision kills grant lightning-fast reload speed.' },
  subsistence: { roles: ['reload_energy'], tier: 8, plainEnglish: 'Kills partially refill the magazine straight from reserves.' },
  'envious assassin': { roles: ['reload_energy'], tier: 9, plainEnglish: 'Kills with other weapons overflow this weapon’s magazine.' },
  'envious arsenal': { roles: ['reload_energy'], tier: 10, plainEnglish: 'Dealing damage with both other weapons reloads this gun from reserves.' },
  demolitionist: { roles: ['reload_energy'], tier: 9, plainEnglish: 'Kills recharge your grenade; throwing a grenade reloads this weapon.' },
  pugilist: { roles: ['reload_energy'], tier: 6, plainEnglish: 'Kills restore melee energy; melee hits grant bonus handling.' },
  strategist: { roles: ['reload_energy'], tier: 6, plainEnglish: 'Kills restore class ability energy; using class ability improves stability.' },
  wellspring: { roles: ['reload_energy'], tier: 5, plainEnglish: 'Kills generate energy for all uncharged abilities.' },
  'rapid hit': { roles: ['reload_energy', 'pvp_duel'], tier: 8, plainEnglish: 'Rapid precision hits stack stability and reload speed.' },
  reconstruction: { roles: ['reload_energy'], tier: 10, plainEnglish: 'Slowly auto-reloads up to double the magazine capacity over time.' },
  'auto-loading holster': { roles: ['reload_energy'], tier: 9, plainEnglish: 'Automatically reloads the weapon after a brief time stowed.' },
  'heal clip': { roles: ['reload_energy', 'meta_utility'], tier: 9, plainEnglish: 'Reloading shortly after a kill heals you and nearby allies with Cure.' },
  overflow: { roles: ['reload_energy'], tier: 8, plainEnglish: 'Picking up Special or Heavy ammo doubles the magazine size.' },
  'stats for all': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Hitting 3 separate targets boosts handling, stability, range, and reload.' },
  'enlightened action': { roles: ['reload_energy'], tier: 7, plainEnglish: 'Dealing damage stacks faster reload speed and handling.' },
  'rewind rounds': { roles: ['reload_energy'], tier: 9, plainEnglish: 'Refills the magazine from reserves based on shots landed.' },
  'triple tap': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Rapid precision hits return 1 round to the magazine for free.' },
  "fourth time's the charm": { roles: ['reload_energy'], tier: 9, plainEnglish: 'Four rapid precision hits refund 2 rounds straight to the magazine.' },
  rimestealer: { roles: ['reload_energy', 'meta_utility'], tier: 9, plainEnglish: 'Destroying Stasis crystals or frozen targets grants Frost Armor.' },
  'attrition orbs': { roles: ['reload_energy', 'meta_utility'], tier: 8, plainEnglish: 'Sustained weapon hits spawn an Orb of Power right at the target.' },
  'attritional orbs': { roles: ['reload_energy', 'meta_utility'], tier: 8, plainEnglish: 'Sustained weapon hits spawn an Orb of Power right at the target.' },
  'trickle charge': { roles: ['reload_energy'], tier: 8.5, plainEnglish: 'Receiving or discharging Bolt Charge partially loads the magazine from reserves.' },
  'supercharged magazine': { roles: ['reload_energy'], tier: 5, plainEnglish: 'While Amplified or in Speed Booster, gradually transfers ammo from reserves to the magazine.' },
  'light touch': { roles: ['reload_energy', 'pvp_duel'], tier: 5, plainEnglish: 'Grants reload speed, handling, and ADS speed while Amplified, Radiant, or under Devour.' },
  'eddy current': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Sprinting or being Amplified grants a massive reload and handling boost.' },
  'clown cartridge': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Reloading randomly overflows the magazine up to 150% capacity.' },
  'ambitious assassin': { roles: ['reload_energy'], tier: 7, plainEnglish: 'Kills before reloading overflow the magazine based on rapid defeats.' },
  'feeding frenzy': { roles: ['reload_energy'], tier: 6, plainEnglish: 'Rapid kills stack progressively faster reload speeds.' },
  'field prep': { roles: ['reload_energy'], tier: 7, plainEnglish: 'Increases ammo reserves and grants lightning-fast reload while crouched.' },
  'air trigger': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Increases ammo reserves and boosts reload speed while airborne.' },
  'impulse amplifier': { roles: ['reload_energy', 'pvp_duel'], tier: 7, plainEnglish: 'Massively increases projectile velocity and boosts reload speed.' },
  'lead from gold': { roles: ['reload_energy', 'meta_utility'], tier: 7, plainEnglish: 'Picking up Heavy ammo also grants ammo for this weapon.' },
  'shoot to loot': { roles: ['meta_utility'], tier: 9, plainEnglish: 'Shooting ammo bricks or Orbs of Power picks them up and reloads stowed guns.' },
  discord: { roles: ['reload_energy', 'pvp_duel'], tier: 7, plainEnglish: 'Final blows with other guns refund ammo and grant ADS/accuracy bonuses.' },
  deconstruct: { roles: ['reload_energy', 'damage_verb'], tier: 7, plainEnglish: 'Sustained hits refund ammo from thin air and deal bonus construct damage.' },
  'loose change': { roles: ['reload_energy'], tier: 5, plainEnglish: 'Applying an elemental debuff boosts reload speed and aim assist.' },
  slice: { roles: ['meta_utility', 'pvp_duel'], tier: 7, plainEnglish: 'Casting your class ability lets hits sever targets, cutting their damage.' },
  'repulsor brace': { roles: ['meta_utility'], tier: 8, plainEnglish: 'Defeating Void-debuffed targets grants a protective Void Overshield.' },
  'threat detector': { roles: ['reload_energy', 'pvp_duel'], tier: 7, plainEnglish: 'Boosts reload, stability, and handling when enemies are nearby.' },
  'grave robber': { roles: ['reload_energy'], tier: 5, plainEnglish: 'Melee kills fully reload this weapon straight from reserves.' },
  unrelenting: { roles: ['meta_utility'], tier: 5, plainEnglish: 'Rapid kills trigger health regeneration.' },
  'beacon rounds': { roles: ['reload_energy'], tier: 6, plainEnglish: 'Kills cause projectiles to track targets aggressively.' },
  'recycled energy': { roles: ['reload_energy'], tier: 5, plainEnglish: 'Reloading after kills refunds energy to your lowest-charged ability.' },
  'relentless strikes': { roles: ['reload_energy'], tier: 8, plainEnglish: 'Three rapid light Sword hits refund 1 Sword ammo.' },
  'tireless blade': { roles: ['reload_energy'], tier: 6, plainEnglish: 'Powered Sword kills refund 1 Sword ammo.' },
  'danger zone': { roles: ['reload_energy'], tier: 4, plainEnglish: 'Being surrounded widens blast radius and lowers self-damage.' },
  'compulsive reloader': { roles: ['reload_energy'], tier: 5, plainEnglish: 'Grants fast reload speed near the top of the magazine (synergizes with Chill Clip/Reservoir Burst).' },

  // PvE Damage / Subclass Verb / Endgame DPS
  'bait and switch': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Hit a target with all 3 weapons to gain a massive +30% boss damage boost.' },
  frenzy: { roles: ['damage_verb', 'reload_energy'], tier: 10, plainEnglish: 'Stay in combat for 12s to gain +15% damage plus maxed reload and handling.' },
  'one for all': { roles: ['damage_verb'], tier: 9, plainEnglish: 'Hitting 3 separate enemies grants +35% weapon damage for 10 seconds.' },
  'killing tally': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Kills stack up to +30% weapon damage until stowed or reloaded.' },
  incandescent: { roles: ['damage_verb'], tier: 10, plainEnglish: 'Solar kills spread Scorch to nearby enemies, triggering Ignitions.' },
  'destabilizing rounds': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Void kills pulse Volatile onto nearby targets for chain explosions.' },
  'jolting feedback': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Sustained hits automatically apply Arc Jolt without needing a reload.' },
  voltshot: { roles: ['damage_verb'], tier: 10, plainEnglish: 'Reloading after a kill charges your next shot with Arc Jolt.' },
  hatchling: { roles: ['damage_verb'], tier: 8, plainEnglish: 'Precision kills or rapid hits spawn Strand Threadlings to seek enemies.' },
  headstone: { roles: ['damage_verb'], tier: 9, plainEnglish: 'Precision kills spawn a Stasis crystal for shatter damage and cooldowns.' },
  'kill clip': { roles: ['damage_verb', 'pvp_duel'], tier: 8, plainEnglish: 'Reloading after a kill grants +25% weapon damage.' },
  'mega kill clip': { roles: ['damage_verb', 'pvp_duel'], tier: 5.5, plainEnglish: 'Reloading after kills grants an extended +30% damage buff.' },
  'multikill clip': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Reloading after rapid kills stacks up to +50% weapon damage.' },
  rampage: { roles: ['damage_verb'], tier: 7, plainEnglish: 'Rapid kills stack up to +33% weapon damage.' },
  surrounded: { roles: ['damage_verb'], tier: 9, plainEnglish: 'Grants +40% damage when 3 or more enemies are close by.' },
  'precision instrument': { roles: ['damage_verb', 'pvp_duel'], tier: 9, plainEnglish: 'Sustained hits stack precision damage up to +25% on bosses and tighten PvP TTK.' },
  'explosive payload': { roles: ['damage_verb', 'pvp_duel'], tier: 9, plainEnglish: 'Splits damage into an AoE blast with reduced falloff and strong PvP flinch.' },
  'kinetic tremors': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Sustained Kinetic hits emit damaging shockwaves around the target.' },
  'chill clip': { roles: ['damage_verb', 'meta_utility'], tier: 10, plainEnglish: 'Top-half magazine direct hits apply Stasis Slow and freeze Champions.' },
  'master of arms': { roles: ['damage_verb', 'pvp_duel'], tier: 8, plainEnglish: 'Kills with any weapon grant a quick +15% damage buff.' },
  'vorpal weapon': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Permanent bonus damage against bosses, vehicles, and Champions.' },
  'desperate measures': { roles: ['damage_verb', 'pvp_duel'], tier: 7, plainEnglish: 'Weapon or ability kills stack up to +30% bonus weapon damage.' },
  'chaos reshaped': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Staying in combat grants up to +35% damage and periodic healing pulses.' },
  'rolling storm': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Final blows build Bolt Charge stacks for explosive Arc lightning strikes.' },
  meganeura: { roles: ['damage_verb'], tier: 5.5, plainEnglish: 'Precision kills trigger an elemental explosion scaled by rapid precision hits.' },
  'elemental honing': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Dealing multiple elemental damage types stacks high bonus weapon damage.' },
  'explosive light': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Picking up Orbs of Power charges massive +25% Rocket/GL blast damage.' },
  bipod: { roles: ['damage_verb', 'reload_energy'], tier: 7, plainEnglish: 'Doubles Rocket magazine and boosts reserves for sustained burst rotations.' },
  'cascade point': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Precision hits or kills with another weapon massively boost fire rate.' },
  'controlled burst': { roles: ['damage_verb'], tier: 10, plainEnglish: 'Landing every Fusion bolt grants +20% damage and faster charge time.' },
  'reservoir burst': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Full-battery Fusion shots deal +25% damage and explode defeated enemies.' },
  'chain reaction': { roles: ['damage_verb'], tier: 9, plainEnglish: 'Final blows create elemental AoE explosions for rapid add-clear.' },
  firefly: { roles: ['damage_verb', 'reload_energy'], tier: 9, plainEnglish: 'Precision kills trigger Solar explosions and grant faster reload speed.' },
  dragonfly: { roles: ['damage_verb'], tier: 7, plainEnglish: 'Precision kills trigger matching elemental AoE explosions.' },
  'golden tricorn': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Matching ability kills after a weapon kill grant a +50% damage buff.' },
  'adrenaline junkie': { roles: ['damage_verb'], tier: 6, plainEnglish: 'Weapon or grenade kills stack up to +33% damage and handling.' },
  swashbuckler: { roles: ['damage_verb'], tier: 7, plainEnglish: 'Melee kills immediately max out a +33% weapon damage bonus.' },
  'one-two punch': { roles: ['damage_verb', 'meta_utility'], tier: 9, plainEnglish: 'Landing all Shotgun pellets massively multiplies your next melee hit.' },
  'trench barrel': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Melee hits boost Shotgun damage by +50% for the next 3 shots.' },
  'close to melee': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Glaive projectile kills boost Glaive melee damage by +30%.' },
  'firing line': { roles: ['damage_verb'], tier: 6.5, plainEnglish: 'Standing near allies boosts precision boss damage by +20%.' },
  'focused fury': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Landing half the mag as precision hits grants +20% damage.' },
  'high ground': { roles: ['damage_verb', 'pvp_duel'], tier: 7, plainEnglish: 'Damaging targets from elevation or rapid kills grants up to +25% damage.' },
  'sword logic': { roles: ['damage_verb', 'pvp_duel'], tier: 7, plainEnglish: 'Kills grant escalating damage up to +50% against tougher enemies.' },
  'paracausal affinity': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Matching Light or Darkness kills grant +20% damage.' },
  'collective action': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Collecting elemental pickups grants +20% weapon damage.' },
  redirection: { roles: ['damage_verb'], tier: 8, plainEnglish: 'Hits on minor enemies stack massive bonus damage against majors and bosses.' },
  'withering gaze': { roles: ['damage_verb', 'meta_utility'], tier: 8, plainEnglish: 'Aiming briefly lets your next shot apply Void Weaken (+15% debuff).' },
  'detonator beam': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Sustained Trace Rifle hits build up an explosive AoE detonation.' },
  onslaught: { roles: ['damage_verb', 'pvp_duel'], tier: 7, plainEnglish: 'Final blows ramp up fire rate and reload speed.' },
  desperado: { roles: ['damage_verb', 'pvp_duel'], tier: 7, plainEnglish: 'Reloading after a precision kill dramatically boosts Pulse Rifle fire rate.' },
  'whirlwind blade': { roles: ['damage_verb'], tier: 9, plainEnglish: 'Consecutive Sword strikes stack up to +30% boss damage.' },
  'eager edge': { roles: ['meta_utility'], tier: 10, plainEnglish: 'Grants massive Sword lunge distance right after drawing — top movement utility.' },
  'crystalline corpsebloom': { roles: ['damage_verb'], tier: 7, plainEnglish: 'Rapid precision or Stasis kills sprout damaging Stasis crystals.' },
  'burning ambition': { roles: ['damage_verb'], tier: 8, plainEnglish: 'Sustained hits build Scorch onto tougher targets for Ignitions.' },
  tear: { roles: ['damage_verb', 'meta_utility'], tier: 7, plainEnglish: 'Precision kills emit a Strand Sever pulse to weaken nearby enemies.' },

  // PvP Duelling & Consistency
  'keep away': { roles: ['pvp_duel', 'reload_energy'], tier: 10, plainEnglish: 'When no enemies are within 15m, grants +10 Range and faster reload.' },
  'lone wolf': { roles: ['pvp_duel'], tier: 9, plainEnglish: 'Boosts aim assist and Airborne Effectiveness; doubles when away from allies.' },
  'zen moment': { roles: ['pvp_duel'], tier: 10, plainEnglish: 'Landing hits removes recoil and drastically cuts incoming flinch in duels.' },
  'moving target': { roles: ['pvp_duel'], tier: 8, plainEnglish: 'Boosts aim assist and strafe speed while aiming down sights.' },
  'opening shot': { roles: ['pvp_duel'], tier: 10, plainEnglish: 'Greatly increases range and accuracy on the opening shot of a duel.' },
  'eye of the storm': { roles: ['pvp_duel'], tier: 9, plainEnglish: 'Boosts accuracy and handling as your health gets lower mid-gunfight.' },
  headseeker: { roles: ['pvp_duel'], tier: 9, plainEnglish: 'Body shots increase precision damage and aim assist on the rest of the burst.' },
  'snapshot sights': { roles: ['pvp_duel'], tier: 9, plainEnglish: 'Near-instant Aim Down Sights speed for snappy Crucible picks.' },
  slideways: { roles: ['pvp_duel', 'reload_energy'], tier: 8, plainEnglish: 'Sliding partially reloads and boosts stability and handling.' },
  slideshot: { roles: ['pvp_duel', 'reload_energy'], tier: 9, plainEnglish: 'Sliding reloads and grants a big burst of range and stability.' },
  'dynamic sway reduction': { roles: ['pvp_duel'], tier: 8, plainEnglish: 'Continuously tightens accuracy and stability while holding the trigger.' },
  rangefinder: { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Increases zoom velocity and aim-assist falloff distance.' },
  'closing time': { roles: ['pvp_duel'], tier: 9, plainEnglish: 'Bottom half of the magazine gains massive range, accuracy, and handling.' },
  'target lock': { roles: ['pvp_duel', 'damage_verb'], tier: 9, plainEnglish: 'Staying on target increases damage to tighten TTK and melt tougher targets.' },
  'tap the trigger': { roles: ['pvp_duel'], tier: 8, plainEnglish: 'Grants huge stability and accuracy on the initial trigger pull.' },
  'to the pain': { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Taking damage builds handling and aim assist until stowed.' },
  'fragile focus': { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Grants +20 Range until your shields break.' },
  encore: { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Kills boost range, stability, and accuracy for follow-up duels.' },
  'perpetual motion': { roles: ['pvp_duel', 'reload_energy'], tier: 7, plainEnglish: 'Moving steadily grants bonus stability, handling, and reload speed.' },
  'elemental capacitor': { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Passively grants huge stability, handling, or reload based on your equipped Super.' },
  quickdraw: { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Near-instant weapon ready speed for cleanups and shotgun swaps.' },
  'heating up': { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Final blows sharpen accuracy and vertical recoil control.' },
  'tunnel vision': { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Reloading after a kill boosts aim assist and ADS speed.' },
  'killing wind': { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Kills grant bonus mobility, range, and handling.' },
  'under pressure': { roles: ['pvp_duel'], tier: 8, plainEnglish: 'Bottom half of the magazine gains massive accuracy and stability.' },
  'firmly planted': { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Crouching dramatically improves accuracy, stability, and handling.' },
  'offhand strike': { roles: ['pvp_duel'], tier: 5, plainEnglish: 'Final blows massively boost hip-fire range and accuracy.' },
  'iron grip': { roles: ['pvp_duel'], tier: 5, plainEnglish: 'Grants +20 Stability at the cost of reload speed.' },
  'iron reach': { roles: ['pvp_duel'], tier: 5, plainEnglish: 'Grants +20 Range at the cost of stability.' },
  'box breathing': { roles: ['pvp_duel'], tier: 6, plainEnglish: 'Aiming briefly boosts precision damage to enable lethal Scout TTKs.' },
  adagio: { roles: ['pvp_duel', 'damage_verb'], tier: 6, plainEnglish: 'Kills lower fire rate while boosting weapon damage and range.' },
  'no distractions': { roles: ['pvp_duel'], tier: 5, plainEnglish: 'Aiming briefly cuts incoming flinch on Snipers and Scouts.' },
  'high-impact reserves': { roles: ['pvp_duel', 'damage_verb'], tier: 6, plainEnglish: 'Rounds at the bottom of the magazine deal increased damage.' },
  "archer's tempo": { roles: ['reload_energy', 'pvp_duel'], tier: 9, plainEnglish: 'Precision Bow hits dramatically speed up draw time.' },
  'successful warm-up': { roles: ['damage_verb', 'pvp_duel'], tier: 9, plainEnglish: 'Kills speed up Bow draw time or Fusion charge time.' },
  surplus: { roles: ['pvp_duel', 'reload_energy'], tier: 6, plainEnglish: 'Charged abilities boost handling, stability, and reload speed.' },
  'barrel constrictor': { roles: ['pvp_duel'], tier: 7, plainEnglish: 'Final blows tighten Shotgun pellet spread for deeper OHK range.' },
};

// Iconic cross-column or buildcraft combos that consistently rank S/A
const META_COMBO_PAIRS = new Set<string>([
  'explosive payload|firefly',
  'explosive payload|frenzy',
  'explosive payload|incandescent',
  'explosive payload|kinetic tremors',
  'explosive payload|one for all',
  'shoot to loot|kinetic tremors',
  'shoot to loot|explosive payload',
  'shoot to loot|dragonfly',
  'shoot to loot|firefly',
  'shoot to loot|incandescent',
  'repulsor brace|destabilizing rounds',
  'repulsor brace|frenzy',
  'repulsor brace|withering gaze',
  'slice|hatchling',
  'slice|controlled burst',
  'slice|frenzy',
  'heal clip|incandescent',
  'heal clip|kill clip',
  'heal clip|frenzy',
  'heal clip|onslaught',
  'heal clip|desperate measures',
  'demolitionist|adrenaline junkie',
  'demolitionist|chill clip',
  'demolitionist|incandescent',
  'demolitionist|burning ambition',
  'pugilist|one-two punch',
  'pugilist|swashbuckler',
  'grave robber|one-two punch',
  'grave robber|trench barrel',
  'threat detector|surrounded',
  'threat detector|trench barrel',
  'threat detector|one-two punch',
  'threat detector|incandescent',
  'reconstruction|chill clip',
  'reconstruction|bait and switch',
  'reconstruction|killing tally',
  'reconstruction|jolting feedback',
  'reconstruction|firing line',
  'envious assassin|chill clip',
  'envious assassin|bait and switch',
  'envious arsenal|bait and switch',
  'auto-loading holster|chill clip',
  'auto-loading holster|controlled burst',
  'auto-loading holster|vorpal weapon',
  'impulse amplifier|chill clip',
  'compulsive reloader|chill clip',
  'compulsive reloader|reservoir burst',
  'under pressure|closing time',
  'under pressure|high-impact reserves',
  "archer's tempo|successful warm-up",
  "archer's tempo|incandescent",
  "archer's tempo|explosive head",
  'relentless strikes|whirlwind blade',
  'relentless strikes|surrounded',
  'discord|chain reaction',
  'discord|harmony',
  'beacon rounds|chain reaction',
  'beacon rounds|chill clip',
  'air trigger|chill clip',
  'air trigger|bait and switch',
  'air trigger|explosive light',
  'rimestealer|headstone',
  'rimestealer|chill clip',
  'rimestealer|crystalline corpsebloom',
  'trickle charge|jolting feedback',
  'trickle charge|rolling storm',
  'trickle charge|killing tally',
  'trickle charge|onslaught',
  'eddy current|jolting feedback',
  'eddy current|rolling storm',
  'attrition orbs|killing tally',
  'attrition orbs|jolting feedback',
  'attrition orbs|onslaught',
  'attritional orbs|killing tally',
  'attritional orbs|jolting feedback',
  'attritional orbs|onslaught',
  'subsistence|killing tally',
  'subsistence|onslaught',
  'field prep|killing tally',
  'field prep|firing line',
]);

// Contradictory or anti-synergistic pairs (e.g. slide/hipfire movement paired with stationary crouched/hard-scope perks,
// or auto-reloading perks paired with manual reload-on-kill triggers)
const ANTI_SYNERGY_PAIRS = new Set<string>([
  'slideshot|firing line',
  'slideshot|box breathing',
  'slideshot|no distractions',
  'slideways|firing line',
  'slideways|box breathing',
  'offhand strike|firing line',
  'offhand strike|box breathing',
  'reconstruction|kill clip',
  'reconstruction|mega kill clip',
  'reconstruction|multikill clip',
  'reconstruction|voltshot',
  'reconstruction|heal clip',
  'reconstruction|desperado',
  'auto-loading holster|kill clip',
  'auto-loading holster|mega kill clip',
  'auto-loading holster|multikill clip',
  'auto-loading holster|voltshot',
  'auto-loading holster|heal clip',
  'subsistence|kill clip',
  'subsistence|mega kill clip',
  'subsistence|multikill clip',
  'subsistence|voltshot',
  'subsistence|heal clip',
]);

function isAntiSynergyPair(n3: string, n4: string): boolean {
  return ANTI_SYNERGY_PAIRS.has(`${n3}|${n4}`) || ANTI_SYNERGY_PAIRS.has(`${n4}|${n3}`);
}

function normalizePerk(name: string): string {
  return name.replace(/^enhanced\s+/i, '').trim().toLowerCase();
}

const SUPPORT_PERK_SCORES: Record<string, { pve: number; pvp: number }> = {
  // Barrels / Launchers / Bowstrings / Blades
  'arrowhead brake': { pve: 6, pvp: 7 },
  'fluted barrel': { pve: 6, pvp: 7 },
  'smallbore': { pve: 5, pvp: 7 },
  'corkscrew rifling': { pve: 6, pvp: 6 },
  'hammer-forged rifling': { pve: 4, pvp: 7 },
  'chambered compensator': { pve: 4, pvp: 5 },
  'full bore': { pve: 1, pvp: 5 },
  'extended barrel': { pve: 3, pvp: 5 },
  'polygonal rifling': { pve: 3, pvp: 4 },
  'rifled barrel': { pve: 2, pvp: 5 },
  'full choke': { pve: 1, pvp: 6 },
  'barrel shroud': { pve: 4, pvp: 6 },
  'quick launch': { pve: 7, pvp: 5 },
  'volatile launch': { pve: 6, pvp: 4 },
  'linear compensator': { pve: 6, pvp: 5 },
  'hard launch': { pve: 6, pvp: 4 },
  'smart drift control': { pve: 5, pvp: 5 },
  'elastic string': { pve: 7, pvp: 7 },
  'polymer string': { pve: 6, pvp: 6 },
  'jagged edge': { pve: 7, pvp: 3 },
  'honed edge': { pve: 5, pvp: 3 },
  'tempered truss rod': { pve: 6, pvp: 5 },
  'auxiliary reserves': { pve: 6, pvp: 4 },
  // Magazines / Batteries / Arrows / Guards
  'ricochet rounds': { pve: 5, pvp: 8 },
  'accurized rounds': { pve: 3, pvp: 8 },
  'high-caliber rounds': { pve: 4, pvp: 6 },
  'appended mag': { pve: 7, pvp: 2 },
  'tactical mag': { pve: 7, pvp: 5 },
  'flared magwell': { pve: 6, pvp: 5 },
  'light mag': { pve: 5, pvp: 6 },
  'seraph rounds': { pve: 6, pvp: 7 },
  'alloy magazine': { pve: 4, pvp: 3 },
  'extended mag': { pve: 4, pvp: 1 },
  'assault mag': { pve: 7, pvp: 7 },
  'impact casing': { pve: 8, pvp: 2 },
  'spike grenades': { pve: 8, pvp: 2 },
  'proximity grenades': { pve: 2, pvp: 7 },
  'high-velocity rounds': { pve: 6, pvp: 5 },
  'accelerated coils': { pve: 7, pvp: 6 },
  'liquid coils': { pve: 5, pvp: 6 },
  'enhanced battery': { pve: 7, pvp: 3 },
  'ionized battery': { pve: 5, pvp: 2 },
  'projection fuse': { pve: 3, pvp: 7 },
  'fiberglass arrow shaft': { pve: 4, pvp: 7 },
  'compact arrow shaft': { pve: 6, pvp: 5 },
  "swordmaster's guard": { pve: 7, pvp: 4 },
  'heavy guard': { pve: 5, pvp: 4 },
};

const ORIGIN_TRAIT_SCORES: Record<string, { pve: number; pvp: number }> = {
  souldrinker: { pve: 7, pvp: 6 },
  'cursed thrall': { pve: 7, pvp: 5 },
  'harmonic resonance': { pve: 7, pvp: 5 },
  'bray inheritance': { pve: 7, pvp: 6 },
  'bray legacy': { pve: 7, pvp: 5 },
  'veist stinger': { pve: 7, pvp: 6 },
  alacrity: { pve: 6, pvp: 8 },
  'nadir focus': { pve: 5, pvp: 7 },
  'tex balanced stock': { pve: 6, pvp: 7 },
  'land tank': { pve: 6, pvp: 5 },
  'hakke breach armaments': { pve: 6, pvp: 5 },
  "vanguard's vindication": { pve: 6, pvp: 4 },
  'one quiet moment': { pve: 5, pvp: 6 },
  "dealer's choice": { pve: 6, pvp: 6 },
  indomitability: { pve: 7, pvp: 5 },
  'collective purpose': { pve: 6, pvp: 5 },
  'to excess': { pve: 6, pvp: 5 },
  'bitter-sweet': { pve: 6, pvp: 5 },
  ambush: { pve: 6, pvp: 6 },
  'wild card': { pve: 6, pvp: 5 },
  'search party': { pve: 6, pvp: 5 },
  'nanotech tracer rockets': { pve: 6, pvp: 5 },
  'field-tested': { pve: 6, pvp: 6 },
  extrovert: { pve: 6, pvp: 5 },
  "rasputin's arsenal": { pve: 6, pvp: 5 },
  "warmind's longevity": { pve: 6, pvp: 5 },
  timeless: { pve: 6, pvp: 6 },
  tenacity: { pve: 6, pvp: 6 },
};

function computeCrowdPerkTier(stat: CrowdPerkStat): number {
  const breadth = Math.min(1, Math.log1p(stat.weapons) / Math.log1p(55));
  const shareNorm = Math.min(1, stat.avgSharePct / 30);
  return Number(Math.min(10, Math.max(4.0, 3.6 + shareNorm * 3.8 + breadth * 2.6)).toFixed(1));
}

function scoreSupportChoice(
  name: string,
  role: 'pve' | 'pvp',
  crowdStats?: CrowdWishlistStats
): number {
  const norm = normalizePerk(name);
  const crowdPerk = crowdStats?.perks[norm];
  const staticEntry = SUPPORT_PERK_SCORES[norm];
  if (crowdPerk && crowdPerk.weapons >= 8) {
    const sharePart = (Math.min(35, crowdPerk.avgSharePct) / 30) * 6.5;
    const breadthPart = Math.min(1.5, crowdPerk.weapons / 250);
    const roleMatch = role === 'pvp' ? crowdPerk.pvpShare : crowdPerk.pveShare;
    const roleBoost = roleMatch >= 0.4 ? 0.5 : 0;
    const crowdScore = Math.min(8, Math.max(1.5, sharePart + breadthPart + roleBoost));
    if (staticEntry) {
      return Number((crowdScore * 0.72 + staticEntry[role] * 0.28).toFixed(1));
    }
    return Number(crowdScore.toFixed(1));
  }
  return staticEntry ? staticEntry[role] : 2;
}

function scoreOriginChoice(
  name: string,
  role: 'pve' | 'pvp',
  crowdStats?: CrowdWishlistStats
): number {
  const norm = normalizePerk(name);
  const crowdPerk = crowdStats?.perks[norm];
  const staticEntry = ORIGIN_TRAIT_SCORES[norm];
  if (crowdPerk && crowdPerk.weapons >= 2) {
    const crowdScore = Math.min(
      7,
      Math.max(2, (Math.min(35, crowdPerk.avgSharePct) / 30) * 5.2 + Math.min(1.8, crowdPerk.weapons / 15))
    );
    if (staticEntry) {
      return Number((crowdScore * 0.7 + staticEntry[role] * 0.3).toFixed(1));
    }
    return Number(crowdScore.toFixed(1));
  }
  return staticEntry ? staticEntry[role] : 4;
}

function getColumnPerks(weapon: WeaponItem, kind: 'barrel' | 'magazine' | 'origin') {
  if (weapon.perkColumns && weapon.perkColumns.length > 0) {
    if (kind === 'origin') {
      const col = weapon.perkColumns.find((c) => c.kind === 'origin' || c.kind === 'stock');
      if (col && col.perks.length > 0) return col.perks;
    } else {
      const col = weapon.perkColumns.find((c) => c.kind === kind);
      if (col && col.perks.length > 0) return col.perks;
    }
  }
  if (kind === 'origin' && weapon.originTrait) {
    return [{ name: weapon.originTrait, description: '', column: 5 as const, isActive: true }];
  }
  return [];
}

function resolvePerkMeta(
  name: string,
  description?: string,
  crowdStats?: CrowdWishlistStats
): (PerkMeta & { inferred?: boolean; crowdBacked?: boolean }) | undefined {
  const norm = normalizePerk(name);
  const known = PERK_DB[norm];
  const crowdPerk = crowdStats?.perks[norm];

  // Start from Manifest text inference or static DB for role semantics + plainEnglish
  let baseMeta: (PerkMeta & { inferred?: boolean }) | undefined = known;

  if (!baseMeta) {
    const desc = description?.trim().toLowerCase();
    const roles: PerkRole[] = [];
    let tier = 5;

    if (desc) {
      const hasVerb =
        /\b(scorch|ignit|jolt|bolt charge|volatile|weaken|shatter|slow|freeze|threadling|sever|cure|restoration|frost armor|void overshield|radiant)\b/.test(
          desc
        );
      const hasDamage =
        /\b(bonus damage|increased damage|extra damage|precision damage|explod|detonate|rate of fire|faster charge|draw time)\b/.test(
          desc
        );
      const hasReloadOrEnergy =
        /\b(reload|refill|overflow|refund|from reserves|magazine|ability energy|grenade|melee|class ability|super energy)\b/.test(
          desc
        );
      const hasPvp =
        /\b(aim assist|target acquisition|flinch|aim down sights|ready speed|hip-fire|pellet spread)\b/.test(
          desc
        ) || (/\b(range|stability|handling)\b/.test(desc) && !hasVerb);

      if (hasVerb) {
        roles.push('damage_verb');
        if (/\b(cure|restoration|frost armor|void overshield|sever|weaken|orb)\b/.test(desc)) {
          roles.push('meta_utility');
        }
        tier = 7;
      } else if (hasDamage) {
        roles.push('damage_verb');
        tier = 6.5;
      }

      if (hasReloadOrEnergy) {
        roles.push('reload_energy');
        tier = Math.max(tier, 6);
      }

      if (hasPvp) {
        roles.push('pvp_duel');
        tier = Math.max(tier, 6);
      }
    }

    if (crowdPerk) {
      if (crowdPerk.pvpShare >= 0.45 && !roles.includes('pvp_duel')) {
        roles.push('pvp_duel');
      }
      if (crowdPerk.pveShare >= 0.45 && roles.length === 0) {
        roles.push('meta_utility');
      }
      if (roles.length === 0) {
        roles.push('meta_utility');
      }
    }

    if (roles.length > 0) {
      baseMeta = {
        roles,
        tier,
        plainEnglish: description?.trim() || 'Community-tracked trait perk.',
        inferred: true,
      };
    }
  }

  if (crowdPerk && crowdPerk.weapons >= 2) {
    const crowdTier = computeCrowdPerkTier(crowdPerk);
    const effectiveTier = baseMeta
      ? Number((crowdTier * 0.72 + baseMeta.tier * 0.28).toFixed(1))
      : crowdTier;
    const roles = baseMeta ? [...baseMeta.roles] : (['meta_utility'] as PerkRole[]);
    if (crowdPerk.pvpShare >= 0.45 && !roles.includes('pvp_duel')) {
      roles.push('pvp_duel');
    }
    return {
      roles,
      tier: effectiveTier,
      plainEnglish: baseMeta?.plainEnglish ?? (description?.trim() || 'Community-tracked trait perk.'),
      inferred: baseMeta?.inferred,
      crowdBacked: true,
    };
  }

  return baseMeta;
}

function lookupPerk(
  name: string,
  description?: string,
  crowdStats?: CrowdWishlistStats
): PerkMeta | undefined {
  return resolvePerkMeta(name, description, crowdStats);
}

function hasRole(meta: PerkMeta | undefined, role: PerkRole): boolean {
  return meta ? meta.roles.includes(role) : false;
}

function getCrowdPairStat(
  n3: string,
  n4: string,
  crowdStats?: CrowdWishlistStats
): CrowdPairStat | undefined {
  if (!crowdStats || !n3 || !n4) return undefined;
  const sortedKey = n3 <= n4 ? `${n3}|${n4}` : `${n4}|${n3}`;
  return crowdStats.pairs[sortedKey];
}

function isCrowdMetaPairStat(stat: CrowdPairStat | undefined): boolean {
  if (!stat) return false;
  return (stat.weapons >= 5 || stat.totalRules >= 150) && stat.avgSharePct >= 5.5;
}

function isCommunityPvpMatch(m: CommunityRollMatch): boolean {
  const hay = `${m.tags.join(' ')} ${m.notes ?? ''}`.toLowerCase();
  return /\bpvp\b|\bcrucible\b|\btrials\b/.test(hay);
}

function isCommunityPveMatch(m: CommunityRollMatch): boolean {
  const hay = `${m.tags.join(' ')} ${m.notes ?? ''}`.toLowerCase();
  if (/\bpve\b|\bendgame\b|\braid\b|\bgm\b|\bdungeon\b|\badd\b|\bboss\b|\bdps\b/.test(hay)) {
    return true;
  }
  return !isCommunityPvpMatch(m);
}

interface ComboAnalysis {
  hasPveSynergy: boolean;
  hasPvpDuelling: boolean;
  hasMetaUtility: boolean;
  hasMultiPerkCompression: boolean;
  hasCommunityMatch: boolean;
  hasExactCommunityMatch: boolean;
  hasStrongCommunityGodRoll: boolean;
  hasCommunityTrashOnly: boolean;
  hasWishlistData: boolean;
  bestCommunitySharePct?: number;
  bestGrade: RollGrade;
  bestRollScore: number;
  scoreBreakdown?: string;
  bestCommunityMatch?: CommunityRollMatch;
  communityPve: boolean;
  communityPvp: boolean;
  pveScore: number;
  pvpScore: number;
  bestPveLabel?: string;
  bestPvpLabel?: string;
  selectableCombos: SelectableComboInsight[];
  roleTags: string[];
  perkNotes: string[];
}

function analyzeWeaponPerks(
  weapon: WeaponItem,
  useCommunityWishlist: boolean,
  groupWishlistTotalRules = 0,
  groupTopComboRules = 0,
  groupDistinctPairs = 0,
  groupPerkCounts?: Record<string, number>,
  crowdStats?: CrowdWishlistStats
): ComboAnalysis {
  const c3 = weapon.column3Perks;
  const c4 = weapon.column4Perks;
  const isSword = weapon.weaponType.toLowerCase().includes('sword');
  const activeCrowdStats = useCommunityWishlist ? crowdStats : undefined;

  // Community Wishlist signals (DIM choosy_voltron.txt)
  const rawCommunity = useCommunityWishlist ? weapon.communityMatches ?? [] : [];
  const goodCommunity = rawCommunity.filter((m) => m.matchType === 'exact' || m.matchType === 'traits');
  const trashCommunity = rawCommunity.filter((m) => m.matchType === 'trash');

  let bestPveScore = 0;
  let bestPveLabel: string | undefined;
  let bestPvpScore = 0;
  let bestPvpLabel: string | undefined;

  let pveCombosCount = 0;
  let pvpCombosCount = 0;
  let hasMetaUtility = false;

  for (const p3 of c3) {
    const n3 = normalizePerk(p3.name);
    const m3 = lookupPerk(p3.name, p3.description, activeCrowdStats);
    for (const p4 of c4) {
      const n4 = normalizePerk(p4.name);
      const m4 = lookupPerk(p4.name, p4.description, activeCrowdStats);
      const pairKey = `${n3}|${n4}`;
      const reversePairKey = `${n4}|${n3}`;
      const pairMatchesWeapon = goodCommunity.some((cm) => {
        if (cm.matchedPerks.length === 0) return false;
        const normMatched = cm.matchedPerks.map(normalizePerk);
        return normMatched.includes(n3) && normMatched.includes(n4);
      });
      const globalPair = getCrowdPairStat(n3, n4, activeCrowdStats);
      const antiSynergy = isAntiSynergyPair(n3, n4) && !pairMatchesWeapon && !globalPair;
      const isCrowdMeta = !antiSynergy && isCrowdMetaPairStat(globalPair);
      const isCrowdSupported = !antiSynergy && Boolean(globalPair && globalPair.weapons >= 1);
      const isNamedMetaPair =
        !antiSynergy &&
        (isCrowdMeta || META_COMBO_PAIRS.has(pairKey) || META_COMBO_PAIRS.has(reversePairKey));
      const t3 = m3?.tier ?? 5;
      const t4 = m4?.tier ?? 5;
      const minTier = Math.min(t3, t4);
      const avgTier = (t3 + t4) / 2;
      const complementaryPve =
        (hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb')) ||
        (hasRole(m3, 'meta_utility') && hasRole(m4, 'damage_verb')) ||
        (hasRole(m3, 'reload_energy') && hasRole(m4, 'meta_utility'));
      const complementaryPvp = hasRole(m3, 'pvp_duel') && hasRole(m4, 'pvp_duel');

      let pvePts = 0;
      if (antiSynergy) {
        pvePts = 15;
      } else if (isNamedMetaPair && (!globalPair || globalPair.pveShare >= 0.35 || complementaryPve)) {
        pvePts = 97;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb') && minTier >= 6 && avgTier >= 6.5) {
        pvePts = Math.round(84 + avgTier * 1.1);
        pveCombosCount++;
      } else if (hasRole(m3, 'meta_utility') && hasRole(m4, 'damage_verb') && minTier >= 6 && avgTier >= 6.5) {
        pvePts = Math.round(82 + avgTier);
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (hasRole(m3, 'reload_energy') && hasRole(m4, 'meta_utility') && minTier >= 6 && avgTier >= 6.5) {
        pvePts = Math.round(80 + avgTier);
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (isSword && (n3 === 'eager edge' || n4 === 'eager edge')) {
        pvePts = 94;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (isCrowdSupported && (!globalPair || globalPair.pveShare >= 0.35)) {
        pvePts = Math.min(76, Math.round(44 + avgTier * 2.8 + Math.min(8, globalPair!.avgSharePct * 0.5)));
      } else if (complementaryPve) {
        pvePts = Math.min(68, Math.round(38 + avgTier * 3 + minTier));
      } else if (minTier <= 4) {
        pvePts = Math.min(34, Math.round(avgTier * 4 + minTier * 2));
      } else if (hasRole(m3, 'reload_energy') || hasRole(m4, 'damage_verb') || hasRole(m3, 'meta_utility') || hasRole(m4, 'meta_utility')) {
        pvePts = Math.min(58, Math.round(28 + avgTier * 2.5 + minTier));
      }

      if (pvePts > bestPveScore) {
        bestPveScore = pvePts;
        bestPveLabel = `${p3.name} + ${p4.name}`;
      }

      let pvpPts = 0;
      if (antiSynergy) {
        pvpPts = 12;
      } else if (isCrowdMeta && globalPair && globalPair.pvpShare >= 0.45) {
        pvpPts = Math.round(88 + avgTier * 0.8);
        pvpCombosCount++;
      } else if (complementaryPvp && minTier >= 6 && avgTier >= 6.5) {
        pvpPts = Math.round(84 + avgTier * 0.9);
        pvpCombosCount++;
      } else if (isCrowdSupported && globalPair && globalPair.pvpShare >= 0.45) {
        pvpPts = Math.min(74, Math.round(42 + avgTier * 2.8 + Math.min(8, globalPair.avgSharePct * 0.5)));
      } else if (complementaryPvp) {
        pvpPts = Math.min(66, Math.round(36 + avgTier * 3 + minTier));
      } else if (minTier <= 4) {
        pvpPts = Math.min(32, Math.round(avgTier * 3.5 + minTier * 2));
      } else if (hasRole(m3, 'pvp_duel') || hasRole(m4, 'pvp_duel')) {
        pvpPts = Math.min(54, Math.round(26 + avgTier * 2.4 + minTier));
      }

      if (pvpPts > bestPvpScore) {
        bestPvpScore = pvpPts;
        bestPvpLabel = `${p3.name} + ${p4.name}`;
      }
    }
  }
  const bestCommunityMatch = goodCommunity[0];
  const hasCommunityMatch = goodCommunity.length > 0;
  const hasExactCommunityMatch = goodCommunity.some((m) => m.matchType === 'exact');
  const hasCommunityTrashOnly = !hasCommunityMatch && trashCommunity.length > 0;
  const resolvedTotalRules = useCommunityWishlist
    ? weapon.wishlistTotalRules ??
      goodCommunity.find((m) => typeof m.totalWeaponRules === 'number' && m.totalWeaponRules > 0)
        ?.totalWeaponRules ??
      groupWishlistTotalRules
    : 0;
  const hasWishlistData = resolvedTotalRules > 0 || hasCommunityMatch;

  let communityPve = false;
  let communityPvp = false;

  for (const cm of goodCommunity) {
    if (isCommunityPvpMatch(cm)) {
      communityPvp = true;
    }
    if (isCommunityPveMatch(cm)) {
      communityPve = true;
    }
  }

  const barrels = getColumnPerks(weapon, 'barrel');
  const magazines = getColumnPerks(weapon, 'magazine');
  const origins = getColumnPerks(weapon, 'origin');

  const pveBarrelBest = barrels.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pve', activeCrowdStats)), 0);
  const pveMagBest = magazines.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pve', activeCrowdStats)), 0);
  const pvpBarrelBest = barrels.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pvp', activeCrowdStats)), 0);
  const pvpMagBest = magazines.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pvp', activeCrowdStats)), 0);
  const pveSupportBonus = pveBarrelBest + pveMagBest;
  const pvpSupportBonus = pvpBarrelBest + pvpMagBest;

  if (bestCommunityMatch && bestCommunityMatch.matchedPerks.length >= 2) {
    const normMatched = bestCommunityMatch.matchedPerks.map(normalizePerk);
    const matchedC3 = c3.find((p) => normMatched.includes(normalizePerk(p.name)));
    const matchedC4 = c4.find((p) => normMatched.includes(normalizePerk(p.name)));
    const label =
      matchedC3 && matchedC4
        ? `${matchedC3.name} + ${matchedC4.name}`
        : `${bestCommunityMatch.matchedPerks[0]} + ${bestCommunityMatch.matchedPerks[1]}`;
    if (communityPve && !bestPveLabel) bestPveLabel = label;
    if (communityPvp && !bestPvpLabel) bestPvpLabel = label;
  }

  const tierBonus = weapon.weaponTier * 8 + (weapon.enhanced || weapon.crafted ? 6 : 0);
  const hasMultiPerkCompression =
    (weapon.weaponTier >= 4 || c3.length >= 2 || c4.length >= 2) &&
    c3.length + c4.length >= 4 &&
    (pveCombosCount >= 1 || pvpCombosCount >= 1 || hasCommunityMatch) &&
    (bestPveScore >= 90 || bestPvpScore >= 90 || hasCommunityMatch);

  const roleTags: string[] = [];
  if (bestPveScore >= 90) {
    if (!roleTags.includes('PvE Workhorse')) roleTags.push('PvE Workhorse');
    const hasVerb = c4.some((p) =>
      [
        'incandescent',
        'destabilizing rounds',
        'jolting feedback',
        'voltshot',
        'hatchling',
        'headstone',
        'chill clip',
        'rolling storm',
        'crystalline corpsebloom',
      ].includes(normalizePerk(p.name))
    );
    if (hasVerb && !roleTags.includes('Subclass Synergy')) roleTags.push('Subclass Synergy');
  }
  if (bestPvpScore >= 90 && !roleTags.includes('PvP Duelling')) {
    roleTags.push('PvP Duelling');
  }

  const perkNotes: string[] = [];
  if (bestCommunityMatch) {
    const tagSuffix = bestCommunityMatch.tags.length > 0 ? ` [${bestCommunityMatch.tags.join(', ')}]` : '';
    if (bestCommunityMatch.notes) {
      perkNotes.push(`Community Note${tagSuffix}: ${bestCommunityMatch.notes}`);
    } else {
      perkNotes.push(
        `${bestCommunityMatch.source}${tagSuffix}: ${
          bestCommunityMatch.matchType === 'exact'
            ? 'Full perk wishlist match.'
            : 'Core Column 3 + Column 4 trait match.'
        }`
      );
    }
  } else if (hasCommunityTrashOnly && trashCommunity[0]?.notes) {
    perkNotes.push(`Community Flag: ${trashCommunity[0].notes}`);
  }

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

  // Build overall Roll Ratings across Barrel x Magazine x Col3 x Col4 x Origin (F- to S+),
  // keeping the strongest Barrel/Mag/Origin setup for each unique Col3 x Col4 trait pair
  const bestComboByPair = new Map<string, { combo: SelectableComboInsight; priority: number }>();
  const seenFullComboKeys = new Set<string>();
  const resolvedTopComboRules = useCommunityWishlist
    ? weapon.wishlistTopComboRules ??
      (groupTopComboRules > 0
        ? groupTopComboRules
        : resolvedTotalRules > 0
          ? Math.max(1, Math.round(resolvedTotalRules * 0.14))
          : 0)
    : 0;
  const resolvedDistinctPairs = useCommunityWishlist
    ? weapon.wishlistDistinctPairs ?? (groupDistinctPairs > 0 ? groupDistinctPairs : 10)
    : 0;
  const resolvedPerkCounts = useCommunityWishlist
    ? weapon.wishlistPerkCounts ?? groupPerkCounts ?? {}
    : {};

  const barrelOptions = barrels.length > 0 ? barrels.slice(0, 4) : [undefined];
  const magOptions = magazines.length > 0 ? magazines.slice(0, 4) : [undefined];
  const originOptions = origins.length > 0 ? origins.slice(0, 3) : [undefined];

  for (const p3 of c3) {
    const n3 = normalizePerk(p3.name);
    const m3 = resolvePerkMeta(p3.name, p3.description, activeCrowdStats);
    for (const p4 of c4) {
      const n4 = normalizePerk(p4.name);
      const m4 = resolvePerkMeta(p4.name, p4.description, activeCrowdStats);

      const pairKey = `${n3}|${n4}`;
      const reversePairKey = `${n4}|${n3}`;

      const matchingCommunity = goodCommunity.filter((cm) => {
        if (cm.matchedPerks.length === 0) return true;
        const normMatched = cm.matchedPerks.map(normalizePerk);
        return normMatched.includes(n3) && normMatched.includes(n4);
      });

      const matchingTrash = trashCommunity.some((cm) => {
        if (cm.matchedPerks.length === 0) return false;
        const normMatched = cm.matchedPerks.map(normalizePerk);
        return normMatched.includes(n3) && normMatched.includes(n4);
      });

      const globalPair = getCrowdPairStat(n3, n4, activeCrowdStats);
      const pairExplicitlyRecommended = matchingCommunity.some((cm) => cm.matchedPerks.length > 0);
      const antiSynergy = isAntiSynergyPair(n3, n4) && !pairExplicitlyRecommended && !globalPair;
      const isCrowdMeta = !antiSynergy && isCrowdMetaPairStat(globalPair);
      const isCrowdSupported = !antiSynergy && Boolean(globalPair && globalPair.weapons >= 1);

      const isNamedMetaPair =
        !antiSynergy &&
        (isCrowdMeta || META_COMBO_PAIRS.has(pairKey) || META_COMBO_PAIRS.has(reversePairKey));
      const tier3 = m3?.tier ?? 5;
      const tier4 = m4?.tier ?? 5;
      const weakestTier = Math.min(tier3, tier4);
      const tierAvg = (tier3 + tier4) / 2;
      const hasComplementaryPve =
        !antiSynergy &&
        ((hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb')) ||
          (hasRole(m3, 'meta_utility') && hasRole(m4, 'damage_verb')) ||
          (hasRole(m3, 'reload_energy') && hasRole(m4, 'meta_utility')));
      const hasComplementaryPvp =
        !antiSynergy && hasRole(m3, 'pvp_duel') && hasRole(m4, 'pvp_duel');
      const hasComplementaryRoles = hasComplementaryPve || hasComplementaryPvp;
      const isWeakLink =
        !isNamedMetaPair && !isCrowdSupported && !hasComplementaryRoles && weakestTier <= 4;

      const isPvePair =
        !antiSynergy &&
        ((isCrowdMeta && (!globalPair || globalPair.pveShare >= 0.35 || hasComplementaryPve)) ||
          isNamedMetaPair ||
          (weakestTier >= 6 && tierAvg >= 6.5 && hasComplementaryPve) ||
          (isSword && (n3 === 'eager edge' || n4 === 'eager edge')));
      const isPvpPair =
        !antiSynergy &&
        ((isCrowdMeta && globalPair && globalPair.pvpShare >= 0.45) ||
          (weakestTier >= 6 && tierAvg >= 6.5 && hasComplementaryPvp));

      const cmPve = !antiSynergy && !isWeakLink && matchingCommunity.some(isCommunityPveMatch);
      const cmPvp = !antiSynergy && !isWeakLink && matchingCommunity.some(isCommunityPvpMatch);
      const hasPve = isPvePair || cmPve || Boolean(globalPair && globalPair.pveShare >= 0.5);
      const hasPvp = isPvpPair || cmPvp || Boolean(globalPair && globalPair.pvpShare >= 0.5);

      const purePvpPair = hasRole(m3, 'pvp_duel') && hasRole(m4, 'pvp_duel');
      const leansPvpOnly =
        (globalPair ? globalPair.pvpShare >= 0.6 && globalPair.pveShare < 0.4 : false) ||
        purePvpPair ||
        (hasRole(m3, 'pvp_duel') && !hasRole(m4, 'damage_verb') && !hasRole(m4, 'reload_energy')) ||
        (hasRole(m4, 'pvp_duel') && !hasRole(m3, 'damage_verb') && !hasRole(m3, 'reload_energy'));

      const role: SelectableComboInsight['role'] =
        hasPve && hasPvp
          ? 'PvE + PvP'
          : hasPvp || leansPvpOnly
            ? 'PvP'
            : hasRole(m3, 'meta_utility') || hasRole(m4, 'meta_utility')
              ? 'Buildcraft'
              : 'PvE';
      const roleKey: 'pve' | 'pvp' = hasPvp && !hasPve ? 'pvp' : 'pve';

      const topCm = [...matchingCommunity].sort((a, b) => {
        if (a.matchType !== b.matchType) return a.matchType === 'exact' ? -1 : 1;
        return (b.wishlistSharePct ?? 0) - (a.wishlistSharePct ?? 0);
      })[0];

      const rawSharePct =
        typeof topCm?.wishlistSharePct === 'number'
          ? topCm.wishlistSharePct
          : matchingCommunity.length > 0
            ? 100
            : resolvedTotalRules > 0
              ? 0
              : undefined;

      const matchCount =
        topCm?.matchingRuleCount ??
        (matchingCommunity.length > 0 && resolvedTotalRules > 0
          ? Math.max(1, Math.round(((rawSharePct ?? 10) / 100) * resolvedTotalRules))
          : 0);

      const shareRatio = resolvedTotalRules > 0 ? matchCount / resolvedTotalRules : 0;
      const isDilutedFlatGrid =
        resolvedTotalRules > 0 && resolvedDistinctPairs >= 14 && shareRatio <= 0.07;

      // Compute Trait Quality (0..52) + Consensus-Weighted Community Bonus (0..22)
      let traitQuality = 8;
      if (antiSynergy || matchingTrash) {
        traitQuality = Math.min(8, Math.round(weakestTier * 1.6));
      } else if (isNamedMetaPair) {
        traitQuality = Math.round(35 + tierAvg * 1.7);
      } else if (isPvePair || isPvpPair) {
        traitQuality = Math.round(26 + tierAvg * 1.9 + weakestTier * 0.3);
      } else if (isCrowdSupported && globalPair) {
        traitQuality = Math.min(
          38,
          Math.max(24, Math.round(16 + tierAvg * 2.0 + Math.min(6, globalPair.avgSharePct * 0.4)))
        );
      } else if (hasComplementaryRoles) {
        traitQuality = Math.min(34, Math.round(14 + tierAvg * 2.1 + weakestTier * 0.9));
      } else if (isWeakLink) {
        traitQuality = Math.min(22, Math.round(tierAvg * 2.6 + weakestTier * 2.2));
      } else if (m3 && m4) {
        traitQuality = Math.min(28, Math.round(tierAvg * 2.8 + weakestTier * 1.8));
      } else if (m3 || m4) {
        traitQuality = Math.min(24, Math.round(10 + (m3?.tier ?? m4?.tier ?? 5) * 1.4));
      }

      let communityPts = 0;
      if (!antiSynergy && !matchingTrash && !isWeakLink && matchingCommunity.length > 0) {
        if (resolvedTotalRules > 0 && matchCount > 0) {
          const peakDenominator = Math.max(1, resolvedTopComboRules, matchCount);
          const peakRatio = Math.min(1, matchCount / peakDenominator);
          if (isDilutedFlatGrid) {
            if (isNamedMetaPair) {
              communityPts = 11;
            } else if ((isPvePair || isPvpPair) && tierAvg >= 7.5) {
              communityPts = 6;
            } else {
              communityPts = 0;
            }
          } else {
            const concentrationFactor = Math.min(1, shareRatio / 0.18) * 0.55 + peakRatio * 0.45;
            communityPts = Math.round(10 + concentrationFactor * 12);
          }
        } else if (!isDilutedFlatGrid) {
          communityPts = 16;
        }
      }

      const c3Pop = resolvedTotalRules > 0 ? (resolvedPerkCounts[n3] ?? 0) / resolvedTotalRules : 0;
      const c4Pop = resolvedTotalRules > 0 ? (resolvedPerkCounts[n4] ?? 0) / resolvedTotalRules : 0;
      const popBoost =
        !antiSynergy && !matchingTrash && !isWeakLink && (isNamedMetaPair || isPvePair || isPvpPair)
          ? Math.min(4, Math.round((c3Pop + c4Pop) * 3))
          : 0;

      const effectiveSharePct = rawSharePct;

      for (const barrelOpt of barrelOptions) {
        for (const magOpt of magOptions) {
          for (const originOpt of originOptions) {
            const barrelName = barrelOpt?.name;
            const magName = magOpt?.name;
            const originName = originOpt?.name;
            const fullKey = `${barrelName ? normalizePerk(barrelName) : ''}|${magName ? normalizePerk(magName) : ''}|${n3}|${n4}|${originName ? normalizePerk(originName) : ''}`;
            if (seenFullComboKeys.has(fullKey)) continue;
            seenFullComboKeys.add(fullKey);

            // Check whether THIS specific barrel + mag matches an exact wishlist rule
            const matchesThisExactRule = matchingCommunity.some((cm) => {
              if (cm.matchType !== 'exact') return false;
              const norms = cm.matchedPerks.map(normalizePerk);
              const barrelOk = !barrelName || norms.includes(normalizePerk(barrelName));
              const magOk = !magName || norms.includes(normalizePerk(magName));
              return barrelOk && magOk;
            });

            const matchScope: SelectableComboInsight['matchScope'] = matchesThisExactRule
              ? 'full_roll'
              : matchingCommunity.length > 0
                ? 'traits_only'
                : 'synergy_only';

            const barrelRaw = barrelName ? scoreSupportChoice(barrelName, roleKey, activeCrowdStats) : 4;
            const magRaw = magName ? scoreSupportChoice(magName, roleKey, activeCrowdStats) : 4;
            const originRaw = originName ? scoreOriginChoice(originName, roleKey, activeCrowdStats) : 4;

            const barrelPts = Math.min(10, Math.round((barrelRaw / 8) * 10));
            const magPts = Math.min(10, Math.round((magRaw / 8) * 10));
            const originPts = Math.min(6, Math.round((originRaw / 7) * 6));
            const exactSupportBonus =
              !isDilutedFlatGrid && matchesThisExactRule && communityPts >= 10 ? 2 : 0;
            const supportPts = barrelPts + magPts + originPts + exactSupportBonus;

            let rollScore: number;
            if (matchingTrash) {
              rollScore = Math.min(11, 6 + Math.round(supportPts * 0.15));
            } else if (antiSynergy) {
              rollScore = Math.min(11, 5 + Math.round(supportPts * 0.2));
            } else if (isWeakLink) {
              rollScore = Math.min(34, traitQuality + Math.round(supportPts * 0.28));
            } else if (!isNamedMetaPair && !isPvePair && !isPvpPair) {
              if (isCrowdSupported) {
                rollScore = Math.min(
                  64,
                  Math.max(44, traitQuality + Math.min(10, communityPts) + Math.round(supportPts * 0.68))
                );
              } else if (hasComplementaryRoles) {
                rollScore = Math.min(
                  58,
                  Math.max(40, traitQuality + Math.min(8, communityPts) + Math.round(supportPts * 0.68))
                );
              } else {
                rollScore = Math.min(48, traitQuality + Math.min(8, communityPts) + Math.round(supportPts * 0.45));
              }
            } else {
              const dualBonus = hasPve && hasPvp ? 2 : 0;
              rollScore = Math.min(100, traitQuality + communityPts + popBoost + supportPts + dualBonus);
            }

            const rollGrade = scoreToRollGrade(rollScore);

            const tags: string[] = [];
            for (const cm of matchingCommunity) {
              for (const t of cm.tags) {
                if (!tags.includes(t) && tags.length < 3) tags.push(t);
              }
            }

            let reasonSummary = '';
            const shareTail =
              typeof effectiveSharePct === 'number'
                ? effectiveSharePct > 0
                  ? ` (${effectiveSharePct}% of wishlist rules)`
                  : ' (0% wishlist share)'
                : '';

            if (matchingTrash) {
              reasonSummary = 'Community curators in choosy_voltron.txt flag this perk pairing to avoid.';
            } else if (antiSynergy) {
              reasonSummary = `${p3.name} and ${p4.name} work against each other, keeping this roll low${shareTail}.`;
            } else if (isWeakLink) {
              if (!m3 && !m4) {
                reasonSummary = `Rarely chosen in community wishlists; Barrel/Mag only add limited credit${shareTail}.`;
              } else if (tier3 <= 4 && tier4 <= 4) {
                reasonSummary = `Both main traits see niche wishlist adoption, so strong Barrel/Mag perks only give partial credit${shareTail}.`;
              } else {
                const weakPerk = tier3 <= 4 ? p3.name : p4.name;
                const strongPerk = tier3 <= 4 ? p4.name : p3.name;
                reasonSummary = `${weakPerk} sees niche community use alongside ${strongPerk}, limiting the combo's ceiling${shareTail}.`;
              }
            } else if (!isNamedMetaPair && !isPvePair && !isPvpPair) {
              if (isCrowdSupported && globalPair) {
                reasonSummary = `Crowd-curated pairing across ${globalPair.weapons} ${globalPair.weapons === 1 ? 'weapon' : 'weapons'} (${globalPair.totalRules} wishlist rules) — viable synergy, though stronger pairings exist${shareTail}.`;
              } else if (hasComplementaryPve) {
                reasonSummary = `Conditional PvE pairing: ${p3.name} supports ${p4.name}, though stronger upkeep perks exist${shareTail}.`;
              } else if (hasComplementaryPvp) {
                reasonSummary = `Conditional PvP pairing: ${p3.name} complements ${p4.name}, though stronger duelling pairs exist${shareTail}.`;
              } else {
                reasonSummary =
                  `Solid individual perks, but they rarely pair together in community wishlists${shareTail}.`;
              }
            } else {
              const coreLoop = isCrowdMeta && globalPair
                ? `Crowd-proven ${role} synergy across ${globalPair.weapons} weapons (${p3.name} + ${p4.name})`
                : isNamedMetaPair
                  ? `Iconic ${role} synergy (${p3.name} + ${p4.name})`
                  : isPvpPair
                    ? `Consistent PvP duelling pair (${p3.name} + ${p4.name})`
                    : hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb')
                      ? `Ammo/reload upkeep (${p3.name}) fuels damage (${p4.name})`
                      : hasRole(m3, 'meta_utility') || hasRole(m4, 'meta_utility')
                        ? `Buildcraft utility paired with ${p4.name}`
                        : `Strong ${role} synergy (${p3.name} + ${p4.name})`;

              const supportPhrase =
                supportPts >= 20
                  ? 'with top Barrel/Mag support'
                  : supportPts >= 14
                    ? 'with solid Barrel/Mag support'
                    : 'with modest Barrel/Mag support';

              const wishlistPhrase =
                typeof effectiveSharePct === 'number' && effectiveSharePct > 0
                  ? isDilutedFlatGrid
                    ? `, listed in ${effectiveSharePct}% of flat wishlist grid`
                    : `, backed by ${effectiveSharePct}% of wishlist rolls`
                  : typeof effectiveSharePct === 'number' && effectiveSharePct === 0
                    ? ', 0% wishlist share'
                    : '';

              reasonSummary = `${coreLoop}, ${supportPhrase}${wishlistPhrase}.`;
            }

            const candidateCombo: SelectableComboInsight = {
              col3Name: p3.name,
              col4Name: p4.name,
              barrelName,
              magName,
              originName,
              label: `${p3.name} + ${p4.name}`,
              role,
              matchScope,
              rollGrade,
              rollScore,
              communitySharePct: effectiveSharePct,
              matchingRuleCount:
                topCm?.matchingRuleCount ??
                (matchingCommunity.length === 0 && resolvedTotalRules > 0 ? 0 : undefined),
              totalWeaponRules:
                topCm?.totalWeaponRules ?? (resolvedTotalRules > 0 ? resolvedTotalRules : undefined),
              isWishlistMatch:
                !antiSynergy &&
                !matchingTrash &&
                !isWeakLink &&
                matchingCommunity.length > 0 &&
                (isNamedMetaPair || isPvePair || isPvpPair),
              isDilutedWishlist: isDilutedFlatGrid,
              reasonSummary,
              tags,
            };

            const priority =
              rollScore * 1000 +
              (matchScope === 'full_roll' ? 200 : matchScope === 'traits_only' ? 50 : 0) +
              (barrelOpt?.isActive ? 20 : 0) +
              (magOpt?.isActive ? 10 : 0) +
              (originOpt?.isActive ? 5 : 0) +
              (p3.isEnhanced ? 4 : 0) +
              (p4.isEnhanced ? 4 : 0);

            const existingBest = bestComboByPair.get(pairKey);
            if (!existingBest || priority > existingBest.priority) {
              bestComboByPair.set(pairKey, { combo: candidateCombo, priority });
            }
          }
        }
      }
    }
  }

  const selectableCombos = Array.from(bestComboByPair.values(), (entry) => entry.combo);

  selectableCombos.sort((a, b) => {
    if (b.rollScore !== a.rollScore) return b.rollScore - a.rollScore;
    const shareDiff = (b.communitySharePct ?? -1) - (a.communitySharePct ?? -1);
    if (shareDiff !== 0) return shareDiff;
    if (a.role === 'PvE + PvP' && b.role !== 'PvE + PvP') return -1;
    if (b.role === 'PvE + PvP' && a.role !== 'PvE + PvP') return 1;
    return a.label.localeCompare(b.label);
  });

  const bestCommunitySharePct = (() => {
    if (!hasWishlistData) return undefined;
    let maxPct = 0;
    for (const cm of goodCommunity) {
      if (typeof cm.wishlistSharePct === 'number') {
        maxPct = Math.max(maxPct, cm.wishlistSharePct);
      } else {
        maxPct = 100;
      }
    }
    for (const sc of selectableCombos) {
      if (typeof sc.communitySharePct === 'number') {
        maxPct = Math.max(maxPct, sc.communitySharePct);
      }
    }
    return maxPct;
  })();

  const topCombo = selectableCombos[0];
  const bestRollScore = topCombo?.rollScore ?? (hasCommunityMatch ? 78 : 25);
  const bestGrade = scoreToRollGrade(bestRollScore);
  const scoreBreakdown = topCombo?.reasonSummary
    ? `Best combo ${bestGrade} (${bestRollScore}/100): ${topCombo.reasonSummary}`
    : undefined;
  // Prevent low-consensus / mid-tier wishlist entries from overriding stronger perk combos
  const sharePctForBonus = bestCommunitySharePct ?? 0;
  const effectiveHasCommunityMatch =
    hasCommunityMatch &&
    (bestRollScore >= 68 || (bestRollScore >= 56 && sharePctForBonus >= 15));
  const effectiveExactCommunityMatch = hasExactCommunityMatch && effectiveHasCommunityMatch && bestRollScore >= 68;
  const hasStrongCommunityGodRoll =
    effectiveExactCommunityMatch &&
    (bestRollScore >= 79 || (bestRollScore >= 74 && sharePctForBonus >= 15));
  const effectiveCommunityPve = communityPve && effectiveHasCommunityMatch;
  const effectiveCommunityPvp = communityPvp && effectiveHasCommunityMatch;

  let communityPveBonus = 0;
  let communityPvpBonus = 0;
  if (effectiveHasCommunityMatch) {
    const shareWeight =
      sharePctForBonus >= 25
        ? 1.0
        : sharePctForBonus >= 10
          ? 0.65
          : sharePctForBonus >= 4
            ? 0.35
            : 0.15;
    const qualityWeight = bestRollScore >= 84 ? 1.0 : bestRollScore >= 74 ? 0.65 : 0.3;
    for (const cm of goodCommunity) {
      const basePts = cm.matchType === 'exact' ? 28 : 20;
      const pts = Math.round(basePts * shareWeight * qualityWeight);
      if (isCommunityPvpMatch(cm)) {
        communityPvpBonus = Math.max(communityPvpBonus, pts);
      }
      if (isCommunityPveMatch(cm)) {
        communityPveBonus = Math.max(communityPveBonus, pts);
      }
    }
  }

  const finalMultiPerkCompression =
    (weapon.weaponTier >= 4 || c3.length >= 2 || c4.length >= 2) &&
    c3.length + c4.length >= 4 &&
    (pveCombosCount >= 1 || pvpCombosCount >= 1 || effectiveHasCommunityMatch) &&
    bestRollScore >= 74;

  const finalRoleTags: string[] = [];
  if (effectiveHasCommunityMatch) {
    finalRoleTags.push(
      hasStrongCommunityGodRoll
        ? 'Community God Roll'
        : effectiveExactCommunityMatch
          ? 'Wishlist Match'
          : 'Wishlist Traits'
    );
    for (const tag of bestCommunityMatch?.tags ?? []) {
      if (!finalRoleTags.includes(tag) && finalRoleTags.length < 4) {
        finalRoleTags.push(tag);
      }
    }
  }
  for (const rt of roleTags) {
    if (!finalRoleTags.includes(rt)) finalRoleTags.push(rt);
  }
  if (weapon.crafted && !finalRoleTags.includes('Crafted')) {
    finalRoleTags.push('Crafted');
  }
  if (finalMultiPerkCompression && !finalRoleTags.includes(`Tier ${weapon.weaponTier} Multi-Perk`)) {
    finalRoleTags.push(`Tier ${weapon.weaponTier} Multi-Perk`);
  }

  const viableCombosCount = selectableCombos.filter(
    (c) => (c.isWishlistMatch || c.rollScore >= 56) && c.rollScore >= 56
  ).length;
  const multiComboBonus =
    viableCombosCount > 1 ? Math.min(20, (viableCombosCount - 1) * 4) : 0;

  return {
    hasPveSynergy: bestPveScore >= 85 || effectiveCommunityPve,
    hasPvpDuelling: bestPvpScore >= 85 || effectiveCommunityPvp,
    hasMetaUtility,
    hasMultiPerkCompression: finalMultiPerkCompression,
    hasCommunityMatch: effectiveHasCommunityMatch,
    hasExactCommunityMatch: effectiveExactCommunityMatch,
    hasStrongCommunityGodRoll,
    hasCommunityTrashOnly,
    hasWishlistData,
    bestCommunitySharePct,
    bestGrade,
    bestRollScore,
    scoreBreakdown,
    bestCommunityMatch: effectiveHasCommunityMatch ? bestCommunityMatch : undefined,
    communityPve: effectiveCommunityPve,
    communityPvp: effectiveCommunityPvp,
    pveScore:
      bestPveScore +
      (effectiveCommunityPve ? communityPveBonus : 0) +
      pveSupportBonus +
      tierBonus +
      Math.round(bestRollScore * 0.5) +
      (finalMultiPerkCompression ? 25 : 0) +
      multiComboBonus,
    pvpScore:
      bestPvpScore +
      (effectiveCommunityPvp ? communityPvpBonus : 0) +
      pvpSupportBonus +
      tierBonus +
      Math.round(bestRollScore * 0.5) +
      (finalMultiPerkCompression ? 20 : 0) +
      multiComboBonus,
    bestPveLabel,
    bestPvpLabel,
    selectableCombos,
    roleTags: finalRoleTags,
    perkNotes: perkNotes.slice(0, 4),
  };
}

function getAllComparablePerksByCol(weapon: WeaponItem): Record<number, Set<string>> {
  const byCol: Record<number, Set<string>> = {};
  if (weapon.perkColumns && weapon.perkColumns.length > 0) {
    for (const col of weapon.perkColumns) {
      if (!byCol[col.columnIndex]) byCol[col.columnIndex] = new Set();
      for (const p of col.perks) {
        byCol[col.columnIndex].add(normalizePerk(p.name));
      }
    }
    return byCol;
  }
  byCol[3] = new Set(weapon.column3Perks.map((p) => normalizePerk(p.name)));
  byCol[4] = new Set(weapon.column4Perks.map((p) => normalizePerk(p.name)));
  if (weapon.originTrait) {
    byCol[5] = new Set([normalizePerk(weapon.originTrait)]);
  }
  return byCol;
}

function isPerkSubset(candidate: WeaponItem, keeper: WeaponItem): boolean {
  const candCols = getAllComparablePerksByCol(candidate);
  const keepCols = getAllComparablePerksByCol(keeper);
  // Require both Trait 1 (col 3) and Trait 2 (col 4) to be present before claiming subset coverage
  if (!candCols[3]?.size || !candCols[4]?.size) return false;
  if (!keepCols[3]?.size || !keepCols[4]?.size) return false;

  const candKeys = Object.keys(candCols).map(Number);
  if (candKeys.length === 0) return false;
  return candKeys.every((colIdx) => {
    const cSet = candCols[colIdx];
    const kSet = keepCols[colIdx];
    if (!cSet || cSet.size === 0) return true;
    if (!kSet || kSet.size === 0) return false;
    return Array.from(cSet).every((name) => kSet.has(name));
  });
}

function isSameFullRollPerks(a: WeaponItem, b: WeaponItem): boolean {
  const aCols = getAllComparablePerksByCol(a);
  const bCols = getAllComparablePerksByCol(b);
  if (!aCols[3]?.size || !aCols[4]?.size || !bCols[3]?.size || !bCols[4]?.size) {
    return false;
  }
  const allKeys = new Set([...Object.keys(aCols).map(Number), ...Object.keys(bCols).map(Number)]);
  for (const colIdx of allKeys) {
    const aArr = Array.from(aCols[colIdx] ?? []).sort().join('|');
    const bArr = Array.from(bCols[colIdx] ?? []).sort().join('|');
    if (aArr !== bArr) return false;
  }
  return true;
}

function hasSameTraits(a: WeaponItem, b: WeaponItem): boolean {
  if (a.column3Perks.length === 0 || a.column4Perks.length === 0) return false;
  if (b.column3Perks.length === 0 || b.column4Perks.length === 0) return false;
  const a3 = a.column3Perks.map((p) => normalizePerk(p.name)).sort().join('|');
  const b3 = b.column3Perks.map((p) => normalizePerk(p.name)).sort().join('|');
  const a4 = a.column4Perks.map((p) => normalizePerk(p.name)).sort().join('|');
  const b4 = b.column4Perks.map((p) => normalizePerk(p.name)).sort().join('|');
  return a3 === b3 && a4 === b4;
}

export function evaluateWeaponVault(
  weapons: WeaponItem[],
  options: WeaponCleanupOptions = DEFAULT_WEAPON_CLEANUP_OPTIONS,
  crowdStats?: CrowdWishlistStats
): EvaluatedWeapon[] {
  const effectiveOptions: WeaponCleanupOptions = {
    ...DEFAULT_WEAPON_CLEANUP_OPTIONS,
    ...options,
  };

  // Share known wishlistTotalRules, topComboRules, distinctPairs & perkCounts across sibling copies of the same weapon name
  const rulesByWeaponName = new Map<string, number>();
  const topComboByWeaponName = new Map<string, number>();
  const distinctPairsByWeaponName = new Map<string, number>();
  const perkCountsByWeaponName = new Map<string, Record<string, number>>();
  for (const w of weapons) {
    const key = w.name.trim().toLowerCase();
    const count =
      w.wishlistTotalRules ??
      w.communityMatches?.find((m) => typeof m.totalWeaponRules === 'number' && m.totalWeaponRules > 0)
        ?.totalWeaponRules ??
      0;
    if (count > 0) {
      rulesByWeaponName.set(key, Math.max(rulesByWeaponName.get(key) ?? 0, count));
    }
    if (w.wishlistTopComboRules && w.wishlistTopComboRules > 0) {
      topComboByWeaponName.set(key, Math.max(topComboByWeaponName.get(key) ?? 0, w.wishlistTopComboRules));
    }
    if (w.wishlistDistinctPairs && w.wishlistDistinctPairs > 0) {
      distinctPairsByWeaponName.set(
        key,
        Math.max(distinctPairsByWeaponName.get(key) ?? 0, w.wishlistDistinctPairs)
      );
    }
    if (w.wishlistPerkCounts) {
      const merged = perkCountsByWeaponName.get(key) ?? {};
      for (const [pn, cnt] of Object.entries(w.wishlistPerkCounts)) {
        merged[pn] = Math.max(merged[pn] ?? 0, cnt);
      }
      perkCountsByWeaponName.set(key, merged);
    }
  }

  const groups = new Map<string, Array<{ weapon: WeaponItem; analysis: ComboAnalysis }>>();

  for (const weapon of weapons) {
    const key =
      effectiveOptions.groupBy === 'archetype_element' &&
      weapon.tierType !== 'Exotic' &&
      !weapon.isFixedRoll
        ? `${weapon.damageType.toLowerCase()}::${weapon.weaponType.toLowerCase()}`
        : weapon.name.trim().toLowerCase();
    const nameKey = weapon.name.trim().toLowerCase();
    const sharedTotalRules = rulesByWeaponName.get(nameKey) ?? 0;
    const sharedTopComboRules = topComboByWeaponName.get(nameKey) ?? 0;
    const sharedDistinctPairs = distinctPairsByWeaponName.get(nameKey) ?? 0;
    const sharedPerkCounts = perkCountsByWeaponName.get(nameKey);
    const list = groups.get(key) ?? [];
    list.push({
      weapon,
      analysis: analyzeWeaponPerks(
        weapon,
        effectiveOptions.useCommunityWishlist,
        sharedTotalRules,
        sharedTopComboRules,
        sharedDistinctPairs,
        sharedPerkCounts,
        crowdStats
      ),
    });
    groups.set(key, list);
  }

  const results: EvaluatedWeapon[] = [];

  for (const group of groups.values()) {
    const groupSize = group.length;
    const isFixedRollGroup = group.every((g) => Boolean(g.weapon.isFixedRoll));

    const LOCATION_PRIORITY: Record<WeaponItem['location'], number> = {
      Equipped: 4,
      Vault: 3,
      Inventory: 2,
      Postmaster: 1,
    };

    const sortedOverall = [...group].sort((a, b) => {
      if (isFixedRollGroup) {
        if (b.weapon.power !== a.weapon.power) return b.weapon.power - a.weapon.power;
        if (b.weapon.masterworked !== a.weapon.masterworked) return b.weapon.masterworked ? 1 : -1;
        if (b.weapon.locked !== a.weapon.locked) return b.weapon.locked ? 1 : -1;
        if (LOCATION_PRIORITY[b.weapon.location] !== LOCATION_PRIORITY[a.weapon.location]) {
          return LOCATION_PRIORITY[b.weapon.location] - LOCATION_PRIORITY[a.weapon.location];
        }
        return a.weapon.instanceId.localeCompare(b.weapon.instanceId);
      }
      const dualA = a.analysis.hasPveSynergy && a.analysis.hasPvpDuelling ? 15 : 0;
      const dualB = b.analysis.hasPveSynergy && b.analysis.hasPvpDuelling ? 15 : 0;
      const scoreA = Math.max(a.analysis.pveScore, a.analysis.pvpScore) + dualA;
      const scoreB = Math.max(b.analysis.pveScore, b.analysis.pvpScore) + dualB;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (b.weapon.weaponTier !== a.weapon.weaponTier) {
        return b.weapon.weaponTier - a.weapon.weaponTier;
      }
      if (b.weapon.crafted !== a.weapon.crafted) return b.weapon.crafted ? 1 : -1;
      if (b.weapon.masterworked !== a.weapon.masterworked) return b.weapon.masterworked ? 1 : -1;
      if (b.weapon.locked !== a.weapon.locked) return b.weapon.locked ? 1 : -1;
      if (LOCATION_PRIORITY[b.weapon.location] !== LOCATION_PRIORITY[a.weapon.location]) {
        return LOCATION_PRIORITY[b.weapon.location] - LOCATION_PRIORITY[a.weapon.location];
      }
      return a.weapon.instanceId.localeCompare(b.weapon.instanceId);
    });

    const bestPrimary = sortedOverall[0];
    const bestPvpCopy = effectiveOptions.keepSeparatePvpRoll
      ? [...group]
          .filter((g) => g.analysis.hasPvpDuelling)
          .sort((a, b) => b.analysis.pvpScore - a.analysis.pvpScore)[0]
      : undefined;

    const bestPveCopy = effectiveOptions.keepSeparatePvpRoll
      ? [...group]
          .filter((g) => g.analysis.hasPveSynergy)
          .sort((a, b) => b.analysis.pveScore - a.analysis.pveScore)[0]
      : undefined;

    const actualKeepers: Array<{ weapon: WeaponItem; analysis: ComboAnalysis }> = [bestPrimary];
    if (
      bestPvpCopy &&
      bestPvpCopy.weapon.instanceId !== bestPrimary.weapon.instanceId &&
      !bestPrimary.analysis.hasPvpDuelling &&
      (bestPvpCopy.weapon.crafted || bestPvpCopy.weapon.weaponTier >= effectiveOptions.minWeaponTier)
    ) {
      actualKeepers.push(bestPvpCopy);
    }
    if (
      bestPveCopy &&
      bestPveCopy.weapon.instanceId !== bestPrimary.weapon.instanceId &&
      !bestPrimary.analysis.hasPveSynergy &&
      (bestPveCopy.weapon.crafted || bestPveCopy.weapon.weaponTier >= effectiveOptions.minWeaponTier) &&
      !actualKeepers.some((k) => k.weapon.instanceId === bestPveCopy.weapon.instanceId)
    ) {
      actualKeepers.push(bestPveCopy);
    }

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

    const minGrade = effectiveOptions.minReviewGrade;

    for (const entry of group) {
      const { weapon, analysis } = entry;
      const activeScore =
        Math.max(analysis.pveScore, analysis.pvpScore) +
        (analysis.hasPveSynergy && analysis.hasPvpDuelling ? 15 : 0);
      const belowMinTier = !weapon.crafted && weapon.weaponTier < effectiveOptions.minWeaponTier;

      // Fixed-roll weapons (most Exotics & static Legendaries without perk variations)
      if (weapon.isFixedRoll) {
        const fixedScore = weapon.tierType === 'Exotic' ? 84 : 68;
        const fixedTags =
          weapon.tierType === 'Exotic'
            ? ['Exotic', 'Fixed Roll', 'Collections']
            : ['Fixed Roll', 'Collections'];

        if (groupSize === 1 || weapon.instanceId === bestPrimary.weapon.instanceId) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Fixed Roll)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              roleTags: fixedTags,
              coachHeadline:
                groupSize > 1
                  ? `Highest-Power copy of ${groupSize} (${weapon.power}). Fixed perks — keep one and buy back extras anytime from Collections in your Inventory.`
                  : 'Fixed perks with no random variations — keep it ready to equip, or dismantle for space and buy it back anytime from Collections in your Inventory.',
              coachDetails: [
                'Every copy of this weapon has the exact same perks.',
                'If you need Vault space later, you can dismantle it safely and reacquire it from Collections in your Inventory.',
                ...analysis.perkNotes,
              ],
              score: fixedScore,
            },
          });
        } else {
          const keeperLoc = formatWeaponLocation(bestPrimary.weapon);
          dominatedInGroup.push({
            instanceId: weapon.instanceId,
            name: weapon.name,
            weaponTier: weapon.weaponTier,
            location: formatWeaponLocation(weapon),
          });
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Duplicate — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: groupSize,
              betterCopyId: bestPrimary.weapon.instanceId,
              betterCopyName: bestPrimary.weapon.name,
              betterCopyLocation: keeperLoc,
              roleTags: ['Duplicate', 'Collections'],
              coachHeadline: `Duplicate fixed-roll copy — identical perks to your ${bestPrimary.weapon.name} (${keeperLoc}).`,
              coachDetails: [
                'Every copy of this weapon drops with the exact same perks.',
                'Extra copies are safe to dismantle; you can always buy it back from Collections in your Inventory.',
                ...analysis.perkNotes,
              ],
              cleanupReasons: [
                `Identical fixed perks to ${bestPrimary.weapon.name} (${keeperLoc}) — reacquirable from Collections in your Inventory`,
              ],
              score: Math.max(40, fixedScore - 20),
            },
          });
        }
        continue;
      }

      // Single copy (not a duplicate)
      if (groupSize === 1) {
        if (belowMinTier && !analysis.hasPveSynergy && !analysis.hasPvpDuelling && !analysis.hasCommunityMatch) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Needs Review',
              verdictCategory: 'review',
              duplicateGroupSize: 1,
              bestCommunityMatch: analysis.bestCommunityMatch,
              roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Lower Tier Singleton'],
              coachHeadline: `Tier ${weapon.weaponTier} roll (below Tier ${effectiveOptions.minWeaponTier}), but only copy in your vault — keep until a better roll drops.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
          continue;
        }

        if (analysis.hasMultiPerkCompression) {
          const roleNote =
            analysis.hasPveSynergy && analysis.hasPvpDuelling
              ? `Covers both PvE (${analysis.bestPveLabel}) & PvP (${analysis.bestPvpLabel})`
              : `Highlight combo: ${analysis.bestPveLabel || analysis.bestPvpLabel}`;
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Multi-Perk Compression)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPveLabel ?? analysis.bestPvpLabel,
              bestCommunityMatch: analysis.bestCommunityMatch,
              roleTags: analysis.roleTags,
              coachHeadline: analysis.hasCommunityMatch
                ? `Tier ${weapon.weaponTier} multi-perk community roll compresses multiple meta options into one slot.`
                : `Tier ${weapon.weaponTier} multi-perk drop compresses multiple rolls into one vault slot.`,
              coachDetails: [`${roleNote}.`, ...analysis.perkNotes],
              score: activeScore,
            },
          });
        } else if (analysis.hasCommunityMatch) {
          const cm = analysis.bestCommunityMatch!;
          const comboText = analysis.bestPveLabel ?? analysis.bestPvpLabel ?? cm.matchedPerks.join(' + ');
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: analysis.hasStrongCommunityGodRoll
                ? 'Keep (Community God Roll)'
                : analysis.communityPvp && !analysis.communityPve
                  ? 'PvP Roll'
                  : 'Keep (Strong Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: comboText || undefined,
              bestCommunityMatch: cm,
              roleTags: analysis.roleTags,
              coachHeadline: analysis.hasStrongCommunityGodRoll
                ? `Matches DIM Community Wishlist (${comboText || weapon.name}).`
                : `Listed in DIM Community Wishlist (${comboText || weapon.name}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy && analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Strong Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Versatile roll — strong for PvE (${analysis.bestPveLabel}) and PvP (${analysis.bestPvpLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Strong Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Strong PvE synergy roll (${analysis.bestPveLabel}) — reliable workhorse.`,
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
              duplicateGroupSize: 1,
              bestComboLabel: analysis.bestPvpLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Strong PvP duelling roll (${analysis.bestPvpLabel}) — built for consistency & range.`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (effectiveOptions.shardNeedsReview) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Off-Meta — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: 1,
              roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Off-Meta / Niche'],
              coachHeadline: 'Off-meta singleton flagged for cleanup (no community wishlist match or meta perk synergy).',
              coachDetails: analysis.perkNotes,
              cleanupReasons: ['No community wishlist or meta perk synergy ("Flag Off-Meta Singletons" enabled)'],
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
              coachHeadline: 'Only copy in your vault — not on community wishlists yet, so kept safely out of Dismantle.',
              coachDetails: [
                'Keep until you find a community-rated roll or test whether this combo fits a specific build.',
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
          const roleNote =
            analysis.hasPveSynergy && analysis.hasPvpDuelling
              ? `Covers PvE (${analysis.bestPveLabel}) & PvP (${analysis.bestPvpLabel})`
              : `Top combo: ${analysis.bestPveLabel ?? analysis.bestPvpLabel}`;
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Multi-Perk Compression)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPveLabel ?? analysis.bestPvpLabel,
              bestCommunityMatch: analysis.bestCommunityMatch,
              roleTags: analysis.roleTags,
              coachHeadline: `Best of ${groupSize} ${effectiveOptions.groupBy === 'archetype_element' ? `${weapon.damageType} ${weapon.weaponType}s` : 'copies'} — Tier ${weapon.weaponTier} multi-perk roll replaces redundant duplicates.`,
              coachDetails: [`${roleNote}.`, ...analysis.perkNotes],
              score: activeScore,
            },
          });
        } else if (analysis.hasCommunityMatch) {
          const cm = analysis.bestCommunityMatch!;
          const comboText = analysis.bestPveLabel ?? analysis.bestPvpLabel ?? cm.matchedPerks.join(' + ');
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: analysis.hasStrongCommunityGodRoll
                ? 'Keep (Community God Roll)'
                : analysis.communityPvp && !analysis.communityPve
                  ? 'PvP Roll'
                  : 'Keep (Strong Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: comboText || undefined,
              bestCommunityMatch: cm,
              roleTags: analysis.roleTags,
              coachHeadline: analysis.hasStrongCommunityGodRoll
                ? `Best copy of ${groupSize} — matches DIM Community Wishlist (${comboText || weapon.name}).`
                : `Best copy of ${groupSize} — listed on DIM Community Wishlist (${comboText || weapon.name}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy && analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Strong Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: analysis.bestPveLabel,
              roleTags: analysis.roleTags,
              coachHeadline: `Best copy of ${groupSize} — works for PvE (${analysis.bestPveLabel}) & PvP (${analysis.bestPvpLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (Strong Synergy)',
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
              coachHeadline: `Best PvP duelling roll out of ${groupSize} (${analysis.bestPvpLabel}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (effectiveOptions.shardNeedsReview) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Off-Meta — Safe to Shard',
              verdictCategory: 'shard',
              duplicateGroupSize: groupSize,
              roleTags: ['Off-Meta Best Copy'],
              coachHeadline: 'Highest-scoring copy in group, but flagged because it lacks community or meta synergy.',
              coachDetails: analysis.perkNotes,
              cleanupReasons: ['No community wishlist or meta synergy ("Flag Off-Meta Singletons" enabled)'],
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
              coachHeadline: `Highest-scoring copy of ${groupSize}, though none match community wishlists or top synergies yet.`,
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
            bestCommunityMatch: analysis.bestCommunityMatch,
            roleTags: analysis.roleTags,
            coachHeadline: analysis.hasCommunityMatch
              ? `Community-rated Crucible roll (${analysis.bestPvpLabel}) — keep alongside your PvE copy.`
              : `Dedicated Crucible roll (${analysis.bestPvpLabel}) — keep alongside your PvE copy.`,
            coachDetails: analysis.perkNotes,
            score: activeScore,
          },
        });
      } else if (isSeparatePveKeeper && !belowMinTier) {
        groupDrafts.push({
          entry,
          evaluated: {
            ...weapon,
            verdict: analysis.hasStrongCommunityGodRoll
              ? 'Keep (Community God Roll)'
              : 'Keep (Strong Synergy)',
            verdictCategory: 'keep',
            duplicateGroupSize: groupSize,
            bestComboLabel: analysis.bestPveLabel,
            bestCommunityMatch: analysis.bestCommunityMatch,
            roleTags: analysis.roleTags,
            coachHeadline: analysis.hasCommunityMatch
              ? `Community-rated PvE roll (${analysis.bestPveLabel}) — keep alongside your PvP copy.`
              : `Dedicated PvE synergy roll (${analysis.bestPveLabel}) — keep alongside your PvP copy.`,
            coachDetails: analysis.perkNotes,
            score: activeScore,
          },
        });
      } else {
        // Non-primary duplicate copy: compare strictly against actualKeepers and enforce community rating threshold
        const peerKeepers = actualKeepers.filter((k) => k.weapon.instanceId !== weapon.instanceId);

        const exactKeeper = peerKeepers.find(
          (k) => k.weapon.weaponTier >= weapon.weaponTier && isSameFullRollPerks(weapon, k.weapon)
        );
        const coveringKeeper =
          exactKeeper ??
          peerKeepers.find(
            (k) => k.weapon.weaponTier >= weapon.weaponTier && isPerkSubset(weapon, k.weapon)
          );
        const lowerTierCoveringKeeper = !coveringKeeper
          ? peerKeepers.find(
              (k) => k.weapon.weaponTier < weapon.weaponTier && isPerkSubset(weapon, k.weapon)
            )
          : undefined;
        const sameTraitsKeeper =
          !coveringKeeper && !lowerTierCoveringKeeper
            ? peerKeepers.find((k) => hasSameTraits(weapon, k.weapon))
            : undefined;

        const referenceKeeper =
          exactKeeper ??
          coveringKeeper ??
          lowerTierCoveringKeeper ??
          sameTraitsKeeper ??
          bestPrimary;
        const refLocation = formatWeaponLocation(referenceKeeper.weapon);
        const refCombo =
          referenceKeeper.analysis.bestPveLabel ??
          referenceKeeper.analysis.bestPvpLabel ??
          'stronger perks';
        const ownComboLabel = analysis.bestPveLabel ?? analysis.bestPvpLabel;

        const meetsGradeThreshold = gradeMeetsThreshold(analysis.bestGrade, minGrade);
        const isStrictCoveredDuplicate = Boolean(exactKeeper || coveringKeeper);
        const higherTierThanKeeper = weapon.weaponTier > referenceKeeper.weapon.weaponTier;

        // Protect any non-strictly-covered roll whose popularity grade meets the threshold
        const shouldSendToReview =
          !isStrictCoveredDuplicate &&
          (meetsGradeThreshold ||
            (higherTierThanKeeper &&
              (analysis.hasPveSynergy || analysis.hasPvpDuelling || analysis.hasCommunityMatch)));

        if (shouldSendToReview) {
          const reviewHeadline = lowerTierCoveringKeeper
            ? `Tier ${weapon.weaponTier} roll (Grade ${analysis.bestGrade}) is higher tier than your Tier ${lowerTierCoveringKeeper.weapon.weaponTier} keeper (${formatWeaponLocation(lowerTierCoveringKeeper.weapon)}) — review before dismantling.`
            : sameTraitsKeeper
              ? `Grade ${analysis.bestGrade} roll (meets ${minGrade}+ threshold) with different barrel/mag options than your ${sameTraitsKeeper.weapon.name} (${formatWeaponLocation(sameTraitsKeeper.weapon)}).`
              : `Grade ${analysis.bestGrade} roll (meets ${minGrade}+ threshold) vs. your Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} (${referenceKeeper.analysis.bestGrade}, ${refLocation}) — review before dismantling.`;

          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Needs Review',
              verdictCategory: 'review',
              duplicateGroupSize: groupSize,
              betterCopyId: referenceKeeper.weapon.instanceId,
              betterCopyName: referenceKeeper.weapon.name,
              betterCopyLocation: refLocation,
              bestComboLabel: ownComboLabel,
              bestCommunityMatch: analysis.bestCommunityMatch,
              roleTags:
                analysis.roleTags.length > 0
                  ? analysis.roleTags
                  : [`Grade ${analysis.bestGrade} Roll`],
              coachHeadline: reviewHeadline,
              coachDetails: [
                `Best combo rated ${analysis.bestGrade} (${analysis.bestRollScore}/100), protected by your ${minGrade}+ review threshold.`,
                ...analysis.perkNotes,
              ],
              score: activeScore,
            },
          });
          continue;
        }

        if (referenceKeeper.weapon.instanceId === bestPrimary.weapon.instanceId) {
          dominatedInGroup.push({
            instanceId: weapon.instanceId,
            name: weapon.name,
            weaponTier: weapon.weaponTier,
            location: formatWeaponLocation(weapon),
          });
        }

        const reason = exactKeeper
          ? `Exact perk duplicate across all columns of Tier ${exactKeeper.weapon.weaponTier} ${exactKeeper.weapon.name} (${formatWeaponLocation(exactKeeper.weapon)})`
          : coveringKeeper
            ? `All barrels, mags, and traits already covered on your Tier ${coveringKeeper.weapon.weaponTier} ${coveringKeeper.weapon.name} (${formatWeaponLocation(coveringKeeper.weapon)})`
            : analysis.hasWishlistData
              ? `Best combo graded ${analysis.bestGrade} (below your ${minGrade} review threshold) vs. Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} (Grade ${referenceKeeper.analysis.bestGrade}, ${refLocation})`
              : sameTraitsKeeper
                ? `Same trait pair (${ownComboLabel || 'Col 3 + 4'}) with weaker barrel/magazine options than Tier ${sameTraitsKeeper.weapon.weaponTier} ${sameTraitsKeeper.weapon.name} (${formatWeaponLocation(sameTraitsKeeper.weapon)})`
                : analysis.hasCommunityTrashOnly
                  ? `Flagged as suboptimal in community wishlist compared to ${referenceKeeper.weapon.name}`
                  : effectiveOptions.groupBy === 'archetype_element'
                    ? `Graded ${analysis.bestGrade} in ${weapon.damageType} ${weapon.weaponType} pool — outclassed by Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} (Grade ${referenceKeeper.analysis.bestGrade})`
                    : `Graded ${analysis.bestGrade} (below ${minGrade} threshold) — outclassed by Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} in ${refLocation} (Grade ${referenceKeeper.analysis.bestGrade})`;

        const reasons = [reason];
        if (belowMinTier && referenceKeeper.weapon.weaponTier >= effectiveOptions.minWeaponTier) {
          reasons.push(`Lower Tier ${weapon.weaponTier} superseded by Tier ${referenceKeeper.weapon.weaponTier}`);
        }

        groupDrafts.push({
          entry,
          evaluated: {
            ...weapon,
            verdict: isStrictCoveredDuplicate
              ? 'Duplicate — Safe to Shard'
              : 'Outclassed Roll — Safe to Shard',
            verdictCategory: 'shard',
            duplicateGroupSize: groupSize,
            betterCopyId: referenceKeeper.weapon.instanceId,
            betterCopyName: referenceKeeper.weapon.name,
            betterCopyLocation: refLocation,
            roleTags:
              analysis.roleTags.length > 0
                ? analysis.roleTags
                : [isStrictCoveredDuplicate ? 'Redundant Duplicate' : 'Outclassed Roll'],
            coachHeadline: exactKeeper
              ? `Exact perk duplicate of your Tier ${exactKeeper.weapon.weaponTier} ${exactKeeper.weapon.name} (${formatWeaponLocation(exactKeeper.weapon)}).`
              : coveringKeeper
                ? `All barrels, mags, and traits already covered inside your Tier ${coveringKeeper.weapon.weaponTier} ${coveringKeeper.weapon.name} (${formatWeaponLocation(coveringKeeper.weapon)}).`
                : `Different perks rated ${analysis.bestGrade} (${analysis.bestRollScore}/100 < ${minGrade} threshold) — outclassed by your Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} (${referenceKeeper.analysis.bestGrade}, ${refLocation}).`,
            coachDetails: [
              exactKeeper
                ? `Identical perks across all columns to the copy kept in ${formatWeaponLocation(exactKeeper.weapon)}.`
                : coveringKeeper
                  ? `Your keeper in ${formatWeaponLocation(coveringKeeper.weapon)} already includes every selectable barrel, magazine, trait, and origin perk on this copy.`
                  : `Different perk roll rated ${analysis.bestGrade} (${analysis.bestRollScore}/100), below your ${minGrade} review threshold compared to ${refCombo}.`,
              ...analysis.perkNotes,
            ],
            cleanupReasons: reasons,
            score: activeScore,
          },
        });
      }
    }

    for (const draft of groupDrafts) {
      const combos = draft.entry.analysis.selectableCombos;
      const baseEval: EvaluatedWeapon = draft.evaluated.isFixedRoll
        ? {
            ...draft.evaluated,
            bestGrade: undefined,
            bestRollScore: undefined,
            scoreBreakdown: undefined,
            selectableCombos: undefined,
          }
        : {
            ...draft.evaluated,
            bestGrade: draft.entry.analysis.bestGrade,
            bestRollScore: draft.entry.analysis.bestRollScore,
            scoreBreakdown: draft.entry.analysis.scoreBreakdown,
            selectableCombos: combos.length > 0 ? combos : undefined,
          };
      if (draft.entry.weapon.instanceId === bestPrimary.weapon.instanceId && dominatedInGroup.length > 0) {
        results.push({
          ...baseEval,
          replacesItems: dominatedInGroup,
        });
      } else {
        results.push(baseEval);
      }
    }
  }

  return results;
}
