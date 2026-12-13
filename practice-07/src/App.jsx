import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { selectTasks, getTaskStats, addTask, updateTask, toggleTask, removeTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx'; import TaskFilters from './components/TaskFilters.jsx'; import TaskList from './components/TaskList.jsx'; import TaskStats from './components/TaskStats.jsx';
export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const visibleTasks = selectTasks(tasks, filters), stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;
  function save(value) {
    if (editingId !== null) { setTasks(previous => updateTask(previous, editingId, value)); setEditingId(null); }
    else setTasks(previous => addTask(previous, value, Math.max(0, ...previous.map(t => t.id)) + 1));
  }
  function remove(id) { if (window.confirm('Удалить эту задачу?')) { setTasks(previous => removeTask(previous, id)); if (editingId === id) setEditingId(null); } }
  return <main><h1>Задачи на React</h1><p>ПР7: данные хранятся в состоянии страницы; после перезагрузки восстанавливается исходный набор.</p><TaskStats stats={stats} /><TaskFilters filters={filters} categories={categories} onChange={setFilters} /><TaskForm key={editingTask?.id ?? 'new'} categories={categories} initialTask={editingTask} onSave={save} onCancel={() => setEditingId(null)} /><TaskList tasks={visibleTasks} categories={categories} onToggle={id => setTasks(previous => toggleTask(previous, id))} onEdit={setEditingId} onDelete={remove} /></main>;
}
