import { useState } from 'react';
import { Button, Checkbox, Input, Popconfirm, Select } from 'antd';
import { SearchOutlined, EditOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { AddButton, PageHeading } from '@/shared/ui/Content';
import { PageList } from '@/shared/ui/PageList';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import type { KnowledgePoint } from '@/shared/model/records';
import { restoreKnowledgeOption, deleteKnowledgeOption } from './api';
import './knowledge.css';

export default function KnowledgePage() {
  const { data, destination, run, open, navigate, busy } = useWorkbench();
  const [grade, setGrade] = useState<string>();
  const [pointId, setPointId] = useState(destination.pointId);
  const target = pointId ? data.knowledgePoints.find((point) => point.id === pointId) : undefined;
  const [query, setQuery] = useState('');
  const [includeRemoved, setIncludeRemoved] = useState(false);
  const [weakOnly, setWeakOnly] = useState(destination.status === 'weak');
  const keyword = query.trim().toLowerCase();
  const grades = [...new Set(data.knowledgePoints.map((p) => p.grade))];
  const rows = data.knowledgePoints.filter(
    (p) =>
      (!target || p.id === target.id) &&
      (includeRemoved || !p.archived) &&
      (!grade || p.grade === grade) &&
      [p.title, p.chapter].some((v) => v.toLowerCase().includes(keyword)),
  );
  const index = new Map(rows.map((p) => [p.id, p]));
  const active = new Map(data.students.filter((s) => !s.archived).map((s) => [s.id, s]));
  const weak = data.studentKnowledge.flatMap((item) => {
    const person = active.get(item.student_id),
      point = index.get(item.knowledge_point_id);
    return item.status === 'weak' && person && point && !point.archived
      ? [{ id: item.id, person, point }]
      : [];
  });
  const archive = (p: KnowledgePoint) =>
    run(
      () => (p.archived ? restoreKnowledgeOption(p) : deleteKnowledgeOption(p)),
      p.archived ? '已恢复知识点选项' : '已移除选项，历史记录保留',
      ['knowledgePoints'],
    );
  const pageKey = JSON.stringify([grade, query, pointId, includeRemoved, weakOnly]);
  return (
    <>
      <PageHeading
        title="数学知识目录"
        action={
          <AddButton disabled={busy} onClick={() => open({ kind: 'knowledge' })}>
            添加知识点
          </AddButton>
        }
      />
      <section className="panel">
        <div className="filter-bar catalog-filters">
          <Select
            aria-label="筛选知识目录年级"
            placeholder="全部年级"
            options={grades.map((value) => ({ value, label: value }))}
            value={grade}
            onChange={(value) => {
              setPointId(undefined);
              setGrade(value);
            }}
            allowClear
          />
          <Input
            prefix={<SearchOutlined aria-hidden="true" />}
            aria-label="搜索知识点"
            placeholder="搜索章节或知识点"
            allowClear
            value={target?.title ?? query}
            onChange={(e) => {
              setPointId(undefined);
              setQuery(e.target.value);
            }}
          />
          <Checkbox checked={weakOnly} onChange={(e) => setWeakOnly(e.target.checked)}>
            只看薄弱项
          </Checkbox>
          {!weakOnly && (
            <Checkbox checked={includeRemoved} onChange={(e) => setIncludeRemoved(e.target.checked)}>
              含已移除项
            </Checkbox>
          )}
          <span className="result-count">
            {weakOnly ? weak.length + ' 项评估' : rows.length + ' 个知识点'}
          </span>
        </div>
        {weakOnly ? (
          <PageList className="weak-list" key={pageKey} items={weak} empty="暂无匹配的薄弱项">
            {({ point, person }) => (
              <>
                <div className="knowledge-name">
                  <strong>{point.title}</strong>
                  <small>
                    {point.grade} · {point.chapter}
                  </small>
                </div>
                <button
                  className="weak-student"
                  onClick={() =>
                    navigate({ page: 'students', studentId: person.id, tab: 'mastery', status: 'weak' })
                  }
                >
                  <StudentAvatar id={person.id} size={34} />
                  {person.name}
                </button>
              </>
            )}
          </PageList>
        ) : (
          <PageList
            items={rows}
            className="knowledge-list"
            key={pageKey}
            empty={grade || keyword ? '没有匹配的知识点' : '还没有知识点'}
          >
            {(p) => (
              <>
                <div className="knowledge-name">
                  <strong>{p.title}</strong>
                  {p.archived && <span className="removed">已移除</span>}
                  <small>
                    {p.grade} · {p.chapter}
                  </small>
                </div>
                <div className="row-actions">
                  <Button
                    type="text"
                    disabled={busy}
                    icon={<EditOutlined aria-hidden="true" />}
                    onClick={() => open({ kind: 'knowledge', point: p })}
                    aria-label={'编辑' + p.title}
                  >
                    编辑
                  </Button>
                  {p.archived ? (
                    <Button type="link" disabled={busy} onClick={() => void archive(p)}>
                      恢复
                    </Button>
                  ) : (
                    <Popconfirm
                      title="删除这个知识点选项？"
                      description="已有课堂和月报保留，可随时恢复此选项。"
                      okText="删除"
                      cancelText="取消"
                      onConfirm={() => archive(p)}
                    >
                      <Button type="text" danger disabled={busy}>
                        删除
                      </Button>
                    </Popconfirm>
                  )}
                </div>
              </>
            )}
          </PageList>
        )}
      </section>
    </>
  );
}
