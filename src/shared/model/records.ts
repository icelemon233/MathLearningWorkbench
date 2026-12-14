import type { Tables } from '@/shared/api/database.types';

export const STATUS_OPTIONS = [
  { value: 'mastered', label: '已掌握' },
  { value: 'basic', label: '基本掌握' },
  { value: 'weak', label: '薄弱' },
  { value: 'pending', label: '待评估' },
] as const;
export type MasteryStatus = (typeof STATUS_OPTIONS)[number]['value'];
export type Student = Tables<'students'>;
export type KnowledgePoint = Tables<'knowledge_points'>;
export type StudentKnowledge = Omit<Tables<'student_knowledge'>, 'status'> & { status: MasteryStatus };
export type KnowledgeUpdate = Pick<StudentKnowledge, 'knowledge_point_id' | 'status' | 'note'>;
export type Lesson = Omit<Tables<'lessons'>, 'knowledge_updates'> & { knowledge_updates: KnowledgeUpdate[] };

export type ReportContent = {
  state: string;
  level: string;
  guidance: string;
  supplement: string;
  plan: string;
};
export type ReportSummary = Pick<
  Tables<'monthly_reports'>,
  'id' | 'student_id' | 'title' | 'period_start' | 'period_end' | 'created_at'
> & { student_name: string };
export type MonthlyReport = Omit<ReportSummary, 'student_name'> & {
  content: ReportContent;
  snapshot: { student: Pick<Student, 'name' | 'grade'>; lessons: unknown[] };
};
export type AppData = {
  students: Student[];
  knowledgePoints: KnowledgePoint[];
  studentKnowledge: StudentKnowledge[];
  lessons: Lesson[];
  reports: ReportSummary[];
};
export type DataKey = keyof AppData;
export const EMPTY_DATA: AppData = {
  students: [],
  knowledgePoints: [],
  studentKnowledge: [],
  lessons: [],
  reports: [],
};
export const statusLabel = (value: MasteryStatus) =>
  STATUS_OPTIONS.find((item) => item.value === value)?.label ?? '待评估';
export const studentLabel = (item: Student) =>
  `${item.name} · ${item.grade}${item.archived ? '（已归档）' : ''}`;
