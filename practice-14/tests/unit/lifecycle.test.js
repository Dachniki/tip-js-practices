import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const events = [];
  let serverClosed = 0;
  let poolEnded = 0;
  const server = {
    close(cb) {
      serverClosed += 1;
      cb();
    },
  };
  const pool = {
    async end() {
      poolEnded += 1;
    },
  };
  const logger = {
    info: (event) => events.push(event),
    error: (event) => events.push(event),
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 200 });
  await shutdown('SIGTERM');

  assert.equal(serverClosed, 1);
  assert.equal(poolEnded, 1);
  assert.deepEqual(events, ['shutdown_started', 'shutdown_completed']);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let serverClosed = 0;
  let poolEnded = 0;
  const server = {
    close(cb) {
      serverClosed += 1;
      setTimeout(cb, 20);
    },
  };
  const pool = {
    async end() {
      poolEnded += 1;
    },
  };

  const shutdown = createShutdown({ server, pool, timeoutMs: 200 });
  const first = shutdown('SIGINT');
  const second = shutdown('SIGTERM');
  assert.equal(first, second);
  await first;
  assert.equal(serverClosed, 1);
  assert.equal(poolEnded, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = { close() {} };
  const pool = { async end() {} };
  const shutdown = createShutdown({ server, pool, timeoutMs: 30 });
  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
});
