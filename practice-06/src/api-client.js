export class ApiError extends Error {
  constructor(message, { kind, status = null, code = null, details = null, url = null, cause } = {}) {
    super(message, cause === undefined ? undefined : { cause }); this.name = 'ApiError';
    this.kind = kind; this.status = status; this.code = code; this.details = details; this.url = url;
  }
}
export function buildUrl(baseUrl, path, query = {}) {
  if (typeof baseUrl !== 'string' || typeof path !== 'string' || !query || typeof query !== 'object' || Array.isArray(query)) throw new TypeError('Некорректные аргументы URL');
  const base = new URL(baseUrl); if (!['http:', 'https:'].includes(base.protocol) || base.search || base.hash) throw new TypeError('Некорректный baseUrl');
  const url = new URL(`${base.href.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`);
  for (const [k,v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  return url.href;
}
export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 3000 } = {}) {
  if (typeof baseUrl !== 'string' || typeof fetchFn !== 'function' || !Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new TypeError('Некорректная конфигурация API-клиента');
  buildUrl(baseUrl, '');
  return {
    async requestJson(path, { method = 'GET', query = {}, body, signal, timeoutMs: requestTimeout = timeoutMs } = {}) {
      method = String(method).toUpperCase();
      if (!['GET','POST','PATCH','DELETE'].includes(method)) throw new TypeError('Неподдерживаемый HTTP-метод');
      if (method === 'GET' && body !== undefined) throw new TypeError('GET не поддерживает body');
      if (!Number.isSafeInteger(requestTimeout) || requestTimeout <= 0) throw new TypeError('timeoutMs должен быть положительным целым числом');
      const url = buildUrl(baseUrl, path, query); const timeoutSignal = AbortSignal.timeout(requestTimeout);
      const combined = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
      const headers = { Accept: 'application/json' }; const options = { method, headers, signal: combined };
      if (body !== undefined) { headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(body); }
      let response;
      try { response = await fetchFn(url, options); }
      catch (cause) {
        if (timeoutSignal.aborted) throw new ApiError('Превышено время ожидания ответа.', { kind: 'timeout', url, cause });
        if (signal?.aborted || cause?.name === 'AbortError') throw new ApiError('Запрос отменён.', { kind: 'aborted', url, cause });
        throw new ApiError('Не удалось получить ответ от сервера.', { kind: 'network', url, cause });
      }
      if (!response || typeof response !== 'object' || typeof response.ok !== 'boolean') throw new ApiError('Сервер вернул некорректный Response.', { kind: 'invalid-response', url });
      if (!response.ok) {
        let payload = null; try { if ((response.headers?.get?.('content-type') ?? '').includes('application/json')) payload = await response.json(); } catch {}
        const info = payload?.error ?? {}; throw new ApiError(info.message || `HTTP ${response.status}`, { kind: 'http', status: response.status, code: info.code ?? null, details: info.details ?? null, url });
      }
      if (response.status === 204) return null;
      if (!(response.headers?.get?.('content-type') ?? '').includes('application/json')) throw new ApiError('Ожидался ответ application/json.', { kind: 'invalid-response', url });
      try { return await response.json(); } catch (cause) { throw new ApiError('Не удалось разобрать JSON ответа.', { kind: 'invalid-response', url, cause }); }
    },
  };
}
