import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  HelpCircle,
  Inbox,
  Layers,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ApiLogsModal } from './components/ApiLogsModal.tsx';
import { ArmorSetsModal } from './components/ArmorSetsModal.tsx';
import { HelpModal } from './components/HelpModal.tsx';
import { InventoryCleanupView } from './components/InventoryCleanupView.tsx';
import { KeepArmorSetsPanel } from './components/KeepArmorSetsPanel.tsx';
import { LatestDropsView } from './components/LatestDropsView.tsx';
import { ReferenceSections } from './components/ReferenceSections.tsx';
import { StatTargetsPanel } from './components/StatTargetsPanel.tsx';
import { ARMOR_SETS_CATALOG } from './data/armorSetsCatalog.ts';
import { DEMO_VAULT_PROFILE } from './data/demoVault.ts';
import {
  DEFAULT_ARMOR_CLEANUP_OPTIONS,
  DEFAULT_KEEP_ARMOR_SETS,
  DEFAULT_STAT_TARGETS,
  evaluateArmorVault,
  normalizeSetName,
} from './engine/armorEvaluator.ts';
import {
  DEFAULT_WEAPON_CLEANUP_OPTIONS,
  evaluateWeaponVault,
} from './engine/weaponEvaluator.ts';
import type {
  ArmorCleanupOptions,
  ArmorSetBonus,
  ArmorStatTarget,
  CrowdWishlistStats,
  GuardianProfile,
  WeaponCleanupOptions,
} from './types/destiny.ts';

type PrimaryTab = 'latest' | 'cleanup';

interface SessionStatus {
  authenticated: boolean;
  configured: boolean;
  membershipId: string | null;
  callbackUrl: string;
}

interface StoredSnapshotCache {
  baselineAt: string;
  items: Record<string, { firstSeenAt: string; isBaseline: boolean }>;
}

function reconcileClientSnapshots(profile: GuardianProfile): GuardianProfile {
  if (profile.source !== 'live' || !profile.membershipId) return profile;

  const storageKey = `d2ga_snapshots_v1_${profile.membershipId}`;
  let stored: StoredSnapshotCache | null = null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredSnapshotCache;
      if (parsed && parsed.items && typeof parsed.items === 'object' && parsed.baselineAt) {
        stored = parsed;
      }
    }
  } catch {
    stored = null;
  }

  const serverBaseline = profile.snapshotBaselineAt ?? profile.fetchedAt;
  const effectiveBaseline =
    stored && Date.parse(stored.baselineAt) < Date.parse(serverBaseline)
      ? stored.baselineAt
      : serverBaseline;

  const nextStoredItems: Record<string, { firstSeenAt: string; isBaseline: boolean }> = {};
  const hasPriorHistory = Boolean(stored) || Boolean(profile.hasSnapshotHistory);

  const mergeMeta = <T extends { instanceId: string; lootedAt?: string; isBaseline?: boolean }>(
    item: T
  ): T => {
    const serverObserved = item.lootedAt && item.isBaseline === false;
    if (serverObserved) {
      nextStoredItems[item.instanceId] = {
        firstSeenAt: item.lootedAt!,
        isBaseline: false,
      };
      return item;
    }

    const prev = stored?.items[item.instanceId];
    if (prev) {
      nextStoredItems[item.instanceId] = prev;
      return {
        ...item,
        lootedAt: prev.firstSeenAt,
        isBaseline: prev.isBaseline,
      };
    }

    // Never seen before on this browser, yet we already had a prior snapshot -> newly looted drop
    if (stored) {
      nextStoredItems[item.instanceId] = {
        firstSeenAt: profile.fetchedAt,
        isBaseline: false,
      };
      return {
        ...item,
        lootedAt: profile.fetchedAt,
        isBaseline: false,
      };
    }

    const firstSeenAt = item.lootedAt ?? profile.fetchedAt;
    const isBaseline = item.isBaseline ?? true;
    nextStoredItems[item.instanceId] = { firstSeenAt, isBaseline };
    return { ...item, lootedAt: firstSeenAt, isBaseline };
  };

  const armor = profile.armor.map(mergeMeta);
  const weapons = profile.weapons.map(mergeMeta);

  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        baselineAt: effectiveBaseline,
        items: nextStoredItems,
      } satisfies StoredSnapshotCache)
    );
  } catch {
    // Ignore storage quota errors
  }

  return {
    ...profile,
    armor,
    weapons,
    hasSnapshotHistory: hasPriorHistory,
    snapshotBaselineAt: effectiveBaseline,
  };
}

export default function App() {
  const [vaultSource, setVaultSource] = useState<'demo' | 'live'>('demo');
  const [demoProfile, setDemoProfile] = useState<GuardianProfile>(DEMO_VAULT_PROFILE);
  const [liveProfile, setLiveProfile] = useState<GuardianProfile | null>(null);
  const [session, setSession] = useState<SessionStatus>({
    authenticated: false,
    configured: false,
    membershipId: null,
    callbackUrl: `${window.location.origin}/api/auth/callback`,
  });

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [oauthSetupMissing, setOauthSetupMissing] = useState<string[] | null>(null);

  // Two-mode app architecture: Latest Gear Appraisal (main) vs Full Inventory Cleanup
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('latest');

  // Persistent multi-target 3-stat armor goals (shared by Latest Drops & Cleanup)
  const [statTargets, setStatTargets] = useState<ArmorStatTarget[]>(() => {
    try {
      const raw = localStorage.getItem('d2ga_stat_targets_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ArmorStatTarget[];
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_STAT_TARGETS;
  });

  const [shardOffTargetRolls, setShardOffTargetRolls] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('d2ga_shard_off_target_v2');
      if (raw !== null) return raw === 'true';
    } catch {
      // Ignore storage errors
    }
    return false;
  });

  const [assumeMasterworked, setAssumeMasterworked] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('d2ga_assume_mw_v1');
      if (raw !== null) return raw === 'true';
    } catch {
      // Ignore storage errors
    }
    return true;
  });

  useEffect(() => {
    try {
      localStorage.setItem('d2ga_stat_targets_v2', JSON.stringify(statTargets));
    } catch {
      // Ignore
    }
  }, [statTargets]);

  useEffect(() => {
    try {
      localStorage.setItem('d2ga_shard_off_target_v2', String(shardOffTargetRolls));
    } catch {
      // Ignore
    }
  }, [shardOffTargetRolls]);

  useEffect(() => {
    try {
      localStorage.setItem('d2ga_assume_mw_v1', String(assumeMasterworked));
    } catch {
      // Ignore
    }
  }, [assumeMasterworked]);

  const [keepArmorSets, setKeepArmorSets] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('d2ga_keep_sets_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((s): s is string => typeof s === 'string');
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_KEEP_ARMOR_SETS;
  });

  const [manifestArmorSets, setManifestArmorSets] = useState<ArmorSetBonus[]>(ARMOR_SETS_CATALOG);

  useEffect(() => {
    try {
      localStorage.setItem('d2ga_keep_sets_v1', JSON.stringify(keepArmorSets));
    } catch {
      // Ignore
    }
  }, [keepArmorSets]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/destiny/armor-sets')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sets?: ArmorSetBonus[] } | null) => {
        if (!cancelled && data?.sets && Array.isArray(data.sets) && data.sets.length > 0) {
          setManifestArmorSets(data.sets);
        }
      })
      .catch(() => {
        // Fallback to bundled ARMOR_SETS_CATALOG
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [fallbackCrowdStats, setFallbackCrowdStats] = useState<CrowdWishlistStats | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/destiny/wishlist?stats=1')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { crowdStats?: CrowdWishlistStats } | null) => {
        if (!cancelled && data?.crowdStats) {
          setFallbackCrowdStats(data.crowdStats);
        }
      })
      .catch(() => {
        // Ignore offline wishlist stats error; static fallback remains active
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Cleanup Mode exposed thresholds & archetype targeting
  const [armorCleanupOptions, setArmorCleanupOptions] = useState<ArmorCleanupOptions>(
    DEFAULT_ARMOR_CLEANUP_OPTIONS
  );
  const [weaponCleanupOptions, setWeaponCleanupOptions] = useState<WeaponCleanupOptions>(
    DEFAULT_WEAPON_CLEANUP_OPTIONS
  );

  // Lock & Bulk operation state
  const [busyLockIds, setBusyLockIds] = useState<Set<string>>(new Set());
  const [batchBusy, setBatchBusy] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showApiLogs, setShowApiLogs] = useState(false);
  const [showArmorSetsModal, setShowArmorSetsModal] = useState(false);

  const activeProfile = vaultSource === 'live' && liveProfile ? liveProfile : demoProfile;

  const { allArmorSets, ownedSetCounts } = useMemo(() => {
    const byNorm = new Map<string, ArmorSetBonus>();
    for (const s of ARMOR_SETS_CATALOG) {
      byNorm.set(normalizeSetName(s.setName), s);
    }
    for (const s of manifestArmorSets) {
      if (s?.setName) {
        byNorm.set(normalizeSetName(s.setName), s);
      }
    }
    const counts = new Map<string, number>();
    for (const item of activeProfile.armor) {
      if (!item.isArmor3 || item.armorTier === 0) continue;
      const norm = normalizeSetName(item.setName);
      counts.set(norm, (counts.get(norm) ?? 0) + 1);
      if (item.setBonus && !byNorm.has(norm)) {
        byNorm.set(norm, item.setBonus);
      }
    }
    const sorted = Array.from(byNorm.values()).sort((a, b) =>
      a.setName.localeCompare(b.setName)
    );
    return { allArmorSets: sorted, ownedSetCounts: counts };
  }, [manifestArmorSets, activeProfile.armor]);

  const toggleKeepSet = useCallback((setName: string) => {
    const norm = normalizeSetName(setName);
    setKeepArmorSets((prev) => {
      const exists = prev.some((s) => normalizeSetName(s) === norm);
      if (exists) {
        return prev.filter((s) => normalizeSetName(s) !== norm);
      }
      return [...prev, setName];
    });
  }, []);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session');
      if (!res.ok) return;
      const data = (await res.json()) as SessionStatus;
      setSession(data);
      return data;
    } catch {
      return undefined;
    }
  }, []);

  const loadLiveProfile = useCallback(async () => {
    setLoadingProfile(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/destiny/profile');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to load Bungie profile (${res.status})`);
      }
      const rawProfile = (await res.json()) as GuardianProfile;
      const profile = reconcileClientSnapshots(rawProfile);
      setLiveProfile(profile);
      setVaultSource('live');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sync Destiny 2 profile.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchSession().then((sess) => {
      if (sess?.authenticated) {
        loadLiveProfile();
      }
    });
  }, [fetchSession, loadLiveProfile]);

  useEffect(() => {
    const onAuthSuccess = () => {
      setOauthSetupMissing(null);
      fetchSession().then((sess) => {
        if (sess?.authenticated) {
          loadLiveProfile();
        }
      });
    };

    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && origin !== window.location.origin) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        onAuthSuccess();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        setErrorMessage(event.data?.error || 'Bungie.net authorization was cancelled or failed.');
      }
    };
    window.addEventListener('message', handleMessage);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('vvc_oauth');
      bc.onmessage = (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          onAuthSuccess();
        } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
          setErrorMessage(event.data?.error || 'Bungie.net authorization was cancelled or failed.');
        }
      };
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      bc?.close();
    };
  }, [fetchSession, loadLiveProfile]);

  const handleConnectBungie = async () => {
    setErrorMessage(null);
    try {
      const res = await fetch('/api/auth/url');
      const data = (await res.json()) as {
        configured: boolean;
        url: string | null;
        callbackUrl: string;
        missing?: string[];
      };

      if (!data.configured || !data.url) {
        setOauthSetupMissing(data.missing ?? ['BUNGIE_CLIENT_ID', 'BUNGIE_CLIENT_SECRET', 'BUNGIE_API_KEY']);
        return;
      }

      const popup = window.open(data.url, 'bungie_oauth_popup', 'width=640,height=740');
      if (!popup) {
        setErrorMessage('Popup blocked by your browser. Please allow popups for this site to connect Bungie.net.');
        return;
      }

      const pollTimer = window.setInterval(async () => {
        if (popup.closed) {
          window.clearInterval(pollTimer);
        }
        const sess = await fetchSession();
        if (sess?.authenticated) {
          window.clearInterval(pollTimer);
          if (!popup.closed) {
            try {
              popup.close();
            } catch {
              // Ignore if blocked
            }
          }
          loadLiveProfile();
        }
      }, 1500);

      window.setTimeout(() => window.clearInterval(pollTimer), 180_000);
    } catch {
      setErrorMessage('Could not start Bungie.net OAuth flow.');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
    } finally {
      setLiveProfile(null);
      setVaultSource('demo');
      fetchSession();
    }
  };

  // Baseline evaluation for Latest Drops (uses player's 3-stat targets, kept armor sets & standard comparison rules)
  const latestEvaluatedArmor = useMemo(
    () =>
      evaluateArmorVault(activeProfile.armor, {
        ...DEFAULT_ARMOR_CLEANUP_OPTIONS,
        statTargets,
        keepSets: keepArmorSets,
        shardOffTargetRolls,
        assumeMasterworked,
      }),
    [activeProfile.armor, statTargets, keepArmorSets, shardOffTargetRolls, assumeMasterworked]
  );

  const effectiveCrowdStats = activeProfile.crowdStats ?? fallbackCrowdStats;

  const latestEvaluatedWeapons = useMemo(
    () =>
      evaluateWeaponVault(
        activeProfile.weapons,
        DEFAULT_WEAPON_CLEANUP_OPTIONS,
        effectiveCrowdStats
      ),
    [activeProfile.weapons, effectiveCrowdStats]
  );

  // Threshold-driven evaluation for Full Inventory Cleanup
  const effectiveCleanupArmorOptions = useMemo<ArmorCleanupOptions>(
    () => ({
      ...armorCleanupOptions,
      statTargets,
      keepSets: keepArmorSets,
      shardOffTargetRolls,
      assumeMasterworked,
    }),
    [armorCleanupOptions, statTargets, keepArmorSets, shardOffTargetRolls, assumeMasterworked]
  );

  const cleanupEvaluatedArmor = useMemo(
    () => evaluateArmorVault(activeProfile.armor, effectiveCleanupArmorOptions),
    [activeProfile.armor, effectiveCleanupArmorOptions]
  );

  const cleanupEvaluatedWeapons = useMemo(
    () => evaluateWeaponVault(activeProfile.weapons, weaponCleanupOptions, effectiveCrowdStats),
    [activeProfile.weapons, weaponCleanupOptions, effectiveCrowdStats]
  );

  const latestBadge = useMemo(() => {
    const all = [...latestEvaluatedArmor, ...latestEvaluatedWeapons];
    const postmaster = all.filter((i) => !i.locked && i.location === 'Postmaster').length;
    const sessionStartMs = activeProfile.lastSession?.startedAt
      ? Date.parse(activeProfile.lastSession.startedAt)
      : Date.now() - 3 * 3600_000;
    const recent = all.filter((i) => {
      if (i.locked) return false;
      if (i.location === 'Postmaster') return true;
      if (i.lootedAt && !i.isBaseline) return Date.parse(i.lootedAt) >= sessionStartMs;
      if (i.isBaseline && i.location === 'Inventory') return true;
      return false;
    }).length;
    return { postmaster, recent };
  }, [latestEvaluatedArmor, latestEvaluatedWeapons, activeProfile.lastSession?.startedAt]);

  // Single item lock/unlock
  const handleToggleLock = async (instanceId: string, nextLocked: boolean) => {
    if (vaultSource === 'demo') {
      setDemoProfile((prev) => ({
        ...prev,
        armor: prev.armor.map((a) => (a.instanceId === instanceId ? { ...a, locked: nextLocked } : a)),
        weapons: prev.weapons.map((w) => (w.instanceId === instanceId ? { ...w, locked: nextLocked } : w)),
      }));
      return;
    }

    const armorMatch = activeProfile.armor.find((a) => a.instanceId === instanceId);
    const weaponMatch = activeProfile.weapons.find((w) => w.instanceId === instanceId);
    const target = armorMatch ?? weaponMatch;
    if (!target) return;

    setBusyLockIds((prev) => new Set(prev).add(instanceId));
    setErrorMessage(null);
    try {
      const res = await fetch('/api/destiny/lock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          itemId: target.instanceId,
          characterId: target.characterId || activeProfile.characters[0]?.characterId || '',
          membershipType: target.membershipType ?? activeProfile.membershipType,
          state: nextLocked,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'Failed to update Bungie lock state.');
      }

      setLiveProfile((prev) =>
        prev
          ? {
              ...prev,
              armor: prev.armor.map((a) => (a.instanceId === instanceId ? { ...a, locked: nextLocked } : a)),
              weapons: prev.weapons.map((w) => (w.instanceId === instanceId ? { ...w, locked: nextLocked } : w)),
            }
          : prev
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to toggle lock state.');
    } finally {
      setBusyLockIds((prev) => {
        const next = new Set(prev);
        next.delete(instanceId);
        return next;
      });
    }
  };

  // Batch Lock/Unlock (Latest Drops View)
  const handleBatchLock = async (items: Array<{ instanceId: string; nextLocked: boolean }>) => {
    if (items.length === 0) return;

    if (vaultSource === 'demo') {
      const desired = new Map(items.map((i) => [i.instanceId, i.nextLocked]));
      setDemoProfile((prev) => ({
        ...prev,
        armor: prev.armor.map((a) =>
          desired.has(a.instanceId) ? { ...a, locked: desired.get(a.instanceId)! } : a
        ),
        weapons: prev.weapons.map((w) =>
          desired.has(w.instanceId) ? { ...w, locked: desired.get(w.instanceId)! } : w
        ),
      }));
      return;
    }

    setBatchBusy(true);
    setErrorMessage(null);
    const updated = new Map<string, boolean>();
    let failedCount = 0;

    for (const entry of items) {
      const target =
        activeProfile.armor.find((a) => a.instanceId === entry.instanceId) ??
        activeProfile.weapons.find((w) => w.instanceId === entry.instanceId);
      if (!target) continue;

      try {
        const res = await fetch('/api/destiny/lock', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({
            itemId: target.instanceId,
            characterId: target.characterId || activeProfile.characters[0]?.characterId || '',
            membershipType: target.membershipType ?? activeProfile.membershipType,
            state: entry.nextLocked,
          }),
        });
        if (res.ok) {
          updated.set(entry.instanceId, entry.nextLocked);
        } else {
          failedCount++;
        }
      } catch {
        failedCount++;
      }
    }

    if (updated.size > 0) {
      setLiveProfile((prev) =>
        prev
          ? {
              ...prev,
              armor: prev.armor.map((a) =>
                updated.has(a.instanceId) ? { ...a, locked: updated.get(a.instanceId)! } : a
              ),
              weapons: prev.weapons.map((w) =>
                updated.has(w.instanceId) ? { ...w, locked: updated.get(w.instanceId)! } : w
              ),
            }
          : prev
      );
    }

    if (failedCount > 0) {
      setErrorMessage(
        `Updated ${updated.size} items, but ${failedCount} failed (Bungie API may restrict locking items while in Postmaster).`
      );
    }
    setBatchBusy(false);
  };

  // Bulk Unlock Trash for DIM (Full Inventory Cleanup View)
  const handleBulkUnlockItems = async (
    queue: Array<{
      kind: 'armor' | 'weapon';
      instanceId: string;
      characterId: string;
      membershipType: number;
      name: string;
    }>
  ) => {
    if (queue.length === 0) return;

    if (vaultSource === 'demo') {
      const ids = new Set(queue.map((q) => q.instanceId));
      setDemoProfile((prev) => ({
        ...prev,
        armor: prev.armor.map((a) => (ids.has(a.instanceId) ? { ...a, locked: false } : a)),
        weapons: prev.weapons.map((w) => (ids.has(w.instanceId) ? { ...w, locked: false } : w)),
      }));
      return;
    }

    setBulkProgress({ done: 0, total: queue.length });
    const unlockedIds = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const res = await fetch('/api/destiny/lock', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({
            itemId: item.instanceId,
            characterId: item.characterId || activeProfile.characters[0]?.characterId || '',
            membershipType: item.membershipType,
            state: false,
          }),
        });
        if (res.ok) {
          unlockedIds.add(item.instanceId);
        }
      } catch {
        // Continue remaining items
      }
      setBulkProgress({ done: i + 1, total: queue.length });
    }

    setLiveProfile((prev) =>
      prev
        ? {
            ...prev,
            armor: prev.armor.map((a) => (unlockedIds.has(a.instanceId) ? { ...a, locked: false } : a)),
            weapons: prev.weapons.map((w) => (unlockedIds.has(w.instanceId) ? { ...w, locked: false } : w)),
          }
        : prev
    );
    setBulkProgress(null);
  };

  const switchTab = (tab: PrimaryTab) => {
    setPrimaryTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToSection = (sectionId: string) => {
    if (sectionId === 'set-bonuses') {
      setShowArmorSetsModal(true);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#E6EBF5]">
      {/* Compact App Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0B0E14]/95 backdrop-blur border-b border-white/[0.08]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 min-h-14 py-2 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Destiny 2 Gear Appraiser
          </a>

          {/* Zone 2: Nav & Help Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => switchTab('latest')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                primaryTab === 'latest'
                  ? 'text-white underline underline-offset-4'
                  : 'hover:text-white hover:underline underline-offset-4'
              }`}
            >
              Latest Drops
            </button>
            <button
              type="button"
              onClick={() => switchTab('cleanup')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                primaryTab === 'cleanup'
                  ? 'text-white underline underline-offset-4'
                  : 'hover:text-white hover:underline underline-offset-4'
              }`}
            >
              Inventory Cleanup
            </button>
            <button
              type="button"
              onClick={() => setShowArmorSetsModal(true)}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Set Bonuses
            </button>
            <a
              href="#how-it-works"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How Scoring Works
            </a>
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="inline-flex items-center gap-1.5 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help</span>
            </button>
          </nav>

          {/* Zone 3: Account Name, Demo/Live Toggle & Connect/Sync CTA */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              aria-label="Help"
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#131722] border border-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Help</span>
            </button>

            <div
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#131722] border border-white/10 rounded-md text-xs text-slate-300 whitespace-nowrap shrink-0"
              title={`Active account: ${activeProfile.displayName}`}
            >
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-100 max-w-[140px] truncate">
                {activeProfile.displayName}
              </span>
            </div>

            <div
              role="group"
              aria-label="Vault Data Source"
              className="inline-flex items-center p-0.5 bg-[#131722] border border-white/10 rounded-md shrink-0"
            >
              <button
                type="button"
                onClick={() => setVaultSource('demo')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vaultSource === 'demo'
                    ? 'bg-[#1F2738] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  if (session.authenticated && liveProfile) {
                    setVaultSource('live');
                  } else if (session.authenticated) {
                    loadLiveProfile();
                  } else {
                    handleConnectBungie();
                  }
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vaultSource === 'live'
                    ? 'bg-sky-500 text-[#0B0E14] font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Live
              </button>
            </div>

            {session.authenticated ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={loadLiveProfile}
                  disabled={loadingProfile}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold bg-sky-500 text-[#0B0E14] rounded-md hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
                  <span>{loadingProfile ? 'Syncing...' : 'Sync Vault'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out of Bungie.net"
                  aria-label="Sign out of Bungie.net"
                  className="p-1.5 text-slate-400 hover:text-white bg-[#131722] border border-white/10 rounded-md hover:border-white/25 transition-colors shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConnectBungie}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold bg-[#E5A93C] text-[#0B0E14] rounded-md hover:bg-[#f0b953] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Connect Bungie.net</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile account strip */}
        <div className="sm:hidden border-t border-white/[0.06] px-4 py-1.5 flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <User className="w-3 h-3 shrink-0" />
            <strong className="text-slate-200 font-medium truncate">{activeProfile.displayName}</strong>
          </span>
          <span className="text-[11px] text-slate-500">
            {vaultSource === 'live' ? 'Live Bungie Account' : 'Demo Sandbox'}
          </span>
        </div>
      </header>

      <main id="top" className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-6">
        {/* OAuth Setup Helper (shown only if user clicks Connect Bungie before secrets are set) */}
        {oauthSetupMissing && (
          <div className="bg-[#131722] border border-amber-500/40 rounded-lg p-5 space-y-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-amber-300">
                  Bungie.net Developer Credentials Needed for Live Sync
                </h2>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  To connect a live Bungie account, add <code className="font-mono text-white">{oauthSetupMissing.join(', ')}</code> in AI Studio Secrets and register this Redirect URL in your Bungie Developer Portal:
                </p>
                <p className="mt-2 font-mono text-xs text-sky-300 bg-[#0B0E14] border border-white/10 rounded px-3 py-2 inline-block">
                  {session.callbackUrl}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Meanwhile, Demo / Sandbox Mode is active below so you can test every feature immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOauthSetupMissing(null)}
                className="text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="bg-rose-950/40 border border-rose-500/40 rounded-lg p-4 flex items-center justify-between gap-4">
            <p className="text-xs text-rose-200">{errorMessage}</p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowApiLogs(true)}
                className="text-xs font-medium text-sky-300 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                View API Logs
              </button>
              {vaultSource === 'live' && (
                <button
                  type="button"
                  onClick={() => setVaultSource('demo')}
                  className="text-xs font-medium text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Demo Mode
                </button>
              )}
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs text-rose-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Primary Two-Use Tab Switcher */}
        <div
          role="tablist"
          aria-label="Appraisal Modes"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === 'latest'}
            onClick={() => setPrimaryTab('latest')}
            className={`text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
              primaryTab === 'latest'
                ? 'bg-[#151B2B] border-sky-400/60 text-white'
                : 'bg-[#131722]/70 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  primaryTab === 'latest'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-white/[0.04] text-slate-400'
                }`}
              >
                <Inbox className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">Latest Drops &amp; Postmaster</div>
                <div className="text-xs text-slate-400 truncate">
                  Postmaster &amp; latest session drops compared against your Vault
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs tabular-nums">
              {latestBadge.postmaster > 0 && (
                <span className="px-2 py-0.5 rounded bg-[#E5A93C]/20 text-[#E5A93C] font-semibold">
                  {latestBadge.postmaster} PM
                </span>
              )}
              <span className="px-2 py-0.5 rounded bg-white/[0.06] text-slate-300">
                {latestBadge.recent}
              </span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === 'cleanup'}
            onClick={() => setPrimaryTab('cleanup')}
            className={`text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
              primaryTab === 'cleanup'
                ? 'bg-[#151B2B] border-sky-400/60 text-white'
                : 'bg-[#131722]/70 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  primaryTab === 'cleanup'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-white/[0.04] text-slate-400'
                }`}
              >
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">Full Inventory Cleanup</div>
                <div className="text-xs text-slate-400 truncate">
                  Thin near-duplicates, compare sets &amp; tune thresholds
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 font-mono text-xs tabular-nums shrink-0">
              {cleanupEvaluatedArmor.length + cleanupEvaluatedWeapons.length}
            </span>
          </button>
        </div>

        {/* Active Tab Workspace */}
        {(() => {
          const hasEnabledTargets = statTargets.some((t) => t.enabled);
          const statTargetsPanel = (
            <StatTargetsPanel
              targets={statTargets}
              onTargetsChange={setStatTargets}
            />
          );
          const keepSetsPanel = (
            <KeepArmorSetsPanel
              allSets={allArmorSets}
              keepSets={keepArmorSets}
              onKeepSetsChange={setKeepArmorSets}
              ownedSetCounts={ownedSetCounts}
              onSeeMoreInfo={() => setShowArmorSetsModal(true)}
            />
          );

          return primaryTab === 'latest' ? (
            <LatestDropsView
              evaluatedArmor={latestEvaluatedArmor}
              evaluatedWeapons={latestEvaluatedWeapons}
              lastSession={activeProfile.lastSession}
              hasSnapshotHistory={activeProfile.hasSnapshotHistory}
              snapshotBaselineAt={activeProfile.snapshotBaselineAt}
              vaultSource={vaultSource}
              assumeMasterworked={assumeMasterworked}
              onAssumeMasterworkedChange={setAssumeMasterworked}
              shardOffTargetRolls={shardOffTargetRolls}
              onShardOffTargetChange={setShardOffTargetRolls}
              hasEnabledTargets={hasEnabledTargets}
              statTargetsPanel={statTargetsPanel}
              keepSetsPanel={keepSetsPanel}
              loadingProfile={loadingProfile}
              busyLockIds={busyLockIds}
              batchBusy={batchBusy}
              onToggleLock={handleToggleLock}
              onBatchLock={handleBatchLock}
            />
          ) : (
            <InventoryCleanupView
              evaluatedArmor={cleanupEvaluatedArmor}
              evaluatedWeapons={cleanupEvaluatedWeapons}
              assumeMasterworked={assumeMasterworked}
              onAssumeMasterworkedChange={setAssumeMasterworked}
              shardOffTargetRolls={shardOffTargetRolls}
              onShardOffTargetChange={setShardOffTargetRolls}
              hasEnabledTargets={hasEnabledTargets}
              statTargetsPanel={statTargetsPanel}
              keepSetsPanel={keepSetsPanel}
              armorOptions={effectiveCleanupArmorOptions}
              onArmorOptionsChange={setArmorCleanupOptions}
              weaponOptions={weaponCleanupOptions}
              onWeaponOptionsChange={setWeaponCleanupOptions}
              loadingProfile={loadingProfile}
              busyLockIds={busyLockIds}
              batchBusy={batchBusy}
              onToggleLock={handleToggleLock}
              onBatchLock={handleBatchLock}
              membershipType={activeProfile.membershipType}
              defaultCharacterId={activeProfile.characters[0]?.characterId ?? ''}
              onBulkUnlockItems={handleBulkUnlockItems}
              bulkProgress={bulkProgress}
            />
          );
        })()}

        {/* Reference Cheat Sheets */}
        <ReferenceSections />
      </main>

      <footer className="border-t border-white/[0.08] mt-16 py-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Destiny 2 Gear Appraiser · Armor 3.0 &amp; Weapon Roll Evaluator</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="text-slate-400 hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Help
            </button>
            <button
              type="button"
              onClick={() => setShowApiLogs(true)}
              className="text-slate-400 hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              API Logs
            </button>
            <span>OAuth tokens remain encrypted server-side in HTTP-only cookies</span>
          </div>
        </div>
      </footer>

      <ArmorSetsModal
        open={showArmorSetsModal}
        onClose={() => setShowArmorSetsModal(false)}
        armorSets={allArmorSets}
        keepSets={keepArmorSets}
        onToggleKeepSet={toggleKeepSet}
        ownedSetCounts={ownedSetCounts}
      />
      <HelpModal
        open={showHelp}
        onClose={() => setShowHelp(false)}
        onJumpToSection={jumpToSection}
      />
      <ApiLogsModal open={showApiLogs} onClose={() => setShowApiLogs(false)} />
    </div>
  );
}
