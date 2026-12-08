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

function stripVariantSuffix(name: string): string {
  return name
    .replace(/\s*\((adept|timelost|harrowed|brave|holofoil|shiny)\)\s*$/i, '')
    .trim()
    .toLowerCase();
}

/**
 * Matches a list of hydrated WeaponItems against the community wishlist (voltron.txt),
 * automatically resolving Enhanced perks to their base Manifest perk names and
 * falling back to matching weapon names when a tiered/reissued variant uses a sibling itemHash.
 */
export function matchWeaponsAgainstWishlist(
  weapons: WeaponItem[],
  wishlist: WishlistBundle | null,
  manifest: ManifestBundle
): void {
  if (!wishlist) return;

  // Build normalized-name fallback index once so variant/tiered hashes resolve to voltron.txt
  const byExactName = new Map<string, CompactWishlistRule[]>();
  const byBaseName = new Map<string, CompactWishlistRule[]>();
  const seenRuleSigByName = new Map<string, Set<string>>();
  const seenRuleSigByBase = new Map<string, Set<string>>();

  const addRulesToIndex = (
    map: Map<string, CompactWishlistRule[]>,
    seenMap: Map<string, Set<string>>,
    key: string,
    hashRules: CompactWishlistRule[]
  ) => {
    if (!key) return;
    let bucket = map.get(key);
    let seen = seenMap.get(key);
    if (!bucket) {
      bucket = [];
      map.set(key, bucket);
    }
    if (!seen) {
      seen = new Set<string>();
      seenMap.set(key, seen);
    }
    for (const r of hashRules) {
      const sig = `${r.isTrash ? 'T' : 'G'}:${r.perkIds.join(',')}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      bucket.push(r);
    }
  };

  for (const [hash, hashRules] of Object.entries(wishlist.byItemHash)) {
    if (!hashRules || hashRules.length === 0) continue;
    const def = manifest.items[hash];
    if (!def?.name) continue;
    const exactKey = def.name.trim().toLowerCase();
    const baseKey = stripVariantSuffix(def.name);
    addRulesToIndex(byExactName, seenRuleSigByName, exactKey, hashRules);
    if (baseKey && baseKey !== exactKey) {
      addRulesToIndex(byBaseName, seenRuleSigByBase, baseKey, hashRules);
    }
  }

  for (const weapon of weapons) {
    const directRules = wishlist.byItemHash[weapon.itemHash];
    const rules =
      directRules && directRules.length > 0
        ? directRules
        : byExactName.get(weapon.name.trim().toLowerCase()) ??
          byBaseName.get(stripVariantSuffix(weapon.name));

    if (!rules || rules.length === 0) continue;

    const totalWeaponRules = rules.filter((r) => !r.isTrash).length;
    if (totalWeaponRules > 0) {
      weapon.wishlistTotalRules = totalWeaponRules;
    }

    const allHashes = new Set<string>(weapon.allPerkHashes ?? []);
    const allNames = new Set<string>(weapon.allPerkNames ?? []);
    const colHashes: Record<1 | 2 | 3 | 4 | 5, Set<string>> = {
      1: new Set(),
      2: new Set(),
      3: new Set(),
      4: new Set(),
      5: new Set(),
    };
    const colNames: Record<1 | 2 | 3 | 4 | 5, Set<string>> = {
      1: new Set(),
      2: new Set(),
      3: new Set(),
      4: new Set(),
      5: new Set(),
    };

    const registerPerk = (col: 1 | 2 | 3 | 4 | 5, p: { hash?: string; name: string }) => {
      if (p.hash) {
        allHashes.add(p.hash);
        colHashes[col].add(p.hash);
      }
      const norm = normalizePerkName(p.name);
      if (norm) {
        allNames.add(norm);
        colNames[col].add(norm);
      }
    };

    if (weapon.perkColumns && weapon.perkColumns.length > 0) {
      for (const col of weapon.perkColumns) {
        for (const p of col.perks) {
          registerPerk(col.columnIndex, p);
        }
      }
    }
    for (const p of weapon.column3Perks) registerPerk(3, p);
    for (const p of weapon.column4Perks) registerPerk(4, p);

    // Track weapon-wide perk popularity & #1 most popular trait combo across ALL voltron rules
    const globalPerkCounts = new Map<string, number>();
    const globalPairCounts = new Map<string, number>();
    const isSupportCatId = (catId: string): boolean =>
      /barrel|tube|scope|sight|bowstring|blade|haft|magazine|batter|arrow|guard|bolt|origins|stock|grip/i.test(
        catId
      );

    for (const rule of rules) {
      if (rule.isTrash || rule.perkIds.length === 0) continue;
      const seenPerRule = new Set<string>();
      const traitPerksInRule: string[] = [];

      for (const pid of rule.perkIds) {
        const pDef = manifest.items[pid];
        if (!pDef?.name) continue;
        const norm = normalizePerkName(pDef.name);
        if (!norm) continue;
        if (!seenPerRule.has(norm)) {
          seenPerRule.add(norm);
          globalPerkCounts.set(norm, (globalPerkCounts.get(norm) ?? 0) + 1);
        }
        const catId = (pDef.plugCategoryIdentifier ?? '').toLowerCase();
        if (!isSupportCatId(catId)) {
          traitPerksInRule.push(norm);
        }
      }

      let gPairKey = '';
      if (traitPerksInRule.length >= 2) {
        gPairKey = `${traitPerksInRule[0]}|${traitPerksInRule[1]}`;
      } else if (rule.perkIds.length >= 2) {
        const pA = manifest.items[rule.perkIds[rule.perkIds.length - 2]];
        const pB = manifest.items[rule.perkIds[rule.perkIds.length - 1]];
        if (pA?.name && pB?.name) {
          gPairKey = `${normalizePerkName(pA.name)}|${normalizePerkName(pB.name)}`;
        }
      }
      if (gPairKey) {
        globalPairCounts.set(gPairKey, (globalPairCounts.get(gPairKey) ?? 0) + 1);
      }
    }

    if (totalWeaponRules > 0) {
      let topComboRules = 1;
      for (const cnt of globalPairCounts.values()) {
        if (cnt > topComboRules) topComboRules = cnt;
      }
      weapon.wishlistTopComboRules = topComboRules;
      weapon.wishlistDistinctPairs = globalPairCounts.size;

      const perkCountsForWeapon: Record<string, number> = {};
      for (const name of allNames) {
        const cnt = globalPerkCounts.get(name);
        if (cnt && cnt > 0) {
          perkCountsForWeapon[name] = cnt;
        }
      }
      if (Object.keys(perkCountsForWeapon).length > 0) {
        weapon.wishlistPerkCounts = perkCountsForWeapon;
      }
    }

    // Track how many community rules support each matched trait pair on this weapon
    const pairRuleCount = new Map<string, number>();
    const candidateMatches: Array<{
      pairKey: string;
      match: CommunityRollMatch;
    }> = [];
    const seenSignature = new Set<string>();

    for (const rule of rules) {
      if (rule.perkIds.length === 0) {
        if (!rule.isTrash) {
          const meta = wishlist.notesTable[rule.noteIdx];
          const sig = `exact::${meta?.tags.join(',')}::${meta?.notes ?? ''}`;
          if (!seenSignature.has(sig)) {
            seenSignature.add(sig);
            candidateMatches.push({
              pairKey: '',
              match: {
                source: wishlist.sourceName,
                matchType: 'exact',
                tags: meta?.tags ?? [],
                notes: meta?.notes || undefined,
                matchedPerks: [],
                matchingRuleCount: totalWeaponRules,
                totalWeaponRules,
                wishlistSharePct: totalWeaponRules > 0 ? 100 : undefined,
              },
            });
          }
        }
        continue;
      }

      let matchedAllCount = 0;
      const matchedByCol: Record<1 | 2 | 3 | 4 | 5, string[]> = {
        1: [],
        2: [],
        3: [],
        4: [],
        5: [],
      };

      for (const pid of rule.perkIds) {
        const pDef = manifest.items[pid];
        const normName = pDef ? normalizePerkName(pDef.name) : '';
        const inAll = allHashes.has(pid) || (normName !== '' && allNames.has(normName));
        if (inAll) {
          matchedAllCount++;
        }

        for (const colIdx of [1, 2, 3, 4, 5] as const) {
          const inCol = colHashes[colIdx].has(pid) || (normName !== '' && colNames[colIdx].has(normName));
          if (inCol && pDef?.name && !matchedByCol[colIdx].includes(pDef.name)) {
            matchedByCol[colIdx].push(pDef.name);
            break;
          }
        }
      }

      const isFullMatch = matchedAllCount === rule.perkIds.length;
      const isTraitsMatch = matchedByCol[3].length >= 1 && matchedByCol[4].length >= 1;
      const matchedFullOrdered = [
        ...matchedByCol[1],
        ...matchedByCol[2],
        ...matchedByCol[3],
        ...matchedByCol[4],
        ...matchedByCol[5],
      ];
      const matchedTraitLabels = [...matchedByCol[3], ...matchedByCol[4]];

      if (rule.isTrash) {
        if (isFullMatch) {
          const meta = wishlist.notesTable[rule.noteIdx];
          const sig = `trash::${matchedFullOrdered.join('+')}::${meta?.notes ?? ''}`;
          if (!seenSignature.has(sig)) {
            seenSignature.add(sig);
            candidateMatches.push({
              pairKey: '',
              match: {
                source: wishlist.sourceName,
                matchType: 'trash',
                tags: meta?.tags ?? [],
                notes: meta?.notes || undefined,
                matchedPerks: matchedFullOrdered.length > 0 ? matchedFullOrdered : matchedTraitLabels,
              },
            });
          }
        }
        continue;
      }

      if (isFullMatch || isTraitsMatch) {
        const pairKey =
          matchedByCol[3].length > 0 && matchedByCol[4].length > 0
            ? `${normalizePerkName(matchedByCol[3][0])}|${normalizePerkName(matchedByCol[4][0])}`
            : '';
        if (pairKey) {
          pairRuleCount.set(pairKey, (pairRuleCount.get(pairKey) ?? 0) + 1);
        }

        const matchType: 'exact' | 'traits' = isFullMatch ? 'exact' : 'traits';
        const matchedPerks = isFullMatch
          ? matchedFullOrdered.length > 0
            ? matchedFullOrdered
            : matchedTraitLabels
          : matchedTraitLabels;
        const meta = wishlist.notesTable[rule.noteIdx];
        const sig = `${matchType}::${pairKey || matchedPerks.join('|')}::${(meta?.tags ?? []).join(',')}`;
        if (!seenSignature.has(sig)) {
          seenSignature.add(sig);
          candidateMatches.push({
            pairKey,
            match: {
              source: wishlist.sourceName,
              matchType,
              tags: meta?.tags ?? [],
              notes: meta?.notes || undefined,
              matchedPerks,
            },
          });
        }
      }
    }

    if (candidateMatches.length > 0) {
      // Merge duplicate entries sharing the same (matchType, pairKey) so multi-perk rolls never truncate other combos
      const mergedMap = new Map<string, CommunityRollMatch>();
      const nonMerged: CommunityRollMatch[] = [];

      for (const { pairKey, match } of candidateMatches) {
        let enrichedMatch = match;
        if (match.matchType !== 'trash' && pairKey && totalWeaponRules > 0) {
          const count = pairRuleCount.get(pairKey) ?? 1;
          const rawPct = (count / totalWeaponRules) * 100;
          const pct = Math.min(100, rawPct < 10 ? Number(rawPct.toFixed(1)) : Math.round(rawPct));
          enrichedMatch = {
            ...match,
            matchingRuleCount: count,
            totalWeaponRules,
            wishlistSharePct: pct,
          };
        }

        if (!pairKey || enrichedMatch.matchType === 'trash') {
          nonMerged.push(enrichedMatch);
          continue;
        }

        const mergeKey = `${enrichedMatch.matchType}::${pairKey}`;
        const existing = mergedMap.get(mergeKey);
        if (!existing) {
          mergedMap.set(mergeKey, {
            ...enrichedMatch,
            tags: [...enrichedMatch.tags],
            matchedPerks: [...enrichedMatch.matchedPerks],
          });
        } else {
          for (const t of enrichedMatch.tags) {
            if (!existing.tags.includes(t) && existing.tags.length < 8) {
              existing.tags.push(t);
            }
          }
          for (const mp of enrichedMatch.matchedPerks) {
            if (!existing.matchedPerks.includes(mp)) {
              existing.matchedPerks.push(mp);
            }
          }
          if (!existing.notes && enrichedMatch.notes) {
            existing.notes = enrichedMatch.notes;
          }
        }
      }

      const enriched = [...mergedMap.values(), ...nonMerged];

      // Rank exact full-roll matches first, then higher wishlist share %, then trait matches
      enriched.sort((a, b) => {
        const rank = { exact: 3, traits: 2, trash: 1 };
        if (rank[b.matchType] !== rank[a.matchType]) {
          return rank[b.matchType] - rank[a.matchType];
        }
        return (b.wishlistSharePct ?? 0) - (a.wishlistSharePct ?? 0);
      });
      weapon.communityMatches = enriched.slice(0, 48);
    }
  }
}
