import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  GraduationCap,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Swords,
  Unlock,
} from 'lucide-react';
import { ApiLogsModal } from './components/ApiLogsModal.tsx';
import { ArmorCard } from './components/ArmorCard.tsx';
import { ReferenceSections } from './components/ReferenceSections.tsx';
import { WeaponCard } from './components/WeaponCard.tsx';
import { DEMO_VAULT_PROFILE } from './data/demoVault.ts';
import { evaluateArmorVault } from './engine/armorEvaluator.ts';
import { evaluateWeaponVault } from './engine/weaponEvaluator.ts';
import type {
  CombatMode,
  GuardianClass,
  GuardianProfile,
} from './types/destiny.ts';

type VaultTab = 'armor' | 'weapons';
type ArmorVerdictFilter = 'all' | 'keep' | 'shard' | 'legacy';
type WeaponVerdictFilter = 'all' | 'keep' | 'shard' | 'review';

interface SessionStatus {
  authenticated: boolean;
  configured: boolean;
  membershipId: string | null;
  callbackUrl: string;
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

  // Workspace Controls
  const [activeTab, setActiveTab] = useState<VaultTab>('armor');
  const [coachMode, setCoachMode] = useState<boolean>(true);
  const [combatMode, setCombatMode] = useState<CombatMode>('PvE');

  // Filters
  const [classFilter, setClassFilter] = useState<'All' | GuardianClass>('All');
  const [armorVerdictFilter, setArmorVerdictFilter] = useState<ArmorVerdictFilter>('all');
  const [weaponVerdictFilter, setWeaponVerdictFilter] = useState<WeaponVerdictFilter>('all');
  const [setFilter, setSetFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Lock & Bulk Unlock state
  const [busyLockIds, setBusyLockIds] = useState<Set<string>>(new Set());
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const [copiedDimQuery, setCopiedDimQuery] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [showApiLogs, setShowApiLogs] = useState(false);

  const activeProfile = vaultSource === 'live' && liveProfile ? liveProfile : demoProfile;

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
      const profile = (await res.json()) as GuardianProfile;
      setLiveProfile(profile);
      setVaultSource('live');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sync Destiny 2 profile.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  // On mount, inspect session; if already authenticated, hydrate live vault
  useEffect(() => {
    fetchSession().then((sess) => {
      if (sess?.authenticated) {
        loadLiveProfile();
      }
    });
  }, [fetchSession, loadLiveProfile]);

  // Listen for Bungie OAuth2 popup completion via postMessage OR BroadcastChannel (COOP-safe)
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

      // Fallback poll in case Cross-Origin-Opener-Policy severs window.opener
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

      // Stop polling after 3 minutes max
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

  // Run Armor 3.0 & Weapon Roll Evaluators
  const evaluatedArmor = useMemo(
    () => evaluateArmorVault(activeProfile.armor, combatMode),
    [activeProfile.armor, combatMode]
  );

  const evaluatedWeapons = useMemo(
    () => evaluateWeaponVault(activeProfile.weapons, combatMode),
    [activeProfile.weapons, combatMode]
  );

  // Armor Sets available in active profile
  const availableSets = useMemo(() => {
    const sets = new Set<string>();
    for (const item of evaluatedArmor) {
      sets.add(item.setName);
    }
    return ['All', ...Array.from(sets).sort((a, b) => a.localeCompare(b))];
  }, [evaluatedArmor]);

  // Filtered Lists
  const filteredArmor = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedArmor
      .filter((item) => {
        if (classFilter !== 'All' && item.guardianClass !== classFilter) return false;
        if (armorVerdictFilter !== 'all' && item.verdictCategory !== armorVerdictFilter) return false;
        if (setFilter !== 'All' && item.setName !== setFilter) return false;
        if (q) {
          const hay = `${item.name} ${item.setName} ${item.archetype} ${item.slot} ${item.guardianClass} ${item.verdict}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);
  }, [evaluatedArmor, classFilter, armorVerdictFilter, setFilter, searchQuery]);

  const filteredWeapons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedWeapons
      .filter((item) => {
        if (weaponVerdictFilter !== 'all' && item.verdictCategory !== weaponVerdictFilter) return false;
        if (q) {
          const perks = [...item.column3Perks, ...item.column4Perks].map((p) => p.name).join(' ');
          const hay = `${item.name} ${item.weaponType} ${item.damageType} ${perks} ${item.verdict}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);
  }, [evaluatedWeapons, weaponVerdictFilter, searchQuery]);

  // KPI Metrics
  const statsSummary = useMemo(() => {
    const armorKeep = evaluatedArmor.filter((a) => a.verdictCategory === 'keep').length;
    const armorTrash = evaluatedArmor.filter((a) => a.verdictCategory !== 'keep').length;
    const weaponKeep = evaluatedWeapons.filter((w) => w.verdictCategory === 'keep').length;
    const weaponTrash = evaluatedWeapons.filter((w) => w.verdictCategory === 'shard').length;

    const lockedTrashItems = [
      ...evaluatedArmor
        .filter((a) => a.verdictCategory !== 'keep' && a.locked)
        .map((a) => ({
          kind: 'armor' as const,
          instanceId: a.instanceId,
          characterId: a.characterId,
          membershipType: a.membershipType ?? activeProfile.membershipType,
          name: a.name,
        })),
      ...evaluatedWeapons
        .filter((w) => w.verdictCategory === 'shard' && w.locked)
        .map((w) => ({
          kind: 'weapon' as const,
          instanceId: w.instanceId,
          characterId: w.characterId,
          membershipType: w.membershipType ?? activeProfile.membershipType,
          name: w.name,
        })),
    ];

    return {
      totalItems: evaluatedArmor.length + evaluatedWeapons.length,
      keepers: armorKeep + weaponKeep,
      safeToShard: armorTrash + weaponTrash,
      lockedTrashItems,
    };
  }, [evaluatedArmor, evaluatedWeapons, activeProfile.membershipType]);

  // Lock / Unlock single item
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

  // Bulk Unlock Trash for DIM
  const handleBulkUnlockTrash = async () => {
    const queue = statsSummary.lockedTrashItems;
    if (queue.length === 0) {
      setShowBulkConfirm(false);
      return;
    }

    if (vaultSource === 'demo') {
      const ids = new Set(queue.map((q) => q.instanceId));
      setDemoProfile((prev) => ({
        ...prev,
        armor: prev.armor.map((a) => (ids.has(a.instanceId) ? { ...a, locked: false } : a)),
        weapons: prev.weapons.map((w) => (ids.has(w.instanceId) ? { ...w, locked: false } : w)),
      }));
      setShowBulkConfirm(false);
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
    setShowBulkConfirm(false);
  };

  const copyDimFilter = async () => {
    try {
      await navigator.clipboard.writeText('is:unlocked');
      setCopiedDimQuery(true);
      setTimeout(() => setCopiedDimQuery(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const resetFilters = () => {
    setClassFilter('All');
    setArmorVerdictFilter('all');
    setWeaponVerdictFilter('all');
    setSetFilter('All');
    setSearchQuery('');
  };

  const jumpToTab = (tab: VaultTab) => {
    setActiveTab(tab);
    document.getElementById('vault-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#E6EBF5]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#0B0E14]/95 backdrop-blur border-b border-white/[0.08]">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Vanguard Vault Coach
          </a>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => jumpToTab('armor')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Armor Vault
            </button>
            <button
              type="button"
              onClick={() => jumpToTab('weapons')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Weapon Rolls
            </button>
            <a
              href="#set-bonuses"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Set Bonuses
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How Scoring Works
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            {session.authenticated ? (
              <button
                type="button"
                onClick={loadLiveProfile}
                disabled={loadingProfile}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-sky-500 text-[#0B0E14] rounded-md hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
                <span>{loadingProfile ? 'Syncing Vault...' : 'Sync Bungie Vault'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnectBungie}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E5A93C] text-[#0B0E14] rounded-md hover:bg-[#f0b953] transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Connect Bungie.net</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#131722] border border-white/10 rounded-xl overflow-hidden">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-sky-400">
                Armor 3.0 Pareto Evaluator · Weapon Roll Coach
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                Keep what builds power. Dismantle every duplicate with confidence.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Connect your live Bungie.net account or explore our pre-loaded Demo Sandbox to spot Legacy 2.0 leftovers, Tier 5 stat winners, protected set-bonus anchors, and multi-perk weapon rolls in plain English.
              </p>
            </div>

            {/* Sandbox vs Live Mode Switcher */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div className="inline-flex items-center p-1 bg-[#0B0E14] border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => setVaultSource('demo')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    vaultSource === 'demo'
                      ? 'bg-[#1F2738] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Demo / Sandbox Mode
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
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    vaultSource === 'live'
                      ? 'bg-sky-500 text-[#0B0E14] font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {session.authenticated ? 'Live Bungie Account' : 'Live Account (Sign In)'}
                </button>
              </div>

              <span className="text-xs text-slate-400">
                Viewing: <strong className="text-slate-200 font-medium">{activeProfile.displayName}</strong>
              </span>

              {session.authenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#0B0E14]">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/orbital_vault_armory_1796311297506.jpg"
                alt="Orbital Destiny armor and weapon schematic display"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#161D2F] via-[#0E131D] to-[#0B0E14]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-black/30 to-transparent lg:bg-gradient-to-r lg:from-[#131722] lg:via-black/20 lg:to-transparent" />
          </div>
        </section>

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
                  Meanwhile, Demo / Sandbox Mode is active below so you can test every Armor 3.0 and Weapon Coach feature immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOauthSetupMissing(null)}
                className="text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0"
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
                className="text-xs font-medium text-sky-300 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                View API Logs
              </button>
              {vaultSource === 'live' && (
                <button
                  type="button"
                  onClick={() => setVaultSource('demo')}
                  className="text-xs font-medium text-white underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Use Demo Mode
                </button>
              )}
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs text-rose-300 hover:text-white whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* 4-Column KPI Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#131722] border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Evaluated Gear</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-white">
              {statsSummary.totalItems}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {evaluatedArmor.length} Armor · {evaluatedWeapons.length} Weapons
            </div>
          </div>

          <div className="bg-[#131722] border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Recommended Keepers</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-400">
              {statsSummary.keepers}
            </div>
            <div className="mt-1 text-xs text-slate-400">Protected rolls &amp; set anchors</div>
          </div>

          <div className="bg-[#131722] border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Safe to Dismantle</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-rose-400">
              {statsSummary.safeToShard}
            </div>
            <div className="mt-1 text-xs text-slate-400">Dominated, Legacy 2.0 &amp; dupes</div>
          </div>

          <div className="bg-[#131722] border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Locked Trash Queue</div>
            <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[#E5A93C]">
              {statsSummary.lockedTrashItems.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">Ready to unlock for DIM cleanup</div>
          </div>
        </section>

        {/* Workspace Controls & Item List */}
        <section id="vault-workspace" className="space-y-4 scroll-mt-20">
          {/* Primary Workspace Toolbar */}
          <div className="bg-[#131722] border border-white/10 rounded-lg p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Armor vs Weapons Switch */}
              <div className="inline-flex items-center p-1 bg-[#0B0E14] border border-white/10 rounded-md">
                <button
                  type="button"
                  onClick={() => setActiveTab('armor')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'armor'
                      ? 'bg-[#1F2738] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Armor 3.0 ({evaluatedArmor.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('weapons')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'weapons'
                      ? 'bg-[#1F2738] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Weapons ({evaluatedWeapons.length})
                </button>
              </div>

              {/* PvE vs PvP Priority Toggle */}
              <div className="inline-flex items-center p-1 bg-[#0B0E14] border border-white/10 rounded-md">
                <button
                  type="button"
                  onClick={() => setCombatMode('PvE')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    combatMode === 'PvE'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>PvE Priority</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCombatMode('PvP')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    combatMode === 'PvP'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>PvP Priority</span>
                </button>
              </div>

              {/* Coach Mode Toggle */}
              <button
                type="button"
                onClick={() => setCoachMode((v) => !v)}
                aria-pressed={coachMode}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  coachMode
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Coach Mode: {coachMode ? 'On' : 'Off'}</span>
              </button>
            </div>

            {/* Bulk Unlock Trash for DIM */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={statsSummary.lockedTrashItems.length === 0 || Boolean(bulkProgress)}
                onClick={() => setShowBulkConfirm((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-rose-500/15 border border-rose-500/40 text-rose-200 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>
                  Bulk Unlock Trash for DIM ({statsSummary.lockedTrashItems.length})
                </span>
              </button>
            </div>
          </div>

          {/* Bulk Unlock Confirmation Panel */}
          {showBulkConfirm && (
            <div className="bg-[#161B29] border border-rose-500/40 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white">
                  Unlock {statsSummary.lockedTrashItems.length} Safe-to-Shard Items?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                  This unlocks every dominated Armor 3.0 piece, Legacy 2.0 gear, and inferior weapon duplicate while leaving your keepers safely locked. Afterward, search{' '}
                  <code className="font-mono text-sky-300 bg-[#0B0E14] px-1.5 py-0.5 rounded">is:unlocked</code>{' '}
                  in DIM or dismantle unlocked items directly in-game.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={copyDimFilter}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#0B0E14] border border-white/15 rounded-md text-slate-200 hover:border-white/30 whitespace-nowrap shrink-0"
                >
                  {copiedDimQuery ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDimQuery ? 'Copied is:unlocked' : 'Copy is:unlocked'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkConfirm(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-400 hover:text-white whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(bulkProgress)}
                  onClick={handleBulkUnlockTrash}
                  className="px-4 py-2 text-xs font-semibold bg-rose-500 text-white rounded-md hover:bg-rose-400 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {bulkProgress
                    ? `Unlocking ${bulkProgress.done} / ${bulkProgress.total}...`
                    : 'Confirm Unlock All Trash'}
                </button>
              </div>
            </div>
          )}

          {/* Secondary Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-1">
            <div className="flex flex-wrap items-center gap-3">
              {activeTab === 'armor' && (
                <>
                  {/* Class Filter */}
                  <div className="inline-flex items-center p-0.5 bg-[#131722] border border-white/10 rounded-md">
                    {(['All', 'Titan', 'Hunter', 'Warlock'] as const).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setClassFilter(cls)}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          classFilter === cls
                            ? 'bg-[#222B3E] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>

                  {/* Armor Verdict Filter */}
                  <div className="inline-flex items-center p-0.5 bg-[#131722] border border-white/10 rounded-md">
                    {(
                      [
                        { id: 'all', label: 'All Verdicts' },
                        { id: 'keep', label: 'Keep' },
                        { id: 'shard', label: 'Safe to Shard' },
                        { id: 'legacy', label: 'Legacy 2.0' },
                      ] as const
                    ).map((vf) => (
                      <button
                        key={vf.id}
                        type="button"
                        onClick={() => setArmorVerdictFilter(vf.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          armorVerdictFilter === vf.id
                            ? 'bg-[#222B3E] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {vf.label}
                      </button>
                    ))}
                  </div>

                  {/* Armor Set Select */}
                  <select
                    aria-label="Filter by Armor Set"
                    value={setFilter}
                    onChange={(e) => setSetFilter(e.target.value)}
                    className="bg-[#131722] border border-white/10 rounded-md px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                  >
                    {availableSets.map((s) => (
                      <option key={s} value={s}>
                        {s === 'All' ? 'All Armor Sets' : `${s} Set`}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {activeTab === 'weapons' && (
                <div className="inline-flex items-center p-0.5 bg-[#131722] border border-white/10 rounded-md">
                  {(
                    [
                      { id: 'all', label: 'All Verdicts' },
                      { id: 'keep', label: 'Keep' },
                      { id: 'shard', label: 'Safe to Shard' },
                      { id: 'review', label: 'Needs Review' },
                    ] as const
                  ).map((vf) => (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => setWeaponVerdictFilter(vf.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        weaponVerdictFilter === vf.id
                          ? 'bg-[#222B3E] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {vf.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'armor'
                    ? 'Search armor, set, archetype...'
                    : 'Search weapon, perk, element...'
                }
                className="w-full bg-[#131722] border border-white/10 rounded-md pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {/* Loading Skeletons */}
          {loadingProfile ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#131722] border border-white/10 rounded-lg p-5 h-36 animate-pulse"
                />
              ))}
            </div>
          ) : activeTab === 'armor' ? (
            filteredArmor.length > 0 ? (
              <div className="space-y-3">
                {filteredArmor.map((item) => (
                  <ArmorCard
                    key={item.instanceId}
                    item={item}
                    coachMode={coachMode}
                    combatMode={combatMode}
                    busyLock={busyLockIds.has(item.instanceId)}
                    onToggleLock={handleToggleLock}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-[#131722] border border-white/10 rounded-lg p-10 text-center space-y-3">
                <p className="text-sm font-medium text-white">No armor pieces match your active filters.</p>
                <p className="text-xs text-slate-400">
                  Try clearing the Armor Set, Class, or Verdict filter to inspect the rest of your vault.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-xs font-medium bg-white/10 text-white rounded-md hover:bg-white/15 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            )
          ) : filteredWeapons.length > 0 ? (
            <div className="space-y-3">
              {filteredWeapons.map((item) => (
                <WeaponCard
                  key={item.instanceId}
                  item={item}
                  coachMode={coachMode}
                  busyLock={busyLockIds.has(item.instanceId)}
                  onToggleLock={handleToggleLock}
                />
              ))}
            </div>
          ) : (
            <div className="bg-[#131722] border border-white/10 rounded-lg p-10 text-center space-y-3">
              <p className="text-sm font-medium text-white">No weapons match your active filters.</p>
              <p className="text-xs text-slate-400">
                Try clearing the Verdict filter or search query to inspect all evaluated weapons.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-medium bg-white/10 text-white rounded-md hover:bg-white/15 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          )}
        </section>

        {/* Reference Cheat Sheets */}
        <ReferenceSections />
      </main>

      <footer className="border-t border-white/[0.08] mt-16 py-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Vanguard Vault Coach · Destiny 2 Armor 3.0 &amp; Weapon Roll Evaluator</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setShowApiLogs(true)}
              className="text-slate-400 hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              API Logs
            </button>
            <span>OAuth tokens remain encrypted server-side in HTTP-only cookies</span>
          </div>
        </div>
      </footer>

      <ApiLogsModal open={showApiLogs} onClose={() => setShowApiLogs(false)} />
    </div>
  );
}
