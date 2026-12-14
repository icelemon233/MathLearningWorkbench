import { useState } from 'react';
import { LockOutlined } from '@ant-design/icons';
import { Alert, Col, DatePicker, Form, Input, Row, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import type { DialogState } from '@/app/workbench';
import type { MasteryStatus, KnowledgeUpdate, StudentKnowledge } from '@/shared/model/records';
import { today } from '@/shared/lib/dates';
import { requiredText, requiredChoice, trim, DATE_FORMAT, dateValue, dateText } from '@/shared/ui/form';
import { ARCHIVED_LESSON_MESSAGE } from './policy';
import { saveLesson } from './api';
import AssessmentPicker from './AssessmentPicker';
import './lessons.css';
import { useWorkbench } from '@/app/workbench';
import { useDirty, SaveBar } from '@/shared/ui/Dialog';

type LessonValues = {
  student: string;
  lesson_date: Dayjs;
  content: string;
  performance?: string;
  problems?: string;
  homework_completion?: string;
  homework?: string;
  next_plan?: string;
};
export default function LessonForm({ lesson, studentId, locked }: Extract<DialogState, { kind: 'lesson' }>) {
  const { busy, run, close, data, select } = useWorkbench();
  const dirty = useDirty();
  const [id] = useState(() => lesson?.id ?? crypto.randomUUID());
  const lockedId = lesson?.student_id ?? (locked ? studentId : undefined);
  const [selected, setSelected] = useState(
    () => lockedId ?? studentId ?? data.students.find((s) => !s.archived)?.id ?? '',
  );
  const [updates, setUpdates] = useState<Record<string, MasteryStatus>>({});
  const [baselines, setBaselines] = useState<Record<string, string | null>>({});
  const student = data.students.find((item) => item.id === selected);
  const readOnly = !student || student.archived;
  const assigned = new Map(
    data.studentKnowledge
      .filter((item) => item.student_id === selected)
      .map((item) => [item.knowledge_point_id, item]),
  );
  const points = data.knowledgePoints.filter(
    (point) =>
      !point.archived && (assigned.has(point.id) || (!!student?.grade && point.grade === student.grade)),
  );
  const onFinish = (values: LessonValues) => {
    if (busy || readOnly) return;
    const problems = trim(values.problems),
      content = trim(values.content);
    const knowledge_updates: KnowledgeUpdate[] = Object.entries(updates).map(([id, status]) => ({
      knowledge_point_id: id,
      status,
      note: problems || content,
    }));
    const versions = Object.fromEntries(
      knowledge_updates.map((update) => [
        update.knowledge_point_id,
        baselines[update.knowledge_point_id] ?? null,
      ]),
    );
    const input = {
      id,
      student_id: lockedId ?? trim(values.student),
      lesson_date: dateText(values.lesson_date),
      content,
      performance: trim(values.performance),
      problems,
      homework_completion: trim(values.homework_completion),
      homework: trim(values.homework),
      next_plan: trim(values.next_plan),
      knowledge_updates,
    };
    void run(
      async () => {
        if (input.student_id !== selected) throw new Error('课堂所属学生发生变化，请重新选择。');
        const saved = await saveLesson(input, versions, lesson?.updated_at);
        select(saved.student_id);
      },
      '课堂记录已保存',
      ['lessons', 'studentKnowledge'],
    ).then((ok) => {
      if (ok) close();
    });
  };
  const changeStudent = (id: string) => {
    setSelected(id);
    setUpdates({});
    setBaselines({});
  };
  const toggleKnowledge = (id: string, checked: boolean, current?: StudentKnowledge) => {
    if (busy || readOnly) return;
    dirty();
    // Capture the current cloud version when checked, never during later renders.
    setBaselines((previous) => {
      const next = { ...previous };
      if (checked) next[id] = current?.updated_at ?? null;
      else delete next[id];
      return next;
    });
    setUpdates((previous) => {
      const next = { ...previous };
      if (checked) next[id] = current?.status ?? 'pending';
      else delete next[id];
      return next;
    });
  };
  return (
    <Form<LessonValues>
      name="lesson"
      onValuesChange={() => dirty()}
      layout="vertical"
      disabled={busy || readOnly}
      onFinish={onFinish}
      scrollToFirstError
      initialValues={{
        student: selected,
        lesson_date: dateValue(lesson?.lesson_date ?? today()),
        content: lesson?.content ?? '',
        performance: lesson?.performance ?? '',
        problems: lesson?.problems ?? '',
        homework_completion: lesson?.homework_completion ?? '',
        homework: lesson?.homework ?? '',
        next_plan: lesson?.next_plan ?? '',
      }}
    >
      {readOnly && (
        <Alert
          type="warning"
          showIcon
          title={student?.archived ? ARCHIVED_LESSON_MESSAGE : '学生记录已不可用，请关闭后刷新。'}
          style={{ marginBottom: 16 }}
        />
      )}
      <Row gutter={[20, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item name="student" label="学生" rules={requiredChoice('学生')}>
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              className={lockedId ? 'learner-locked' : undefined}
              suffixIcon={lockedId ? <LockOutlined aria-hidden="true" /> : undefined}
              disabled={busy || !!lockedId}
              placeholder="选择学生"
              onChange={changeStudent}
              options={data.students
                .filter((item) => !item.archived || item.id === selected)
                .map((item) => ({ value: item.id, label: `${item.name} · ${item.grade || '年级未填写'}` }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="lesson_date" label="上课日期" rules={requiredChoice('上课日期')}>
            <DatePicker format={DATE_FORMAT} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="content" label="本节课内容" rules={requiredText('本节课内容')}>
            <Input.TextArea
              rows={3}
              maxLength={4000}
              placeholder="今天讲了什么、复习或练习了哪些知识点，不必提前整理格式"
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="performance" label="课堂表现">
            <Input.TextArea rows={2} maxLength={2000} placeholder="状态、专注、互动与做得好的地方" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="problems" label="暴露问题">
            <Input.TextArea rows={2} maxLength={2000} placeholder="卡在哪里，出现了什么错误" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="homework_completion" label="上次作业完成情况">
            <Select
              options={['', '已完成', '部分完成', '未完成', '本次无作业'].map((value) => ({
                value,
                label: value || '未记录',
              }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="homework" label="本次课后作业">
            <Input.TextArea
              rows={2}
              maxLength={2000}
              placeholder="任务、数量，以及来不及完成时的替代安排（选填）"
            />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="next_plan" label="下节课计划">
            <Input.TextArea rows={2} maxLength={2000} placeholder="下一步讲解、复习或练习重点" />
          </Form.Item>
        </Col>
      </Row>
      <AssessmentPicker
        key={selected}
        points={points}
        assigned={assigned}
        updates={updates}
        disabled={busy || readOnly}
        toggle={toggleKnowledge}
        change={(id, value) => {
          dirty();
          setUpdates((previous) => ({ ...previous, [id]: value }));
        }}
      />
      <SaveBar busy={busy} disabled={readOnly}>
        保存课堂记录
      </SaveBar>
    </Form>
  );
}
