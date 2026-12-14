import { Col, Form, Input, InputNumber, Row } from 'antd';
import type { KnowledgePoint } from '@/shared/model/records';
import { GradeInput, trim, requiredText } from '@/shared/ui/form';
import { saveKnowledgePoint } from './api';
import { useWorkbench } from '@/app/workbench';
import { useDirty, SaveBar } from '@/shared/ui/Dialog';

type KnowledgeValues = { grade: string; chapter: string; title: string; sort_order?: number | null };
export default function KnowledgeForm({ point }: { point?: KnowledgePoint }) {
  const dirty = useDirty();
  const { busy, run, close } = useWorkbench();
  const onFinish = (values: KnowledgeValues) => {
    if (busy) return;
    void run(
      () =>
        saveKnowledgePoint(
          {
            grade: trim(values.grade),
            chapter: trim(values.chapter),
            title: trim(values.title),
            sort_order: values.sort_order ?? 0,
          },
          point,
        ),
      '知识点已保存',
      ['knowledgePoints'],
    ).then((ok) => {
      if (ok) close();
    });
  };
  return (
    <Form<KnowledgeValues>
      name="knowledge"
      onValuesChange={() => dirty()}
      layout="vertical"
      disabled={busy}
      onFinish={onFinish}
      scrollToFirstError
      initialValues={{
        grade: point?.grade ?? '',
        chapter: point?.chapter ?? '',
        title: point?.title ?? '',
        sort_order: point?.sort_order ?? 0,
      }}
    >
      <Row gutter={[20, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item name="grade" label="年级" rules={requiredText('年级')}>
            <GradeInput />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="chapter" label="章节" rules={requiredText('章节')}>
            <Input maxLength={100} placeholder="填写章节名称" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title" label="知识点名称" rules={requiredText('知识点名称')}>
            <Input maxLength={150} placeholder="填写一个可以单独评价掌握情况的知识点" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            name="sort_order"
            label="显示顺序"
            rules={[{ type: 'integer', min: 0, max: 9999, message: '显示顺序应为 0 至 9999 的整数' }]}
          >
            <InputNumber min={0} max={9999} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>
      <SaveBar busy={busy}>保存知识点</SaveBar>
    </Form>
  );
}
