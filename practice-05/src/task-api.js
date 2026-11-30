import { ApiError } from './api-client.js';
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);
const ALLOWED_FILTERS = new Set(['completed', 'priority', 'categoryId', 'q']);
function invalidResponse(message) { return new ApiError(message, { kind: 'invalid-response' }); }
function isPositiveSafeInteger(value) { return Number.isSafeInteger(value) && value > 0; }
function isTask(value) { return Boolean(value && typeof value === 'object' && isPositiveSafeInteger(value.id) && typeof value.title === 'string' && value.title.trim().length >= 1 && value.title.trim().length <= 100 && typeof value.completed === 'boolean' && ALLOWED_PRIORITIES.has(value.priority) && isPositiveSafeInteger(value.categoryId)); }
function isCategory(value) { return Boolean(value && typeof value === 'object' && isPositiveSafeInteger(value.id) && typeof value.name === 'string' && value.name.trim().length >= 1 && value.name.trim().length <= 100); }
function validateTaskList(data) { if (!Array.isArray(data) || !data.every(isTask) || new Set(data.map(x => x.id)).size !== data.length) throw invalidResponse('Ответ содержит некорректный список задач.'); }
function validateCategories(data) { if (!Array.isArray(data) || !data.every(isCategory) || new Set(data.map(x => x.id)).size !== data.length) throw invalidResponse('Ответ содержит некорректный список категорий.'); }
export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== 'function') throw new TypeError('Ожидается client.requestJson');
  function normalizeFilters(filters = {}) {
    if (!filters || typeof filters !== 'object' || Array.isArray(filters)) throw new TypeError('Фильтры должны быть объектом');
    const result = {};
    for (const [key, value] of Object.entries(filters)) {
      if (!ALLOWED_FILTERS.has(key)) throw new TypeError(`Неизвестный фильтр: ${key}`);
      if (key === 'completed') { if (typeof value !== 'boolean') throw new TypeError('completed должен быть boolean'); result.completed = value; }
      if (key === 'priority') { if (!ALLOWED_PRIORITIES.has(value)) throw new TypeError('Недопустимый priority'); result.priority = value; }
      if (key === 'categoryId') { if (!isPositiveSafeInteger(value)) throw new TypeError('categoryId должен быть положительным целым числом'); result.categoryId = value; }
      if (key === 'q') { if (typeof value !== 'string' || value.trim().length > 100) throw new TypeError('q должен быть строкой до 100 символов'); if (value.trim()) result.q = value.trim(); }
    }
    return result;
  }
  return {
    async getTasks(filters = {}, options) {
      const query = normalizeFilters(filters); const payload = await client.requestJson('/tasks', { ...(options ?? {}), query });
      if (!payload || !Array.isArray(payload.data) || !payload.meta || !Number.isSafeInteger(payload.meta.total) || payload.meta.total < 0 || payload.meta.total !== payload.data.length) throw invalidResponse('Некорректная структура списка задач или meta.total.');
      validateTaskList(payload.data); return { tasks: payload.data, meta: payload.meta };
    },
    async getTaskById(id, options) {
      if (!isPositiveSafeInteger(id)) throw new TypeError('id должен быть положительным целым числом');
      const payload = await client.requestJson(`/tasks/${id}`, options); if (!payload || !isTask(payload.data)) throw invalidResponse('Некорректная задача.'); return payload.data;
    },
    async getCategories(options) {
      const payload = await client.requestJson('/categories', options); if (!payload || !Array.isArray(payload.data)) throw invalidResponse('Некорректный ответ категорий.'); validateCategories(payload.data); if (payload.meta && payload.meta.total !== payload.data.length) throw invalidResponse('Некорректное количество категорий.'); return payload.data;
    },
    async loadInitialData(filters = {}, options) {
      const [result, categories] = await Promise.all([this.getTasks(filters, options), this.getCategories(options)]);
      return { tasks: result.tasks, categories, meta: result.meta };
    },
  };
}
