import fs from 'node:fs/promises';
import path from 'node:path';
import type { CommunityRollMatch, WeaponItem } from '../src/types/destiny.ts';
import { addLog } from './logger.ts';
import type { ManifestBundle } from './manifest.ts';

const VOLTRON_URL =
  'https://raw.githubusercontent.com/48klocs/dim-wish-list-sources/master/voltron.txt';
const ALLOWED_HOSTS = new Set(['raw.githubusercontent.com', 'gist.githubusercontent.com']);
const CACHE_DIR = '/tmp/vanguard-vault-manifest';
const CACHE_FILE = path.join(CACHE_DIR, 'voltron-wishlist.json');
const WISHLIST_SCHEMA_VERSION = 1;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface CompactWishlistRule {
  perkIds: string[];
  noteIdx: number;
  isTrash?: boolean;
}

interface CompactNoteEntry {
  notes: string;
  tags: string[];
}

export interface WishlistBundle {
  schemaVersion: number;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  totalRules: number;
  weaponCount: number;
  notesTable: CompactNoteEntry[];
  byItemHash: Record<string, CompactWishlistRule[]>;
}

let memoryBundle: WishlistBundle | null = null;
let inFlightPromise: Promise<WishlistBundle> | null = null;

function validateAllowedSourceUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error('Blocked disallowed wishlist host.');
  }
  return parsed.toString();
}

function normalizePerkName(name: string): string {
  return name.replace(/^enhanced\s+/i, '').trim().toLowerCase();
}

function parseNoteAndTags(rawNote: string): CompactNoteEntry {
  const cleanedRaw = rawNote.trim();
  if (!cleanedRaw) {
    return { notes: '', tags: [] };
  }

  let notesPart = cleanedRaw;
  const tags: string[] = [];

  // DIM wishlists append `|tags:PvE PvP EndGame ...` or `|tags:PvE,PvP`
  const tagsMatch = cleanedRaw.match(/\|tags:([^\n\r|]+)/i);
  if (tagsMatch) {
    notesPart = cleanedRaw.replace(tagsMatch[0], '').trim();
    const rawTags = tagsMatch[1]
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    for (const t of rawTags) {
      if (!tags.includes(t)) tags.push(t);
    }
  }

  // Infer PvE / PvP tags from note wording if no explicit |tags: metadata exists
  const lower = notesPart.toLowerCase();
  if (tags.length === 0) {
    if (/\bpve\b/.test(lower)) tags.push('PvE');
    if (/\bpvp\b|\bcrucible\b|\btrials\b/.test(lower)) tags.push('PvP');
    if (/\bmnk\b|\bm\+kb\b/.test(lower)) tags.push('M+KB');
    if (/\bcontroller\b/.test(lower)) tags.push('Controller');
  }

  // Trim overly long curator walls of text cleanly for tooltip readability
  const condensed = notesPart.replace(/\s+/g, ' ').trim();
  return {
    notes: condensed.length > 260 ? `${condensed.slice(0, 257)}...` : condensed,
    tags: tags.slice(0, 6),
  };
}

export function parseDimWishlistText(text: string, sourceUrl = VOLTRON_URL): WishlistBundle {
  const notesTable: CompactNoteEntry[] = [];
  const noteKeyToIdx = new Map<string, number>();
  const byItemHash: Record<string, CompactWishlistRule[]> = {};

  const internNote = (rawNote: string): number => {
    const parsed = parseNoteAndTags(rawNote);
    const key = `${parsed.notes}::${parsed.tags.join(',')}`;
    const existing = noteKeyToIdx.get(key);
    if (existing !== undefined) return existing;
    const idx = notesTable.length;
    notesTable.push(parsed);
    noteKeyToIdx.set(key, idx);
    return idx;
  };

  let blockNote = '';
  let totalRules = 0;

  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('title:') || line.startsWith('description:')) {
      blockNote = '';
      continue;
    }

    if (line.startsWith('//notes:')) {
      blockNote = line.slice('//notes:'.length).trim();
      continue;
    }

    if (line.startsWith('//')) {
      continue;
    }

    if (!line.startsWith('dimwishlist:item=')) {
      continue;
    }

    const hashSplitIdx = line.indexOf('#notes:');
    const bodyPart = hashSplitIdx >= 0 ? line.slice(0, hashSplitIdx) : line;
    const inlineNote = hashSplitIdx >= 0 ? line.slice(hashSplitIdx + '#notes:'.length).trim() : '';

    const itemMatch = bodyPart.match(/^dimwishlist:item=(-?\d+)/);
    if (!itemMatch) continue;

    const rawItemNum = itemMatch[1];
    const isTrash = rawItemNum.startsWith('-');
    const itemHash = isTrash ? rawItemNum.slice(1) : rawItemNum;
    if (!itemHash || itemHash === '69420') continue;

    const perksMatch = bodyPart.match(/[&?]perks=([0-9,]*)/);
    const perkIds = perksMatch && perksMatch[1]
      ? perksMatch[1]
          .split(',')
          .map((p) => p.trim())
          .filter((p) => /^\d+$/.test(p))
      : [];

    // Skip wildcard empty trash entries
    if (isTrash && perkIds.length === 0) continue;

    const effectiveNote = inlineNote || blockNote;
    const noteIdx = internNote(effectiveNote);

    const bucket = byItemHash[itemHash] ?? (byItemHash[itemHash] = []);
    bucket.push(isTrash ? { perkIds, noteIdx, isTrash: true } : { perkIds, noteIdx });
    totalRules++;
  }

  return {
    schemaVersion: WISHLIST_SCHEMA_VERSION,
    sourceName: 'DIM Community Wishlist (voltron.txt)',
    sourceUrl,
    fetchedAt: new Date().toISOString(),
    totalRules,
    weaponCount: Object.keys(byItemHash).length,
    notesTable,
    byItemHash,
  };
}

export async function getWishlistStatus(): Promise<{
  loaded: boolean;
  sourceName: string;
  fetchedAt: string | null;
  totalRules: number;
  weaponCount: number;
}> {
  if (!memoryBundle) {
    try {
      const raw = await fs.readFile(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as WishlistBundle;
      if (parsed && parsed.schemaVersion === WISHLIST_SCHEMA_VERSION && parsed.byItemHash) {
        memoryBundle = parsed;
      }
    } catch {
      // Cache absent
    }
  }
  if (!memoryBundle) {
    return {
      loaded: false,
      sourceName: 'DIM Community Wishlist (voltron.txt)',
      fetchedAt: null,
      totalRules: 0,
      weaponCount: 0,
    };
  }
  return {
    loaded: true,
    sourceName: memoryBundle.sourceName,
    fetchedAt: memoryBundle.fetchedAt,
    totalRules: memoryBundle.totalRules,
    weaponCount: memoryBundle.weaponCount,
  };
}

export async function getWishlistBundle(forceRefresh = false): Promise<WishlistBundle | null> {
  if (memoryBundle && !forceRefresh) {
    const age = Date.now() - Date.parse(memoryBundle.fetchedAt);
    if (Number.isFinite(age) && age < CACHE_TTL_MS) {
      return memoryBundle;
    }
  }

  if (!forceRefresh && !memoryBundle) {
    try {
      const raw = await fs.readFile(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as WishlistBundle;
      const age = Date.parse(parsed?.fetchedAt ?? '');
      if (
        parsed &&
        parsed.schemaVersion === WISHLIST_SCHEMA_VERSION &&
        parsed.byItemHash &&
        Number.isFinite(age) &&
        Date.now() - age < CACHE_TTL_MS
      ) {
        memoryBundle = parsed;
        addLog('info', 'Wishlist', `Loaded DIM voltron.txt cache (${parsed.totalRules} rules, ${parsed.weaponCount} weapons)`);
        return memoryBundle;
      }
    } catch {
      // Proceed to fetch
    }
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise.catch(() => memoryBundle);
  }

  inFlightPromise = (async () => {
    const started = Date.now();
    const safeUrl = validateAllowedSourceUrl(VOLTRON_URL);
    const res = await fetch(safeUrl, {
      headers: { Accept: 'text/plain' },
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) {
      throw new Error(`Wishlist fetch HTTP ${res.status}`);
    }

    const rawText = await res.text();
    const parsed = parseDimWishlistText(rawText, safeUrl);
    memoryBundle = parsed;

    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      await fs.writeFile(CACHE_FILE, JSON.stringify(parsed), 'utf8');
    } catch {
      // Ignore /tmp write error
    }

    addLog(
      'info',
      'Wishlist',
      `Synced DIM voltron.txt (${parsed.totalRules} rules across ${parsed.weaponCount} weapons)`,
      { durationMs: Date.now() - started }
    );
    return parsed;
  })();

  try {
    return await inFlightPromise;
  } catch (err) {
    addLog('warn', 'Wishlist', 'Community wishlist sync failed; falling back to local meta engine', {
      detail: err instanceof Error ? err.message : String(err),
    });
    return memoryBundle;
  } finally {
    inFlightPromise = null;
  }
}

/**
 * Matches a list of hydrated WeaponItems against the community wishlist (voltron.txt),
 * automatically resolving Enhanced perks to their base Manifest perk names.
 */
export function matchWeaponsAgainstWishlist(
  weapons: WeaponItem[],
  wishlist: WishlistBundle | null,
  manifest: ManifestBundle
): void {
  if (!wishlist) return;

  for (const weapon of weapons) {
    const rules = wishlist.byItemHash[weapon.itemHash];
    if (!rules || rules.length === 0) continue;

    const allHashes = new Set<string>(weapon.allPerkHashes ?? []);
    const allNames = new Set<string>(weapon.allPerkNames ?? []);
    const col3Hashes = new Set<string>();
    const col3Names = new Set<string>();
    const col4Hashes = new Set<string>();
    const col4Names = new Set<string>();

    for (const p of weapon.column3Perks) {
      if (p.hash) {
        allHashes.add(p.hash);
        col3Hashes.add(p.hash);
      }
      const norm = normalizePerkName(p.name);
      allNames.add(norm);
      col3Names.add(norm);
    }

    for (const p of weapon.column4Perks) {
      if (p.hash) {
        allHashes.add(p.hash);
        col4Hashes.add(p.hash);
      }
      const norm = normalizePerkName(p.name);
      allNames.add(norm);
      col4Names.add(norm);
    }

    const matches: CommunityRollMatch[] = [];
    const seenSignature = new Set<string>();

    for (const rule of rules) {
      if (rule.perkIds.length === 0) {
        if (!rule.isTrash) {
          const meta = wishlist.notesTable[rule.noteIdx];
          const sig = `exact::${meta?.tags.join(',')}::${meta?.notes ?? ''}`;
          if (!seenSignature.has(sig)) {
            seenSignature.add(sig);
            matches.push({
              source: wishlist.sourceName,
              matchType: 'exact',
              tags: meta?.tags ?? [],
              notes: meta?.notes || undefined,
              matchedPerks: [],
            });
          }
        }
        continue;
      }

      let matchedAllCount = 0;
      let matchedCol3Count = 0;
      let matchedCol4Count = 0;
      const matchedTraitLabels: string[] = [];

      for (const pid of rule.perkIds) {
        const pDef = manifest.items[pid];
        const normName = pDef ? normalizePerkName(pDef.name) : '';
        const inAll = allHashes.has(pid) || (normName !== '' && allNames.has(normName));
        if (inAll) {
          matchedAllCount++;
        }

        const inCol3 = col3Hashes.has(pid) || (normName !== '' && col3Names.has(normName));
        const inCol4 = col4Hashes.has(pid) || (normName !== '' && col4Names.has(normName));
        if (inCol3) {
          matchedCol3Count++;
          if (pDef?.name) matchedTraitLabels.push(pDef.name);
        } else if (inCol4) {
          matchedCol4Count++;
          if (pDef?.name) matchedTraitLabels.push(pDef.name);
        }
      }

      const isFullMatch = matchedAllCount === rule.perkIds.length;
      const isTraitsMatch = matchedCol3Count >= 1 && matchedCol4Count >= 1;

      if (rule.isTrash) {
        if (isFullMatch) {
          const meta = wishlist.notesTable[rule.noteIdx];
          const sig = `trash::${matchedTraitLabels.join('+')}::${meta?.notes ?? ''}`;
          if (!seenSignature.has(sig)) {
            seenSignature.add(sig);
            matches.push({
              source: wishlist.sourceName,
              matchType: 'trash',
              tags: meta?.tags ?? [],
              notes: meta?.notes || undefined,
              matchedPerks: matchedTraitLabels,
            });
          }
        }
        continue;
      }

      if (isFullMatch || isTraitsMatch) {
        const matchType: 'exact' | 'traits' = isFullMatch ? 'exact' : 'traits';
        const meta = wishlist.notesTable[rule.noteIdx];
        const sig = `${matchType}::${(meta?.tags ?? []).join(',')}::${matchedTraitLabels.join('+')}::${meta?.notes ?? ''}`;
        if (!seenSignature.has(sig)) {
          seenSignature.add(sig);
          matches.push({
            source: wishlist.sourceName,
            matchType,
            tags: meta?.tags ?? [],
            notes: meta?.notes || undefined,
            matchedPerks: matchedTraitLabels,
          });
        }
      }
    }

    if (matches.length > 0) {
      // Rank exact matches first, then trait-pair matches, then trash alerts
      matches.sort((a, b) => {
        const rank = { exact: 3, traits: 2, trash: 1 };
        return rank[b.matchType] - rank[a.matchType];
      });
      weapon.communityMatches = matches.slice(0, 5);
    }
  }
}
