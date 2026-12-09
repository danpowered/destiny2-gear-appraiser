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

export type ArmorStatKey = keyof Omit<ArmorStats, 'total'>;

export interface ArmorStats {
  weapons: number;
  health: number;
  class: number;
  grenade: number;
  melee: number;
  super: number;
  total: number;
}

export interface ArmorStatTarget {
  id: string;
  name: string;
  stats: [ArmorStatKey, ArmorStatKey, ArmorStatKey];
  enabled: boolean;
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
  seasonIcon?: string;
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
  location: 'Postmaster' | 'Inventory' | 'Vault' | 'Equipped';
  locationClass?: GuardianClass;
  characterId: string;
  membershipType?: number;
  lootedAt?: string;
  isBaseline?: boolean;
}

export type WeaponColumnKind = 'barrel' | 'magazine' | 'trait1' | 'trait2' | 'origin' | 'stock';

export interface WeaponPerk {
  hash?: string;
  name: string;
  description: string;
  icon?: string;
  column: 1 | 2 | 3 | 4 | 5;
  isActive?: boolean;
  isEnhanced?: boolean;
}

export interface WeaponPerkColumn {
  columnIndex: 1 | 2 | 3 | 4 | 5;
  kind: WeaponColumnKind;
  label: string;
  perks: WeaponPerk[];
}

export interface CommunityRollMatch {
  source: string;
  matchType: 'exact' | 'traits' | 'trash';
  tags: string[];
  notes?: string;
  matchedPerks: string[];
  wishlistSharePct?: number;
  matchingRuleCount?: number;
  totalWeaponRules?: number;
}

export interface WeaponItem {
  instanceId: string;
  itemHash: string;
  name: string;
  icon?: string;
  seasonIcon?: string;
  weaponType: string;
  ammoType: 'Primary' | 'Special' | 'Heavy';
  damageType: 'Kinetic' | 'Stasis' | 'Strand' | 'Solar' | 'Arc' | 'Void';
  power: number;
  tierType?: 'Legendary' | 'Exotic';
  weaponTier: 1 | 2 | 3 | 4 | 5;
  masterwork: string;
  masterworked: boolean;
  crafted: boolean;
  enhanced: boolean;
  isFixedRoll?: boolean;
  perkColumns?: WeaponPerkColumn[];
  column3Perks: WeaponPerk[];
  column4Perks: WeaponPerk[];
  allPerkHashes?: string[];
  allPerkNames?: string[];
  originTrait?: string;
  wishlistTotalRules?: number;
  wishlistTopComboRules?: number;
  wishlistDistinctPairs?: number;
  wishlistPerkCounts?: Record<string, number>;
  communityMatches?: CommunityRollMatch[];
  locked: boolean;
  location: 'Postmaster' | 'Inventory' | 'Vault' | 'Equipped';
  locationClass?: GuardianClass;
  characterId: string;
  membershipType?: number;
  lootedAt?: string;
  isBaseline?: boolean;
}

export type ArmorVerdict =
  | 'Keep — High Tier'
  | 'Keep — Matches Stat Target'
  | 'Keep — Set Bonus Piece'
  | 'Lower Tier — Keep Until Upgraded'
  | 'Off-Target Stats'
  | 'Safe to Shard (Dominated)'
  | 'Almost Same — Safe to Shard'
  | 'Below Threshold — Safe to Shard'
  | 'Off-Target Stats — Safe to Shard'
  | 'Off-Archetype — Safe to Shard';

export type ArmorVerdictCategory = 'keep' | 'review' | 'shard';

export interface ArmorCleanupOptions {
  statTolerance: number;
  minBaseTotal: number;
  minArmorTier: 1 | 2 | 3 | 4 | 5;
  targetArchetypes: ArmorArchetype[];
  shardNonTargetArchetypes: boolean;
  statTargets: ArmorStatTarget[];
  shardOffTargetRolls: boolean;
  assumeMasterworked: boolean;
  compareAcrossSets: boolean;
  protectSoleSetPiece: boolean;
  keepSets: string[];
}

export type RollGrade =
  | 'S+'
  | 'S'
  | 'S-'
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D+'
  | 'D'
  | 'D-'
  | 'F+'
  | 'F'
  | 'F-';

export interface WeaponCleanupOptions {
  groupBy: 'name' | 'archetype_element';
  minWeaponTier: 1 | 2 | 3 | 4 | 5;
  keepSeparatePvpRoll: boolean;
  shardNeedsReview: boolean;
  useCommunityWishlist: boolean;
  minReviewGrade: RollGrade;
}

export interface MatchedStatTarget {
  id: string;
  name: string;
  stats: [ArmorStatKey, ArmorStatKey, ArmorStatKey];
  targetSum: number;
  overlapCount: number;
}

export interface EvaluatedArmor extends ArmorItem {
  rawStats?: ArmorStats;
  verdict: ArmorVerdict;
  verdictCategory: ArmorVerdictCategory;
  matchedTargets?: MatchedStatTarget[];
  dominatedBy?: {
    instanceId: string;
    name: string;
    armorTier: number;
    diffSummary: string;
    isNearDuplicate?: boolean;
  };
  replacesItems?: Array<{
    instanceId: string;
    name: string;
    armorTier: number;
    total: number;
    location: string;
  }>;
  pveHealthWarning?: string;
  coachHeadline: string;
  coachDetails: string[];
  thresholdInsights: string[];
  cleanupReasons?: string[];
  score: number;
}

export type WeaponVerdict =
  | 'Keep (Community God Roll)'
  | 'Keep (God Roll / Synergy)'
  | 'Keep (Multi-Perk Compression)'
  | 'Keep (Fixed Roll)'
  | 'PvP Roll'
  | 'Duplicate — Safe to Shard'
  | 'Outclassed Roll — Safe to Shard'
  | 'Off-Meta — Safe to Shard'
  | 'Needs Review';

export type WeaponVerdictCategory = 'keep' | 'shard' | 'review';

export interface SelectableComboInsight {
  col3Name: string;
  col4Name: string;
  barrelName?: string;
  magName?: string;
  originName?: string;
  label: string;
  role: 'PvE' | 'PvP' | 'PvE + PvP' | 'Buildcraft';
  matchScope?: 'full_roll' | 'traits_only' | 'synergy_only';
  rollGrade: RollGrade;
  rollScore: number;
  communitySharePct?: number;
  matchingRuleCount?: number;
  totalWeaponRules?: number;
  isWishlistMatch: boolean;
  isDilutedWishlist?: boolean;
  reasonSummary?: string;
  tags: string[];
}

export interface EvaluatedWeapon extends WeaponItem {
  verdict: WeaponVerdict;
  verdictCategory: WeaponVerdictCategory;
  duplicateGroupSize: number;
  betterCopyId?: string;
  betterCopyName?: string;
  betterCopyLocation?: string;
  replacesItems?: Array<{
    instanceId: string;
    name: string;
    weaponTier: number;
    location: string;
  }>;
  bestComboLabel?: string;
  bestGrade?: RollGrade;
  bestRollScore?: number;
  scoreBreakdown?: string;
  bestCommunityMatch?: CommunityRollMatch;
  selectableCombos?: SelectableComboInsight[];
  roleTags: string[];
  coachHeadline: string;
  coachDetails: string[];
  cleanupReasons?: string[];
  score: number;
}

export interface CharacterSummary {
  characterId: string;
  guardianClass: GuardianClass;
  light: number;
  emblemIcon?: string;
}

export interface PlaySessionInfo {
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  characterClass?: GuardianClass;
  source: 'bungie_session' | 'activity_history' | 'demo';
}

export interface CrowdPerkStat {
  weapons: number;
  avgSharePct: number;
  totalRules: number;
  pveShare: number;
  pvpShare: number;
}

export interface CrowdPairStat {
  weapons: number;
  avgSharePct: number;
  totalRules: number;
  pveShare: number;
  pvpShare: number;
}

export interface CrowdWishlistStats {
  sourceName: string;
  totalRules: number;
  weaponCount: number;
  perks: Record<string, CrowdPerkStat>;
  pairs: Record<string, CrowdPairStat>;
}

export interface GuardianProfile {
  displayName: string;
  membershipType: number;
  membershipId: string;
  characters: CharacterSummary[];
  armor: ArmorItem[];
  weapons: WeaponItem[];
  crowdStats?: CrowdWishlistStats;
  source: 'demo' | 'live';
  fetchedAt: string;
  lastSession?: PlaySessionInfo;
  hasSnapshotHistory?: boolean;
  snapshotBaselineAt?: string;
}
