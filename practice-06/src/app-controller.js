import { ApiError } from './api-client.js';
import { validateTaskDraft } from './form-validation.js';
export function messageForError(error) {
  if (!(error instanceof ApiError)) return 'Не удалось выполнить операцию.';
  if (error.kind==='timeout') return 'Сервер не ответил вовремя. Попробуйте ещё раз.';
  if (error.kind==='network') return 'Нет соединения с учебным API. Проверьте, запущен ли npm start.';
  if (error.kind==='invalid-response') return 'Сервер вернул ответ неожиданного формата.';
  if (error.kind==='http' && error.status===404) return 'Запись уже отсутствует на сервере. Обновите список.';
  if (error.kind==='http') return error.message || `Сервер вернул ошибку ${error.status}.`;
  return 'Не удалось выполнить операцию.';
}
export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  if (!api || !['loadInitialData','getTasks','createTask','updateTask','setTaskCompleted','deleteTask','resetDemoData'].every(k=>typeof api[k]==='function') || !view || !['setListState','setTasks','setCategories','setTotal','setFormTask','showFormErrors','setMutationPending','notify'].every(k=>typeof view[k]==='function') || typeof validateDraft!=='function') throw new TypeError('Некорректные зависимости контроллера');
  let tasks=[]; let categories=[]; let filters={}; let editingId=null; let hasCategories=false; let activeController=null; let requestId=0; let destroyed=false;
  async function loadCurrentTasks(initial=false) {
    if (destroyed) return;
    activeController?.abort(); const controller=new AbortController(); activeController=controller; const current=++requestId;
    view.setListState('loading');
    try {
      let result;
      if (initial || !hasCategories) { result=await api.loadInitialData(filters,{signal:controller.signal}); categories=result.categories; hasCategories=true; view.setCategories(categories); }
      else result=await api.getTasks(filters,{signal:controller.signal});
      if (current!==requestId || destroyed) return;
      tasks=result.tasks; view.setTasks(tasks,categories); view.setTotal(result.meta.total); view.setListState(tasks.length?'ready':'empty');
    } catch(error) {
      if (current!==requestId || destroyed || error?.kind==='aborted') return;
      view.setListState('error',messageForError(error));
    } finally { if(current===requestId) activeController=null; }
  }
  async function reloadAfterMutation() {
    activeController?.abort(); const controller=new AbortController(); activeController=controller; const current=++requestId;
    try { const result=await api.getTasks(filters,{signal:controller.signal}); if(current!==requestId||destroyed)return; tasks=result.tasks; view.setTasks(tasks,categories); view.setTotal(result.meta.total); view.setListState(tasks.length?'ready':'empty'); }
    catch(error) { if(current===requestId && error?.kind!=='aborted') view.notify(messageForError(error),'error'); }
    finally { if(current===requestId) activeController=null; }
  }
  async function mutate(action) {
    view.setMutationPending(true);
    try { await action(); view.notify('Операция выполнена.','success'); await reloadAfterMutation(); }
    catch(error) { view.notify(messageForError(error),'error'); }
    finally { view.setMutationPending(false); }
  }
  return {
    start(initialFilters={}) { filters={...initialFilters}; return loadCurrentTasks(true); },
    applyFilters(next={}) { filters={...next}; view.setFormTask(null); editingId=null; return loadCurrentTasks(!hasCategories); },
    refresh() { return loadCurrentTasks(!hasCategories); },
    async submit(draft) {
      const checked=validateDraft(draft,categories);
      if(!checked.valid) { view.showFormErrors(checked.errors); return; }
      view.showFormErrors({}); const value=checked.value;
      await mutate(async()=>{ if(editingId===null) await api.createTask(value); else await api.updateTask(editingId,value); editingId=null; view.setFormTask(null); });
    },
    beginEdit(id) { const task=tasks.find(t=>t.id===id); if(!task)return; editingId=id; view.showFormErrors({}); view.setFormTask(task); },
    cancelEdit() { editingId=null; view.showFormErrors({}); view.setFormTask(null); },
    toggleTask(id) { const task=tasks.find(t=>t.id===id); if(!task)return Promise.resolve(); return mutate(()=>api.setTaskCompleted(id,!task.completed)); },
    deleteTask(id) { if(!tasks.some(t=>t.id===id))return Promise.resolve(); return mutate(async()=>{ await api.deleteTask(id); if(editingId===id){editingId=null;view.setFormTask(null);} }); },
    resetData() { return mutate(async()=>{ await api.resetDemoData(); }); },
    destroy() { destroyed=true; activeController?.abort(); requestId++; },
  };
}
