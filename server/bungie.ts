import type {
  ArmorArchetype,
  ArmorItem,
  ArmorSetBonus,
  ArmorSlot,
  ArmorStats,
  CharacterSummary,
  GuardianClass,
  GuardianProfile,
  PlaySessionInfo,
  WeaponColumnKind,
  WeaponItem,
  WeaponPerk,
  WeaponPerkColumn,
} from '../src/types/destiny.ts';
import { addLog } from './logger.ts';
import { getManifestBundle, type CompactItemDef, type ManifestBundle } from './manifest.ts';
import type { BungieSession } from './session.ts';
import { resolveItemSnapshotTimestamps } from './snapshots.ts';
import { getWishlistBundle, matchWeaponsAgainstWishlist } from './wishlist.ts';

const BUNGIE_PLATFORM = 'https://www.bungie.net/Platform';

// Classic & Armor 3.0 Stat Hashes
const STAT_HASH_MAP: Record<string, keyof Omit<ArmorStats, 'total'>> = {
  '2996146975': 'weapons', // Mobility -> Weapons
  '392767087': 'health', // Resilience -> Health
  '1943323491': 'class', // Recovery -> Class
  '1735777505': 'grenade', // Discipline -> Grenade
  '144602215': 'super', // Intellect -> Super
  '4244567218': 'melee', // Strength -> Melee
};

const STAT_NAME_MAP: Record<string, keyof Omit<ArmorStats, 'total'>> = {
  weapons: 'weapons',
  mobility: 'weapons',
  health: 'health',
  resilience: 'health',
  class: 'class',
  recovery: 'class',
  grenade: 'grenade',
  discipline: 'grenade',
  melee: 'melee',
  strength: 'melee',
  super: 'super',
  intellect: 'super',
};

const BUCKET_TO_SLOT: Record<number, ArmorSlot> = {
  3448274439: 'Helmet',
  3551918588: 'Gauntlets',
  14239492: 'Chest',
  20886954: 'Legs',
  1585787867: 'Class Item',
};

const SUBTYPE_TO_SLOT: Record<number, ArmorSlot> = {
  26: 'Helmet',
  27: 'Gauntlets',
  28: 'Chest',
  29: 'Legs',
  30: 'Class Item',
};

const CLASS_MAP: Record<number, GuardianClass> = {
  0: 'Titan',
  1: 'Hunter',
  2: 'Warlock',
};

const DAMAGE_MAP: Record<number, WeaponItem['damageType']> = {
  1: 'Kinetic',
  2: 'Arc',
  3: 'Solar',
  4: 'Void',
  6: 'Stasis',
  7: 'Strand',
};

const AMMO_MAP: Record<number, WeaponItem['ammoType']> = {
  1: 'Primary',
  2: 'Special',
  3: 'Heavy',
};

function requireBungieCredentials() {
  const clientId = process.env.BUNGIE_CLIENT_ID;
  const clientSecret = process.env.BUNGIE_CLIENT_SECRET;
  const apiKey = process.env.BUNGIE_API_KEY;
  if (!clientId || !clientSecret || !apiKey) {
    throw new Error('Bungie API credentials are not configured on the server.');
  }
  return { clientId, clientSecret, apiKey };
}

export async function exchangeBungieCode(code: string): Promise<BungieSession> {
  const { clientId, clientSecret, apiKey } = requireBungieCredentials();
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const started = Date.now();

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
  });

  const res = await fetch(`${BUNGIE_PLATFORM}/App/OAuth/token/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basicAuth}`,
      'X-API-Key': apiKey,
    },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    addLog('error', 'OAuth', `Token exchange HTTP ${res.status}`, {
      durationMs: Date.now() - started,
      detail: errText,
    });
    throw new Error(`Bungie OAuth token exchange failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    membership_id: string;
  };

  addLog('info', 'OAuth', `Token exchange succeeded for membership ${data.membership_id}`, {
    durationMs: Date.now() - started,
  });

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    membershipId: data.membership_id,
  };
}

export async function refreshBungieToken(session: BungieSession): Promise<BungieSession> {
  const { clientId, clientSecret, apiKey } = requireBungieCredentials();
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const started = Date.now();

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  });

  const res = await fetch(`${BUNGIE_PLATFORM}/App/OAuth/token/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basicAuth}`,
      'X-API-Key': apiKey,
    },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    addLog('error', 'OAuth', `Token refresh failed HTTP ${res.status}`, {
      durationMs: Date.now() - started,
      detail: errText,
    });
    throw new Error(`Bungie token refresh failed (${res.status})`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    membership_id: string;
  };

  addLog('info', 'OAuth', 'Refreshed Bungie access token', { durationMs: Date.now() - started });

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || session.refreshToken,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    membershipId: data.membership_id || session.membershipId,
  };
}

async function bungieAuthedGet<T>(urlPath: string, accessToken: string): Promise<T> {
  const apiKey = process.env.BUNGIE_API_KEY;
  if (!apiKey) {
    throw new Error('BUNGIE_API_KEY is not configured.');
  }

  const started = Date.now();
  const cleanPath = urlPath.split('?')[0];
  const res = await fetch(`${BUNGIE_PLATFORM}${urlPath}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-API-Key': apiKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    addLog('error', 'BungieAPI', `GET ${cleanPath} -> HTTP ${res.status}`, {
      durationMs: Date.now() - started,
      detail: errText,
    });
    throw new Error(`Bungie API error (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { ErrorCode?: number; ErrorStatus?: string; Message?: string; Response?: T };
  if (json.ErrorCode && json.ErrorCode !== 1) {
    addLog('error', 'BungieAPI', `GET ${cleanPath} -> Bungie ErrorCode ${json.ErrorCode} (${json.ErrorStatus ?? 'Error'})`, {
      durationMs: Date.now() - started,
      detail: json.Message,
    });
    throw new Error(`Bungie API ErrorCode ${json.ErrorCode}: ${json.Message ?? 'Unknown error'}`);
  }
  if (!json.Response) {
    addLog('error', 'BungieAPI', `GET ${cleanPath} -> Empty Response`, {
      durationMs: Date.now() - started,
    });
    throw new Error('Empty response from Bungie API.');
  }

  addLog('info', 'BungieAPI', `GET ${cleanPath} -> 200 OK`, {
    durationMs: Date.now() - started,
  });
  return json.Response;
}

export async function setBungieItemLockState(
  accessToken: string,
  params: { state: boolean; itemId: string; characterId: string; membershipType: number }
): Promise<void> {
  const apiKey = process.env.BUNGIE_API_KEY;
  if (!apiKey) {
    throw new Error('BUNGIE_API_KEY is not configured.');
  }

  const started = Date.now();
  const res = await fetch(`${BUNGIE_PLATFORM}/Destiny2/Actions/Items/SetLockState/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      state: params.state,
      itemId: params.itemId,
      characterId: params.characterId,
      membershipType: params.membershipType,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const text = await res.text();
    addLog('error', 'BungieAPI', `POST SetLockState (${params.itemId}) -> HTTP ${res.status}`, {
      durationMs: Date.now() - started,
      detail: text,
    });
    throw new Error(`SetLockState failed (${res.status}): ${text}`);
  }

  const json = (await res.json()) as { ErrorCode?: number; Message?: string };
  if (json.ErrorCode && json.ErrorCode !== 1) {
    addLog('error', 'BungieAPI', `POST SetLockState (${params.itemId}) -> ErrorCode ${json.ErrorCode}`, {
      durationMs: Date.now() - started,
      detail: json.Message,
    });
    throw new Error(json.Message ?? `Bungie ErrorCode ${json.ErrorCode}`);
  }

  addLog('info', 'BungieAPI', `POST SetLockState (${params.itemId} -> ${params.state ? 'Locked' : 'Unlocked'})`, {
    durationMs: Date.now() - started,
  });
}

function inferArchetype(stats: ArmorStats, isArmor3: boolean): ArmorArchetype {
  if (!isArmor3) return 'Legacy';
  const pairs: Array<[keyof Omit<ArmorStats, 'total'>, number]> = [
    ['weapons', stats.weapons],
    ['health', stats.health],
    ['class', stats.class],
    ['grenade', stats.grenade],
    ['melee', stats.melee],
    ['super', stats.super],
  ];
  pairs.sort((a, b) => b[1] - a[1]);
  const [first, second] = [pairs[0][0], pairs[1][0]];
  const key = `${first}+${second}`;
  const reverse = `${second}+${first}`;

  if (key === 'weapons+grenade' || reverse === 'weapons+grenade') return 'Gunner';
  if (key === 'melee+health' || reverse === 'melee+health') return 'Brawler';
  if (key === 'class+weapons' || reverse === 'class+weapons') return 'Specialist';
  if (key === 'super+melee' || reverse === 'super+melee') return 'Paragon';
  if (key === 'grenade+super' || reverse === 'grenade+super') return 'Grenadier';
  if (key === 'health+class' || reverse === 'health+class') return 'Bulwark';
  return 'Balanced';
}

function inferTierFromTotal(total: number, explicitTier?: number): 1 | 2 | 3 | 4 | 5 {
  if (explicitTier && explicitTier >= 1 && explicitTier <= 5) {
    return explicitTier as 1 | 2 | 3 | 4 | 5;
  }
  if (total >= 73) return 5;
  if (total >= 65) return 4;
  if (total >= 59) return 3;
  if (total >= 53) return 2;
  return 1;
}

function resolveArmorStats(
  rawStats: Record<string, { value: number }> | undefined,
  manifest: ManifestBundle
): ArmorStats {
  const stats: ArmorStats = {
    weapons: 0,
    health: 0,
    class: 0,
    grenade: 0,
    melee: 0,
    super: 0,
    total: 0,
  };

  if (!rawStats) return stats;

  for (const [statHash, entry] of Object.entries(rawStats)) {
    let field = STAT_HASH_MAP[statHash];
    if (!field) {
      const def = manifest.stats[statHash];
      if (def) {
        field = STAT_NAME_MAP[def.name.toLowerCase()];
      }
    }
    if (field) {
      stats[field] = Number(entry.value ?? 0);
    }
  }

  stats.total =
    stats.weapons + stats.health + stats.class + stats.grenade + stats.melee + stats.super;
  return stats;
}

function resolveSetBonus(def: CompactItemDef, manifest: ManifestBundle): ArmorSetBonus | undefined {
  if (!def.equipableItemSetHash) return undefined;
  const setDef = manifest.itemSets[String(def.equipableItemSetHash)];
  if (!setDef) return undefined;
  const twoPc = setDef.setPerks.find((p) => p.requiredSetCount === 2) ?? setDef.setPerks[0];
  const fourPc = setDef.setPerks.find((p) => p.requiredSetCount === 4) ?? setDef.setPerks[1];
  return {
    setHash: setDef.hash,
    setName: setDef.name,
    twoPieceName: twoPc?.name ?? '2-Piece Set Bonus',
    twoPieceDesc: twoPc?.description ?? setDef.description ?? 'Grants a 2-piece set bonus.',
    fourPieceName: fourPc?.name ?? '4-Piece Set Bonus',
    fourPieceDesc: fourPc?.description ?? 'Grants a 4-piece set bonus.',
  };
}

export async function fetchLiveDestinyProfile(accessToken: string): Promise<GuardianProfile> {
  const membershipsRes = await bungieAuthedGet<{
    bungieNetUser?: { uniqueName?: string; displayName?: string };
    primaryMembershipId?: string;
    destinyMemberships: Array<{
      membershipType: number;
      membershipId: string;
      displayName: string;
      bungieGlobalDisplayName?: string;
      crossSaveOverride?: number;
    }>;
  }>('/User/GetMembershipsForCurrentUser/', accessToken);

  const memberships = membershipsRes.destinyMemberships ?? [];
  if (memberships.length === 0) {
    throw new Error('No Destiny 2 memberships found for this Bungie account.');
  }

  const chosen =
    memberships.find((m) => m.membershipId === membershipsRes.primaryMembershipId) ??
    memberships.find((m) => m.crossSaveOverride === 0) ??
    memberships[0];

  // Load manifest sequentially first so peak memory never overlaps with profile JSON
  const manifest = await getManifestBundle(false);
  const wishlistPromise = getWishlistBundle(false).catch(() => null);
  const profileRes = await bungieAuthedGet<any>(
    `/Destiny2/${chosen.membershipType}/Profile/${chosen.membershipId}/?components=102,200,201,205,300,302,304,305,310`,
    accessToken
  );

  const charactersRaw = profileRes.characters?.data ?? {};
  const characterEntries = Object.entries(charactersRaw) as Array<[string, any]>;
  const characters: CharacterSummary[] = characterEntries.map(([charId, c]) => ({
    characterId: charId,
    guardianClass: CLASS_MAP[Number(c.classType ?? 0)] ?? 'Titan',
    light: Number(c.light ?? 0),
    emblemIcon: c.emblemPath ? `https://www.bungie.net${c.emblemPath}` : undefined,
  }));

  // Determine most recently played character & compute Play Session window
  let lastSession: PlaySessionInfo | undefined;
  const sortedChars = [...characterEntries].sort(
    (a, b) => Date.parse(b[1]?.dateLastPlayed ?? '') - Date.parse(a[1]?.dateLastPlayed ?? '')
  );
  const recentCharEntry = sortedChars[0];
  if (recentCharEntry) {
    const [recentCharId, recentChar] = recentCharEntry;
    const recentClass = CLASS_MAP[Number(recentChar.classType ?? 0)] ?? 'Titan';
    const endedMs = Date.parse(recentChar.dateLastPlayed ?? '') || Date.now();
    const sessionMinutes = Number(recentChar.minutesPlayedThisSession ?? 0);

    if (sessionMinutes > 0) {
      const startedMs = endedMs - sessionMinutes * 60_000;
      lastSession = {
        startedAt: new Date(startedMs).toISOString(),
        endedAt: new Date(endedMs).toISOString(),
        durationMinutes: Math.max(1, Math.round(sessionMinutes)),
        characterClass: recentClass,
        source: 'bungie_session',
      };
    } else {
      // Cluster recent activities (gap <= 45 min) to find when the most recent play session started
      try {
        const hist = await bungieAuthedGet<{ activities?: any[] }>(
          `/Destiny2/${chosen.membershipType}/Account/${chosen.membershipId}/Character/${recentCharId}/Stats/Activities/?count=12&mode=0`,
          accessToken
        );
        const acts = (hist.activities ?? [])
          .map((act) => {
            const startMs = Date.parse(act.period ?? '');
            const durSec = Number(act.values?.activityDurationSeconds?.basic?.value ?? 600);
            return { startMs, endMs: startMs + durSec * 1000 };
          })
          .filter((a) => Number.isFinite(a.startMs))
          .sort((a, b) => b.startMs - a.startMs);

        if (acts.length > 0) {
          let clusterStart = acts[0].startMs;
          const clusterEnd = Math.max(endedMs, acts[0].endMs);
          for (let i = 1; i < acts.length; i++) {
            const gapMs = clusterStart - acts[i].endMs;
            if (gapMs <= 45 * 60_000) {
              clusterStart = acts[i].startMs;
            } else {
              break;
            }
          }
          lastSession = {
            startedAt: new Date(clusterStart).toISOString(),
            endedAt: new Date(clusterEnd).toISOString(),
            durationMinutes: Math.max(1, Math.round((clusterEnd - clusterStart) / 60_000)),
            characterClass: recentClass,
            source: 'activity_history',
          };
        }
      } catch {
        // Privacy settings may hide activity history; fall back gracefully below
      }

      if (!lastSession) {
        const fallbackStart = endedMs - 120 * 60_000;
        lastSession = {
          startedAt: new Date(fallbackStart).toISOString(),
          endedAt: new Date(endedMs).toISOString(),
          durationMinutes: 120,
          characterClass: recentClass,
          source: 'bungie_session',
        };
      }
    }
  }

  const defaultCharId = characters[0]?.characterId ?? '';

  const instances = profileRes.itemComponents?.instances?.data ?? {};
  const itemStats = profileRes.itemComponents?.stats?.data ?? {};
  const itemSockets = profileRes.itemComponents?.sockets?.data ?? {};
  const reusablePlugs = profileRes.itemComponents?.reusablePlugs?.data ?? {};

  const BUCKET_POSTMASTER = 215593132;
  const collectedItems: Array<{
    raw: any;
    location: 'Postmaster' | 'Inventory' | 'Vault' | 'Equipped';
    characterId: string;
  }> = [];

  for (const item of profileRes.profileInventory?.data?.items ?? []) {
    collectedItems.push({ raw: item, location: 'Vault', characterId: defaultCharId });
  }
  for (const [charId, inv] of Object.entries<any>(profileRes.characterInventories?.data ?? {})) {
    for (const item of inv.items ?? []) {
      const isPostmaster =
        Number(item.bucketHash) === BUCKET_POSTMASTER || Number(item.location) === 4;
      collectedItems.push({
        raw: item,
        location: isPostmaster ? 'Postmaster' : 'Inventory',
        characterId: charId,
      });
    }
  }
  for (const [charId, eq] of Object.entries<any>(profileRes.characterEquipment?.data ?? {})) {
    for (const item of eq.items ?? []) {
      collectedItems.push({ raw: item, location: 'Equipped', characterId: charId });
    }
  }

  const snapshot = await resolveItemSnapshotTimestamps(
    chosen.membershipId,
    collectedItems
      .map((c) => c.raw.itemInstanceId as string | undefined)
      .filter((id): id is string => Boolean(id))
  );

  const charClassById = new Map(characters.map((c) => [c.characterId, c.guardianClass]));
  const seenCollectedIds = new Set<string>();

  const armor: ArmorItem[] = [];
  const weapons: WeaponItem[] = [];

  for (const entry of collectedItems) {
    const raw = entry.raw;
    const instanceId = raw.itemInstanceId as string | undefined;
    if (!instanceId || seenCollectedIds.has(instanceId)) continue;

    const def = manifest.items[String(raw.itemHash)];
    if (!def) continue;

    // Legendary (5) or Exotic (6) only
    if (def.tierType !== 5 && def.tierType !== 6) continue;

    const inst = instances[instanceId];
    if (!inst) continue;

    seenCollectedIds.add(instanceId);
    const resolvedLocation: 'Postmaster' | 'Inventory' | 'Vault' | 'Equipped' =
      entry.location === 'Equipped' && inst.isEquipped === false
        ? 'Inventory'
        : entry.location;
    const locationClass =
      resolvedLocation === 'Vault' ? undefined : charClassById.get(entry.characterId);

    const power = Number(inst.primaryStat?.value ?? 0);
    const locked = (Number(raw.state ?? 0) & 1) === 1;
    const masterworked = (Number(raw.state ?? 0) & 4) === 4;
    const crafted = (Number(raw.state ?? 0) & 8) === 8;

    // Armor (itemType === 2)
    if (def.itemType === 2 && def.tierType === 5) {
      const slot =
        (def.bucketTypeHash ? BUCKET_TO_SLOT[def.bucketTypeHash] : undefined) ??
        SUBTYPE_TO_SLOT[def.itemSubType] ??
        'Helmet';
      const guardianClass = CLASS_MAP[def.classType] ?? 'Titan';
      const stats = resolveArmorStats(itemStats[instanceId]?.stats, manifest);
      const setBonus = resolveSetBonus(def, manifest);

      // Subtract equipped general/artifice/tuning armor stat mods so swappable +10/+5 mods don't skew roll comparisons
      const socketsArr: any[] = itemSockets[instanceId]?.sockets ?? [];
      for (const s of socketsArr) {
        if (s.isEnabled === false || s.isVisible === false) continue;
        const plugDef = s.plugHash ? manifest.items[String(s.plugHash)] : undefined;
        if (!plugDef?.investmentStats) continue;
        for (const modStat of plugDef.investmentStats) {
          const statKey =
            STAT_HASH_MAP[String(modStat.statTypeHash)] ??
            (() => {
              const sDef = manifest.stats[String(modStat.statTypeHash)];
              return sDef ? STAT_NAME_MAP[sDef.name.toLowerCase()] : undefined;
            })();
          if (statKey) {
            stats[statKey] = Math.max(0, stats[statKey] - modStat.value);
          }
        }
      }
      stats.total =
        stats.weapons + stats.health + stats.class + stats.grenade + stats.melee + stats.super;

      // Check Armor 3.0 markers: equipableItemSetHash, gearTier, or tuning socket presence
      const hasTuningSocket = socketsArr.some((s) => {
        const plugDef = s.plugHash ? manifest.items[String(s.plugHash)] : undefined;
        return Boolean(plugDef?.plugCategoryIdentifier?.toLowerCase().includes('tuning'));
      });
      const explicitGearTier = typeof inst.gearTier === 'number' ? inst.gearTier : undefined;
      const isArmor3 = Boolean(setBonus || explicitGearTier || hasTuningSocket);

      // Exclude Class Items unless they have stats or set bonuses
      if (slot === 'Class Item' && stats.total === 0 && !setBonus) {
        continue;
      }

      const armorTier: 0 | 1 | 2 | 3 | 4 | 5 = isArmor3
        ? inferTierFromTotal(stats.total, explicitGearTier)
        : 0;
      // Only Tier 5 Armor 3.0 actually unlocks the active +5/-5 Tuning Slot (Tier 1-4 sockets are locked placeholders)
      const hasTuningSlot = isArmor3 && armorTier === 5;

      const snapMeta = snapshot.metaByInstance.get(instanceId);
      armor.push({
        instanceId,
        itemHash: String(raw.itemHash),
        name: def.name,
        icon: def.icon ? `https://www.bungie.net${def.icon}` : undefined,
        seasonIcon: def.iconWatermark ? `https://www.bungie.net${def.iconWatermark}` : undefined,
        guardianClass,
        slot,
        power,
        tierType: 'Legendary',
        isArmor3,
        armorTier,
        hasTuningSlot,
        setName: setBonus?.setName ?? (isArmor3 ? 'Vanguard Armor 3.0' : 'Legacy 2.0'),
        setBonus,
        stats,
        archetype: inferArchetype(stats, isArmor3),
        locked,
        masterworked,
        location: resolvedLocation,
        locationClass,
        characterId: entry.characterId,
        membershipType: chosen.membershipType,
        lootedAt: snapMeta?.lootedAt,
        isBaseline: snapMeta?.isBaseline,
      });
      continue;
    }

    // Weapons (itemType === 3)
    if (def.itemType === 3) {
      const socketsArr: any[] = itemSockets[instanceId]?.sockets ?? [];
      const plugsMap: Record<string, Array<{ plugItemHash: number }>> =
        reusablePlugs[instanceId]?.plugs ?? {};

      // Identify Weapon Perks socket category
      const weaponPerkCat = def.socketCategories?.find((sc) => {
        const catDef = manifest.socketCategories[String(sc.socketCategoryHash)];
        return catDef?.name.toLowerCase().includes('perk');
      });

      const perkSocketIndexes = weaponPerkCat?.socketIndexes ?? [];
      const col3Perks: WeaponPerk[] = [];
      const col4Perks: WeaponPerk[] = [];
      const perkColumns: WeaponPerkColumn[] = [];
      let originTrait: string | undefined;
      let masterwork = 'Handling';
      let enhanced = false;

      // Collect masterwork from sockets
      for (const sock of socketsArr) {
        const plugDef = sock.plugHash ? manifest.items[String(sock.plugHash)] : undefined;
        if (!plugDef) continue;
        if (plugDef.plugCategoryIdentifier?.includes('masterwork')) {
          masterwork = plugDef.name.replace(/^Masterwork:\s*/i, '').trim() || 'Masterwork';
        }
      }

      const isSkippedSocketCategory = (catId: string): boolean =>
        catId === 'intrinsics' ||
        catId.includes('intrinsic') ||
        catId.includes('tracker') ||
        catId.includes('memento') ||
        catId.includes('catalyst') ||
        catId.includes('empty') ||
        catId.includes('cosmetic') ||
        catId.includes('shader') ||
        catId.includes('skins') ||
        catId.includes('mod_') ||
        catId.includes('masterworks') ||
        catId.includes('frame_identifiers');

      const extractSocketColumn = (
        sockIdx: number,
        columnNumber: 1 | 2 | 3 | 4 | 5
      ): { perks: WeaponPerk[]; catId: string } => {
        const activeHash = socketsArr[sockIdx]?.plugHash;
        const available = plugsMap[String(sockIdx)] ?? (activeHash ? [{ plugItemHash: activeHash }] : []);
        const seen = new Set<string>();
        const list: WeaponPerk[] = [];
        let detectedCatId = '';

        for (const p of available) {
          const h = String(p.plugItemHash);
          if (seen.has(h)) continue;
          seen.add(h);
          const pDef = manifest.items[h];
          if (!pDef || !pDef.name) continue;
          const catId = (pDef.plugCategoryIdentifier ?? '').toLowerCase();
          if (isSkippedSocketCategory(catId)) continue;
          const lowerName = pDef.name.trim().toLowerCase();
          if (
            lowerName === 'randomized perks' ||
            lowerName.startsWith('empty ') ||
            lowerName.startsWith('upgrade masterwork')
          ) {
            continue;
          }
          if (!detectedCatId && catId) detectedCatId = catId;
          const lowerDisp = (pDef.itemTypeDisplayName ?? '').trim().toLowerCase();
          const isPerkEnhanced =
            lowerDisp.startsWith('enhanced') ||
            lowerName.includes('enhanced') ||
            catId.includes('enhanced');
          if (isPerkEnhanced) enhanced = true;
          list.push({
            hash: h,
            name: pDef.name,
            description: pDef.description,
            icon: pDef.icon ? `https://www.bungie.net${pDef.icon}` : undefined,
            column: columnNumber,
            isActive: Number(h) === Number(activeHash),
            isEnhanced: isPerkEnhanced || undefined,
          });
        }
        return { perks: list, catId: detectedCatId };
      };

      // Classify every valid socket in WEAPON PERKS in exact in-game left-to-right order.
      // Note: In Bungie's Manifest, `intrinsics` is the weapon frame, while `frames` is the category for Column 3 & 4 trait perks.
      const rawColumns: Array<{
        kind: WeaponColumnKind;
        label: string;
        perks: WeaponPerk[];
      }> = [];
      let traitOrdinal = 0;

      for (const sockIdx of perkSocketIndexes) {
        const { perks, catId } = extractSocketColumn(sockIdx, 3);
        if (perks.length === 0) continue;

        let kind: WeaponColumnKind;
        let label: string;
        if (/barrel|tube|scope|sight|bowstring|blade|haft/i.test(catId)) {
          kind = 'barrel';
          label = 'Barrel';
        } else if (/magazine|batter|arrow|guard|bolt/i.test(catId)) {
          kind = 'magazine';
          label = 'Magazine';
        } else if (catId.includes('origins')) {
          kind = 'origin';
          label = 'Origin';
        } else if (/stock|grip/i.test(catId)) {
          kind = 'stock';
          label = catId.includes('stock') ? 'Stock' : 'Grip';
        } else {
          traitOrdinal++;
          kind = traitOrdinal === 1 ? 'trait1' : 'trait2';
          label = traitOrdinal === 1 ? 'Trait 1' : 'Trait 2';
        }

        rawColumns.push({ kind, label, perks });
      }

      const kindToColumnNumber: Record<WeaponColumnKind, 1 | 2 | 3 | 4 | 5> = {
        barrel: 1,
        magazine: 2,
        trait1: 3,
        trait2: 4,
        origin: 5,
        stock: 5,
      };

      for (const col of rawColumns) {
        const columnIndex = kindToColumnNumber[col.kind];
        const normalizedPerks = col.perks.map((p) => ({ ...p, column: columnIndex }));
        perkColumns.push({
          columnIndex,
          kind: col.kind,
          label: col.label,
          perks: normalizedPerks,
        });
        if (col.kind === 'trait1' && col3Perks.length === 0) {
          col3Perks.push(...normalizedPerks);
        } else if (col.kind === 'trait2') {
          col4Perks.push(...normalizedPerks);
        } else if (col.kind === 'origin') {
          const activeOrigin = normalizedPerks.find((p) => p.isActive) ?? normalizedPerks[0];
          if (activeOrigin) originTrait = activeOrigin.name;
        }
      }

      // Collect all barrel/mag/trait/origin perk hashes & normalized names for full wishlist matching
      const allPerkHashSet = new Set<string>();
      const allPerkNameSet = new Set<string>();
      for (const col of perkColumns) {
        for (const p of col.perks) {
          if (p.hash) allPerkHashSet.add(p.hash);
          allPerkNameSet.add(p.name.replace(/^enhanced\s+/i, '').trim().toLowerCase());
        }
      }

      const isExotic = def.tierType === 6;
      const hasMultiplePerkChoices = perkColumns.some(
        (col) =>
          (col.kind === 'barrel' ||
            col.kind === 'magazine' ||
            col.kind === 'trait1' ||
            col.kind === 'trait2') &&
          col.perks.length > 1
      );
      const hasVariations =
        crafted ||
        Boolean(def.isCraftable) ||
        Boolean(def.hasRandomRolls) ||
        hasMultiplePerkChoices;
      const isFixedRoll = !hasVariations;

      const explicitWeaponTier = typeof inst.gearTier === 'number' ? inst.gearTier : undefined;
      const maxPerksInCol = Math.max(col3Perks.length, col4Perks.length);
      const weaponTier: 1 | 2 | 3 | 4 | 5 =
        isExotic
          ? 1
          : explicitWeaponTier && explicitWeaponTier >= 1 && explicitWeaponTier <= 5
            ? (explicitWeaponTier as 1 | 2 | 3 | 4 | 5)
            : maxPerksInCol >= 3
              ? 5
              : maxPerksInCol >= 2
                ? 4
                : enhanced
                  ? 3
                  : 2;

      const snapMeta = snapshot.metaByInstance.get(instanceId);
      weapons.push({
        instanceId,
        itemHash: String(raw.itemHash),
        name: def.name,
        icon: def.icon ? `https://www.bungie.net${def.icon}` : undefined,
        seasonIcon: def.iconWatermark ? `https://www.bungie.net${def.iconWatermark}` : undefined,
        weaponType: def.itemTypeDisplayName || 'Weapon',
        ammoType: AMMO_MAP[def.ammoType ?? 1] ?? 'Primary',
        damageType: DAMAGE_MAP[def.defaultDamageType ?? 1] ?? 'Kinetic',
        power,
        tierType: isExotic ? 'Exotic' : 'Legendary',
        weaponTier,
        masterwork,
        masterworked,
        crafted,
        enhanced,
        isFixedRoll: isFixedRoll || undefined,
        perkColumns: perkColumns.length > 0 ? perkColumns : undefined,
        column3Perks: col3Perks,
        column4Perks: col4Perks,
        allPerkHashes: Array.from(allPerkHashSet),
        allPerkNames: Array.from(allPerkNameSet),
        originTrait,
        locked,
        location: resolvedLocation,
        locationClass,
        characterId: entry.characterId,
        membershipType: chosen.membershipType,
        lootedAt: snapMeta?.lootedAt,
        isBaseline: snapMeta?.isBaseline,
      });
    }
  }

  const wishlist = await wishlistPromise;
  const crowdStats = matchWeaponsAgainstWishlist(weapons, wishlist, manifest);

  const displayName =
    chosen.bungieGlobalDisplayName ||
    chosen.displayName ||
    membershipsRes.bungieNetUser?.displayName ||
    'Guardian';

  addLog('info', 'BungieAPI', `Hydrated ${armor.length} armor & ${weapons.length} weapons for ${displayName}`);

  return {
    displayName,
    membershipType: chosen.membershipType,
    membershipId: chosen.membershipId,
    characters,
    armor,
    weapons,
    crowdStats,
    source: 'live',
    fetchedAt: new Date().toISOString(),
    lastSession,
    hasSnapshotHistory: snapshot.hasSnapshotHistory,
    snapshotBaselineAt: snapshot.baselineAt,
  };
}
