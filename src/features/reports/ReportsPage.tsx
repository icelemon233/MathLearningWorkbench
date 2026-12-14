import { useState } from 'react';
import { Button, DatePicker, Select } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useWorkbench } from '@/app/workbench';
import { studentLabel } from '@/shared/model/records';
import { displayDate } from '@/shared/lib/dates';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { PageList } from '@/shared/ui/PageList';
import { PageHeading, AddButton } from '@/shared/ui/Content';
import { readReport } from './api';
import './reports.css';

export default function ReportsPage() {
  const { data, run, open, busy, currentId, destination } = useWorkbench();
  const [student, setStudent] = useState(destination.studentId);
  const [month, setMonth] = useState<Dayjs | null>(
    destination.month ? dayjs(destination.month + '-01') : null,
  );
  const monthKey = month?.format('YYYY-MM');
  const rows = data.reports.filter(
    (r) => (!student || r.student_id === student) && (!monthKey || r.period_start.startsWith(monthKey)),
  );
  const view = (id: string) => run(async () => open({ kind: 'reportView', report: await readReport(id) }));
  return (
    <>
      <PageHeading
        title="月度报告"
        action={
          <AddButton
            disabled={!currentId || busy}
            onClick={() => open({ kind: 'report', studentId: student ?? currentId })}
          >
            生成月报
          </AddButton>
        }
      />
      <section className="panel">
        <div className="filter-bar">
          <Select
            aria-label="按学生筛选月报"
            options={data.students.map((s) => ({ label: studentLabel(s), value: s.id }))}
            value={student}
            onChange={setStudent}
            showSearch={{ optionFilterProp: 'label' }}
            allowClear
            placeholder="全部学生"
          />
          <DatePicker
            picker="month"
            aria-label="按开始月份筛选月报"
            placeholder="全部月份"
            allowClear
            value={month}
            onChange={setMonth}
          />
          <span className="result-count">{rows.length} 份已保存</span>
        </div>
        <PageList
          key={JSON.stringify([student, monthKey])}
          className="reports-list"
          items={rows}
          pageSize={6}
          empty={student || month ? '没有匹配的月报' : '还没有学习报告'}
        >
          {(row) => (
            <>
              <div className="report-student">
                <StudentAvatar id={row.student_id} size={44} />
                <strong>{row.student_name}</strong>
              </div>
              <div className="report-name">
                <h3>{row.title}</h3>
                <time>
                  {displayDate(row.period_start)} — {displayDate(row.period_end)}
                </time>
              </div>
              <div className="report-action">
                <small>生成于 {displayDate(row.created_at)}</small>
                <Button type="link" disabled={busy} onClick={() => void view(row.id)}>
                  查看与导出
                  <ArrowRightOutlined aria-hidden="true" />
                </Button>
              </div>
            </>
          )}
        </PageList>
      </section>
    </>
  );
}
