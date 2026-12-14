import { useCallback, useEffect, useState } from 'react';
import { db, requiredDb } from '@/shared/api/client';
import { errorMessage } from '@/shared/lib/errors';

type Access =
  | { state: 'starting' | 'signed-out' | 'checking' }
  | { state: 'denied'; reason: string }
  | { state: 'ready'; id: string };
export function useSession() {
  const [access, setAccess] = useState<Access>({ state: db ? 'starting' : 'signed-out' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!db) return;
    const client = db;
    let revision = 0;
    let account: string | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function check(id: string, current: number) {
      try {
        const verified = await client.auth.getUser();
        if (current !== revision) return;
        if (verified.error) throw verified.error;
        if (verified.data.user?.id !== id) throw new Error('登录已失效，请重新登录。');
        const owner = await client.from('app_owner').select('owner_id').eq('owner_id', id).maybeSingle();
        if (current !== revision) return;
        if (owner.error) throw owner.error;
        if (owner.data?.owner_id !== id) throw new Error('此账户没有工作台访问权限');
        setAccess({ state: 'ready', id });
      } catch (reason) {
        if (current === revision) setAccess({ state: 'denied', reason: errorMessage(reason) });
      }
    }
    // The auth callback runs under an internal lock. Verify after returning to
    // the event loop and discard any response that belongs to another session.
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const id = session?.user.id;
      if (id && account === id && event !== 'USER_UPDATED') return;
      const current = ++revision;
      clearTimeout(timer);
      account = id;
      if (!id) {
        setAccess({ state: 'signed-out' });
        return;
      }
      setAccess({ state: 'checking' });
      timer = setTimeout(() => void check(id, current), 0);
    });
    return () => {
      revision++;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const signOut = useCallback(async () => {
    setAccess({ state: 'checking' });
    try {
      const auth = requiredDb().auth;
      const { error } = await auth.signOut();
      if (error) {
        const local = await auth.signOut({ scope: 'local' });
        if (local.error) throw local.error;
      }
      setAccess({ state: 'signed-out' });
    } catch {
      setAccess({ state: 'denied', reason: '退出未完成，请检查网络并重试。' });
    }
  }, []);
  return { access, retry, signOut };
}
