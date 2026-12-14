import { useState, type ReactNode } from 'react';
import { Pagination } from 'antd';
import { Blank } from './Content';

type ListProps<T extends { id: string }> = {
  items: T[];
  children: (row: T) => ReactNode;
  empty: string;
  className?: string;
  pageSize?: number;
};
export function PageList<T extends { id: string }>({
  items,
  children,
  empty,
  className = '',
  pageSize = 10,
}: ListProps<T>) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  if (!items.length) return <Blank title={empty} />;
  const current = Math.min(page, Math.ceil(items.length / size));
  const start = (current - 1) * size;
  return (
    <>
      <ul className={'data-list ' + className}>
        {items.slice(start, start + size).map((row) => (
          <li key={row.id}>{children(row)}</li>
        ))}
      </ul>
      {items.length > pageSize && (
        <Pagination
          current={current}
          pageSize={size}
          pageSizeOptions={[pageSize, pageSize * 2, pageSize * 5]}
          responsive
          showSizeChanger
          total={items.length}
          showTotal={(total) => '共 ' + total + ' 条'}
          align="end"
          onChange={(next, n) => {
            setPage(size === n ? next : 1);
            setSize(n);
          }}
        />
      )}
    </>
  );
}
