import type { AppData, DataKey } from '@/shared/model/records';

type Loader = (keys: DataKey[], signal: AbortSignal) => Promise<Partial<AppData>>;

// Newer reads supersede older responses. Carry unfinished slices into the
// replacement request so an unrelated Realtime event cannot swallow a write.
export function createRefreshQueue(load: Loader, commit: (patch: Partial<AppData>) => void) {
  const pending = new Set<DataKey>();
  let controller: AbortController | undefined;
  function cancel() {
    controller?.abort();
    controller = undefined;
  }
  async function refresh(keys: readonly DataKey[]) {
    keys.forEach((key) => pending.add(key));
    cancel();
    const task = new AbortController();
    controller = task;
    try {
      const patch = await load([...pending], task.signal);
      if (task.signal.aborted) return false;
      pending.clear();
      commit(patch);
      return true;
    } catch (error) {
      if (task.signal.aborted) return false;
      task.abort();
      throw error;
    } finally {
      if (controller === task) controller = undefined;
    }
  }
  return { refresh, cancel };
}
