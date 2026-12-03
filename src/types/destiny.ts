export type GuardianClass = 'Titan' | 'Hunter' | 'Warlock';

export type ArmorSlot = 'Helmet' | 'Gauntlets' | 'Chest' | 'Legs' | 'Class Item';

export type ArmorArchetype =
  | 'Gunner'
  | 'Brawler'
  | 'Specialist'
  | 'Paragon'
  | 'Grenadier'
  | 'Bulwark'
  | 'Balanced'
  | 'Legacy';

export type CombatMode = 'PvE' | 'PvP';

export interface ArmorStats {
  weapons: number;
  health: number;
  class: number;
  grenade: number;
  melee: number;
  super: number;
  total: number;
}

export interface ArmorSetBonus {
  setHash?: string;
  setName: string;
  twoPieceName: string;
  twoPieceDesc: string;
  fourPieceName: string;
  fourPieceDesc: string;
}

export interface ArmorItem {
  instanceId: string;
  itemHash: string;
  name: string;
  icon?: string;
  guardianClass: GuardianClass;
  slot: ArmorSlot;
  power: number;
  tierType: 'Legendary' | 'Exotic';
  isArmor3: boolean;
  armorTier: 0 | 1 | 2 | 3 | 4 | 5;
  hasTuningSlot: boolean;
  setName: string;
  setBonus?: ArmorSetBonus;
  stats: ArmorStats;
  archetype: ArmorArchetype;
  locked: boolean;
  masterworked: boolean;
  location: 'Vault' | 'Equipped' | 'Inventory';
  characterId: string;
  membershipType?: number;
}

export interface WeaponPerk {
  hash?: string;
  name: string;
  description: string;
  column: 3 | 4 | 5;
  isActive?: boolean;
}

export interface WeaponItem {
  instanceId: string;
  itemHash: string;
  name: string;
  icon?: string;
  weaponType: string;
  ammoType: 'Primary' | 'Special' | 'Heavy';
  damageType: 'Kinetic' | 'Stasis' | 'Strand' | 'Solar' | 'Arc' | 'Void';
  power: number;
  weaponTier: 1 | 2 | 3 | 4 | 5;
  masterwork: string;
  masterworked: boolean;
  crafted: boolean;
  enhanced: boolean;
  column3Perks: WeaponPerk[];
  column4Perks: WeaponPerk[];
  originTrait?: string;
  locked: boolean;
  location: 'Vault' | 'Equipped' | 'Inventory';
  characterId: string;
  membershipType?: number;
}

export type ArmorVerdict =
  | 'Keep — High Tier'
  | 'Keep — Set Bonus Piece'
  | 'Low Tier — Replace Later'
  | 'Safe to Shard (Dominated)'
  | 'Legacy 2.0 — Safe to Shard';

export type ArmorVerdictCategory = 'keep' | 'shard' | 'legacy';

export interface EvaluatedArmor extends ArmorItem {
  verdict: ArmorVerdict;
  verdictCategory: ArmorVerdictCategory;
  dominatedBy?: {
    instanceId: string;
    name: string;
    armorTier: number;
    diffSummary: string;
  };
  pveHealthWarning?: string;
  coachHeadline: string;
  coachDetails: string[];
  thresholdInsights: string[];
  score: number;
}

export type WeaponVerdict =
  | 'Keep (God Roll / Synergy)'
  | 'Keep (Multi-Perk Compression)'
  | 'PvP Roll'
  | 'Duplicate — Safe to Shard'
  | 'Needs Review';

export type WeaponVerdictCategory = 'keep' | 'shard' | 'review';

export interface EvaluatedWeapon extends WeaponItem {
  verdict: WeaponVerdict;
  verdictCategory: WeaponVerdictCategory;
  duplicateGroupSize: number;
  betterCopyId?: string;
  betterCopyName?: string;
  bestComboLabel?: string;
  roleTags: string[];
  coachHeadline: string;
  coachDetails: string[];
  score: number;
}

export interface CharacterSummary {
  characterId: string;
  guardianClass: GuardianClass;
  light: number;
  emblemIcon?: string;
}

export interface GuardianProfile {
  displayName: string;
  membershipType: number;
  membershipId: string;
  characters: CharacterSummary[];
  armor: ArmorItem[];
  weapons: WeaponItem[];
  source: 'demo' | 'live';
  fetchedAt: string;
}
