import { requiredDb } from '@/shared/api/client';
import { readAll } from '@/shared/api/paging';
import { decodeLesson } from '@/features/lessons/api';
import { isStatus } from '@/features/knowledge/mastery';
import type { AppData, DataKey } from '@/shared/model/records';

export const tableNames = {
  students: 'students',
  knowledgePoints: 'knowledge_points',
  studentKnowledge: 'student_knowledge',
  lessons: 'lessons',
  reports: 'monthly_reports',
} as const satisfies Record<DataKey, string>;

export const allKeys = Object.keys(tableNames) as DataKey[];

const readers: { [K in DataKey]: (signal: AbortSignal) => Promise<AppData[K]> } = {
  students: (signal) =>
    readAll((from, to) =>
      requiredDb()
        .from('students')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to)
        .abortSignal(signal),
    ),
  knowledgePoints: (signal) =>
    readAll((from, to) =>
      requiredDb()
        .from('knowledge_points')
        .select('*', { count: 'exact' })
        .order('sort_order')
        .order('title')
        .order('id')
        .range(from, to)
        .abortSignal(signal),
    ),
  async studentKnowledge(signal) {
    const rows = await readAll((from, to) =>
      requiredDb()
        .from('student_knowledge')
        .select('*', { count: 'exact' })
        .order('id')
        .range(from, to)
        .abortSignal(signal),
    );
    return rows.map((row) => {
      if (!isStatus(row.status)) throw new Error('掌握状态无法识别，请核对云端数据。');
      return { ...row, status: row.status };
    });
  },
  async lessons(signal) {
    const rows = await readAll((from, to) =>
      requiredDb()
        .from('lessons')
        .select('*', { count: 'exact' })
        .order('lesson_date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to)
        .abortSignal(signal),
    );
    return rows.map(decodeLesson);
  },
  async reports(signal) {
    // The list needs the saved name, not the full history of every month.
    const rows = await readAll((from, to) =>
      requiredDb()
        .from('monthly_reports')
        .select(
          'id,student_id,title,period_start,period_end,created_at,student_name:snapshot->student->>name',
          { count: 'exact' },
        )
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to)
        .abortSignal(signal),
    );
    return rows.map((row) => ({ ...row, student_name: row.student_name ?? '学生记录' }));
  },
};
export async function loadData(keys: DataKey[], signal: AbortSignal): Promise<Partial<AppData>> {
  const data: Partial<AppData> = {};
  async function load<K extends DataKey>(key: K) {
    data[key] = await readers[key](signal);
  }
  await Promise.all(keys.map(load));
  return data;
}
