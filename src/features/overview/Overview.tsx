import { ArrowUpOutlined, TeamOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useWorkbench, type Destination } from '@/app/workbench';
import { monthPeriod, today } from '@/shared/lib/dates';
import type { Student } from '@/shared/model/records';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { AddButton, MoreLink, PageHeading, PanelHeading } from '@/shared/ui/Content';
import { MasterySummary } from '@/features/knowledge/MasterySummary';
import { masteryCounts } from '@/features/knowledge/mastery';
import { LessonSummary } from '@/features/lessons/LessonSummary';
import StudentGallery from './StudentGallery';
import './overview.css';

function Totals({ students }: { students: number }) {
  const { data, navigate } = useWorkbench();
  const { start, end } = monthPeriod(today().slice(0, 7));
  const inMonth = (date: string) => date >= start && date <= end;
  const items: Array<[string, number, string, Destination]> = [
    ['在读学生', students, '位', { page: 'students' }],
    [
      '本月课堂',
      data.lessons.filter((l) => inMonth(l.lesson_date)).length,
      '次',
      { page: 'lessons', month: start.slice(0, 7) },
    ],
    ['薄弱知识点', masteryCounts(data).weak, '项', { page: 'knowledge', status: 'weak' }],
    [
      '本月报告',
      data.reports.filter((r) => inMonth(r.period_start)).length,
      '份',
      { page: 'reports', month: start.slice(0, 7) },
    ],
  ];
  return (
    <section className="panel totals">
      <PanelHeading
        title="教学概览"
        action={<MoreLink onClick={() => navigate({ page: 'knowledge' })}>知识目录</MoreLink>}
      />
      <div className="metric-grid">
        {items.map(([label, value, unit, to]) => (
          <button type="button" key={label} onClick={() => navigate(to)}>
            <span>{label}</span>
            <b>
              {value}
              <small>{unit}</small>
            </b>
          </button>
        ))}
      </div>
    </section>
  );
}

function StudentFocus({ student, total }: { student: Student; total: number }) {
  const { data, navigate, open, busy } = useWorkbench();
  const mine = data.lessons.filter((l) => l.student_id === student.id);
  const counts = masteryCounts(data, student.id);
  const toProfile = () => navigate({ page: 'students', studentId: student.id });
  const plan = mine[0]?.next_plan.trim();
  const add = () => open({ kind: 'lesson', studentId: student.id, locked: true });
  return (
    <div className="focus-grid">
      <section className="panel focus-student">
        <div className="student-heading">
          <StudentAvatar id={student.id} size={72} />
          <div>
            <h2>{student.name}</h2>
            <span>{student.grade} · 数学</span>
          </div>
          <button
            type="button"
            className="profile-arrow icon-button"
            aria-label={'查看' + student.name + '的档案'}
            onClick={toProfile}
          >
            <ArrowUpOutlined aria-hidden="true" rotate={45} />
          </button>
        </div>
        <MasterySummary
          counts={counts}
          onFilter={(status) => navigate({ page: 'students', studentId: student.id, tab: 'mastery', status })}
        />
        <div className="next-plan">
          <h3>下节计划</h3>
          {plan ? <p className="prewrap">{plan}</p> : <p>暂无下节计划</p>}
        </div>
        <AddButton onClick={add} disabled={busy}>
          为{student.name}记录课堂
        </AddButton>
      </section>
      <div className="focus-right">
        <section className="panel student-recent">
          <PanelHeading
            title="课堂记录"
            count={mine.length}
            action={<MoreLink onClick={toProfile}>查看档案</MoreLink>}
          />
          {mine.length ? (
            <div className="lesson-stack">
              {mine.slice(0, 2).map((l) => (
                <LessonSummary key={l.id} lesson={l} student={student} compact />
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>还没有课堂记录</p>
            </div>
          )}
        </section>
        <Totals students={total} />
      </div>
    </div>
  );
}

export default function Overview() {
  const { data, currentId, select, navigate, open, busy } = useWorkbench();
  const students = data.students.filter((s) => !s.archived);
  const current = students.find((s) => s.id === currentId);
  const index = new Map(data.students.map((student) => [student.id, student]));
  return (
    <>
      <PageHeading
        title="我的学生"
        count={students.length + ' 位在读'}
        action={
          <Button
            type="primary"
            icon={<TeamOutlined aria-hidden="true" />}
            onClick={() =>
              navigate({ page: 'students', archived: students.length === 0 && data.students.length > 0 })
            }
          >
            全部档案
          </Button>
        }
      />
      {current ? (
        <>
          <StudentGallery students={students} currentId={current.id} select={select} />
          <StudentFocus student={current} total={students.length} />
        </>
      ) : (
        <section className="panel first-student">
          <div className="starter-faces" aria-hidden="true">
            {['1', '0', '3'].map((id) => (
              <StudentAvatar key={id} id={id} />
            ))}
          </div>
          <h2>{data.students.length ? '暂无在读学生' : '还没有学生档案'}</h2>
          <AddButton disabled={busy} onClick={() => open({ kind: 'student' })}>
            {data.students.length ? '添加学生' : '添加第一位学生'}
          </AddButton>
        </section>
      )}
      {data.lessons.length > 0 && (
        <section className="panel recent-all">
          <PanelHeading
            title="最近课堂"
            action={<MoreLink onClick={() => navigate({ page: 'lessons' })}>全部课堂</MoreLink>}
          />
          {data.lessons.slice(0, 5).map((l) => (
            <LessonSummary key={l.id} lesson={l} student={index.get(l.student_id)} />
          ))}
        </section>
      )}
    </>
  );
}
