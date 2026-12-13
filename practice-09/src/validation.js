import { ApiError } from './errors.js';
const allowed = new Set(['completed', 'priority', 'categoryId', 'q']);
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}
export function parseFilters(searchParams) {
  for (const key of searchParams.keys()) {
    if (!allowed.has(key) || searchParams.getAll(key).length !== 1) throw new ApiError(400, 'INVALID_QUERY', 'Некорректные параметры фильтрации.');
  }
  const completedRaw = searchParams.has('completed') ? searchParams.get('completed') : null;
  const priorityRaw = searchParams.has('priority') ? searchParams.get('priority') : null;
  const categoryRaw = searchParams.has('categoryId') ? searchParams.get('categoryId') : null;
  const q = (searchParams.get('q') ?? '').trim();
  if (completedRaw !== null && completedRaw !== 'true' && completedRaw !== 'false') throw new ApiError(400, 'INVALID_QUERY', 'Параметр completed должен быть true или false.');
  if (priorityRaw !== null && !['low', 'medium', 'high'].includes(priorityRaw)) throw new ApiError(400, 'INVALID_QUERY', 'Недопустимый приоритет.');
  const categoryId = categoryRaw === null ? null : parsePositiveId(categoryRaw);
  if (categoryRaw !== null && categoryId === null) throw new ApiError(400, 'INVALID_QUERY', 'categoryId должен быть положительным целым числом.');
  if (q.length > 100) throw new ApiError(400, 'INVALID_QUERY', 'Поисковый запрос слишком длинный.');
  return { completed: completedRaw === null ? null : completedRaw === 'true', priority: priorityRaw, categoryId, q };
}
