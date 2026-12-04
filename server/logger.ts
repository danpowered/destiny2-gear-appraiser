export type LogLevel = 'info' | 'warn' | 'error';
export type LogSource = 'OAuth' | 'Manifest' | 'BungieAPI' | 'Wishlist' | 'Server';

export interface DiagnosticLogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  source: LogSource;
  message: string;
  detail?: string;
  durationMs?: number;
}

const MAX_LOGS = 80;
let seq = 1;
const logs: DiagnosticLogEntry[] = [];

function redactSensitive(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [REDACTED]')
    .replace(/Basic\s+[A-Za-z0-9._\-+/=]+/gi, 'Basic [REDACTED]')
    .replace(/(access_token|refresh_token|client_secret|x-api-key)["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, '$1=[REDACTED]');
}

export function addLog(
  level: LogLevel,
  source: LogSource,
  message: string,
  opts?: { detail?: string; durationMs?: number }
): void {
  const entry: DiagnosticLogEntry = {
    id: seq++,
    timestamp: new Date().toISOString(),
    level,
    source,
    message: redactSensitive(message),
    detail: opts?.detail ? redactSensitive(opts.detail).slice(0, 600) : undefined,
    durationMs: opts?.durationMs,
  };
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) {
    logs.length = MAX_LOGS;
  }

  const prefix = `[${entry.source}] ${entry.message}`;
  if (level === 'error') {
    console.error(prefix, entry.detail ?? '');
  } else if (level === 'warn') {
    console.warn(prefix, entry.detail ?? '');
  } else {
    console.log(prefix, entry.durationMs !== undefined ? `(${entry.durationMs}ms)` : '');
  }
}

export function getLogs(): DiagnosticLogEntry[] {
  return [...logs];
}

export function getMemoryStats(): { rssMB: number; heapUsedMB: number; heapTotalMB: number } {
  const mem = process.memoryUsage();
  return {
    rssMB: Math.round(mem.rss / 1024 / 1024),
    heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
    heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
  };
}
