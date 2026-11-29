import { ApiError } from './api-client.js';
const PRIORITIES = new Set(['low','medium','high']); const FILTERS = new Set(['completed','priority','categoryId','q']);
const invalid = (message) => new ApiError(message, { kind: 'invalid-response' });
const positive = (v) => Number.isSafeInteger(v) && v > 0;
export function isTask(v) { return Boolean(v && typeof v === 'object' && positive(v.id) && typeof v.title === 'string' && v.title.trim().length >= 1 && v.title.trim().length <= 100 && typeof v.completed === 'boolean' && PRIORITIES.has(v.priority) && positive(v.categoryId)); }
export function isCategory(v) { return Boolean(v && typeof v === 'object' && positive(v.id) && typeof v.name === 'string' && v.name.trim().length >= 1 && v.name.trim().length <= 100); }
function checkTask(v) { if (!isTask(v)) throw invalid('Сервер вернул задачу неверной структуры.'); return v; }
function checkTasks(v) { if (!Array.isArray(v) || !v.every(isTask) || new Set(v.map(x=>x.id)).size !== v.length) throw invalid('Сервер вернул неверный список задач.'); return v; }
function checkCategories(v) { if (!Array.isArray(v) || !v.every(isCategory) || new Set(v.map(x=>x.id)).size !== v.length) throw invalid('Сервер вернул неверный список категорий.'); return v; }
function filtersOf(filters = {}) {
  if (!filters || typeof filters !== 'object' || Array.isArray(filters)) throw new TypeError('Фильтры должны быть объектом'); const out={};
  for (const [k,v] of Object.entries(filters)) { if (!FILTERS.has(k)) throw new TypeError(`Неизвестный фильтр ${k}`);
    if (k==='completed') { if(typeof v!=='boolean') throw new TypeError('completed должен быть boolean'); out[k]=v; }
    if (k==='priority') { if(!PRIORITIES.has(v)) throw new TypeError('Недопустимый priority'); out[k]=v; }
    if (k==='categoryId') { if(!positive(v)) throw new TypeError('categoryId должен быть положительным целым'); out[k]=v; }
    if (k==='q') { if(typeof v!=='string'||v.trim().length>100) throw new TypeError('q должен быть строкой до 100 символов'); if(v.trim()) out[k]=v.trim(); }
  } return out;
}
export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== 'function') throw new TypeError('Ожидается client.requestJson');
  const request = (path, method, body, options) => client.requestJson(path, { ...(options ?? {}), method, ...(body === undefined ? {} : {body}) });
  return {
    async getTasks(filters={}, options) { const query=filtersOf(filters); const p=await client.requestJson('/tasks',{...(options??{}),query}); if(!p||!p.meta||!Number.isSafeInteger(p.meta.total)||p.meta.total<0) throw invalid('Некорректные метаданные списка задач.'); const tasks=checkTasks(p.data); if(p.meta.total!==tasks.length) throw invalid('meta.total не соответствует списку.'); return {tasks,meta:p.meta}; },
    async getTaskById(id, options) { if(!positive(id)) throw new TypeError('Некорректный id'); const p=await client.requestJson(`/tasks/${id}`,options); if(!p) throw invalid('Пустой ответ задачи.'); return checkTask(p.data); },
    async getCategories(options) { const p=await client.requestJson('/categories',options); if(!p||!Array.isArray(p.data)) throw invalid('Некорректный ответ категорий.'); const data=checkCategories(p.data); if(p.meta && p.meta.total!==data.length) throw invalid('Некорректное количество категорий.'); return data; },
    async loadInitialData(filters={}, options) { const [r,c]=await Promise.all([this.getTasks(filters,options),this.getCategories(options)]); return {tasks:r.tasks,categories:c,meta:r.meta}; },
    async createTask(draft, options) { const p=await request('/tasks','POST',draft,options); if(!p) throw invalid('Сервер не вернул созданную задачу.'); return checkTask(p.data); },
    async updateTask(id, changes, options) { if(!positive(id)) throw new TypeError('Некорректный id'); const p=await request(`/tasks/${id}`,'PATCH',changes,options); if(!p) throw invalid('Сервер не вернул изменённую задачу.'); return checkTask(p.data); },
    async setTaskCompleted(id, completed, options) { if(typeof completed!=='boolean') throw new TypeError('completed должен быть boolean'); return this.updateTask(id,{completed},options); },
    async deleteTask(id, options) { if(!positive(id)) throw new TypeError('Некорректный id'); const result=await request(`/tasks/${id}`,'DELETE',undefined,options); if(result!==null) throw invalid('Ожидался ответ 204 без тела.'); return null; },
    async resetDemoData(options) { const p=await request('/debug/reset','POST',undefined,options); if(!p||p.data?.reset!==true||!Number.isSafeInteger(p.data.total)) throw invalid('Сервер не подтвердил сброс данных.'); return p.data; },
  };
}
