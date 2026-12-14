import { useRef, useState } from 'react';
import { Alert, Col, Form, Input, Row, Select } from 'antd';
import type { KnowledgePoint, MasteryStatus, StudentKnowledge } from '@/shared/model/records';
import { trim, requiredChoice, statusOptions } from '@/shared/ui/form';
import { deleteKnowledgeOption, ensureKnowledgeOption, saveMastery } from './api';
import { KnowledgePicker } from './KnowledgePicker';
import { useWorkbench } from '@/app/workbench';
import { useDirty, SaveBar } from '@/shared/ui/Dialog';

type MasteryValues = { point: string; status: MasteryStatus; note?: string };
export default function MasteryForm({
  studentId,
  current,
}: {
  studentId: string;
  current?: StudentKnowledge;
}) {
  const dirty = useDirty();
  const { data, busy: operationBusy, run, close } = useWorkbench();
  const student = data.students.find((s) => s.id === studentId);
  const points = data.knowledgePoints;
  const assignments = data.studentKnowledge.filter((row) => row.student_id === studentId);
  const busy = operationBusy || !student || student.archived;
  const [form] = Form.useForm<MasteryValues>();
  const [baseline, setBaseline] = useState(current);
  const previousSelection = useRef(current?.knowledge_point_id);
  const onFinish = (values: MasteryValues) => {
    if (busy) return;
    void run(
      () => saveMastery(studentId, trim(values.point), values.status, trim(values.note), baseline),
      '掌握情况已保存',
      ['studentKnowledge'],
    ).then((ok) => {
      if (ok) close();
    });
  };
  if (!student) return <Alert type="warning" title="学生记录已不可用" showIcon />;
  const changeOption = async (action: () => Promise<KnowledgePoint>, message: string) => {
    let point: KnowledgePoint | null = null;
    const ok = await run(
      async () => {
        point = await action();
      },
      message,
      ['knowledgePoints'],
    );
    return ok ? point : null;
  };
  return (
    <Form<MasteryValues>
      form={form}
      name="mastery"
      layout="vertical"
      disabled={busy}
      onFinish={onFinish}
      scrollToFirstError
      onValuesChange={(changed) => {
        dirty();
        if (!Object.hasOwn(changed, 'point')) return;
        const existing = assignments.find((item) => item.knowledge_point_id === changed.point);
        setBaseline(existing ? { ...existing } : undefined);
        if (existing || previousSelection.current)
          form.setFieldsValue({ status: existing?.status ?? 'pending', note: existing?.note ?? '' });
        previousSelection.current = changed.point;
      }}
      initialValues={{
        point: current?.knowledge_point_id,
        status: current?.status ?? 'pending',
        note: current?.note ?? '',
      }}
    >
      {student.archived && (
        <Alert
          type="warning"
          showIcon
          title="这位学生已归档，请恢复档案后再保存。"
          style={{ marginBottom: 16 }}
        />
      )}
      <Row gutter={[20, 0]}>
        <Col span={24}>
          <Form.Item name="point" label="知识点" rules={requiredChoice('知识点')}>
            <KnowledgePicker
              points={points}
              grade={student.grade}
              disabled={busy || !!current}
              createPoint={(title) =>
                changeOption(() => ensureKnowledgeOption(student.grade, title), '知识点已保存')
              }
              deletePoint={(point) =>
                changeOption(() => deleteKnowledgeOption(point), '已移除选项，历史记录保留')
              }
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="status" label="掌握情况" rules={requiredChoice('掌握情况')}>
            <Select options={statusOptions} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="note" label="判断依据 / 备注">
            <Input.TextArea maxLength={2000} rows={3} placeholder="记录练习表现、常见错误或后续巩固重点" />
          </Form.Item>
        </Col>
      </Row>
      <SaveBar busy={operationBusy} disabled={busy} hint={student.name}>
        保存掌握情况
      </SaveBar>
    </Form>
  );
}
