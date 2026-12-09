import { useEffect } from 'react';
import { GraduationCap, ShieldCheck, Sparkles, Unlock, X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function HelpModal({ open, onClose, onJumpToSection }: HelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleNavigate = (sectionId: string) => {
    onClose();
    onJumpToSection(sectionId);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#131722] border border-white/15 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-sky-400">
              Armor 3.0 Pareto Evaluator · Weapon Roll Coach
            </p>
            <h2 id="help-modal-title" className="text-lg font-display font-bold text-white mt-0.5">
              Destiny 2 Gear Appraiser — Quick Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs text-slate-300 leading-relaxed">
          <div className="bg-[#0B0E14] border border-white/10 rounded-lg p-4 space-y-1.5">
            <h3 className="text-sm font-semibold text-white">
              Keep what builds power. Dismantle every duplicate with confidence.
            </h3>
            <p>
              Connect your live Bungie.net account or explore the pre-loaded Demo Sandbox to spot dominated duplicates, Tier 5 stat winners, protected set-bonus anchors, and multi-perk weapon rolls in plain English.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span>Latest Drops &amp; Postmaster</span>
              </div>
              <p className="text-slate-400">
                Appraises <strong className="text-slate-200">Postmaster</strong> and latest session drops against your Vault and the <strong className="text-slate-200">DIM Community Wishlist (choosy_voltron.txt)</strong>, highlighting PvE, PvP, and buildcraft synergy rolls.
              </p>
            </div>

            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <GraduationCap className="w-4 h-4 text-emerald-400" />
                <span>3-Stat Targets &amp; Cleanup</span>
              </div>
              <p className="text-slate-400">
                Add <strong className="text-slate-200">3-Stat Armor Targets</strong> (e.g. Weapons · Super · Grenade, Health · Weapons · Class). See <strong className="text-slate-200">How Scoring Works</strong> below for PvE vs. PvP stat guidance.
              </p>
            </div>

            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#E5A93C]" />
                <span>Demo vs. Live Sync</span>
              </div>
              <p className="text-slate-400">
                Use <strong className="text-slate-200">Demo</strong> in the top bar to test every threshold and coaching verdict safely. Switch to <strong className="text-slate-200">Live</strong> and click <strong className="text-slate-200">Connect Bungie.net</strong> to appraise your real vault and toggle in-game locks.
              </p>
            </div>

            <div className="bg-[#0B0E14] border border-white/[0.08] rounded-lg p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <Unlock className="w-4 h-4 text-rose-400" />
                <span>DIM Cleanup Workflow</span>
              </div>
              <p className="text-slate-400">
                Click <strong className="text-slate-200">Unlock Trash</strong> to unlock dominated, near-duplicate, and superseded Safe-to-Dismantle gear while keeping winners and usable rolls locked. Then search <code className="font-mono text-sky-300">is:unlocked</code> in DIM to dismantle safely.
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-[#0B0E14] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => handleNavigate('set-bonuses')}
              className="text-sky-400 hover:text-sky-300 underline underline-offset-4 cursor-pointer"
            >
              View Set Bonuses
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('how-it-works')}
              className="text-sky-400 hover:text-sky-300 underline underline-offset-4 cursor-pointer"
            >
              How Scoring Works
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold bg-white/10 text-white rounded-md hover:bg-white/15 transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
