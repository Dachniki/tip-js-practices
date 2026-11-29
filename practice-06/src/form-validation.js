const ALLOWED_PRIORITIES = new Set(['low','medium','high']);
export function validateTaskDraft(draft, categories) {
  const errors = {}; let title; let priority; let categoryId;
  if (typeof draft?.title !== 'string' || !(title=draft.title.trim()) || title.length>100) errors.title='Название должно содержать от 1 до 100 символов.';
  if (!ALLOWED_PRIORITIES.has(draft?.priority)) errors.priority='Выберите допустимый приоритет.'; else priority=draft.priority;
  const raw=draft?.categoryId; const parsed=typeof raw==='number'?raw:Number(raw);
  if (!Number.isSafeInteger(parsed)||parsed<=0||!Array.isArray(categories)||!categories.some(c=>c.id===parsed)) errors.categoryId='Выберите существующую категорию.'; else categoryId=parsed;
  return Object.keys(errors).length ? {valid:false,value:null,errors} : {valid:true,value:{title,priority,categoryId},errors:{}};
}
