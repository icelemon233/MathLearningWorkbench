import { useState } from 'react';
import { Alert, Col, DatePicker, Form, Input, Row, Segmented, Select, Typography } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { studentLabel, type ReportContent } from '@/shared/model/records';
import { today, monthPeriod, validatePeriod } from '@/shared/lib/dates';
import { requiredText, requiredChoice, trim, DATE_FORMAT, dateValue, dateText } from '@/shared/ui/form';
import { reportFields, generateReport } from './api';
import { useWorkbench } from '@/app/workbench';
import { useDirty, SaveBar } from '@/shared/ui/Dialog';

type ReportValues = {
  student: string;
  report_month: Dayjs;
  period_start: Dayjs;
  period_end: Dayjs;
  context?: string;
} & Partial<ReportContent>;
export default function ReportForm({ studentId }: { studentId?: string }) {
  const { data, busy, open, run, currentId } = useWorkbench();
  const dirty = useDirty();
  const [form] = Form.useForm<ReportValues>();
  const [selected, setSelected] = useState(
    data.students.some((s) => !s.archived && s.id === studentId) ? studentId! : currentId,
  );
  const [period, setPeriod] = useState(() => monthPeriod(today().slice(0, 7)));
  const [manual, setManual] = useState(false);
  const [validation, setValidation] = useState('');
  const lessons =
    period.start && period.end
      ? data.lessons.filter(
          (lesson) =>
            lesson.student_id === selected &&
            lesson.lesson_date >= period.start &&
            lesson.lesson_date <= period.end,
        )
      : [];
  const exists = data.reports.find(
    (report) =>
      report.student_id === selected &&
      report.period_start === period.start &&
      report.period_end === period.end,
  );
  const eligible = data.students.some((s) => s.id === selected && !s.archived);
  const onFinish = (values: ReportValues) => {
    if (busy || !eligible || exists || !lessons.length) return;
    setValidation('');
    const start = dateText(values.period_start),
      end = dateText(values.period_end);
    try {
      validatePeriod(start, end);
    } catch (err) {
      setValidation((err as Error).message);
      return;
    }
    const content = manual
      ? {
          state: trim(values.state),
          level: trim(values.level),
          guidance: trim(values.guidance),
          supplement: trim(values.supplement),
          plan: trim(values.plan),
        }
      : undefined;
    void run(
      async () => {
        const report = await generateReport({
          studentId: values.student,
          start,
          end,
          content,
          context: trim(values.context),
        });
        open({ kind: 'reportView', report });
      },
      '已打开固定月报',
      ['reports'],
    );
  };
  const changeMonth = (value: Dayjs | null) => {
    if (!value) return;
    const next = monthPeriod(value.format('YYYY-MM'));
    form.setFieldsValue({ period_start: dateValue(next.start)!, period_end: dateValue(next.end)! });
    setPeriod(next);
    setValidation('');
  };
  return (
    <Form<ReportValues>
      form={form}
      name="report"
      onValuesChange={() => dirty()}
      layout="vertical"
      disabled={busy}
      onFinish={onFinish}
      scrollToFirstError
      initialValues={{
        student: selected,
        report_month: dayjs(today()),
        period_start: dateValue(period.start),
        period_end: dateValue(period.end),
      }}
    >
      <Row gutter={[20, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item name="student" label="学生" rules={requiredChoice('学生')}>
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              onChange={setSelected}
              options={data.students
                .filter((student) => !student.archived)
                .map((student) => ({ value: student.id, label: studentLabel(student) }))}
              placeholder="选择学生"
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="report_month" label="报告月份">
            <DatePicker
              minDate={dayjs('1900-01-01')}
              maxDate={dayjs('2200-12-31')}
              picker="month"
              format="YYYY年MM月"
              allowClear={false}
              onChange={changeMonth}
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="period_start" label="开始日期" rules={requiredChoice('开始日期')}>
            <DatePicker
              format={DATE_FORMAT}
              onChange={(value) => {
                setPeriod((previous) => ({ ...previous, start: dateText(value) }));
                setValidation('');
              }}
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            name="period_end"
            label="结束日期"
            dependencies={['period_start']}
            rules={[
              ...requiredChoice('结束日期'),
              {
                validator: (_, value: Dayjs | null) => {
                  const start = dateText(form.getFieldValue('period_start')),
                    end = dateText(value);
                  if (!start || !end) return Promise.resolve();
                  try {
                    validatePeriod(start, end);
                    return Promise.resolve();
                  } catch (err) {
                    return Promise.reject(err);
                  }
                },
              },
            ]}
          >
            <DatePicker
              format={DATE_FORMAT}
              onChange={(value) => {
                setPeriod((previous) => ({ ...previous, end: dateText(value) }));
                setValidation('');
              }}
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Col>
      </Row>
      <div className="report-scope">
        <Typography.Text>
          已纳入 <strong>{lessons.length}</strong> 次课堂记录
        </Typography.Text>
      </div>
      {exists && (
        <Alert
          type="warning"
          showIcon
          title="这个周期已生成月报，请在报告列表中查看。"
          style={{ marginBottom: 20 }}
        />
      )}
      <Segmented
        disabled={busy}
        value={manual ? 'manual' : 'ai'}
        onChange={(value) => setManual(value === 'manual')}
        options={[
          { value: 'ai', label: 'AI 生成', icon: <ThunderboltOutlined aria-hidden="true" /> },
          { value: 'manual', label: '手动整理' },
        ]}
        style={{ marginBottom: 20 }}
      />
      {manual ? (
        <Row gutter={[20, 0]}>
          {reportFields.map(([key, label]) => (
            <Col span={24} key={key}>
              <Form.Item
                name={key}
                label={key === 'supplement' ? label + '（选填）' : label}
                rules={key === 'supplement' ? [] : requiredText(label)}
              >
                <Input.TextArea rows={3} maxLength={6000} />
              </Form.Item>
            </Col>
          ))}
        </Row>
      ) : (
        <Form.Item name="context" label="补充指导（选填）">
          <Input.TextArea rows={3} maxLength={3000} placeholder="需要在月报中强调或补充的内容" />
        </Form.Item>
      )}
      {validation && <Alert type="error" showIcon title={validation} />}
      {!eligible && <Alert type="warning" showIcon title="请重新选择在读学生" />}
      <SaveBar
        busy={busy}
        disabled={!eligible || !lessons.length || !!exists}
        hint="生成后固定保存，不可修改"
      >
        生成并保存月报
      </SaveBar>
    </Form>
  );
}
