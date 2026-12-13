const lower = value => value.toLocaleLowerCase('ru-RU');
export function selectTasks(tasks, filters) {
  const q = filters.q || '';
  return tasks.filter(task =>
    (filters.completed === null || task.completed === filters.completed) &&
    (filters.priority === null || task.priority === filters.priority) &&
    (filters.categoryId === null || task.categoryId === filters.categoryId) &&
    (!q || lower(task.title).includes(lower(q)))
  );
}
export function findTask(tasks, id) { return tasks.find(task => task.id === id) ?? null; }
