import fs from 'node:fs/promises';
import path from 'node:path';

const SNAPSHOT_DIR = '/tmp/vanguard-vault-snapshots';

interface SnapshotEntry {
  firstSeenAt: string;
  isBaseline: boolean;
}

interface AccountSnapshot {
  baselineAt: string;
  items: Record<string, SnapshotEntry>;
}

export async function resolveItemSnapshotTimestamps(
  membershipId: string,
  instanceIds: string[]
): Promise<{
  hasSnapshotHistory: boolean;
  baselineAt: string;
  metaByInstance: Map<string, { lootedAt: string; isBaseline: boolean }>;
}> {
  const safeId = membershipId.replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = path.join(SNAPSHOT_DIR, `${safeId}.json`);
  const nowIso = new Date().toISOString();

  let existing: AccountSnapshot | null = null;
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as AccountSnapshot;
    if (parsed && parsed.items && typeof parsed.items === 'object') {
      existing = parsed;
    }
  } catch {
    // First sync for this membership
  }

  const isFirstSync = existing === null;
  const nextItems: Record<string, SnapshotEntry> = {};
  const metaByInstance = new Map<string, { lootedAt: string; isBaseline: boolean }>();

  for (const id of instanceIds) {
    const prev = existing?.items[id];
    if (prev) {
      nextItems[id] = prev;
      metaByInstance.set(id, { lootedAt: prev.firstSeenAt, isBaseline: prev.isBaseline });
    } else if (isFirstSync) {
      nextItems[id] = { firstSeenAt: nowIso, isBaseline: true };
      metaByInstance.set(id, { lootedAt: nowIso, isBaseline: true });
    } else {
      // Newly appeared after initial baseline sync -> real observed loot time!
      nextItems[id] = { firstSeenAt: nowIso, isBaseline: false };
      metaByInstance.set(id, { lootedAt: nowIso, isBaseline: false });
    }
  }

  const nextSnapshot: AccountSnapshot = {
    baselineAt: existing?.baselineAt ?? nowIso,
    items: nextItems,
  };

  try {
    await fs.mkdir(SNAPSHOT_DIR, { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(nextSnapshot), 'utf8');
  } catch {
    // Non-fatal if /tmp write fails
  }

  return {
    hasSnapshotHistory: !isFirstSync,
    baselineAt: nextSnapshot.baselineAt,
    metaByInstance,
  };
}
