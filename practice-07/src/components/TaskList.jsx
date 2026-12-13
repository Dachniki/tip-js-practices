import TaskItem from './TaskItem.jsx';
export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete }) {
  const names = new Map(categories.map(c => [c.id, c.name]));
  return <section aria-label="Список задач"><h2>Задачи</h2><p>Найдено: {tasks.length}</p>{tasks.length ? <ul>{tasks.map(task => <TaskItem key={task.id} task={task} categoryName={names.get(task.categoryId) ?? 'Неизвестно'} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />)}</ul> : <p>По выбранным условиям задач нет.</p>}</section>;
}
