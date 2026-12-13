import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApp(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const failingStore = new Proxy(
    {},
    {
      get() {
        throw new Error('DB must not be called for liveness');
      },
    },
  );
  await withApp({ store: failingStore }, async (origin) => {
    const { response, body } = await request(origin, '/health/live');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  await withApp({ store: createFakeStore(), releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ready', version: '1.0.0' });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = {
    ...createFakeStore(),
    async ping() {
      throw Object.assign(new Error('secret db password host'), { code: '08006' });
    },
  };
  await withApp({ store, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
    assert.doesNotMatch(JSON.stringify(body), /secret|password|08006/);
  });
});

test('вариант 3: GET /health/ready возвращает 503 при зависшем ping', async () => {
  const store = {
    ...createFakeStore(),
    ping() {
      return new Promise(() => {});
    },
  };
  await withApp(
    { store, releaseVersion: '1.0.0', readinessTimeoutMs: 30 },
    async (origin) => {
      const { response, body } = await request(origin, '/health/ready');
      assert.equal(response.status, 503);
      assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
    },
  );
});
