import type {
  CommunityRollMatch,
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
  plainEnglish: string;
}

const PERK_DB: Record<string, PerkMeta> = {
  // PvE Reload / Energy / Economy (Col 3 & Utility)
  outlaw: { roles: ['reload_energy'], plainEnglish: 'Precision kills grant lightning-fast reload speed.' },
  subsistence: { roles: ['reload_energy'], plainEnglish: 'Kills partially refill the magazine straight from reserves.' },
  'envious assassin': { roles: ['reload_energy'], plainEnglish: 'Kills with other weapons overflow this weapon’s magazine.' },
  'envious arsenal': { roles: ['reload_energy'], plainEnglish: 'Dealing damage with both other weapons reloads this gun from reserves.' },
  demolitionist: { roles: ['reload_energy'], plainEnglish: 'Kills recharge your grenade; throwing a grenade reloads this weapon.' },
  pugilist: { roles: ['reload_energy'], plainEnglish: 'Kills restore melee energy; melee hits grant bonus handling.' },
  strategist: { roles: ['reload_energy'], plainEnglish: 'Kills restore class ability energy; using class ability improves stability.' },
  wellspring: { roles: ['reload_energy'], plainEnglish: 'Kills generate energy for all uncharged abilities.' },
  'rapid hit': { roles: ['reload_energy', 'pvp_duel'], plainEnglish: 'Rapid precision hits stack stability and reload speed.' },
  reconstruction: { roles: ['reload_energy'], plainEnglish: 'Slowly auto-reloads up to double the magazine capacity over time.' },
  'auto-loading holster': { roles: ['reload_energy'], plainEnglish: 'Automatically reloads the weapon after a brief time stowed.' },
  'heal clip': { roles: ['reload_energy', 'meta_utility'], plainEnglish: 'Reloading shortly after a kill heals you and nearby allies with Cure.' },
  overflow: { roles: ['reload_energy'], plainEnglish: 'Picking up Special or Heavy ammo doubles the magazine size.' },
  'stats for all': { roles: ['reload_energy'], plainEnglish: 'Hitting 3 separate targets boosts handling, stability, range, and reload.' },
  'enlightened action': { roles: ['reload_energy'], plainEnglish: 'Dealing damage stacks faster reload speed and handling.' },
  'rewind rounds': { roles: ['reload_energy'], plainEnglish: 'Refills the magazine from reserves based on shots landed.' },
  'triple tap': { roles: ['reload_energy'], plainEnglish: 'Rapid precision hits return 1 round to the magazine for free.' },
  "fourth time's the charm": { roles: ['reload_energy'], plainEnglish: 'Four rapid precision hits refund 2 rounds straight to the magazine.' },
  rimestealer: { roles: ['reload_energy', 'meta_utility'], plainEnglish: 'Destroying Stasis crystals or frozen targets grants Frost Armor.' },
  'attritional orbs': { roles: ['reload_energy', 'meta_utility'], plainEnglish: 'Sustained weapon hits spawn an Orb of Power right at the target.' },
  'eddy current': { roles: ['reload_energy'], plainEnglish: 'Sprinting or being Amplified grants a massive reload and handling boost.' },
  'clown cartridge': { roles: ['reload_energy'], plainEnglish: 'Reloading randomly overflows the magazine up to 150% capacity.' },
  'ambitious assassin': { roles: ['reload_energy'], plainEnglish: 'Kills before reloading overflow the magazine based on rapid defeats.' },
  'feeding frenzy': { roles: ['reload_energy'], plainEnglish: 'Rapid kills stack progressively faster reload speeds.' },
  'field prep': { roles: ['reload_energy'], plainEnglish: 'Increases ammo reserves and grants lightning-fast reload while crouched.' },
  'air trigger': { roles: ['reload_energy'], plainEnglish: 'Increases ammo reserves and boosts reload speed while airborne.' },
  'impulse amplifier': { roles: ['reload_energy', 'pvp_duel'], plainEnglish: 'Massively increases projectile velocity and boosts reload speed.' },
  'lead from gold': { roles: ['reload_energy', 'meta_utility'], plainEnglish: 'Picking up Heavy ammo also grants ammo for this weapon.' },
  'shoot to loot': { roles: ['meta_utility'], plainEnglish: 'Shooting ammo bricks or Orbs of Power picks them up and reloads stowed guns.' },
  discord: { roles: ['reload_energy', 'pvp_duel'], plainEnglish: 'Final blows with other guns refund ammo and grant ADS/accuracy bonuses.' },
  deconstruct: { roles: ['reload_energy', 'damage_verb'], plainEnglish: 'Sustained hits refund ammo from thin air and deal bonus construct damage.' },
  'loose change': { roles: ['reload_energy'], plainEnglish: 'Applying an elemental debuff boosts reload speed and aim assist.' },
  slice: { roles: ['meta_utility', 'pvp_duel'], plainEnglish: 'Casting your class ability lets hits sever targets, cutting their damage.' },
  'repulsor brace': { roles: ['meta_utility'], plainEnglish: 'Defeating Void-debuffed targets grants a protective Void Overshield.' },
  'threat detector': { roles: ['reload_energy', 'pvp_duel'], plainEnglish: 'Boosts reload, stability, and handling when enemies are nearby.' },
  'grave robber': { roles: ['reload_energy'], plainEnglish: 'Melee kills fully reload this weapon straight from reserves.' },
  unrelenting: { roles: ['meta_utility'], plainEnglish: 'Rapid kills trigger health regeneration.' },
  'beacon rounds': { roles: ['reload_energy'], plainEnglish: 'Kills cause projectiles to track targets aggressively.' },
  'recycled energy': { roles: ['reload_energy'], plainEnglish: 'Reloading after kills refunds energy to your lowest-charged ability.' },
  'relentless strikes': { roles: ['reload_energy'], plainEnglish: 'Three rapid light Sword hits refund 1 Sword ammo.' },
  'tireless blade': { roles: ['reload_energy'], plainEnglish: 'Powered Sword kills refund 1 Sword ammo.' },
  'danger zone': { roles: ['reload_energy'], plainEnglish: 'Being surrounded widens blast radius and lowers self-damage.' },
  'compulsive reloader': { roles: ['reload_energy'], plainEnglish: 'Grants fast reload speed near the top of the magazine (synergizes with Chill Clip/Reservoir Burst).' },

  // PvE Damage / Subclass Verb / Endgame DPS
  'bait and switch': { roles: ['damage_verb'], plainEnglish: 'Hit a target with all 3 weapons to gain a massive +30% boss damage boost.' },
  frenzy: { roles: ['damage_verb', 'reload_energy'], plainEnglish: 'Stay in combat for 12s to gain +15% damage plus maxed reload and handling.' },
  'one for all': { roles: ['damage_verb'], plainEnglish: 'Hitting 3 separate enemies grants +35% weapon damage for 10 seconds.' },
  incandescent: { roles: ['damage_verb'], plainEnglish: 'Solar kills spread Scorch to nearby enemies, triggering Ignitions.' },
  'destabilizing rounds': { roles: ['damage_verb'], plainEnglish: 'Void kills pulse Volatile onto nearby targets for chain explosions.' },
  'jolting feedback': { roles: ['damage_verb'], plainEnglish: 'Sustained hits automatically apply Arc Jolt without needing a reload.' },
  voltshot: { roles: ['damage_verb'], plainEnglish: 'Reloading after a kill charges your next shot with Arc Jolt.' },
  hatchling: { roles: ['damage_verb'], plainEnglish: 'Precision kills or rapid hits spawn Strand Threadlings to seek enemies.' },
  headstone: { roles: ['damage_verb'], plainEnglish: 'Precision kills spawn a Stasis crystal for shatter damage and cooldowns.' },
  'kill clip': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Reloading after a kill grants +25% weapon damage.' },
  'multikill clip': { roles: ['damage_verb'], plainEnglish: 'Reloading after rapid kills stacks up to +50% weapon damage.' },
  rampage: { roles: ['damage_verb'], plainEnglish: 'Rapid kills stack up to +33% weapon damage.' },
  surrounded: { roles: ['damage_verb'], plainEnglish: 'Grants +40% damage when 3 or more enemies are close by.' },
  'precision instrument': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Sustained hits stack precision damage up to +25% on bosses and tighten PvP TTK.' },
  'explosive payload': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Splits damage into an AoE blast with reduced falloff and strong PvP flinch.' },
  'kinetic tremors': { roles: ['damage_verb'], plainEnglish: 'Sustained Kinetic hits emit damaging shockwaves around the target.' },
  'chill clip': { roles: ['damage_verb', 'meta_utility'], plainEnglish: 'Top-half magazine direct hits apply Stasis Slow and freeze Champions.' },
  'master of arms': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Kills with any weapon grant a quick +15% damage buff.' },
  'vorpal weapon': { roles: ['damage_verb'], plainEnglish: 'Permanent bonus damage against bosses, vehicles, and Champions.' },
  'desperate measures': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Weapon or ability kills stack up to +30% bonus weapon damage.' },
  'chaos reshaped': { roles: ['damage_verb'], plainEnglish: 'Staying in combat grants up to +35% damage and periodic healing pulses.' },
  'rolling storm': { roles: ['damage_verb'], plainEnglish: 'Final blows build Bolt Charge stacks for explosive Arc lightning strikes.' },
  'elemental honing': { roles: ['damage_verb'], plainEnglish: 'Dealing multiple elemental damage types stacks high bonus weapon damage.' },
  'explosive light': { roles: ['damage_verb'], plainEnglish: 'Picking up Orbs of Power charges massive +25% Rocket/GL blast damage.' },
  bipod: { roles: ['damage_verb', 'reload_energy'], plainEnglish: 'Doubles Rocket magazine and boosts reserves for sustained burst rotations.' },
  'cascade point': { roles: ['damage_verb'], plainEnglish: 'Precision hits or kills with another weapon massively boost fire rate.' },
  'controlled burst': { roles: ['damage_verb'], plainEnglish: 'Landing every Fusion bolt grants +20% damage and faster charge time.' },
  'reservoir burst': { roles: ['damage_verb'], plainEnglish: 'Full-battery Fusion shots deal +25% damage and explode defeated enemies.' },
  'chain reaction': { roles: ['damage_verb'], plainEnglish: 'Final blows create elemental AoE explosions for rapid add-clear.' },
  firefly: { roles: ['damage_verb', 'reload_energy'], plainEnglish: 'Precision kills trigger Solar explosions and grant faster reload speed.' },
  dragonfly: { roles: ['damage_verb'], plainEnglish: 'Precision kills trigger matching elemental AoE explosions.' },
  'golden tricorn': { roles: ['damage_verb'], plainEnglish: 'Matching ability kills after a weapon kill grant a +50% damage buff.' },
  'adrenaline junkie': { roles: ['damage_verb'], plainEnglish: 'Weapon or grenade kills stack up to +33% damage and handling.' },
  swashbuckler: { roles: ['damage_verb'], plainEnglish: 'Melee kills immediately max out a +33% weapon damage bonus.' },
  'one-two punch': { roles: ['damage_verb', 'meta_utility'], plainEnglish: 'Landing all Shotgun pellets massively multiplies your next melee hit.' },
  'trench barrel': { roles: ['damage_verb'], plainEnglish: 'Melee hits boost Shotgun damage by +50% for the next 3 shots.' },
  'close to melee': { roles: ['damage_verb'], plainEnglish: 'Glaive projectile kills boost Glaive melee damage by +30%.' },
  'firing line': { roles: ['damage_verb'], plainEnglish: 'Standing near allies boosts precision boss damage by +20%.' },
  'focused fury': { roles: ['damage_verb'], plainEnglish: 'Landing half the mag as precision hits grants +20% damage.' },
  'high ground': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Damaging targets from elevation or rapid kills grants up to +25% damage.' },
  'sword logic': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Kills grant escalating damage up to +50% against tougher enemies.' },
  'paracausal affinity': { roles: ['damage_verb'], plainEnglish: 'Matching Light or Darkness kills grant +20% damage.' },
  'collective action': { roles: ['damage_verb'], plainEnglish: 'Collecting elemental pickups grants +20% weapon damage.' },
  redirection: { roles: ['damage_verb'], plainEnglish: 'Hits on minor enemies stack massive bonus damage against majors and bosses.' },
  'withering gaze': { roles: ['damage_verb', 'meta_utility'], plainEnglish: 'Aiming briefly lets your next shot apply Void Weaken (+15% debuff).' },
  'detonator beam': { roles: ['damage_verb'], plainEnglish: 'Sustained Trace Rifle hits build up an explosive AoE detonation.' },
  onslaught: { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Final blows ramp up fire rate and reload speed.' },
  desperado: { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Reloading after a precision kill dramatically boosts Pulse Rifle fire rate.' },
  'whirlwind blade': { roles: ['damage_verb'], plainEnglish: 'Consecutive Sword strikes stack up to +30% boss damage.' },
  'eager edge': { roles: ['meta_utility'], plainEnglish: 'Grants massive Sword lunge distance right after drawing — top movement utility.' },
  'crystalline corpsebloom': { roles: ['damage_verb'], plainEnglish: 'Rapid precision or Stasis kills sprout damaging Stasis crystals.' },
  'burning ambition': { roles: ['damage_verb'], plainEnglish: 'Sustained hits build Scorch onto tougher targets for Ignitions.' },
  tear: { roles: ['damage_verb', 'meta_utility'], plainEnglish: 'Precision kills emit a Strand Sever pulse to weaken nearby enemies.' },

  // PvP Duelling & Consistency
  'keep away': { roles: ['pvp_duel', 'reload_energy'], plainEnglish: 'When no enemies are within 15m, grants +10 Range and faster reload.' },
  'lone wolf': { roles: ['pvp_duel'], plainEnglish: 'Boosts aim assist and Airborne Effectiveness; doubles when away from allies.' },
  'zen moment': { roles: ['pvp_duel'], plainEnglish: 'Landing hits removes recoil and drastically cuts incoming flinch in duels.' },
  'moving target': { roles: ['pvp_duel'], plainEnglish: 'Boosts aim assist and strafe speed while aiming down sights.' },
  'opening shot': { roles: ['pvp_duel'], plainEnglish: 'Greatly increases range and accuracy on the opening shot of a duel.' },
  'eye of the storm': { roles: ['pvp_duel'], plainEnglish: 'Boosts accuracy and handling as your health gets lower mid-gunfight.' },
  headseeker: { roles: ['pvp_duel'], plainEnglish: 'Body shots increase precision damage and aim assist on the rest of the burst.' },
  'snapshot sights': { roles: ['pvp_duel'], plainEnglish: 'Near-instant Aim Down Sights speed for snappy Crucible picks.' },
  slideways: { roles: ['pvp_duel', 'reload_energy'], plainEnglish: 'Sliding partially reloads and boosts stability and handling.' },
  slideshot: { roles: ['pvp_duel', 'reload_energy'], plainEnglish: 'Sliding reloads and grants a big burst of range and stability.' },
  'dynamic sway reduction': { roles: ['pvp_duel'], plainEnglish: 'Continuously tightens accuracy and stability while holding the trigger.' },
  rangefinder: { roles: ['pvp_duel'], plainEnglish: 'Increases zoom velocity and aim-assist falloff distance.' },
  'closing time': { roles: ['pvp_duel'], plainEnglish: 'Bottom half of the magazine gains massive range, accuracy, and handling.' },
  'target lock': { roles: ['pvp_duel', 'damage_verb'], plainEnglish: 'Staying on target increases damage to tighten TTK and melt tougher targets.' },
  'tap the trigger': { roles: ['pvp_duel'], plainEnglish: 'Grants huge stability and accuracy on the initial trigger pull.' },
  'to the pain': { roles: ['pvp_duel'], plainEnglish: 'Taking damage builds handling and aim assist until stowed.' },
  'fragile focus': { roles: ['pvp_duel'], plainEnglish: 'Grants +20 Range until your shields break.' },
  encore: { roles: ['pvp_duel'], plainEnglish: 'Kills boost range, stability, and accuracy for follow-up duels.' },
  'perpetual motion': { roles: ['pvp_duel', 'reload_energy'], plainEnglish: 'Moving steadily grants bonus stability, handling, and reload speed.' },
  'elemental capacitor': { roles: ['pvp_duel'], plainEnglish: 'Passively grants huge stability, handling, or reload based on your equipped Super.' },
  quickdraw: { roles: ['pvp_duel'], plainEnglish: 'Near-instant weapon ready speed for cleanups and shotgun swaps.' },
  'heating up': { roles: ['pvp_duel'], plainEnglish: 'Final blows sharpen accuracy and vertical recoil control.' },
  'tunnel vision': { roles: ['pvp_duel'], plainEnglish: 'Reloading after a kill boosts aim assist and ADS speed.' },
  'killing wind': { roles: ['pvp_duel'], plainEnglish: 'Kills grant bonus mobility, range, and handling.' },
  'under pressure': { roles: ['pvp_duel'], plainEnglish: 'Bottom half of the magazine gains massive accuracy and stability.' },
  'firmly planted': { roles: ['pvp_duel'], plainEnglish: 'Crouching dramatically improves accuracy, stability, and handling.' },
  'offhand strike': { roles: ['pvp_duel'], plainEnglish: 'Final blows massively boost hip-fire range and accuracy.' },
  'iron grip': { roles: ['pvp_duel'], plainEnglish: 'Grants +20 Stability at the cost of reload speed.' },
  'iron reach': { roles: ['pvp_duel'], plainEnglish: 'Grants +20 Range at the cost of stability.' },
  'box breathing': { roles: ['pvp_duel'], plainEnglish: 'Aiming briefly boosts precision damage to enable lethal Scout TTKs.' },
  adagio: { roles: ['pvp_duel', 'damage_verb'], plainEnglish: 'Kills lower fire rate while boosting weapon damage and range.' },
  'no distractions': { roles: ['pvp_duel'], plainEnglish: 'Aiming briefly cuts incoming flinch on Snipers and Scouts.' },
  'high-impact reserves': { roles: ['pvp_duel', 'damage_verb'], plainEnglish: 'Rounds at the bottom of the magazine deal increased damage.' },
  "archer's tempo": { roles: ['reload_energy', 'pvp_duel'], plainEnglish: 'Precision Bow hits dramatically speed up draw time.' },
  'successful warm-up': { roles: ['damage_verb', 'pvp_duel'], plainEnglish: 'Kills speed up Bow draw time or Fusion charge time.' },
  surplus: { roles: ['pvp_duel', 'reload_energy'], plainEnglish: 'Charged abilities boost handling, stability, and reload speed.' },
  'barrel constrictor': { roles: ['pvp_duel'], plainEnglish: 'Final blows tighten Shotgun pellet spread for deeper OHK range.' },
};

// Iconic cross-column or buildcraft combos that don't strictly follow Reload+Damage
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
  'pugilist|one-two punch',
  'pugilist|swashbuckler',
  'grave robber|one-two punch',
  'grave robber|trench barrel',
  'threat detector|surrounded',
  'threat detector|trench barrel',
  'threat detector|one-two punch',
  'threat detector|incandescent',
  'reconstruction|chill clip',
  'envious assassin|chill clip',
  'auto-loading holster|chill clip',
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
]);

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

function scoreSupportChoice(name: string, role: 'pve' | 'pvp'): number {
  const entry = SUPPORT_PERK_SCORES[normalizePerk(name)];
  return entry ? entry[role] : 1;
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

function pickBestSupportName(
  perks: Array<{ name: string; isActive?: boolean }>,
  preferredMatchedNorms: Set<string>,
  role: 'pve' | 'pvp'
): string | undefined {
  if (perks.length === 0) return undefined;
  const matched = perks.find((p) => preferredMatchedNorms.has(normalizePerk(p.name)));
  if (matched) return matched.name;
  const sorted = [...perks].sort((a, b) => {
    const scoreDiff = scoreSupportChoice(b.name, role) - scoreSupportChoice(a.name, role);
    if (scoreDiff !== 0) return scoreDiff;
    return (b.isActive ? 1 : 0) - (a.isActive ? 1 : 0);
  });
  return sorted[0]?.name;
}

function lookupPerk(name: string): PerkMeta | undefined {
  return PERK_DB[normalizePerk(name)];
}

function hasRole(meta: PerkMeta | undefined, role: PerkRole): boolean {
  return meta ? meta.roles.includes(role) : false;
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
  hasCommunityTrashOnly: boolean;
  hasWishlistData: boolean;
  bestCommunitySharePct?: number;
  bestGrade: RollGrade;
  bestRollScore: number;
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
  groupPerkCounts?: Record<string, number>
): ComboAnalysis {
  const c3 = weapon.column3Perks;
  const c4 = weapon.column4Perks;
  const isSword = weapon.weaponType.toLowerCase().includes('sword');

  let bestPveScore = 0;
  let bestPveLabel: string | undefined;
  let bestPvpScore = 0;
  let bestPvpLabel: string | undefined;

  let pveCombosCount = 0;
  let pvpCombosCount = 0;
  let hasMetaUtility = false;

  for (const p3 of c3) {
    const n3 = normalizePerk(p3.name);
    const m3 = lookupPerk(p3.name);
    for (const p4 of c4) {
      const n4 = normalizePerk(p4.name);
      const m4 = lookupPerk(p4.name);
      const pairKey = `${n3}|${n4}`;
      const reversePairKey = `${n4}|${n3}`;
      const isNamedMetaPair = META_COMBO_PAIRS.has(pairKey) || META_COMBO_PAIRS.has(reversePairKey);

      let pvePts = 0;
      if (isNamedMetaPair) {
        pvePts = 97;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb')) {
        pvePts = 95;
        pveCombosCount++;
      } else if (hasRole(m3, 'meta_utility') && hasRole(m4, 'damage_verb')) {
        pvePts = 92;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (hasRole(m3, 'reload_energy') && hasRole(m4, 'meta_utility')) {
        pvePts = 90;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (isSword && (n3 === 'eager edge' || n4 === 'eager edge')) {
        pvePts = 94;
        pveCombosCount++;
        hasMetaUtility = true;
      } else if (hasRole(m3, 'reload_energy') || hasRole(m4, 'damage_verb') || hasRole(m3, 'meta_utility') || hasRole(m4, 'meta_utility')) {
        pvePts = 55;
      }

      if (pvePts > bestPveScore) {
        bestPveScore = pvePts;
        bestPveLabel = `${p3.name} + ${p4.name}`;
      }

      let pvpPts = 0;
      if (hasRole(m3, 'pvp_duel') && hasRole(m4, 'pvp_duel')) {
        pvpPts = 92;
        pvpCombosCount++;
      } else if (hasRole(m3, 'pvp_duel') || hasRole(m4, 'pvp_duel')) {
        pvpPts = 50;
      }

      if (pvpPts > bestPvpScore) {
        bestPvpScore = pvpPts;
        bestPvpLabel = `${p3.name} + ${p4.name}`;
      }
    }
  }

  // Community Wishlist signals (DIM voltron.txt)
  const rawCommunity = useCommunityWishlist ? weapon.communityMatches ?? [] : [];
  const goodCommunity = rawCommunity.filter((m) => m.matchType === 'exact' || m.matchType === 'traits');
  const trashCommunity = rawCommunity.filter((m) => m.matchType === 'trash');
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
  let communityPveBonus = 0;
  let communityPvpBonus = 0;

  for (const cm of goodCommunity) {
    const pts = cm.matchType === 'exact' ? 125 : 105;
    if (isCommunityPvpMatch(cm)) {
      communityPvp = true;
      communityPvpBonus = Math.max(communityPvpBonus, pts);
    }
    if (isCommunityPveMatch(cm)) {
      communityPve = true;
      communityPveBonus = Math.max(communityPveBonus, pts);
    }
  }

  const barrels = getColumnPerks(weapon, 'barrel');
  const magazines = getColumnPerks(weapon, 'magazine');
  const origins = getColumnPerks(weapon, 'origin');

  const pveBarrelBest = barrels.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pve')), 0);
  const pveMagBest = magazines.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pve')), 0);
  const pvpBarrelBest = barrels.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pvp')), 0);
  const pvpMagBest = magazines.reduce((max, p) => Math.max(max, scoreSupportChoice(p.name, 'pvp')), 0);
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
  if (hasCommunityMatch) {
    roleTags.push(hasExactCommunityMatch ? 'Community God Roll' : 'Community Roll (Traits)');
    for (const tag of bestCommunityMatch?.tags ?? []) {
      if (!roleTags.includes(tag) && roleTags.length < 4) {
        roleTags.push(tag);
      }
    }
  }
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
  if (hasMultiPerkCompression) {
    roleTags.push(`Tier ${weapon.weaponTier} Multi-Perk`);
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

  // Build per-combo insights across ALL selectable Column 3 x Column 4 pairs with Light.gg-style F- to S+ grading
  const selectableCombos: SelectableComboInsight[] = [];
  const seenComboKeys = new Set<string>();
  const resolvedTopComboRules = useCommunityWishlist
    ? weapon.wishlistTopComboRules ??
      (groupTopComboRules > 0
        ? groupTopComboRules
        : resolvedTotalRules > 0
          ? Math.max(1, Math.round(resolvedTotalRules * 0.14))
          : 0)
    : 0;
  const resolvedPerkCounts = useCommunityWishlist
    ? weapon.wishlistPerkCounts ?? groupPerkCounts ?? {}
    : {};

  for (const p3 of c3) {
    const n3 = normalizePerk(p3.name);
    const m3 = lookupPerk(p3.name);
    for (const p4 of c4) {
      const n4 = normalizePerk(p4.name);
      const m4 = lookupPerk(p4.name);
      const comboKey = `${n3}|${n4}`;
      if (seenComboKeys.has(comboKey)) continue;
      seenComboKeys.add(comboKey);

      const pairKey = `${n3}|${n4}`;
      const reversePairKey = `${n4}|${n3}`;
      const isNamedMetaPair = META_COMBO_PAIRS.has(pairKey) || META_COMBO_PAIRS.has(reversePairKey);
      const isPvePair =
        isNamedMetaPair ||
        (hasRole(m3, 'reload_energy') && hasRole(m4, 'damage_verb')) ||
        (hasRole(m3, 'meta_utility') && hasRole(m4, 'damage_verb')) ||
        (hasRole(m3, 'reload_energy') && hasRole(m4, 'meta_utility')) ||
        (isSword && (n3 === 'eager edge' || n4 === 'eager edge'));
      const isPvpPair = hasRole(m3, 'pvp_duel') && hasRole(m4, 'pvp_duel');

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

      const cmPve = matchingCommunity.some(isCommunityPveMatch);
      const cmPvp = matchingCommunity.some(isCommunityPvpMatch);
      const hasPve = isPvePair || cmPve;
      const hasPvp = isPvpPair || cmPvp;

      const role: SelectableComboInsight['role'] =
        hasPve && hasPvp
          ? 'PvE + PvP'
          : hasPvp || hasRole(m3, 'pvp_duel') || hasRole(m4, 'pvp_duel')
            ? 'PvP'
            : hasRole(m3, 'meta_utility') || hasRole(m4, 'meta_utility')
              ? 'Buildcraft'
              : 'PvE';

      const exactCm = matchingCommunity.find((cm) => cm.matchType === 'exact');
      const topCm = [...matchingCommunity].sort((a, b) => {
        if (a.matchType !== b.matchType) return a.matchType === 'exact' ? -1 : 1;
        return (b.wishlistSharePct ?? 0) - (a.wishlistSharePct ?? 0);
      })[0];

      const preferredMatchedNorms = new Set<string>(
        (exactCm ?? topCm)?.matchedPerks.map(normalizePerk) ?? []
      );
      const roleKey: 'pve' | 'pvp' = hasPvp && !hasPve ? 'pvp' : 'pve';

      const barrelName = pickBestSupportName(barrels, preferredMatchedNorms, roleKey);
      const magName = pickBestSupportName(magazines, preferredMatchedNorms, roleKey);
      const originName = pickBestSupportName(origins, preferredMatchedNorms, roleKey);

      const matchScope: SelectableComboInsight['matchScope'] = exactCm
        ? 'full_roll'
        : matchingCommunity.length > 0
          ? 'traits_only'
          : 'synergy_only';

      const tags: string[] = [];
      for (const cm of matchingCommunity) {
        for (const t of cm.tags) {
          if (!tags.includes(t) && tags.length < 3) tags.push(t);
        }
      }

      const sharePct =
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
          ? Math.max(1, Math.round(((sharePct ?? 10) / 100) * resolvedTotalRules))
          : 0);

      const barrelScore = barrelName ? scoreSupportChoice(barrelName, roleKey) : 1;
      const magScore = magName ? scoreSupportChoice(magName, roleKey) : 1;
      const supportRatio = Math.min(1, (barrelScore + magScore) / 16);

      // Compute 0-100 Popularity & Quality Roll Score -> F- .. S+
      let rollScore = 10;
      if (resolvedTotalRules > 0) {
        const c3Pop = (resolvedPerkCounts[n3] ?? 0) / resolvedTotalRules;
        const c4Pop = (resolvedPerkCounts[n4] ?? 0) / resolvedTotalRules;
        const barrelPop = barrelName ? (resolvedPerkCounts[normalizePerk(barrelName)] ?? 0) / resolvedTotalRules : 0;
        const magPop = magName ? (resolvedPerkCounts[normalizePerk(magName)] ?? 0) / resolvedTotalRules : 0;

        if (matchingCommunity.length > 0 && matchCount > 0) {
          const peakDenominator = Math.max(1, resolvedTopComboRules, matchCount);
          const peakRatio = Math.min(1, matchCount / peakDenominator);
          const baseCommunity = 62 + Math.round(Math.pow(peakRatio, 0.72) * 30);
          const supportBonus = exactCm
            ? 8
            : Math.min(7, Math.round(supportRatio * 5 + Math.min(1, (barrelPop + magPop) * 1.5) * 2.5));
          const dualBonus = hasPve && hasPvp ? 2 : 0;
          rollScore = Math.min(100, baseCommunity + supportBonus + dualBonus);
        } else if (matchingTrash) {
          rollScore = 8;
        } else if (isPvePair || isPvpPair) {
          const popBonus = Math.round(Math.min(1, c3Pop + c4Pop) * 12);
          rollScore = Math.min(67, 50 + popBonus + Math.round(supportRatio * 5));
        } else {
          const popPts = Math.min(26, Math.round((c3Pop + c4Pop) * 32));
          const perkMerit = (m3 ? 8 : 0) + (m4 ? 8 : 0);
          const suppPts = Math.round(supportRatio * 8);
          rollScore = Math.min(49, Math.max(4, popPts + perkMerit + suppPts));
        }
      } else {
        if (isNamedMetaPair) {
          rollScore = Math.min(96, 83 + Math.round(supportRatio * 12));
        } else if (isPvePair || isPvpPair) {
          rollScore = Math.min(89, 75 + Math.round(supportRatio * 12));
        } else if (m3 && m4) {
          rollScore = Math.min(61, 48 + Math.round(supportRatio * 10));
        } else if (m3 || m4) {
          rollScore = Math.min(42, 28 + Math.round(supportRatio * 10));
        } else {
          rollScore = Math.min(24, 10 + Math.round(supportRatio * 10));
        }
      }

      const rollGrade = scoreToRollGrade(rollScore);

      selectableCombos.push({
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
        communitySharePct: sharePct,
        matchingRuleCount:
          topCm?.matchingRuleCount ?? (matchingCommunity.length === 0 && resolvedTotalRules > 0 ? 0 : undefined),
        totalWeaponRules:
          topCm?.totalWeaponRules ?? (resolvedTotalRules > 0 ? resolvedTotalRules : undefined),
        isWishlistMatch: matchingCommunity.length > 0,
        tags,
      });
    }
  }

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

  const bestRollScore = selectableCombos[0]?.rollScore ?? (hasCommunityMatch ? 82 : 25);
  const bestGrade = scoreToRollGrade(bestRollScore);
  const viableCombosCount = selectableCombos.filter(
    (c) => c.isWishlistMatch || c.rollScore >= 56
  ).length;
  const multiComboBonus =
    viableCombosCount > 1 ? Math.min(20, (viableCombosCount - 1) * 8) : 0;

  return {
    hasPveSynergy: bestPveScore >= 90 || communityPve,
    hasPvpDuelling: bestPvpScore >= 90 || communityPvp,
    hasMetaUtility,
    hasMultiPerkCompression,
    hasCommunityMatch,
    hasExactCommunityMatch,
    hasCommunityTrashOnly,
    hasWishlistData,
    bestCommunitySharePct,
    bestGrade,
    bestRollScore,
    bestCommunityMatch,
    communityPve,
    communityPvp,
    pveScore: bestPveScore + communityPveBonus + pveSupportBonus + tierBonus + Math.round(bestRollScore * 0.45) + (hasMultiPerkCompression ? 25 : 0) + multiComboBonus,
    pvpScore: bestPvpScore + communityPvpBonus + pvpSupportBonus + tierBonus + Math.round(bestRollScore * 0.45) + (hasMultiPerkCompression ? 20 : 0) + multiComboBonus,
    bestPveLabel,
    bestPvpLabel,
    selectableCombos,
    roleTags,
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
  options: WeaponCleanupOptions = DEFAULT_WEAPON_CLEANUP_OPTIONS
): EvaluatedWeapon[] {
  const effectiveOptions: WeaponCleanupOptions = {
    ...DEFAULT_WEAPON_CLEANUP_OPTIONS,
    ...options,
  };

  // Share known wishlistTotalRules, topComboRules & perkCounts across sibling copies of the same weapon name
  const rulesByWeaponName = new Map<string, number>();
  const topComboByWeaponName = new Map<string, number>();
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
      effectiveOptions.groupBy === 'archetype_element'
        ? `${weapon.damageType.toLowerCase()}::${weapon.weaponType.toLowerCase()}`
        : weapon.name.trim().toLowerCase();
    const nameKey = weapon.name.trim().toLowerCase();
    const sharedTotalRules = rulesByWeaponName.get(nameKey) ?? 0;
    const sharedTopComboRules = topComboByWeaponName.get(nameKey) ?? 0;
    const sharedPerkCounts = perkCountsByWeaponName.get(nameKey);
    const list = groups.get(key) ?? [];
    list.push({
      weapon,
      analysis: analyzeWeaponPerks(
        weapon,
        effectiveOptions.useCommunityWishlist,
        sharedTotalRules,
        sharedTopComboRules,
        sharedPerkCounts
      ),
    });
    groups.set(key, list);
  }

  const results: EvaluatedWeapon[] = [];

  for (const group of groups.values()) {
    const groupSize = group.length;

    const LOCATION_PRIORITY: Record<WeaponItem['location'], number> = {
      Equipped: 4,
      Vault: 3,
      Inventory: 2,
      Postmaster: 1,
    };

    const sortedOverall = [...group].sort((a, b) => {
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
              verdict:
                cm.matchType === 'exact'
                  ? 'Keep (Community God Roll)'
                  : analysis.communityPvp && !analysis.communityPve
                    ? 'PvP Roll'
                    : 'Keep (God Roll / Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: 1,
              bestComboLabel: comboText || undefined,
              bestCommunityMatch: cm,
              roleTags: analysis.roleTags,
              coachHeadline:
                cm.matchType === 'exact'
                  ? `Matches DIM Community Wishlist (${comboText || weapon.name}).`
                  : `Core traits match DIM Community Wishlist (${comboText || weapon.name}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy && analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (God Roll / Synergy)',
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
              verdict: 'Keep (God Roll / Synergy)',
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
              verdict: 'Duplicate — Safe to Shard',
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
              verdict:
                cm.matchType === 'exact'
                  ? 'Keep (Community God Roll)'
                  : analysis.communityPvp && !analysis.communityPve
                    ? 'PvP Roll'
                    : 'Keep (God Roll / Synergy)',
              verdictCategory: 'keep',
              duplicateGroupSize: groupSize,
              bestComboLabel: comboText || undefined,
              bestCommunityMatch: cm,
              roleTags: analysis.roleTags,
              coachHeadline:
                cm.matchType === 'exact'
                  ? `Best copy of ${groupSize} — matches DIM Community Wishlist (${comboText || weapon.name}).`
                  : `Best copy of ${groupSize} — core traits match DIM Community Wishlist (${comboText || weapon.name}).`,
              coachDetails: analysis.perkNotes,
              score: activeScore,
            },
          });
        } else if (analysis.hasPveSynergy && analysis.hasPvpDuelling) {
          groupDrafts.push({
            entry,
            evaluated: {
              ...weapon,
              verdict: 'Keep (God Roll / Synergy)',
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
              verdict: 'Duplicate — Safe to Shard',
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
            verdict: analysis.hasExactCommunityMatch
              ? 'Keep (Community God Roll)'
              : 'Keep (God Roll / Synergy)',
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
            verdict: 'Duplicate — Safe to Shard',
            verdictCategory: 'shard',
            duplicateGroupSize: groupSize,
            betterCopyId: referenceKeeper.weapon.instanceId,
            betterCopyName: referenceKeeper.weapon.name,
            betterCopyLocation: refLocation,
            roleTags: analysis.roleTags.length > 0 ? analysis.roleTags : ['Redundant Duplicate'],
            coachHeadline: exactKeeper
              ? `Exact perk duplicate of your Tier ${exactKeeper.weapon.weaponTier} ${exactKeeper.weapon.name} (${formatWeaponLocation(exactKeeper.weapon)}).`
              : coveringKeeper
                ? `All barrels, mags, and traits already covered inside your Tier ${coveringKeeper.weapon.weaponTier} ${coveringKeeper.weapon.name} (${formatWeaponLocation(coveringKeeper.weapon)}).`
                : `Low roll grade (${analysis.bestGrade} < ${minGrade} threshold) — superseded by your Tier ${referenceKeeper.weapon.weaponTier} ${referenceKeeper.weapon.name} (${referenceKeeper.analysis.bestGrade}, ${refLocation}).`,
            coachDetails: [
              exactKeeper
                ? `Identical perks across all columns to the copy kept in ${formatWeaponLocation(exactKeeper.weapon)}.`
                : coveringKeeper
                  ? `Your keeper in ${formatWeaponLocation(coveringKeeper.weapon)} already includes every selectable barrel, magazine, trait, and origin perk on this copy.`
                  : `Best combination graded ${analysis.bestGrade} (${analysis.bestRollScore}/100), below your ${minGrade} review threshold vs. ${refCombo}.`,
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
      const baseEval: EvaluatedWeapon = {
        ...draft.evaluated,
        bestGrade: draft.entry.analysis.bestGrade,
        bestRollScore: draft.entry.analysis.bestRollScore,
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
