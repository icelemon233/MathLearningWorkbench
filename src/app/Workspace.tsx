import { lazy, useCallback, useEffect, useReducer, useState } from 'react';
import { Alert, Button } from 'antd';
import { Brand } from '@/shared/ui/Brand';
import { AsyncBoundary, Loading } from '@/shared/ui/AsyncBoundary';
import AntTheme from '@/features/settings/AntTheme';
import type { AppData, DataKey } from '@/shared/model/records';
import { WorkbenchContext, type Destination, type DialogState, type Page } from './workbench';
import { useWorkspace } from './data/useWorkspace';
import { useOperation } from './useOperation';
import Header, { navigation } from './Header';
import ActiveDialog from './ActiveDialog';
import './workspace.css';

const pages = {
  overview: lazy(() => import('@/features/overview/Overview')),
  students: lazy(() => import('@/features/students/StudentsPage')),
  lessons: lazy(() => import('@/features/lessons/LessonsPage')),
  knowledge: lazy(() => import('@/features/knowledge/KnowledgePage')),
  reports: lazy(() => import('@/features/reports/ReportsPage')),
};

function currentPage(): Page {
  const hash = location.hash.slice(1);
  return navigation.find((item) => item.id === hash)?.id ?? 'overview';
}
type ShellProps = {
  data: AppData;
  loading: boolean;
  error: string;
  refresh: (keys?: readonly DataKey[]) => Promise<boolean>;
  signOut: () => Promise<void>;
};
function Shell({ data, refresh, loading, error, signOut }: ShellProps) {
  // Re-opening the same search hit must also reset changes to page-local filters.
  const [{ destination, visit }, setDestination] = useReducer(
    (previous: { destination: Destination; visit: number }, next: Destination) => ({
      destination: next,
      visit: previous.visit + 1,
    }),
    { destination: { page: currentPage() }, visit: 0 },
  );
  const [selected, setSelected] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const operation = useOperation(refresh, dialog !== null);
  const { clear, busy } = operation;
  const currentId =
    data.students.find((s) => s.id === selected && !s.archived)?.id ??
    data.students.find((s) => !s.archived)?.id ??
    '';
  const open = useCallback(
    (next: DialogState) => {
      clear();
      setDialog(next);
    },
    [clear],
  );
  const close = useCallback(() => {
    setDialog(null);
    clear();
  }, [clear]);
  const navigate = useCallback((to: Destination) => {
    if (to.studentId) setSelected(to.studentId);
    if (currentPage() !== to.page) history.pushState(null, '', '#' + to.page);
    setDestination(to);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    function handleRoute() {
      setDestination({ page: currentPage() });
      window.scrollTo(0, 0);
    }
    function shortcuts(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialog && !busy) {
        event.preventDefault();
        open({ kind: 'search' });
      }
    }
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('keydown', shortcuts);
    return () => {
      window.removeEventListener('hashchange', handleRoute);
      window.removeEventListener('keydown', shortcuts);
    };
  }, [busy, dialog, open]);
  const Current = pages[destination.page];
  return (
    <WorkbenchContext.Provider
      value={{
        data,
        destination,
        currentId,
        select: setSelected,
        navigate,
        open,
        close,
        busy,
        run: operation.run,
      }}
    >
      <Header loading={loading} error={error} refresh={() => void refresh()} signOut={signOut} />
      <main id="main" tabIndex={-1} className="workbench">
        {error && (
          <Alert
            showIcon
            role="alert"
            type="warning"
            title={error}
            className="sync-warning"
            action={
              <Button loading={loading} disabled={busy} size="small" onClick={() => void refresh()}>
                重试
              </Button>
            }
          />
        )}
        <AsyncBoundary key={visit}>
          <Current />
        </AsyncBoundary>
      </main>
      {dialog && <ActiveDialog key={dialog.kind} state={dialog} error={operation.error} />}
    </WorkbenchContext.Provider>
  );
}
export default function Workspace({ ownerId, signOut }: { ownerId: string; signOut: () => Promise<void> }) {
  const { data, loading, error, refresh } = useWorkspace(ownerId);
  return (
    <AntTheme>
      {data ? (
        <Shell data={data} loading={loading} error={error} refresh={refresh} signOut={signOut} />
      ) : (
        <main className="connecting">
          <Brand />
          {error ? (
            <>
              <Alert showIcon role="alert" type="error" title={error} />
              <Button type="primary" loading={loading} onClick={() => void refresh()}>
                重新连接
              </Button>
              <Button onClick={() => void signOut()}>退出并更换账户</Button>
            </>
          ) : (
            <Loading label="正在读取工作台…" />
          )}
        </main>
      )}
    </AntTheme>
  );
}
