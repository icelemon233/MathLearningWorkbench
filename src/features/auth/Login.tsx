import { lazy, useState, type FormEvent } from 'react';
import { Brand } from '@/shared/ui/Brand';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { AsyncBoundary, Loading } from '@/shared/ui/AsyncBoundary';
import { db } from '@/shared/api/client';
import { errorMessage } from '@/shared/lib/errors';
import type { useSession } from './useSession';
import './login.css';

const LoginTheme = lazy(() => import('./LoginTheme'));

export default function Login({ access, retry, signOut }: ReturnType<typeof useSession>) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [theme, setTheme] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db || submitting) return;
    const values = new FormData(e.currentTarget);
    setSubmitting(true);
    setError('');
    try {
      const { error } = await db.auth.signInWithPassword({
        email: String(values.get('email')).trim(),
        password: String(values.get('password')),
      });
      if (error) throw error;
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="login-page">
      <header className="login-header">
        <Brand />
        <button type="button" className="login-color" aria-label="主题色设置" onClick={() => setTheme(true)}>
          <span />
          主题色
        </button>
      </header>
      <main className="login-body">
        <section className="login-form panel">
          <div className="login-faces" aria-hidden="true">
            {['0', '1', '3'].map((id) => (
              <StudentAvatar key={id} id={id} />
            ))}
          </div>
          {access.state === 'denied' ? (
            <>
              <h1>无法进入工作台</h1>
              <p role="alert">{access.reason}</p>
              <button type="button" className="solid" onClick={retry}>
                重新连接
              </button>
              <button className="text-action" onClick={() => void signOut()}>
                退出并更换账户
              </button>
            </>
          ) : access.state !== 'signed-out' ? (
            <Loading label="正在打开工作台…" />
          ) : (
            <>
              <h1>登录工作台</h1>
              <form onSubmit={submit}>
                <label htmlFor="email">邮箱</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="输入邮箱"
                  autoComplete="username"
                  required
                  disabled={!db || submitting}
                />
                <label htmlFor="password">密码</label>
                <div className="login-password">
                  <input
                    id="password"
                    name="password"
                    type={show ? 'text' : 'password'}
                    placeholder="输入密码"
                    autoComplete="current-password"
                    required
                    disabled={!db || submitting}
                  />
                  <button
                    type="button"
                    className="text-action"
                    aria-pressed={show}
                    onClick={() => setShow(!show)}
                  >
                    {show ? '隐藏' : '显示'}
                  </button>
                </div>
                {(!db || error) && (
                  <p role="alert">{error || '工作台尚未完成初始化，请核对公开连接配置。'}</p>
                )}
                <button type="submit" className="solid" disabled={!db || submitting}>
                  {submitting ? '登录中…' : '登录工作台'}
                </button>
              </form>
            </>
          )}
        </section>
      </main>
      {theme && (
        <AsyncBoundary>
          <LoginTheme close={() => setTheme(false)} />
        </AsyncBoundary>
      )}
    </div>
  );
}
