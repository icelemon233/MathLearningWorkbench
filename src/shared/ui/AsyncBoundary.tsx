import { Component, Suspense, type ReactNode } from 'react';

type Props = { children: ReactNode; fallback?: ReactNode };

export function Loading({ label = '正在加载…' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <i aria-hidden="true" />
      {label}
    </div>
  );
}
class Failure extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <section role="alert" className="load-failure">
          <h2>内容加载失败</h2>
          <p>请检查网络后重新加载，或关闭当前面板继续使用。</p>
          <button type="button" className="solid" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </section>
      );
    return this.props.children;
  }
}
export function AsyncBoundary({ children, fallback }: Props) {
  return (
    <Failure>
      <Suspense fallback={fallback ?? <Loading />}>{children}</Suspense>
    </Failure>
  );
}
