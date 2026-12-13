import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSITIVE_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function sanitize(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item));
  }
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : sanitize(entry);
    }
    return result;
  }
  return value;
}

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date().toISOString(),
} = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;

  function write(entryLevel, event, fields = {}) {
    if ((LEVELS[entryLevel] ?? LEVELS.info) < threshold) {
      return;
    }
    const payload = {
      timestamp: clock(),
      level: entryLevel,
      event,
      ...sanitize(fields),
    };
    output.write(`${JSON.stringify(payload)}\n`);
  }

  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = () => randomUUID(),
  clock = () => performance.now(),
} = {}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const startedAt = clock();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      if (!logger) {
        return;
      }
      const rawUrl = req.originalUrl ?? req.url ?? '/';
      const path = rawUrl.split('?')[0];
      const durationMs = Number((clock() - startedAt).toFixed(2));
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  };
}
