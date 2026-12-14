import { useState, useRef, useEffect } from 'react';
import { Input, Select } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { AddButton, Blank, PageHeading } from '@/shared/ui/Content';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import StudentProfile from './StudentProfile';
import './students.css';

export default function StudentsPage() {
  const { data, open, select, currentId, destination, busy } = useWorkbench();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(destination.archived ? 'archived' : 'active');
  const [picked, setPicked] = useState(destination.studentId ?? currentId);
  const archived = category === 'archived';
  const keyword = query.trim().toLowerCase();
  const items = data.students.filter(
    (s) =>
      s.archived === archived && [s.name, s.grade, s.school].some((v) => v.toLowerCase().includes(keyword)),
  );
  const selected = items.find((s) => s.id === picked) ?? items[0];
  const roster = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = roster.current,
      active = list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!list || !active) return;
    const r = active.getBoundingClientRect(),
      b = list.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) list.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
    if (r.top < b.top || r.bottom > b.bottom) list.scrollTop += r.top - b.top - (b.height - r.height) / 2;
  }, [selected?.id]);
  const change = (id: string) => {
    select(id);
    setPicked(id);
  };
  return (
    <>
      <PageHeading
        title="学生档案"
        count={items.length + ' 位'}
        action={
          <AddButton disabled={busy} onClick={() => open({ kind: 'student' })}>
            添加学生
          </AddButton>
        }
      />
      <div className="student-workspace">
        <aside className="panel roster" aria-label="学生列表">
          <Input
            allowClear
            prefix={<SearchOutlined aria-hidden="true" />}
            placeholder="搜索姓名、年级或学校"
            aria-label="搜索学生"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Select
            aria-label="学生分类"
            options={[
              { value: 'active', label: '在读学生' },
              { value: 'archived', label: '已归档学生' },
            ]}
            value={category}
            onChange={(value) => {
              setCategory(value);
              setQuery('');
            }}
          />
          <div ref={roster} className="roster-scroll">
            {items.map((s) => (
              <button
                type="button"
                aria-pressed={selected?.id === s.id}
                key={s.id}
                disabled={busy}
                onClick={() => change(s.id)}
              >
                <StudentAvatar id={s.id} size={38} />
                <span>
                  <strong>{s.name}</strong>
                  <small>{s.grade}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
        {selected ? (
          <StudentProfile student={selected} />
        ) : (
          <div className="panel">
            <Blank title={keyword ? '没有匹配的学生' : archived ? '暂无已归档学生' : '还没有在读学生'} />
          </div>
        )}
      </div>
    </>
  );
}
