import type { ReactNode } from 'react';
import { ArrowRightOutlined, PlusOutlined } from '@ant-design/icons';
import { Button } from 'antd';

type HeadingProps = { title: string; action?: ReactNode; count?: ReactNode };
export function PageHeading({ title, action, count }: HeadingProps) {
  return (
    <div className="page-heading">
      <div className="page-title">
        <h1>{title}</h1>
        {count != null && <span className="page-count">{count}</span>}
      </div>
      {action}
    </div>
  );
}
export function PanelHeading({ title, action, count }: HeadingProps) {
  return (
    <div className="panel-heading">
      <h2>
        {title}
        {count != null && <small>{count}</small>}
      </h2>
      {action}
    </div>
  );
}
export function AddButton({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button type="primary" icon={<PlusOutlined aria-hidden="true" />} onClick={onClick} disabled={disabled}>
      {children}
    </Button>
  );
}
export function MoreLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="more-link" onClick={onClick}>
      {children}
      <ArrowRightOutlined aria-hidden="true" rotate={-45} />
    </button>
  );
}
export function Blank({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <p>{title}</p>
      {action}
    </div>
  );
}
