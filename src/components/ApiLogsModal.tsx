import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

interface DiagnosticLogEntry {
  id: number;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  source: 'OAuth' | 'Manifest' | 'BungieAPI' | 'Server';
  message: string;
  detail?: string;
  durationMs?: number;
}

interface DiagnosticsResponse {
  logs: DiagnosticLogEntry[];
  manifest: {
    cached: boolean;
    version: string | null;
    fetchedAt: string | null;
    counts: { items: number; stats: number; socketCategories: number; itemSets: number } | null;
  };
  memory: {
    rssMB: number;
    heapUsedMB: number;
    heapTotalMB: number;
  };
  uptimeSeconds: number;
  bungieConfigured: boolean;
  authenticated: boolean;
}

interface ApiLogsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiLogsModal({ open, onClose }: ApiLogsModalProps) {
  const [data, setData] = useState<DiagnosticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchErr, setFetchErr] = useState<string | null>(null);

  const loadDiagnostics = useCallback(async () => {
    setLoading(true);
    setFetchErr(null);
    try {
      const res = await fetch('/api/diagnostics');
      if (!res.ok) {
        throw new Error(`Failed to load diagnostics (${res.status})`);
      }
      const json = (await res.json()) as DiagnosticsResponse;
      setData(json);
    } catch (err) {
      setFetchErr(err instanceof Error ? err.message : 'Unable to reach /api/diagnostics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadDiagnostics();
    }
  }, [open, loadDiagnostics]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-logs-title"
    >
      <div className="bg-[#131722] border border-white/15 rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 id="api-logs-title" className="text-base font-semibold text-white">
              Bungie API &amp; Manifest Diagnostics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sanitized server events (tokens and secrets are never logged).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadDiagnostics}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/[0.06] border border-white/10 rounded-md text-slate-200 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close API logs"
              className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Metadata Bar */}
        {data && (
          <div className="px-5 py-3 bg-[#0B0E14] border-b border-white/[0.08] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300 font-mono tabular-nums">
            <span>
              Auth: <strong className={data.authenticated ? 'text-emerald-400' : 'text-amber-300'}>
                {data.authenticated ? 'Signed In' : 'Not Signed In'}
              </strong>
            </span>
            <span>
              Manifest: <strong className={data.manifest.cached ? 'text-emerald-400' : 'text-slate-400'}>
                {data.manifest.cached ? `${data.manifest.counts?.items ?? 0} items` : 'Not Cached'}
              </strong>
            </span>
            <span>RSS: {data.memory.rssMB} MB</span>
            <span>Heap: {data.memory.heapUsedMB}/{data.memory.heapTotalMB} MB</span>
            <span>Uptime: {data.uptimeSeconds}s</span>
            <a
              href="/api/diagnostics"
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:underline ml-auto"
            >
              Raw JSON
            </a>
          </div>
        )}

        {/* Log Entries */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2">
          {fetchErr && (
            <div className="p-3 rounded-md bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
              {fetchErr}
            </div>
          )}

          {data && data.logs.length === 0 && (
            <p className="text-xs text-slate-400 py-6 text-center">
              No API events recorded yet. Try clicking Sync Bungie Vault to capture live logs.
            </p>
          )}

          {data?.logs.map((entry) => {
            const levelColor =
              entry.level === 'error'
                ? 'text-rose-400'
                : entry.level === 'warn'
                  ? 'text-amber-300'
                  : 'text-emerald-400';

            return (
              <div
                key={entry.id}
                className="bg-[#0B0E14] border border-white/[0.07] rounded-md px-3.5 py-2.5 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-500 tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                    <span className={`font-semibold uppercase ${levelColor}`}>{entry.level}</span>
                    <span className="text-sky-300">[{entry.source}]</span>
                    <span className="text-slate-100 font-sans font-medium">{entry.message}</span>
                  </div>
                  {entry.durationMs !== undefined && (
                    <span className="font-mono tabular-nums text-slate-400">{entry.durationMs}ms</span>
                  )}
                </div>
                {entry.detail && (
                  <p className="font-mono text-[11px] text-slate-400 break-words">{entry.detail}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
