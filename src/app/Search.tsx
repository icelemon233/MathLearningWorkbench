import { useState } from 'react';
import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { Blank } from '@/shared/ui/Content';
import { displayDate } from '@/shared/lib/dates';
import { useWorkbench } from './workbench';
import { readReport } from '@/features/reports/api';

export default function Search() {
  const { data, open, close, navigate, run, busy } = useWorkbench();
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const students = new Map(data.students.map((s) => [s.id, s]));
  const matches = (...values: string[]) => values.some((t) => t.toLowerCase().includes(term));
  const results = [
    ...data.students
      .filter((s) => matches(s.name, s.grade, s.school))
      .slice(0, 6)
      .map((s) => ({
        id: s.id,
        avatar: s.id,
        title: s.name,
        label: s.grade + (s.archived ? ' · 已归档' : ''),
        action: () => {
          close();
          navigate({ page: 'students', studentId: s.id, archived: s.archived });
        },
      })),
    ...data.lessons
      .filter((l) => matches(l.content, l.problems, students.get(l.student_id)?.name ?? ''))
      .slice(0, 6)
      .map((l) => ({
        id: l.id,
        avatar: l.student_id,
        title: l.content,
        label: (students.get(l.student_id)?.name ?? '学生') + ' · ' + displayDate(l.lesson_date),
        action: () => open({ kind: 'feedback', lesson: l }),
      })),
    ...data.knowledgePoints
      .filter((p) => !p.archived && matches(p.title, p.grade, p.chapter))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        avatar: null,
        title: p.title,
        label: p.grade + ' · ' + p.chapter,
        action: () => {
          close();
          navigate({ page: 'knowledge', query: p.title });
        },
      })),
    ...data.reports
      .filter((r) => matches(r.student_name, r.title))
      .slice(0, 4)
      .map((r) => ({
        id: r.id,
        avatar: r.student_id,
        title: r.title,
        label: r.student_name + ' · 月报',
        action: () => void run(async () => open({ kind: 'reportView', report: await readReport(r.id) })),
      })),
  ];
  return (
    <div className="page-stack">
      <Input
        autoFocus
        allowClear
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="搜索学生、课堂、知识点或月报"
        aria-label="搜索工作台内容"
        prefix={<SearchOutlined aria-hidden="true" />}
      />
      {!results.length ? (
        <Blank title="没有匹配的记录" />
      ) : (
        <ul className="search-list">
          {results.map((item) => (
            <li key={item.id}>
              <button disabled={busy} onClick={item.action} type="button">
                {item.avatar && <StudentAvatar id={item.avatar} size={36} />}
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.label}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
