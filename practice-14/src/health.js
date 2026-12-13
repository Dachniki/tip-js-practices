import { Router } from 'express';

async function pingWithTimeout(store, timeoutMs) {
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('READINESS_TIMEOUT')), timeoutMs);
    });
    return Boolean(await Promise.race([Promise.resolve().then(() => store.ping()), timeout]));
  } finally {
    clearTimeout(timer);
  }
}

export function createHealthRouter({
  store,
  releaseVersion = '0.0.0-local',
  readinessTimeoutMs = 2000,
} = {}) {
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      const ok = await pingWithTimeout(store, readinessTimeoutMs);
      if (!ok) {
        return res.status(503).json({ status: 'not_ready', version: releaseVersion });
      }
      return res.status(200).json({ status: 'ready', version: releaseVersion });
    } catch {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
