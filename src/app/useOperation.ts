import { useCallback, useRef, useState } from 'react';
import { App } from 'antd';
import { errorMessage } from '@/shared/lib/errors';
import type { DataKey } from '@/shared/model/records';
import type { Run } from './workbench';

export function useOperation(refresh: (keys: readonly DataKey[]) => Promise<boolean>, inDialog: boolean) {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const clear = useCallback(() => setError(''), []);
  const run: Run = async (action, success, keys) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    clear();
    try {
      await action();
      if (keys?.length && !(await refresh(keys))) {
        void message.warning('操作已完成，正在核对最新记录。如未更新请手动刷新。');
      } else if (success) void message.success(success);
      return true;
    } catch (e) {
      const reason = errorMessage(e);
      setError(reason);
      if (!inDialog) void message.error(reason);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return { run, busy, error, clear };
}
