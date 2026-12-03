import fs from 'node:fs/promises';
import path from 'node:path';

export interface CompactItemDef {
  hash: string;
  name: string;
  description: string;
  icon?: string;
  itemType: number;
  itemSubType: number;
  itemTypeDisplayName: string;
  classType: number; // 0=Titan, 1=Hunter, 2=Warlock, 3=Unknown
  tierType: number; // 5=Legendary, 6=Exotic
  bucketTypeHash?: number;
  equipableItemSetHash?: number;
  defaultDamageType?: number;
  ammoType?: number;
  plugCategoryIdentifier?: string;
  socketCategories?: Array<{
    socketCategoryHash: number;
    socketIndexes: number[];
  }>;
  itemCategoryHashes?: number[];
}

export interface CompactStatDef {
  hash: string;
  name: string;
  description: string;
}

export interface CompactSocketCategoryDef {
  hash: string;
  name: string;
  categoryStyle: number;
}

export interface CompactItemSetDef {
  hash: string;
  name: string;
  description: string;
  setPerks: Array<{
    requiredSetCount: number;
    sandboxPerkHash?: number;
    name?: string;
    description?: string;
  }>;
}

export interface ManifestBundle {
  version: string;
  fetchedAt: string;
  items: Record<string, CompactItemDef>;
  stats: Record<string, CompactStatDef>;
  socketCategories: Record<string, CompactSocketCategoryDef>;
  itemSets: Record<string, CompactItemSetDef>;
}

const CACHE_DIR = '/tmp/vanguard-vault-manifest';
const CACHE_FILE = path.join(CACHE_DIR, 'manifest-bundle.json');
const BUNGIE_BASE = 'https://www.bungie.net';

let memoryCache: ManifestBundle | null = null;
let inFlightPromise: Promise<ManifestBundle> | null = null;

function getBungieHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (process.env.BUNGIE_API_KEY) {
    headers['X-API-Key'] = process.env.BUNGIE_API_KEY;
  }
  return headers;
}

async function fetchJson<T>(url: string, withApiKey = false): Promise<T> {
  const res = await fetch(url, {
    headers: withApiKey ? getBungieHeaders() : { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Bungie Manifest request failed (${res.status}) for ${url}`);
  }
  return (await res.json()) as T;
}

export async function getManifestStatus(): Promise<{
  cached: boolean;
  version: string | null;
  fetchedAt: string | null;
  counts: { items: number; stats: number; socketCategories: number; itemSets: number } | null;
}> {
  if (!memoryCache) {
    try {
      const raw = await fs.readFile(CACHE_FILE, 'utf8');
      memoryCache = JSON.parse(raw) as ManifestBundle;
    } catch {
      // Cache not present on disk yet
    }
  }
  if (!memoryCache) {
    return { cached: false, version: null, fetchedAt: null, counts: null };
  }
  return {
    cached: true,
    version: memoryCache.version,
    fetchedAt: memoryCache.fetchedAt,
    counts: {
      items: Object.keys(memoryCache.items).length,
      stats: Object.keys(memoryCache.stats).length,
      socketCategories: Object.keys(memoryCache.socketCategories).length,
      itemSets: Object.keys(memoryCache.itemSets).length,
    },
  };
}

export async function getManifestBundle(forceRefresh = false): Promise<ManifestBundle> {
  if (memoryCache && !forceRefresh) {
    return memoryCache;
  }

  if (!forceRefresh && !memoryCache) {
    try {
      const raw = await fs.readFile(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as ManifestBundle;
      if (parsed && parsed.version && parsed.items) {
        memoryCache = parsed;
        return memoryCache;
      }
    } catch {
      // Proceed to download
    }
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    const manifestMeta = await fetchJson<{
      Response?: {
        version: string;
        jsonWorldComponentContentPaths?: {
          en?: Record<string, string>;
        };
      };
    }>(`${BUNGIE_BASE}/Platform/Destiny2/Manifest/`, true);

    const version = manifestMeta.Response?.version;
    const enPaths = manifestMeta.Response?.jsonWorldComponentContentPaths?.en;
    if (!version || !enPaths) {
      throw new Error('Invalid Bungie Manifest metadata response.');
    }

    if (memoryCache && memoryCache.version === version && !forceRefresh) {
      return memoryCache;
    }

    const itemPath = enPaths.DestinyInventoryItemDefinition;
    const statPath = enPaths.DestinyStatDefinition;
    const socketCatPath = enPaths.DestinySocketCategoryDefinition;
    const itemSetPath = enPaths.DestinyEquipableItemSetDefinition;
    const sandboxPerkPath = enPaths.DestinySandboxPerkDefinition;

    const [rawItems, rawStats, rawSocketCats, rawItemSets, rawSandboxPerks] = await Promise.all([
      fetchJson<Record<string, any>>(`${BUNGIE_BASE}${itemPath}`),
      fetchJson<Record<string, any>>(`${BUNGIE_BASE}${statPath}`),
      fetchJson<Record<string, any>>(`${BUNGIE_BASE}${socketCatPath}`),
      itemSetPath
        ? fetchJson<Record<string, any>>(`${BUNGIE_BASE}${itemSetPath}`)
        : Promise.resolve({} as Record<string, any>),
      sandboxPerkPath
        ? fetchJson<Record<string, any>>(`${BUNGIE_BASE}${sandboxPerkPath}`)
        : Promise.resolve({} as Record<string, any>),
    ]);

    const items: Record<string, CompactItemDef> = {};
    for (const [hash, def] of Object.entries(rawItems)) {
      if (!def) continue;
      // Keep Weapons (3), Armor (2), and Weapon/Armor Mods/Plugs (19) or items with plugCategoryIdentifier
      const itemType = Number(def.itemType ?? 0);
      const isPlug = Boolean(def.plug?.plugCategoryIdentifier);
      if (itemType !== 2 && itemType !== 3 && !isPlug) continue;

      items[hash] = {
        hash,
        name: def.displayProperties?.name ?? 'Unknown Item',
        description: def.displayProperties?.description ?? '',
        icon: def.displayProperties?.icon,
        itemType,
        itemSubType: Number(def.itemSubType ?? 0),
        itemTypeDisplayName: def.itemTypeDisplayName ?? '',
        classType: Number(def.classType ?? 3),
        tierType: Number(def.inventory?.tierType ?? 0),
        bucketTypeHash: def.inventory?.bucketTypeHash,
        equipableItemSetHash: def.equipableItemSetHash,
        defaultDamageType: def.defaultDamageType,
        ammoType: def.equippingBlock?.ammoType,
        plugCategoryIdentifier: def.plug?.plugCategoryIdentifier,
        socketCategories: def.sockets?.socketCategories?.map((sc: any) => ({
          socketCategoryHash: sc.socketCategoryHash,
          socketIndexes: sc.socketIndexes ?? [],
        })),
        itemCategoryHashes: def.itemCategoryHashes,
      };
    }

    const stats: Record<string, CompactStatDef> = {};
    for (const [hash, def] of Object.entries(rawStats)) {
      if (!def?.displayProperties?.name) continue;
      stats[hash] = {
        hash,
        name: def.displayProperties.name,
        description: def.displayProperties.description ?? '',
      };
    }

    const socketCategories: Record<string, CompactSocketCategoryDef> = {};
    for (const [hash, def] of Object.entries(rawSocketCats)) {
      if (!def?.displayProperties?.name) continue;
      socketCategories[hash] = {
        hash,
        name: def.displayProperties.name,
        categoryStyle: Number(def.categoryStyle ?? 0),
      };
    }

    const itemSets: Record<string, CompactItemSetDef> = {};
    for (const [hash, def] of Object.entries(rawItemSets)) {
      if (!def) continue;
      itemSets[hash] = {
        hash,
        name: def.displayProperties?.name ?? 'Unknown Armor Set',
        description: def.displayProperties?.description ?? '',
        setPerks: Array.isArray(def.setPerks)
          ? def.setPerks.map((sp: any) => {
              const perkDef = sp.sandboxPerkHash ? rawSandboxPerks[String(sp.sandboxPerkHash)] : undefined;
              return {
                requiredSetCount: Number(sp.requiredSetCount ?? 2),
                sandboxPerkHash: sp.sandboxPerkHash,
                name: perkDef?.displayProperties?.name,
                description: perkDef?.displayProperties?.description,
              };
            })
          : [],
      };
    }

    const bundle: ManifestBundle = {
      version,
      fetchedAt: new Date().toISOString(),
      items,
      stats,
      socketCategories,
      itemSets,
    };

    memoryCache = bundle;
    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      await fs.writeFile(CACHE_FILE, JSON.stringify(bundle), 'utf8');
    } catch {
      // Non-fatal if /tmp write fails
    }

    return bundle;
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
}
