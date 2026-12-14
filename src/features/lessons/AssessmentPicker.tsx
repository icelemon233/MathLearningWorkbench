import { useState } from 'react';
import { Checkbox, Input, Select } from 'antd';
import type { KnowledgePoint, MasteryStatus, StudentKnowledge } from '@/shared/model/records';
import { statusOptions } from '@/shared/ui/form';

type Props = {
  points: KnowledgePoint[];
  assigned: Map<string, StudentKnowledge>;
  disabled: boolean;
  updates: Record<string, MasteryStatus>;
  toggle: (id: string, checked: boolean, current?: StudentKnowledge) => void;
  change: (id: string, value: MasteryStatus) => void;
};
export default function AssessmentPicker({ points, assigned, disabled, updates, toggle, change }: Props) {
  const [q, setQ] = useState('');
  const count = Object.keys(updates).length;
  const search = q.trim().toLowerCase();
  const matches = points.filter((p) => (p.title + ' ' + p.chapter).toLowerCase().includes(search));
  return (
    <details className="assessment-picker">
      <summary>
        本次掌握情况调整 <span>{count ? '已选 ' + count + ' 项' : '选填'}</span>
      </summary>
      {points.length > 0 && (
        <Input.Search
          allowClear
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索知识点或章节"
          aria-label="搜索课堂知识点"
          onPressEnter={(e) => e.preventDefault()}
        />
      )}
      {points.length ? (
        <>
          <div className="knowledge-checks">
            {matches.map((point) => {
              const current = assigned.get(point.id);
              return (
                <div className="knowledge-check" key={point.id}>
                  <Checkbox
                    disabled={disabled || (!(point.id in updates) && count >= 200)}
                    checked={point.id in updates}
                    onChange={(event) => toggle(point.id, event.target.checked, current)}
                  >
                    {point.title}
                    <small>{point.chapter}</small>
                  </Checkbox>
                  {point.id in updates && (
                    <Select
                      aria-label={point.title + '掌握情况'}
                      disabled={disabled}
                      value={updates[point.id]}
                      onChange={(value: MasteryStatus) => change(point.id, value)}
                      options={statusOptions}
                    />
                  )}
                </div>
              );
            })}
            {!matches.length && <p className="muted">没有匹配的知识点</p>}
          </div>
          {count >= 200 && <p className="muted">每节课堂最多调整 200 个知识点。</p>}
        </>
      ) : (
        <p className="muted">还没有适用的知识点。稍后可以从知识目录关联。</p>
      )}
    </details>
  );
}
