import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  exchangeBungieCode,
  fetchLiveDestinyProfile,
  refreshBungieToken,
  setBungieItemLockState,
} from './server/bungie.ts';
import { addLog, getLogs, getMemoryStats } from './server/logger.ts';
import { getManifestBundle, getManifestStatus } from './server/manifest.ts';
import { getGlobalCrowdStats, getWishlistBundle, getWishlistStatus } from './server/wishlist.ts';
import {
  clearSessionCookie,
  getAndClearOAuthStateCookie,
  getSessionFromRequest,
  setOAuthStateCookie,
  setSessionCookie,
} from './server/session.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);

// In-memory state store (10-minute TTL) as backup alongside encrypted state cookie
const pendingStates = new Map<string, number>();

function cleanupPendingStates() {
  const now = Date.now();
  for (const [k, exp] of pendingStates.entries()) {
    if (exp < now) pendingStates.delete(k);
  }
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isBungieConfigured(): boolean {
  return Boolean(
    process.env.BUNGIE_CLIENT_ID &&
      process.env.BUNGIE_CLIENT_SECRET &&
      process.env.BUNGIE_API_KEY
  );
}

function getCallbackUrl(): string {
  const base = (
    process.env.APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    `http://localhost:${PORT}`
  ).replace(/\/+$/, '');
  return `${base}/api/auth/callback`;
}

// Verify Origin/Host or X-Requested-With header for cookie-authenticated mutations
function verifyMutationRequest(req: Request, res: Response, next: NextFunction) {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'XMLHttpRequest') {
    next();
    return;
  }

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // Invalid origin URL
    }
  }

  res.status(403).json({ error: 'Forbidden: missing CSRF verification header.' });
}

async function getValidSession(req: Request, res: Response) {
  const session = getSessionFromRequest(req);
  if (!session) return null;

  if (Date.now() >= session.expiresAt) {
    try {
      const refreshed = await refreshBungieToken(session);
      setSessionCookie(res, refreshed);
      return refreshed;
    } catch {
      clearSessionCookie(res);
      return null;
    }
  }
  return session;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // OAuth2 URL endpoint (no scope parameter, per Bungie.net OAuth spec)
  app.get('/api/auth/url', (req, res) => {
    cleanupPendingStates();
    const clientId = process.env.BUNGIE_CLIENT_ID;
    const configured = isBungieConfigured();
    const callbackUrl = getCallbackUrl();

    if (!configured || !clientId) {
      res.status(200).json({
        configured: false,
        url: null,
        callbackUrl,
        missing: [
          !process.env.BUNGIE_CLIENT_ID ? 'BUNGIE_CLIENT_ID' : null,
          !process.env.BUNGIE_CLIENT_SECRET ? 'BUNGIE_CLIENT_SECRET' : null,
          !process.env.BUNGIE_API_KEY ? 'BUNGIE_API_KEY' : null,
        ].filter(Boolean),
      });
      return;
    }

    const state = crypto.randomBytes(24).toString('hex');
    pendingStates.set(state, Date.now() + 10 * 60 * 1000);
    setOAuthStateCookie(res, state);

    // Do NOT include a scope query parameter, as Bungie rejects requests with a scope parameter
    const authUrl = `https://www.bungie.net/en/OAuth/Authorize?client_id=${encodeURIComponent(
      clientId
    )}&response_type=code&state=${encodeURIComponent(state)}`;

    res.json({
      configured: true,
      url: authUrl,
      callbackUrl,
    });
  });

  // OAuth2 callback route (handles both /api/auth/callback and /api/auth/callback/)
  const handleOAuthCallback = async (req: Request, res: Response) => {
    cleanupPendingStates();
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    const cookieState = getAndClearOAuthStateCookie(req, res);

    const sendPopupResultHtml = (payload: { type: 'OAUTH_AUTH_SUCCESS' } | { type: 'OAUTH_AUTH_ERROR'; error: string }, status = 200, message: string) => {
      res.status(status).send(`
        <!doctype html>
        <html>
          <body style="background:#0B0E14;color:#E6EBF5;font-family:sans-serif;padding:2rem;line-height:1.5;">
            <script>
              (function () {
                var payload = ${JSON.stringify(payload)};
                try {
                  if (typeof BroadcastChannel !== 'undefined') {
                    var bc = new BroadcastChannel('vvc_oauth');
                    bc.postMessage(payload);
                    bc.close();
                  }
                } catch (e) {}
                try {
                  if (window.opener) {
                    window.opener.postMessage(payload, '*');
                  }
                } catch (e) {}
                try {
                  window.close();
                } catch (e) {}
              })();
            </script>
            <p>${message}</p>
            <button onclick="window.close()" style="margin-top:1rem;padding:0.5rem 1rem;background:#38BDF8;color:#0B0E14;border:none;border-radius:6px;font-weight:600;cursor:pointer;">
              Close Window
            </button>
          </body>
        </html>
      `);
    };

    if (oauthError) {
      sendPopupResultHtml(
        { type: 'OAUTH_AUTH_ERROR', error: oauthError },
        400,
        'Authorization declined or failed. You can close this window and return to Destiny 2 Gear Appraiser.'
      );
      return;
    }

    let stateValid = false;
    if (state && cookieState && timingSafeMatch(state, cookieState.state)) {
      stateValid = true;
    } else if (state) {
      for (const [storedState, expires] of pendingStates.entries()) {
        if (expires >= Date.now() && timingSafeMatch(state, storedState)) {
          stateValid = true;
          pendingStates.delete(storedState);
          break;
        }
      }
    }

    if (!code || !stateValid) {
      sendPopupResultHtml(
        { type: 'OAUTH_AUTH_ERROR', error: 'Invalid or expired OAuth state.' },
        400,
        'Invalid or expired OAuth state. Please close this window and try connecting again.'
      );
      return;
    }

    try {
      const session = await exchangeBungieCode(code);
      setSessionCookie(res, session);
      sendPopupResultHtml(
        { type: 'OAUTH_AUTH_SUCCESS' },
        200,
        'Bungie.net authorization successful. You can close this window and return to Destiny 2 Gear Appraiser.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OAuth exchange failed';
      sendPopupResultHtml(
        { type: 'OAUTH_AUTH_ERROR', error: msg },
        500,
        'Authentication failed. Please close this window and retry.'
      );
    }
  };

  app.get(['/api/auth/callback', '/api/auth/callback/'], handleOAuthCallback);

  // Fallback if Bungie Developer Portal Redirect URL was registered as root "/" without "/api/auth/callback"
  app.get('/', (req, res, next) => {
    if (
      (typeof req.query.code === 'string' && typeof req.query.state === 'string') ||
      typeof req.query.error === 'string'
    ) {
      void handleOAuthCallback(req, res);
      return;
    }
    next();
  });

  app.get('/api/auth/session', async (req, res) => {
    const session = await getValidSession(req, res);
    res.json({
      authenticated: Boolean(session),
      configured: isBungieConfigured(),
      membershipId: session?.membershipId ?? null,
      callbackUrl: getCallbackUrl(),
    });
  });

  app.post('/api/auth/logout', verifyMutationRequest, (req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Manifest caching service
  app.get('/api/destiny/manifest', async (req, res) => {
    try {
      const shouldLoad = req.query.load === '1' || req.query.refresh === '1';
      if (shouldLoad) {
        await getManifestBundle(req.query.refresh === '1');
      }
      const status = await getManifestStatus();
      res.json(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to inspect Bungie Manifest';
      res.status(500).json({ error: message });
    }
  });

  // Full Destiny 2 Armor 3.0 Set Bonus catalog from Bungie Manifest
  app.get('/api/destiny/armor-sets', async (_req, res) => {
    try {
      const manifest = await getManifestBundle(false);
      const sets = Object.values(manifest.itemSets)
        .filter((s) => Boolean(s?.name))
        .map((s) => {
          const twoPc = s.setPerks?.find((p) => p.requiredSetCount === 2) ?? s.setPerks?.[0];
          const fourPc = s.setPerks?.find((p) => p.requiredSetCount === 4) ?? s.setPerks?.[1];
          return {
            setHash: s.hash,
            setName: s.name,
            twoPieceName: twoPc?.name ?? '2-Piece Set Bonus',
            twoPieceDesc: twoPc?.description ?? s.description ?? 'Grants a 2-piece set bonus.',
            fourPieceName: fourPc?.name ?? '4-Piece Set Bonus',
            fourPieceDesc: fourPc?.description ?? 'Grants a 4-piece set bonus.',
          };
        })
        .sort((a, b) => a.setName.localeCompare(b.setName));
      res.json({ sets, version: manifest.version });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load armor sets';
      res.status(500).json({ error: message });
    }
  });

  // Community Wishlist (DIM choosy_voltron.txt) caching service
  app.get('/api/destiny/wishlist', async (req, res) => {
    try {
      const shouldLoad = req.query.load === '1' || req.query.refresh === '1' || req.query.stats === '1';
      let bundle = null;
      if (shouldLoad) {
        bundle = await getWishlistBundle(req.query.refresh === '1');
      }
      const status = await getWishlistStatus();
      if (req.query.stats === '1') {
        const manifest = await getManifestBundle(false).catch(() => null);
        const crowdStats = getGlobalCrowdStats(bundle, manifest);
        res.json({ ...status, crowdStats });
        return;
      }
      res.json(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to inspect community wishlist';
      res.status(500).json({ error: message });
    }
  });

  // Sanitized API diagnostics & log viewer route
  app.get('/api/diagnostics', async (req, res) => {
    const session = await getValidSession(req, res);
    const manifest = await getManifestStatus();
    res.json({
      logs: getLogs(),
      manifest,
      memory: getMemoryStats(),
      uptimeSeconds: Math.round(process.uptime()),
      bungieConfigured: isBungieConfigured(),
      authenticated: Boolean(session),
    });
  });

  // Live Destiny 2 Profile & Inventory route
  app.get('/api/destiny/profile', async (req, res) => {
    const session = await getValidSession(req, res);
    if (!session) {
      addLog('warn', 'BungieAPI', 'Profile sync requested without active session');
      res.status(401).json({ error: 'Not authenticated with Bungie.net.' });
      return;
    }

    try {
      const profile = await fetchLiveDestinyProfile(session.accessToken);
      res.json(profile);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load Destiny 2 profile.';
      addLog('error', 'BungieAPI', 'Profile sync failed', { detail: message });
      res.status(500).json({ error: message });
    }
  });

  // Lock/Unlock proxy route
  app.post('/api/destiny/lock', verifyMutationRequest, async (req, res) => {
    const session = await getValidSession(req, res);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated with Bungie.net.' });
      return;
    }

    const { itemId, characterId, membershipType, state } = req.body ?? {};
    if (
      typeof itemId !== 'string' ||
      !/^\d+$/.test(itemId) ||
      typeof characterId !== 'string' ||
      typeof membershipType !== 'number' ||
      typeof state !== 'boolean'
    ) {
      res.status(400).json({ error: 'Invalid SetLockState payload.' });
      return;
    }

    try {
      await setBungieItemLockState(session.accessToken, {
        itemId,
        characterId,
        membershipType,
        state,
      });
      res.json({ ok: true, itemId, state });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update item lock state.';
      res.status(502).json({ error: message });
    }
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    addLog('info', 'Server', `Destiny 2 Gear Appraiser listening on port ${PORT}`);
    setTimeout(() => {
      getWishlistBundle(false).catch(() => {
        // Logged inside getWishlistBundle
      });
    }, 1500);
    if (isBungieConfigured()) {
      setTimeout(() => {
        getManifestBundle(false).catch(() => {
          // Logged inside getManifestBundle
        });
      }, 2500);
    }
  });
}

process.on('unhandledRejection', (reason) => {
  addLog('error', 'Server', 'Unhandled promise rejection', {
    detail: reason instanceof Error ? reason.message : String(reason),
  });
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
