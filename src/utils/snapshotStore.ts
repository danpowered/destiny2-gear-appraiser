import type { GuardianProfile } from '../types/destiny.ts';

export interface SnapshotEntry {
  firstSeenAt: string;
  isBaseline: boolean;
}

export interface StoredSnapshotCache {
  baselineAt: string;
  items: Record<string, SnapshotEntry>;
}

export interface SnapshotBackupFile extends StoredSnapshotCache {
  version: 1;
  membershipId: string;
  displayName?: string;
  exportedAt: string;
}

const STORAGE_KEY_PREFIX = 'd2ga_snapshots_v1_';
const IDB_NAME = 'd2ga_snapshot_db_v1';
const IDB_STORE = 'snapshots';

function isValidIso(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function normalizeSnapshotRecord(raw: unknown): StoredSnapshotCache | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<StoredSnapshotCache>;
  if (!isValidIso(candidate.baselineAt) || !candidate.items || typeof candidate.items !== 'object') {
    return null;
  }

  const items: Record<string, SnapshotEntry> = {};
  for (const [id, entry] of Object.entries(candidate.items)) {
    if (!id || typeof entry !== 'object' || !entry) continue;
    if (!isValidIso(entry.firstSeenAt)) continue;
    items[id] = {
      firstSeenAt: entry.firstSeenAt,
      isBaseline: Boolean(entry.isBaseline),
    };
  }

  return {
    baselineAt: candidate.baselineAt,
    items,
  };
}

function readLocalSnapshot(membershipId: string): StoredSnapshotCache | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${membershipId}`);
    if (!raw) return null;
    return normalizeSnapshotRecord(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalSnapshot(membershipId: string, snapshot: StoredSnapshotCache): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${membershipId}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

function openSnapshotDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      resolve(db);
    };
    const timer = window.setTimeout(() => finish(null), 1200);

    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        finish(req.result);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        finish(null);
      };
      req.onblocked = () => {
        window.clearTimeout(timer);
        finish(null);
      };
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });
}

async function readIdbSnapshot(membershipId: string): Promise<StoredSnapshotCache | null> {
  const db = await openSnapshotDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(membershipId);
      req.onsuccess = () => {
        db.close();
        resolve(normalizeSnapshotRecord(req.result));
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {
        // Ignore
      }
      resolve(null);
    }
  });
}

async function writeIdbSnapshot(membershipId: string, snapshot: StoredSnapshotCache): Promise<void> {
  const db = await openSnapshotDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(snapshot, membershipId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // Ignore
      }
      resolve();
    }
  });
}

function pickEarlierEntry(
  candidates: Array<SnapshotEntry | null | undefined>
): SnapshotEntry | null {
  let best: SnapshotEntry | null = null;
  let bestMs = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    if (!candidate || !isValidIso(candidate.firstSeenAt)) continue;
    const ms = Date.parse(candidate.firstSeenAt);
    if (ms < bestMs || (ms === bestMs && best?.isBaseline && !candidate.isBaseline)) {
      best = candidate;
      bestMs = ms;
    }
  }
  return best;
}

function mergeRecords(
  records: Array<StoredSnapshotCache | null | undefined>
): StoredSnapshotCache | null {
  const valid = records.filter((r): r is StoredSnapshotCache => Boolean(r));
  if (valid.length === 0) return null;

  const baselineAt =
    valid
      .map((r) => r.baselineAt)
      .filter(isValidIso)
      .sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? valid[0].baselineAt;

  const items: Record<string, SnapshotEntry> = {};
  for (const rec of valid) {
    for (const [id, entry] of Object.entries(rec.items)) {
      const merged = pickEarlierEntry([items[id], entry]);
      if (merged) items[id] = merged;
    }
  }

  return { baselineAt, items };
}

function applySnapshotToProfile(
  profile: GuardianProfile,
  stored: StoredSnapshotCache | null
): { profile: GuardianProfile; nextSnapshot: StoredSnapshotCache } {
  const serverBaseline = profile.snapshotBaselineAt ?? profile.fetchedAt;
  const effectiveBaseline =
    stored && Date.parse(stored.baselineAt) < Date.parse(serverBaseline)
      ? stored.baselineAt
      : serverBaseline;

  const nextItems: Record<string, SnapshotEntry> = {};
  const hasPriorHistory = Boolean(stored) || Boolean(profile.hasSnapshotHistory);

  const mergeMeta = <T extends { instanceId: string; lootedAt?: string; isBaseline?: boolean }>(
    item: T
  ): T => {
    const serverObserved: SnapshotEntry | null =
      item.lootedAt && item.isBaseline === false
        ? { firstSeenAt: item.lootedAt, isBaseline: false }
        : null;
    const localPrev = stored?.items[item.instanceId];
    const earliest = pickEarlierEntry([localPrev, serverObserved]);

    if (earliest) {
      nextItems[item.instanceId] = earliest;
      return {
        ...item,
        lootedAt: earliest.firstSeenAt,
        isBaseline: earliest.isBaseline,
      };
    }

    // Never seen before on this browser, yet we already had a prior snapshot -> newly looted drop
    if (stored) {
      const entry: SnapshotEntry = {
        firstSeenAt: profile.fetchedAt,
        isBaseline: false,
      };
      nextItems[item.instanceId] = entry;
      return {
        ...item,
        lootedAt: entry.firstSeenAt,
        isBaseline: entry.isBaseline,
      };
    }

    const firstSeenAt = item.lootedAt ?? profile.fetchedAt;
    const isBaseline = item.isBaseline ?? true;
    nextItems[item.instanceId] = { firstSeenAt, isBaseline };
    return { ...item, lootedAt: firstSeenAt, isBaseline };
  };

  const armor = profile.armor.map(mergeMeta);
  const weapons = profile.weapons.map(mergeMeta);

  return {
    profile: {
      ...profile,
      armor,
      weapons,
      hasSnapshotHistory: hasPriorHistory,
      snapshotBaselineAt: effectiveBaseline,
    },
    nextSnapshot: {
      baselineAt: effectiveBaseline,
      items: nextItems,
    },
  };
}

export async function reconcileClientSnapshots(
  profile: GuardianProfile
): Promise<GuardianProfile> {
  if (profile.source !== 'live' || !profile.membershipId) return profile;

  const localSnap = readLocalSnapshot(profile.membershipId);
  const idbSnap = await readIdbSnapshot(profile.membershipId);
  const combinedStored = mergeRecords([localSnap, idbSnap]);

  const { profile: updatedProfile, nextSnapshot } = applySnapshotToProfile(
    profile,
    combinedStored
  );

  writeLocalSnapshot(profile.membershipId, nextSnapshot);
  await writeIdbSnapshot(profile.membershipId, nextSnapshot);

  return updatedProfile;
}

export function buildSnapshotBackupJson(profile: GuardianProfile): string {
  const membershipId = profile.membershipId;
  const localSnap = membershipId ? readLocalSnapshot(membershipId) : null;

  const items: Record<string, SnapshotEntry> = { ...(localSnap?.items ?? {}) };
  for (const item of [...profile.armor, ...profile.weapons]) {
    const candidate: SnapshotEntry | null = isValidIso(item.lootedAt)
      ? { firstSeenAt: item.lootedAt, isBaseline: Boolean(item.isBaseline) }
      : null;
    const merged = pickEarlierEntry([items[item.instanceId], candidate]);
    if (merged) {
      items[item.instanceId] = merged;
    }
  }

  const baselineAt =
    [localSnap?.baselineAt, profile.snapshotBaselineAt, profile.fetchedAt]
      .filter(isValidIso)
      .sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? new Date().toISOString();

  const backup: SnapshotBackupFile = {
    version: 1,
    membershipId,
    displayName: profile.displayName,
    exportedAt: new Date().toISOString(),
    baselineAt,
    items,
  };

  return JSON.stringify(backup, null, 2);
}

export async function importSnapshotBackup(
  profile: GuardianProfile,
  rawJson: string
): Promise<{ profile: GuardianProfile; importedCount: number }> {
  if (profile.source !== 'live' || !profile.membershipId) {
    throw new Error('Connect a live Bungie account before importing drop timestamps.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid snapshot backup format.');
  }

  const candidate = parsed as Partial<SnapshotBackupFile>;
  if (
    candidate.membershipId &&
    candidate.membershipId !== profile.membershipId
  ) {
    throw new Error(
      `This backup belongs to a different Bungie account (${candidate.displayName || candidate.membershipId}).`
    );
  }

  const imported = normalizeSnapshotRecord(parsed);
  if (!imported) {
    throw new Error('Backup file is missing valid baselineAt or items timestamps.');
  }

  const importedCount = Object.keys(imported.items).length;
  const localSnap = readLocalSnapshot(profile.membershipId);
  const idbSnap = await readIdbSnapshot(profile.membershipId);
  const merged = mergeRecords([localSnap, idbSnap, imported]);

  const { profile: updatedProfile, nextSnapshot } = applySnapshotToProfile(
    profile,
    merged
  );

  writeLocalSnapshot(profile.membershipId, nextSnapshot);
  await writeIdbSnapshot(profile.membershipId, nextSnapshot);

  return {
    profile: updatedProfile,
    importedCount,
  };
}
