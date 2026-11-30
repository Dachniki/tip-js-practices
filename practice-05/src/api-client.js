export class ApiError extends Error {
  constructor(message, { kind, status = null, code = null, details = null, url = null, cause } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'ApiError'; this.kind = kind; this.status = status;
    this.code = code; this.details = details; this.url = url;
  }
}

export function buildUrl(baseUrl, path, query = {}) {
  if (typeof baseUrl !== 'string' || typeof path !== 'string' || !query || typeof query !== 'object' || Array.isArray(query)) throw new TypeError('Некорректные аргументы URL');
  const base = new URL(baseUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.search || base.hash) throw new TypeError('Некорректный baseUrl');
  const root = base.href.replace(/\/+$/, '');
  const relative = path.replace(/^\/+/, '');
  const url = new URL(`${root}/${relative}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  return url.href;
}

export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 2000 } = {}) {
  if (typeof baseUrl !== 'string' || typeof fetchFn !== 'function' || !Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new TypeError('Некорректная конфигурация API-клиента');
  // Validate base URL at construction time.
  buildUrl(baseUrl, '');
  return {
    async requestJson(path, { query = {}, signal, timeoutMs: requestTimeout = timeoutMs } = {}) {
      if (!Number.isSafeInteger(requestTimeout) || requestTimeout <= 0) throw new TypeError('timeoutMs должен быть положительным целым числом');
      const url = buildUrl(baseUrl, path, query);
      const timeoutSignal = AbortSignal.timeout(requestTimeout);
      const combined = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
      let response;
      try {
        response = await fetchFn(url, { method: 'GET', headers: { Accept: 'application/json' }, signal: combined });
      } catch (cause) {
        if (timeoutSignal.aborted) throw new ApiError('Превышено время ожидания ответа.', { kind: 'timeout', url, cause });
        if (signal?.aborted || cause?.name === 'AbortError') throw new ApiError('Запрос отменён.', { kind: 'aborted', url, cause });
        throw new ApiError('Не удалось получить ответ от сервера.', { kind: 'network', url, cause });
      }
      if (!response || typeof response !== 'object' || typeof response.ok !== 'boolean') throw new ApiError('Сервер вернул некорректный Response.', { kind: 'invalid-response', url });
      if (!response.ok) {
        let payload = null;
        try { const ct = response.headers?.get?.('content-type') ?? ''; if (ct.includes('application/json')) payload = await response.json(); } catch {}
        const info = payload?.error ?? {};
        throw new ApiError(info.message || `HTTP ${response.status}`, { kind: 'http', status: response.status, code: info.code ?? null, details: info.details ?? null, url });
      }
      if (response.status === 204) return null;
      const contentType = response.headers?.get?.('content-type') ?? '';
      if (!contentType.includes('application/json')) throw new ApiError('Ожидался ответ application/json.', { kind: 'invalid-response', url });
      try { return await response.json(); }
      catch (cause) { throw new ApiError('Не удалось разобрать JSON ответа.', { kind: 'invalid-response', url, cause }); }
    },
  };
}
