import { useState } from 'react';
import { Button, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { PageList } from '@/shared/ui/PageList';
import { STATUS_OPTIONS, statusLabel, type Student, type MasteryStatus } from '@/shared/model/records';
import { assignPoints } from './api';
import './knowledge.css';

export function MasteryList({ student, initialStatus }: { student: Student; initialStatus?: MasteryStatus }) {
  const { data, open, run, busy } = useWorkbench();
  const [status, setStatus] = useState(initialStatus);
  const points = new Map(data.knowledgePoints.filter((p) => !p.archived).map((p) => [p.id, p]));
  const rows = data.studentKnowledge
    .flatMap((item) => {
      const point = points.get(item.knowledge_point_id);
      if (!point || item.student_id !== student.id || (status && item.status !== status)) return [];
      return [{ ...item, point }];
    })
    .sort(
      (a, b) =>
        a.point.sort_order - b.point.sort_order || a.point.title.localeCompare(b.point.title, 'zh-CN'),
    );
  const disabled = busy || student.archived;
  const assign = () =>
    run(
      () =>
        assignPoints(
          student.id,
          [...points.values()].filter((p) => p.grade === student.grade),
        ),
      '已关联年级目录，原有评估保留',
      ['studentKnowledge'],
    );
  return (
    <>
      <div className="filter-bar mastery-filters">
        <Select
          aria-label="筛选掌握状态"
          value={status}
          placeholder="全部掌握状态"
          options={[...STATUS_OPTIONS]}
          onChange={setStatus}
          allowClear
        />
        <Button
          icon={<PlusOutlined aria-hidden="true" />}
          disabled={disabled}
          onClick={() => open({ kind: 'mastery', studentId: student.id })}
        >
          关联知识点
        </Button>
        <Button type="link" disabled={disabled} onClick={() => void assign()}>
          关联本年级目录
        </Button>
        <span className="result-count">{rows.length} 项</span>
      </div>
      <PageList
        key={status ?? 'all'}
        items={rows}
        className="mastery-list"
        empty={status ? '没有这个状态的知识点' : '尚未关联知识点'}
      >
        {(row) => (
          <>
            <div className="knowledge-name">
              <strong>{row.point.title}</strong>
              <small>
                {row.point.grade} · {row.point.chapter}
              </small>
              {row.note && <p className="prewrap">{row.note}</p>}
            </div>
            <span className="mastery-status">
              <i className={'mastery-dot ' + row.status} />
              {statusLabel(row.status)}
            </span>
            <Button
              type="link"
              aria-label={'修改' + row.point.title + '掌握情况'}
              disabled={disabled}
              onClick={() => open({ kind: 'mastery', studentId: student.id, current: row })}
            >
              修改
            </Button>
          </>
        )}
      </PageList>
    </>
  );
}
