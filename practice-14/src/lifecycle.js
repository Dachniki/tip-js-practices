export function createShutdown({ server, pool, logger, timeoutMs = 10_000 } = {}) {
  let inFlight = null;

  async function closeResources(signal) {
    logger?.info('shutdown_started', { signal });
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    if (pool) {
      await pool.end();
    }
    logger?.info('shutdown_completed', { signal });
  }

  return function shutdown(signal) {
    if (inFlight) {
      return inFlight;
    }
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error(`Превышен таймаут завершения (${timeoutMs} мс).`);
        logger?.error('shutdown_timeout', { signal, timeoutMs });
        reject(error);
      }, timeoutMs);
    });

    inFlight = Promise.race([closeResources(signal), timeout]).finally(() => {
      clearTimeout(timer);
    });
    return inFlight;
  };
}
