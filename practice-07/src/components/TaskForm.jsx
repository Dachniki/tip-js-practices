import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';
export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const blank = () => ({ title: '', priority: 'medium', categoryId: String(categories[0]?.id ?? '') });
  const [draft, setDraft] = useState(() => initialTask ? { title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId) } : blank());
  const [errors, setErrors] = useState({});
  const change = e => setDraft(prev => ({ ...prev, [e.target.name]: e.target.value }));
  function submit(e) { e.preventDefault(); const result = validateTaskDraft(draft, categories); setErrors(result.errors); if (result.valid) { onSave(result.value); if (!initialTask) setDraft(blank()); } }
  return <section aria-label="Форма задачи"><h2>{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2><form onSubmit={submit} noValidate>
    <label htmlFor="task-title">Название</label><input id="task-title" name="title" value={draft.title} onChange={change} aria-invalid={Boolean(errors.title)} aria-describedby="task-title-error" /><p id="task-title-error" className="error">{errors.title}</p>
    <label htmlFor="task-priority">Приоритет</label><select id="task-priority" name="priority" value={draft.priority} onChange={change}><option value="low">Низкий</option><option value="medium">Средний</option><option value="high">Высокий</option></select><p className="error">{errors.priority}</p>
    <label htmlFor="task-category">Категория</label><select id="task-category" name="categoryId" value={draft.categoryId} onChange={change}>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><p className="error">{errors.categoryId}</p>
    <button type="submit">Сохранить</button>{initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
  </form></section>;
}
