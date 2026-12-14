import { requiredDb, requireRow, unwrap } from '@/shared/api/client';
import { changedFields } from '@/shared/lib/objects';
import type { KnowledgePoint, MasteryStatus, StudentKnowledge } from '@/shared/model/records';

export const normalizeKnowledgeTitle = (value: string) => value.trim().replace(/\s+/g, ' ');
export type KnowledgeDetails = Pick<KnowledgePoint, 'grade' | 'chapter' | 'title' | 'sort_order'>;
export async function saveKnowledgePoint(input: KnowledgeDetails, previous?: KnowledgePoint) {
  const db = requiredDb();
  const details = { ...input, title: normalizeKnowledgeTitle(input.title) };
  if (!previous) return requireRow(await db.from('knowledge_points').insert(details).select().single());
  const changes = changedFields(previous, details);
  if (!Object.keys(changes).length) return previous;
  return requireRow(
    await db
      .from('knowledge_points')
      .update(changes)
      .eq('id', previous.id)
      .eq('updated_at', previous.updated_at)
      .select()
      .maybeSingle(),
    'knowledge_option_conflict',
  );
}

export async function ensureKnowledgeOption(grade: string, input: string): Promise<KnowledgePoint> {
  const title = normalizeKnowledgeTitle(input),
    normalizedGrade = grade.trim() || '通用';
  if (!title || title.length > 150) throw new Error('知识点名称应为 1 至 150 个字。');
  if (normalizedGrade.length > 40) throw new Error('年级名称不能超过 40 个字。');
  const client = requiredDb();
  const find = () =>
    client
      .from('knowledge_points')
      .select('*')
      .eq('grade', normalizedGrade)
      .eq('title', title)
      .order('archived')
      .order('sort_order')
      .order('created_at')
      .order('id')
      .limit(1)
      .maybeSingle();
  const existing = unwrap(await find());
  if (existing) {
    if (!existing.archived) return existing;
    return restoreKnowledgeOption(existing);
  }
  const inserted = await client
    .from('knowledge_points')
    .insert({ grade: normalizedGrade, chapter: '未分类', title, sort_order: 0 })
    .select()
    .single();
  if (inserted.error?.code === '23505') {
    // A second device may have created the same option between read and insert.
    const winner = unwrap(await find());
    if (winner && !winner.archived) return winner;
    throw new Error('knowledge_option_conflict');
  }
  return requireRow(inserted);
}
async function setKnowledgeOptionArchived(point: KnowledgePoint, archived: boolean): Promise<KnowledgePoint> {
  const saved = unwrap(
    await requiredDb()
      .from('knowledge_points')
      .update({ archived })
      .eq('id', point.id)
      .eq('updated_at', point.updated_at)
      .select()
      .maybeSingle(),
  );
  if (!saved) throw new Error('knowledge_option_conflict');
  return saved;
}
export const deleteKnowledgeOption = (point: KnowledgePoint) => setKnowledgeOptionArchived(point, true);
export const restoreKnowledgeOption = (point: KnowledgePoint) => setKnowledgeOptionArchived(point, false);
export async function saveMastery(
  studentId: string,
  pointId: string,
  status: MasteryStatus,
  note: string,
  previous?: StudentKnowledge,
) {
  const client = requiredDb();
  const point = unwrap(
    await client.from('knowledge_points').select('id,archived').eq('id', pointId).maybeSingle(),
  );
  if (previous && (previous.student_id !== studentId || previous.knowledge_point_id !== pointId))
    throw new Error('mastery_conflict');
  if (!point || point.archived) throw new Error('knowledge_option_missing');
  const payload = { student_id: studentId, knowledge_point_id: pointId, status, note, last_lesson_id: null };
  const result = previous
    ? await client
        .from('student_knowledge')
        .update(payload)
        .eq('id', previous.id)
        .eq('updated_at', previous.updated_at)
        .select()
        .maybeSingle()
    : await client.from('student_knowledge').insert(payload).select().single();
  if (result.error?.code === '23505') throw new Error('mastery_conflict');
  if (result.error) throw result.error;
  if (!result.data) throw new Error('mastery_conflict');
  return result.data;
}
export async function assignPoints(studentId: string, points: KnowledgePoint[]) {
  if (!points.length) throw new Error('请先在知识目录中添加这个年级的知识点');
  const { error } = await requiredDb()
    .from('student_knowledge')
    .upsert(
      points.map((point) => ({ student_id: studentId, knowledge_point_id: point.id, status: 'pending' })),
      { onConflict: 'student_id,knowledge_point_id', ignoreDuplicates: true },
    );
  if (error) throw error;
}
