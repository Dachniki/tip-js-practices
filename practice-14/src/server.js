import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

let pool;
let logger;

try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();

  const app = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
  });

  const server = app.listen(config.port, config.host, () => {
    logger.info('server_started', {
      host: config.host,
      port: config.port,
      environment: config.environment,
      version: config.releaseVersion,
    });
  });

  server.on('error', (error) => {
    logger.error('server_error', {
      code: error.code ?? 'UNKNOWN',
      message: error.code === 'EADDRINUSE' ? `Порт ${config.port} занят.` : error.message,
    });
    process.exitCode = 1;
  });

  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
  }
} catch (error) {
  const fallback = logger ?? createLogger({ level: 'error' });
  fallback.error('startup_failed', { message: error.message });
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
