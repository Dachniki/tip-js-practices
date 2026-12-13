import { useCallback, useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const mounted = useRef(true);
  const mutationLock = useRef(false);
  const mutationController = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      mutationController.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setStatus('loading');
    setError(null);
    const query = { q: filters.q, completed: filters.completed, priority: filters.priority, categoryId: filters.categoryId };
    api.loadInitialData(query, { signal: controller.signal }).then(result => {
      if (!current || !mounted.current) return;
      setSnapshot(result); setStatus('ready'); setError(null);
    }).catch(cause => {
      if (!current || !mounted.current || cause?.kind === 'aborted' || cause?.name === 'AbortError') return;
      setError(cause); setStatus('error');
    });
    return () => { current = false; controller.abort(); };
  }, [api, filters, refreshVersion]);

  const refresh = useCallback(() => setRefreshVersion(v => v + 1), []);

  const mutate = useCallback(async (operation) => {
    if (!mounted.current || mutationLock.current) return false;
    mutationLock.current = true;
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true); setMutationError(null);
    try {
      await operation(controller.signal);
      if (!mounted.current || controller.signal.aborted) return false;
      setRefreshVersion(v => v + 1);
      return true;
    } catch (cause) {
      if (mounted.current && !controller.signal.aborted) setMutationError(cause);
      return false;
    } finally {
      if (mutationController.current === controller) mutationController.current = null;
      mutationLock.current = false;
      if (mounted.current) setPending(false);
    }
  }, []);

  const saveTask = useCallback((id, value) => mutate(signal => id === null
    ? api.createTask(value, { signal }) : api.updateTask(id, value, { signal })), [api, mutate]);
  const toggleTask = useCallback(task => mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal })), [api, mutate]);
  const deleteTask = useCallback(id => mutate(signal => api.deleteTask(id, { signal })), [api, mutate]);
  const resetData = useCallback(() => mutate(signal => api.resetDemoData({ signal })), [api, mutate]);

  return { snapshot, status, error, mutationError, pending, refresh, saveTask, toggleTask, deleteTask, resetData };
}
