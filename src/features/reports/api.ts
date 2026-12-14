import { requiredDb, requireRow } from '@/shared/api/client';
import { invokeAI } from '@/shared/api/ai';
import { validatePeriod } from '@/shared/lib/dates';
import { isRecord } from '@/shared/lib/objects';
import type { MonthlyReport, ReportContent } from '@/shared/model/records';

export const reportFields = [
  ['state', '近期学习状态'],
  ['level', '当前学习水平与薄弱点'],
  ['guidance', '辅导方向及预期'],
  ['supplement', '补充事项'],
  ['plan', '后续教学计划'],
] as const;

function validReport(value: unknown): value is MonthlyReport {
  if (!isRecord(value) || !isRecord(value.content) || !isRecord(value.snapshot)) return false;
  const { content, snapshot } = value;
  return (
    ['id', 'student_id', 'period_start', 'period_end', 'created_at', 'title'].every(
      (key) => typeof value[key] === 'string',
    ) &&
    reportFields.every(([key]) => typeof content[key] === 'string') &&
    Array.isArray(snapshot.lessons) &&
    isRecord(snapshot.student) &&
    typeof snapshot.student.name === 'string' &&
    typeof snapshot.student.grade === 'string'
  );
}
export function decodeReport(value: unknown) {
  if (!validReport(value)) throw new Error('报告快照不完整，请刷新后核对。');
  return value;
}
export async function readReport(id: string) {
  const row = requireRow(await requiredDb().from('monthly_reports').select().eq('id', id).single());
  return decodeReport(row);
}
export type ReportRequest = {
  studentId: string;
  start: string;
  end: string;
  content?: ReportContent;
  context?: string;
};
export async function generateReport({ studentId, start, end, content, context }: ReportRequest) {
  validatePeriod(start, end);
  const report = decodeReport(
    content
      ? requireRow(
          await requiredDb().rpc('save_monthly_report', {
            p_student_id: studentId,
            p_period_start: start,
            p_period_end: end,
            p_content: content,
          }),
        )
      : (
          await invokeAI({
            action: 'monthly_report',
            student_id: studentId,
            period_start: start,
            period_end: end,
            context,
          })
        ).report,
  );
  if (report.student_id !== studentId || report.period_start !== start || report.period_end !== end)
    throw new Error('收到的报告与所选学生或周期不符，请刷新后核对。');
  // The database returns an existing immutable report when two devices race.
  // Never attribute a different saved text to a manual submission.
  if (content && reportFields.some(([key]) => report.content[key] !== content[key]))
    throw new Error('该周期已有一份内容不同的固定月报。当前草稿未覆盖它，请先复制保留。');
  return report;
}
