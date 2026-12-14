import { APP_NAME } from '@/shared/lib/constants';

export function Brand({ onClick }: { onClick?: () => void }) {
  const mark = (
    <>
      <svg viewBox="0 0 34 34" aria-hidden="true" fill="none">
        <rect width="34" height="34" rx="10" fill="var(--workbench-accent)" />
        <path
          stroke="white"
          d="M8 12h7m-3.5-3.5v7M20 12h6M9 20l5 5m-5 0 5-5m6 1h6m-6 4h6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {APP_NAME}
    </>
  );
  return onClick ? (
    <button type="button" className="brand" onClick={onClick} aria-label={APP_NAME + '首页'}>
      {mark}
    </button>
  ) : (
    <div className="brand">{mark}</div>
  );
}
