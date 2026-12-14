import { useCallback, useEffect, useMemo, useState } from 'react';
import { requiredDb } from '@/shared/api/client';
import { errorMessage } from '@/shared/lib/errors';
import { EMPTY_DATA, type AppData, type DataKey } from '@/shared/model/records';
import { allKeys, loadData, tableNames } from './load';
import { createRefreshQueue } from './refresh';

export function useWorkspace(ownerId: string) {
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [realtimeError, setRealtimeError] = useState('');
  const queue = useMemo(
    () =>
      createRefreshQueue(loadData, (patch) => {
        setData((previous) => ({ ...(previous ?? EMPTY_DATA), ...patch }));
        setError('');
        setLoading(false);
      }),
    [],
  );
  const refresh = useCallback(
    async (keys: readonly DataKey[] = allKeys) => {
      setLoading(true);
      try {
        return await queue.refresh(keys);
      } catch (e) {
        setLoading(false);
        setError(errorMessage(e));
        return false;
      }
    },
    [queue],
  );
  useEffect(() => {
    const db = requiredDb();
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changes = new Set<DataKey>();
    const channel = db.channel('workspace-' + ownerId);
    for (const key of allKeys) {
      // DELETE cannot be filtered. Only use it as a signal to reread under RLS.
      const filter = key === 'lessons' ? {} : { filter: 'owner_id=eq.' + ownerId };
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tableNames[key], ...filter },
        () => {
          if (!alive) return;
          changes.add(key);
          if (key === 'lessons') changes.add('studentKnowledge');
          if (timer) return;
          timer = setTimeout(() => {
            timer = undefined;
            if (alive) void refresh([...changes]);
            changes.clear();
          }, 180);
        },
      );
    }
    // Read after a quick join, so startup normally requests each table once.
    // If Realtime is slow/unavailable, do not block ordinary database reads.
    const initialRead = setTimeout(() => {
      if (alive) void refresh();
    }, 300);
    const offline = () => {
      clearTimeout(initialRead);
      queue.cancel();
      clearTimeout(timer);
      timer = undefined;
      setLoading(false);
      setError('网络已断开。重新连接后会自动刷新，请核对最近的保存结果。');
    };
    const online = () => {
      clearTimeout(initialRead);
      if (alive) void refresh();
    };
    channel.subscribe((status) => {
      if (!alive) return;
      if (status === 'SUBSCRIBED') {
        setRealtimeError('');
        online();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setRealtimeError('实时同步暂时中断。可以手动刷新查看最新记录。');
      }
    });
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      alive = false;
      clearTimeout(initialRead);
      clearTimeout(timer);
      queue.cancel();
      void db.removeChannel(channel);
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [ownerId, queue, refresh]);
  return { data, refresh, loading, error: error || realtimeError };
}
