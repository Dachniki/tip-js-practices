const PRIORITY_LABELS = Object.freeze({low:'Низкий',medium:'Средний',high:'Высокий'});
export function createTaskElement(task, category) {
  const li=document.createElement('li'); li.className='task-card'; li.dataset.taskId=String(task.id); if(task.completed) li.classList.add('is-completed');
  const title=document.createElement('h3'); title.className='task-title'; title.textContent=task.title;
  const status=document.createElement('span'); status.className='task-status'; status.textContent=task.completed?'Выполнена':'В работе';
  const priority=document.createElement('span'); priority.className='task-priority'; priority.textContent=PRIORITY_LABELS[task.priority]??task.priority;
  const categoryLabel=document.createElement('span'); categoryLabel.className='task-category'; categoryLabel.textContent=category?.name??'Без категории';
  const actions=document.createElement('div'); actions.className='task-actions';
  for(const [action,label] of [['toggle',task.completed?'Вернуть в работу':'Выполнена'],['edit','Изменить'],['delete','Удалить']]) { const b=document.createElement('button'); b.type='button'; b.dataset.action=action; const actionLabel=document.createElement('span'); actionLabel.className='action-label'; actionLabel.textContent=label; b.append(actionLabel); if(action==='toggle') b.setAttribute('aria-pressed',String(task.completed)); actions.append(b); }
  li.append(title,status,priority,categoryLabel,actions); return li;
}
export function renderTaskList(list,tasks,categories) { const byId=new Map(categories.map(c=>[c.id,c])); list.replaceChildren(...tasks.map(t=>createTaskElement(t,byId.get(t.categoryId)))); }
