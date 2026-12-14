import { useState } from 'react';
import { Button, Popconfirm, Tabs } from 'antd';
import { BulbOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useWorkbench, type ProfileTab } from '@/app/workbench';
import { displayDate } from '@/shared/lib/dates';
import { studentInsights } from '@/shared/api/ai';
import type { Student } from '@/shared/model/records';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { updateStudent } from './api';
import LessonRecords from '@/features/lessons/LessonRecords';
import { MasteryList } from '@/features/knowledge/MasteryList';

const infoFields = [
  ['school', '学校'],
  ['goal', '学习目标'],
  ['traits', '学生特点'],
  ['parent_requirements', '家长要求'],
  ['school_context', '学校情况'],
  ['notes', '备注'],
] as const;
export default function StudentProfile({ student: s }: { student: Student }) {
  const { open, busy, run, destination } = useWorkbench();
  const [tab, setTab] = useState<ProfileTab>(destination.tab ?? 'lessons');
  const archive = () =>
    run(
      () => updateStudent(s, { archived: !s.archived }),
      s.archived ? '已恢复学生' : '学生已归档，历史记录保留',
      ['students'],
    );
  const insights = () =>
    run(async () => {
      const result = await studentInsights(s.id);
      open({ kind: 'insights', name: s.name, ...result });
    });
  const rows = infoFields.filter(([key]) => s[key]?.trim());
  return (
    <div className="profile-stack">
      <section className="panel profile-info">
        <div className="student-heading">
          <StudentAvatar id={s.id} size={62} />
          <div>
            <h2>{s.name}</h2>
            <span>
              {s.grade} · 数学{s.archived ? ' · 已归档' : ''}
            </span>
          </div>
          <Button
            disabled={busy}
            icon={<EditOutlined aria-hidden="true" />}
            onClick={() => open({ kind: 'student', student: s })}
          >
            编辑档案
          </Button>
        </div>
        {(s.start_date || rows.length > 0) && (
          <dl className="details profile-details">
            {s.start_date && (
              <div>
                <dt>开始日期</dt>
                <dd>{displayDate(s.start_date)}</dd>
              </div>
            )}
            {rows.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{s[key]}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="profile-actions">
          <Button
            type="primary"
            icon={<PlusOutlined aria-hidden="true" />}
            disabled={s.archived || busy}
            onClick={() => open({ kind: 'lesson', studentId: s.id, locked: true })}
          >
            记录课堂
          </Button>
          <Button icon={<BulbOutlined aria-hidden="true" />} disabled={busy} onClick={() => void insights()}>
            AI 学情建议
          </Button>
          {!s.archived && (
            <Button disabled={busy} onClick={() => open({ kind: 'report', studentId: s.id })}>
              生成月报
            </Button>
          )}
          {s.archived ? (
            <Button disabled={busy} onClick={() => void archive()}>
              恢复学生
            </Button>
          ) : (
            <Popconfirm
              title="归档这位学生？"
              description="已有课堂和报告会保留，可在已归档学生中恢复。"
              okText="归档"
              cancelText="取消"
              onConfirm={archive}
            >
              <Button type="text" disabled={busy}>
                归档学生
              </Button>
            </Popconfirm>
          )}
        </div>
      </section>
      <section className="panel profile-records">
        <Tabs
          activeKey={tab}
          onChange={(value) => setTab(value === 'mastery' ? 'mastery' : 'lessons')}
          items={[
            { key: 'lessons', label: '课堂记录', children: <LessonRecords key={s.id} studentId={s.id} /> },
            {
              key: 'mastery',
              label: '知识掌握',
              children: <MasteryList key={s.id} student={s} initialStatus={destination.status} />,
            },
          ]}
        />
      </section>
    </div>
  );
}
