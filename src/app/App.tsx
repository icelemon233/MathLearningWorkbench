import { lazy } from 'react';
import { useSession } from '@/features/auth/useSession';
import Login from '@/features/auth/Login';
import { AsyncBoundary } from '@/shared/ui/AsyncBoundary';

const Workspace = lazy(() => import('./Workspace'));
export default function App() {
  const session = useSession();
  if (session.access.state !== 'ready') return <Login {...session} />;
  const id = session.access.id;
  return (
    <AsyncBoundary key={id}>
      <Workspace ownerId={id} signOut={session.signOut} />
    </AsyncBoundary>
  );
}
