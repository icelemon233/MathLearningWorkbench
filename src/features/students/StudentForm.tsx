import { useState } from 'react';
import { Col, DatePicker, Form, Input, Row } from 'antd';
import type { Dayjs } from 'dayjs';
import type { Student } from '@/shared/model/records';
import { requiredText, trim, DATE_FORMAT, GradeInput, dateValue, dateText } from '@/shared/ui/form';
import { createStudent, updateStudent } from './api';
import { useWorkbench } from '@/app/workbench';
import { useDirty, SaveBar } from '@/shared/ui/Dialog';

type StudentValues = {
  name: string;
  grade: string;
  start_date?: Dayjs | null;
  goal?: string;
  notes?: string;
  school?: string;
  traits?: string;
  parent_requirements?: string;
  school_context?: string;
};
export default function StudentForm({ student }: { student?: Student }) {
  const dirty = useDirty();
  const { busy, run, close, navigate } = useWorkbench();
  const [id] = useState(() => student?.id ?? crypto.randomUUID());
  const onFinish = (values: StudentValues) => {
    if (busy) return;
    const input = {
      name: trim(values.name),
      grade: trim(values.grade),
      start_date: dateText(values.start_date) || null,
      goal: trim(values.goal),
      notes: trim(values.notes),
      school: trim(values.school),
      traits: trim(values.traits),
      parent_requirements: trim(values.parent_requirements),
      school_context: trim(values.school_context),
    };
    void run(
      async () => {
        const saved = student ? await updateStudent(student, input) : await createStudent(id, input);
        navigate({ page: 'students', studentId: saved.id, archived: saved.archived });
      },
      '学生档案已保存',
      ['students'],
    ).then((ok) => {
      if (ok) close();
    });
  };
  return (
    <Form<StudentValues>
      name="student"
      onValuesChange={() => dirty()}
      layout="vertical"
      disabled={busy}
      onFinish={onFinish}
      scrollToFirstError
      initialValues={{
        name: student?.name ?? '',
        grade: student?.grade ?? '',
        start_date: dateValue(student?.start_date),
        goal: student?.goal ?? '',
        notes: student?.notes ?? '',
        school: student?.school ?? '',
        traits: student?.traits ?? '',
        parent_requirements: student?.parent_requirements ?? '',
        school_context: student?.school_context ?? '',
      }}
    >
      <Row gutter={[20, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item name="name" label="学生姓名" rules={requiredText('学生姓名')}>
            <Input maxLength={60} placeholder="填写姓名" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="grade" label="年级" rules={requiredText('年级')}>
            <GradeInput />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="start_date" label="开始学习日期">
            <DatePicker format={DATE_FORMAT} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="school" label="学校">
            <Input maxLength={120} placeholder="学校名称（选填）" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="goal" label="学习目标">
            <Input.TextArea rows={3} maxLength={2000} placeholder="希望解决哪些问题，达到什么目标" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="traits" label="学生特点">
            <Input.TextArea rows={3} maxLength={2000} placeholder="性格、学习习惯、沟通方式等（选填）" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="parent_requirements" label="家长要求">
            <Input.TextArea rows={3} maxLength={2000} placeholder="家长关注的问题和具体要求（选填）" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="school_context" label="学校情况">
            <Input.TextArea rows={3} maxLength={2000} placeholder="校内进度、老师要求、考试特点等（选填）" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="notes" label="备注">
            <Input.TextArea
              autoSize={{ minRows: 6, maxRows: 14 }}
              maxLength={2000}
              placeholder="其他需要记住的事项（选填）"
            />
          </Form.Item>
        </Col>
      </Row>
      <SaveBar busy={busy}>保存学生档案</SaveBar>
    </Form>
  );
}
