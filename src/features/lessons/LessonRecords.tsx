import { useState } from 'react';
import { Button, DatePicker, Input, Select, Alert } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useWorkbench } from '@/app/workbench';
import { displayDate } from '@/shared/lib/dates';
import { studentLabel } from '@/shared/model/records';
import { PageList } from '@/shared/ui/PageList';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { FeedbackStatus } from './LessonSummary';
import { ARCHIVED_LESSON_MESSAGE } from './policy';
import './lessons.css';

type Props =
  | { studentId: string; initialMonth?: never; filter?: never; onFilter?: never }
  | { studentId?: never; initialMonth?: string; filter?: string; onFilter: (id?: string) => void };
export default function LessonRecords({ studentId, initialMonth, filter, onFilter }: Props) {
  const { data, open, busy, navigate } = useWorkbench();
  const [month, setMonth] = useState<Dayjs | null>(initialMonth ? dayjs(initialMonth + '-01') : null);
  const [text, setText] = useState('');
  const [descending, setDescending] = useState(true);
  const scope = studentId ?? filter;
  const monthString = month?.format('YYYY-MM');
  const indexed = new Map(data.students.map((student) => [student.id, student]));
  const key = text.trim().toLowerCase();
  const rows = data.lessons.filter(
    (l) =>
      (!scope || l.student_id === scope) &&
      (!monthString || l.lesson_date.startsWith(monthString)) &&
      (!key ||
        [l.content, l.problems, l.feedback, indexed.get(l.student_id)?.name ?? ''].some((value) =>
          value.toLowerCase().includes(key),
        )),
  );
  if (!descending) rows.reverse();
  const filtered = filter || month || text;
  return (
    <>
      {scope && indexed.get(scope)?.archived && (
        <Alert type="info" title={ARCHIVED_LESSON_MESSAGE} showIcon className="sync-warning" />
      )}
      <div className="filter-bar lesson-filters">
        {!studentId && (
          <Select
            aria-label="按学生筛选课堂"
            showSearch={{ optionFilterProp: 'label' }}
            placeholder="全部学生"
            allowClear
            value={filter}
            onChange={onFilter}
            options={data.students.map((s) => ({ value: s.id, label: studentLabel(s) }))}
          />
        )}
        <DatePicker
          picker="month"
          aria-label="按月份筛选课堂"
          placeholder="全部月份"
          value={month}
          onChange={setMonth}
        />
        <Input
          prefix={<SearchOutlined aria-hidden="true" />}
          aria-label="搜索课堂内容"
          value={text}
          onChange={(e) => setText(e.target.value)}
          allowClear
          placeholder="搜索课堂内容、问题或反馈"
        />
        <Button
          type="text"
          icon={
            descending ? (
              <SortDescendingOutlined aria-hidden="true" />
            ) : (
              <SortAscendingOutlined aria-hidden="true" />
            )
          }
          onClick={() => setDescending(!descending)}
        >
          {descending ? '最新在前' : '最早在前'}
        </Button>
        {filtered && (
          <Button
            onClick={() => {
              setText('');
              setMonth(null);
              onFilter?.(undefined);
            }}
          >
            清除筛选
          </Button>
        )}
        <span className="result-count">{rows.length} 次课堂</span>
      </div>
      <PageList
        key={JSON.stringify([scope, monthString, text, descending])}
        items={rows}
        className="lesson-list"
        empty={filtered ? '没有匹配的课堂记录' : '还没有课堂记录'}
      >
        {(l) => {
          const person = indexed.get(l.student_id);
          return (
            <>
              <div className="lesson-main">
                <div className="lesson-meta">
                  {!studentId && person && (
                    <button
                      className="by-student"
                      onClick={() =>
                        navigate({ page: 'students', studentId: person.id, archived: person.archived })
                      }
                    >
                      <StudentAvatar id={person.id} size={32} />
                      <strong>{person.name}</strong>
                      {person.archived && <small>已归档</small>}
                    </button>
                  )}
                  <time dateTime={l.lesson_date}>{displayDate(l.lesson_date)}</time>
                  <FeedbackStatus lesson={l} />
                </div>
                <button className="record-topic" onClick={() => open({ kind: 'feedback', lesson: l })}>
                  {l.content}
                </button>
                {l.problems && <p>{l.problems}</p>}
              </div>
              <div className="row-actions">
                <Button
                  type="text"
                  icon={<EditOutlined aria-hidden="true" />}
                  disabled={busy || !person || person.archived}
                  title={person?.archived ? ARCHIVED_LESSON_MESSAGE : undefined}
                  onClick={() => open({ kind: 'lesson', lesson: l })}
                >
                  编辑
                </Button>
                <Button type="link" disabled={busy} onClick={() => open({ kind: 'feedback', lesson: l })}>
                  {person?.archived || l.feedback ? '查看反馈' : '整理反馈'}
                </Button>
                <Button
                  danger
                  type="text"
                  icon={<DeleteOutlined aria-hidden="true" />}
                  disabled={busy}
                  onClick={() => open({ kind: 'deleteLesson', lesson: l })}
                >
                  删除
                </Button>
              </div>
            </>
          );
        }}
      </PageList>
    </>
  );
}
