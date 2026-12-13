import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function memoryOutput() {
  const lines = [];
  return {
    lines,
    write(chunk) {
      lines.push(chunk);
    },
  };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const output = memoryOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: () => '2026-12-14T00:00:00.000Z',
  });
  logger.info('server_started', { port: 5505 });
  assert.equal(output.lines.length, 1);
  assert.ok(output.lines[0].endsWith('\n'));
  assert.deepEqual(JSON.parse(output.lines[0]), {
    timestamp: '2026-12-14T00:00:00.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'warn', output, clock: () => 't' });
  logger.debug('d');
  logger.info('i');
  logger.warn('w');
  logger.error('e');
  assert.deepEqual(
    output.lines.map((line) => JSON.parse(line).level),
    ['warn', 'error'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'debug', output, clock: () => 't' });
  logger.info('secret_check', {
    password: 'p1',
    Authorization: 'Bearer token',
    nested: { cookie: 'sid=1', connectionString: 'postgresql://u:p@h/db', safe: 'ok' },
  });
  const entry = JSON.parse(output.lines[0]);
  assert.equal(entry.password, '[REDACTED]');
  assert.equal(entry.Authorization, '[REDACTED]');
  assert.equal(entry.nested.cookie, '[REDACTED]');
  assert.equal(entry.nested.connectionString, '[REDACTED]');
  assert.equal(entry.nested.safe, 'ok');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'info', output, clock: () => 't' });
  let ticks = 0;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-123',
    clock: () => (ticks++ === 0 ? 10 : 14.5),
  });

  const headers = new Map();
  const req = { method: 'GET', originalUrl: '/api/tasks?q=secret' };
  const res = Object.assign(new EventEmitter(), {
    statusCode: 200,
    setHeader(name, value) {
      headers.set(name, value);
    },
  });

  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });
  res.emit('finish');

  assert.equal(nextCalled, true);
  assert.equal(headers.get('X-Request-Id'), 'req-123');
  const entry = JSON.parse(output.lines[0]);
  assert.equal(entry.event, 'http_request');
  assert.equal(entry.requestId, 'req-123');
  assert.equal(entry.method, 'GET');
  assert.equal(entry.path, '/api/tasks');
  assert.equal(entry.status, 200);
  assert.equal(entry.durationMs, 4.5);
});
