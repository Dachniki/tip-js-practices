// Чистые функции предметной области: входные данные не изменяются.
const priorities = new Set(['low', 'medium', 'high']);
const positiveId = value => Number.isSafeInteger(value) && value > 0;
export function validateTaskDraft(draft, categories) {
  const errors = {};
  const title = typeof draft?.title === 'string' ? draft.title.trim() : '';
  if (!title) errors.title = 'Введите название задачи.';
  else if (title.length > 100) errors.title = 'Название должно содержать не более 100 символов.';
  const priority = draft?.priority;
  if (!priorities.has(priority)) errors.priority = 'Выберите допустимый приоритет.';
  const rawCategory = draft?.categoryId;
  const categoryId = typeof rawCategory === 'number' ? rawCategory : (typeof rawCategory === 'string' && /^[1-9]\d*$/.test(rawCategory) ? Number(rawCategory) : NaN);
  if (!Number.isSafeInteger(categoryId) || !categories.some(c => c.id === categoryId)) errors.categoryId = 'Выберите существующую категорию.';
  const valid = Object.keys(errors).length === 0;
  return { valid, value: valid ? { title, priority, categoryId } : null, errors };
}
export function selectTasks(tasks, filters = {}) {
  const q = String(filters.q ?? '').trim().toLocaleLowerCase('ru-RU');
  return tasks.filter(task =>
    (!q || task.title.toLocaleLowerCase('ru-RU').includes(q)) &&
    (!filters.completed || String(task.completed) === filters.completed) &&
    (!filters.priority || task.priority === filters.priority) &&
    (!filters.categoryId || String(task.categoryId) === String(filters.categoryId))
  );
}
export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}
export function addTask(tasks, value, id) {
  if (!positiveId(id) || tasks.some(task => task.id === id)) throw new TypeError('Id должен быть уникальным положительным безопасным целым числом.');
  return [...tasks, { id, ...value, completed: false }];
}
export function updateTask(tasks, id, value) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id ? { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId } : task);
}
export function toggleTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}
export function removeTask(tasks, id) { return tasks.some(task => task.id === id) ? tasks.filter(task => task.id !== id) : tasks; }
