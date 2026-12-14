import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Input, type InputRef } from 'antd';
import { SearchOutlined, ReadOutlined } from '@ant-design/icons';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { Blank } from '@/shared/ui/Content';
import { useWorkbench } from './workbench';
import { readReport } from '@/features/reports/api';
import { searchResults, type SearchResult } from './searchResults';

const PAGE_SIZE = 24;

export default function Search() {
  const { data, open, close, navigate, run, busy } = useWorkbench();
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const input = useRef<InputRef>(null);
  const list = useRef<HTMLUListElement>(null);
  const term = query.trim().toLowerCase();
  const { items, more } = useMemo(() => searchResults(data, term, limit), [data, term, limit]);

  function choose(target: SearchResult['target']) {
    if (busy) return;
    switch (target.kind) {
      case 'student':
        close();
        navigate({ page: 'students', studentId: target.id, archived: target.archived });
        return;
      case 'lesson':
        open({ kind: 'feedback', lesson: target.lesson });
        return;
      case 'knowledge':
        close();
        navigate({ page: 'knowledge', pointId: target.id });
        return;
      case 'report':
        void run(async () => open({ kind: 'reportView', report: await readReport(target.id) }));
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || busy) return;
    const fromInput = event.target === input.current?.input;
    if (fromInput && event.key === 'Enter' && term && items[0]) {
      event.preventDefault();
      choose(items[0].target);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(list.current?.querySelectorAll('button') ?? []);
    const index = buttons.findIndex((button) => button === event.target);
    if (!buttons.length || (!fromInput && index < 0)) return;
    event.preventDefault();
    if (event.key === 'ArrowUp' && index <= 0) {
      input.current?.focus();
      return;
    }
    buttons[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
  }

  return (
    <div className="search-panel" onKeyDown={onKeyDown}>
      <Input
        ref={input}
        autoFocus
        allowClear
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setLimit(PAGE_SIZE);
        }}
        placeholder="搜索学生、课堂、知识点或月报"
        aria-label="搜索工作台内容"
        prefix={<SearchOutlined aria-hidden="true" />}
      />
      {!items.length ? (
        <Blank title="没有匹配的记录" />
      ) : (
        <ul key={term} className="search-list" aria-label="搜索结果" ref={list}>
          {items.map(({ target, title, label, avatar }) => (
            <li key={target.kind + ':' + target.id}>
              <button type="button" disabled={busy} onClick={() => choose(target)}>
                {avatar ? (
                  <StudentAvatar id={avatar} size={36} />
                ) : (
                  <span className="search-point" aria-hidden="true">
                    <ReadOutlined aria-hidden="true" />
                  </span>
                )}
                <span className="search-copy">
                  <strong>{title}</strong>
                  <small>{label}</small>
                </span>
              </button>
            </li>
          ))}
          {more > 0 && (
            <li>
              <button
                type="button"
                className="search-more"
                disabled={busy}
                onClick={() => {
                  const nextIndex = items.length;
                  setLimit((value) => value + PAGE_SIZE);
                  requestAnimationFrame(() => list.current?.querySelectorAll('button')[nextIndex]?.focus());
                }}
              >
                查看更多（剩余 {more} 条）
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
