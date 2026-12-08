import fs from 'node:fs/promises';
import path from 'node:path';
import { addLog, getMemoryStats } from './logger.ts';

export interface CompactItemDef {
  hash: string;
  name: string;
  description: string;
  icon?: string;
  iconWatermark?: string;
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
  investmentStats?: Array<{ statTypeHash: number; value: number }>;
  socketCategories?: Array<{
    socketCategoryHash: number;
    socketIndexes: number[];
  }>;
  hasRandomRolls?: boolean;
  isCraftable?: boolean;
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
  schemaVersion?: number;
  version: string;
  fetchedAt: string;
  items: Record<string, CompactItemDef>;
  stats: Record<string, CompactStatDef>;
  socketCategories: Record<string, CompactSocketCategoryDef>;
  itemSets: Record<string, CompactItemSetDef>;
}

const MANIFEST_SCHEMA_VERSION = 4;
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
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Bungie Manifest request failed (${res.status}) for ${url}`);
  }
  return (await res.json()) as T;
}

/**
 * Streams DestinyInventoryItemDefinition one entry at a time from the HTTP body
 * so Render's 512MB free tier never allocates a 130MB string + 400MB V8 tree at once.
 */
async function streamCompactInventoryItems(url: string): Promise<Record<string, CompactItemDef>> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok || !res.body) {
    throw new Error(`Bungie InventoryItemDefinition stream failed (${res.status})`);
  }

  const items: Record<string, CompactItemDef> = {};
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');

  let depth = 0;
  let inString = false;
  let escaped = false;
  let readingKey = false;
  let expectColon = false;
  let currentKey = '';
  let valueChunks: string[] = [];

  const flushEntry = (key: string, jsonText: string) => {
    try {
      const def = JSON.parse(jsonText) as any;
      if (!def) return;
      const itemType = Number(def.itemType ?? 0);
      const isPlug = Boolean(def.plug?.plugCategoryIdentifier);
      if (itemType !== 2 && itemType !== 3 && !isPlug) return;

      const plugCatId: string | undefined = def.plug?.plugCategoryIdentifier;
      const lowerPlugCat = (plugCatId ?? '').toLowerCase();
      const shouldKeepModStats =
        isPlug &&
        (lowerPlugCat.includes('enhancements.v2_general') ||
          lowerPlugCat.includes('enhancements.artifice') ||
          lowerPlugCat.includes('tuning')) &&
        Array.isArray(def.investmentStats) &&
        def.investmentStats.length > 0;

      items[key] = {
        hash: key,
        name: def.displayProperties?.name ?? 'Unknown Item',
        description: def.displayProperties?.description ?? '',
        icon: def.displayProperties?.icon,
        iconWatermark:
          def.iconWatermark ||
          def.quality?.displayVersionWatermarkIcons?.[0] ||
          def.iconWatermarkShelved,
        itemType,
        itemSubType: Number(def.itemSubType ?? 0),
        itemTypeDisplayName: def.itemTypeDisplayName ?? '',
        classType: Number(def.classType ?? 3),
        tierType: Number(def.inventory?.tierType ?? 0),
        bucketTypeHash: def.inventory?.bucketTypeHash,
        equipableItemSetHash: def.equipableItemSetHash,
        defaultDamageType: def.defaultDamageType,
        ammoType: def.equippingBlock?.ammoType,
        plugCategoryIdentifier: plugCatId,
        investmentStats: shouldKeepModStats
          ? def.investmentStats
              .filter((st: any) => typeof st?.statTypeHash === 'number' && typeof st?.value === 'number' && st.value !== 0)
              .map((st: any) => ({ statTypeHash: st.statTypeHash, value: st.value }))
          : undefined,
        socketCategories: def.sockets?.socketCategories?.map((sc: any) => ({
          socketCategoryHash: sc.socketCategoryHash,
          socketIndexes: sc.socketIndexes ?? [],
        })),
        hasRandomRolls:
          itemType === 3 &&
          Array.isArray(def.sockets?.socketEntries) &&
          def.sockets.socketEntries.some((se: any) => Boolean(se?.randomizedPlugSetHash)),
        isCraftable: itemType === 3 && Boolean(def.inventory?.recipeItemHash),
        itemCategoryHashes: def.itemCategoryHashes,
      };
    } catch {
      // Skip malformed entry
    }
  };

  const processChunk = (text: string) => {
    let sliceStart = depth >= 2 ? 0 : -1;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (depth === 0) {
        if (ch === '{') {
          depth = 1;
        }
        continue;
      }

      if (depth === 1) {
        if (readingKey) {
          if (escaped) {
            currentKey += ch;
            escaped = false;
          } else if (ch === '\\') {
            escaped = true;
          } else if (ch === '"') {
            readingKey = false;
            expectColon = true;
          } else {
            currentKey += ch;
          }
          continue;
        }

        if (ch === '"' && !expectColon) {
          readingKey = true;
          currentKey = '';
          continue;
        }

        if (expectColon && ch === ':') {
          expectColon = false;
          continue;
        }

        if (ch === '{') {
          depth = 2;
          inString = false;
          escaped = false;
          valueChunks = [];
          sliceStart = i;
        }
        continue;
      }

      // depth >= 2 (inside one item object)
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }

      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 1) {
          if (sliceStart !== -1) {
            valueChunks.push(text.slice(sliceStart, i + 1));
          }
          const fullEntry = valueChunks.join('');
          valueChunks = [];
          sliceStart = -1;
          flushEntry(currentKey, fullEntry);
          currentKey = '';
        }
      }
    }

    if (depth >= 2 && sliceStart !== -1) {
      valueChunks.push(text.slice(sliceStart));
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      processChunk(decoder.decode(value, { stream: true }));
    }
  }
  const trailing = decoder.decode();
  if (trailing) {
    processChunk(trailing);
  }

  return items;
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
      if (
        parsed &&
        parsed.schemaVersion === MANIFEST_SCHEMA_VERSION &&
        parsed.version &&
        parsed.items
      ) {
        memoryCache = parsed;
        addLog('info', 'Manifest', `Loaded Manifest ${parsed.version} from /tmp disk cache`, {
          detail: `${Object.keys(parsed.items).length} items`,
        });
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
    const started = Date.now();
    addLog('info', 'Manifest', 'Fetching Bungie Manifest metadata...');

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

    // Stream the large item definitions table first to keep peak RAM low
    const itemStart = Date.now();
    const items = await streamCompactInventoryItems(`${BUNGIE_BASE}${itemPath}`);
    const memAfterItems = getMemoryStats();
    addLog('info', 'Manifest', `Streamed DestinyInventoryItemDefinition (${Object.keys(items).length} compact items)`, {
      durationMs: Date.now() - itemStart,
      detail: `RSS ${memAfterItems.rssMB} MB, Heap ${memAfterItems.heapUsedMB} MB`,
    });

    // Fetch small definition tables sequentially/together (combined <6 MB)
    const [rawStats, rawSocketCats, rawItemSets, rawSandboxPerks] = await Promise.all([
      fetchJson<Record<string, any>>(`${BUNGIE_BASE}${statPath}`),
      fetchJson<Record<string, any>>(`${BUNGIE_BASE}${socketCatPath}`),
      itemSetPath
        ? fetchJson<Record<string, any>>(`${BUNGIE_BASE}${itemSetPath}`)
        : Promise.resolve({} as Record<string, any>),
      sandboxPerkPath
        ? fetchJson<Record<string, any>>(`${BUNGIE_BASE}${sandboxPerkPath}`)
        : Promise.resolve({} as Record<string, any>),
    ]);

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
      schemaVersion: MANIFEST_SCHEMA_VERSION,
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

    addLog('info', 'Manifest', `Manifest ${version} ready`, {
      durationMs: Date.now() - started,
      detail: `${Object.keys(items).length} items, ${Object.keys(itemSets).length} armor sets`,
    });

    return bundle;
  })();

  try {
    return await inFlightPromise;
  } catch (err) {
    addLog('error', 'Manifest', 'Manifest load failed', {
      detail: err instanceof Error ? err.message : String(err),
    });
    throw err;
  } finally {
    inFlightPromise = null;
  }
}
