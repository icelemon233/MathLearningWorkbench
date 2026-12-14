import { STATUS_OPTIONS } from '@/shared/model/records';
import type { AppData, MasteryStatus } from '@/shared/model/records';

export type MasteryCounts = Record<MasteryStatus, number>;
export const isStatus = (value: unknown): value is MasteryStatus =>
  STATUS_OPTIONS.some((item) => item.value === value);

export function masteryCounts(data: AppData, studentId?: string): MasteryCounts {
  const counts: MasteryCounts = { pending: 0, weak: 0, basic: 0, mastered: 0 };
  const activeStudents = new Set(
    data.students.filter((s) => !s.archived && (!studentId || s.id === studentId)).map((s) => s.id),
  );
  const activePoints = new Set(data.knowledgePoints.filter((p) => !p.archived).map((p) => p.id));
  for (const row of data.studentKnowledge) {
    if (activeStudents.has(row.student_id) && activePoints.has(row.knowledge_point_id)) counts[row.status]++;
  }
  return counts;
}
