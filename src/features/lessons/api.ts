import { requireRow, requiredDb, unwrap } from '@/shared/api/client';
import type { Tables } from '@/shared/api/database.types';
import type { Lesson, KnowledgeUpdate } from '@/shared/model/records';
import { isNetworkError, isRecord } from '@/shared/lib/objects';
import { isStatus } from '@/features/knowledge/mastery';

export type LessonInput = Omit<Lesson, 'created_at' | 'updated_at' | 'owner_id' | 'feedback'> & {
  feedback?: string;
};
export type MasteryVersions = Record<string, string | null>;

function isUpdate(value: unknown): value is KnowledgeUpdate {
  return (
    isRecord(value) &&
    typeof value.knowledge_point_id === 'string' &&
    typeof value.note === 'string' &&
    isStatus(value.status)
  );
}
export function decodeLesson(row: Tables<'lessons'>): Lesson {
  const updates = row.knowledge_updates;
  if (!Array.isArray(updates) || !updates.every(isUpdate))
    throw new Error('课堂中的知识记录不完整，请刷新后核对。');
  return { ...row, knowledge_updates: updates };
}
function matchesSaved(saved: Lesson, input: LessonInput) {
  const { knowledge_updates, ...fields } = input;
  return (
    Object.entries(fields).every(([key, value]) => saved[key as keyof Lesson] === value) &&
    knowledge_updates.every((update) =>
      saved.knowledge_updates.some(
        (item) =>
          item.knowledge_point_id === update.knowledge_point_id &&
          item.note === update.note &&
          item.status === update.status,
      ),
    )
  );
}

export async function saveLesson(input: LessonInput, versions: MasteryVersions, expected?: string) {
  if (input.knowledge_updates.length > 200) throw new Error('每节课最多调整 200 个知识点。');
  const db = requiredDb();
  const result = await db.rpc('save_lesson', {
    p_lesson: { ...input },
    p_mastery_versions: versions,
    ...(expected ? { p_expected_updated_at: expected } : {}),
  });
  if (!result.error) return decodeLesson(requireRow(result));
  const network = isNetworkError(result.error);
  const retryingInsert =
    !expected && (result.error.message === 'lesson_conflict' || result.error.code === '23505');
  if (!network && !retryingInsert) throw result.error;

  // A lost response and a failed write are different. A retry keeps the form's
  // UUID. Only the same persisted lesson can turn an ambiguous result into success.
  const { data } = await db.from('lessons').select().eq('id', input.id).maybeSingle();
  if (data) {
    const saved = decodeLesson(data);
    if (matchesSaved(saved, input)) return saved;
    if (!expected || saved.updated_at !== expected) throw new Error('lesson_conflict');
  }
  throw new Error('record_uncertain');
}

export function saveFeedback(lesson: Lesson, feedback: string) {
  const {
    id,
    student_id,
    lesson_date,
    content,
    performance,
    problems,
    homework_completion,
    homework,
    next_plan,
  } = lesson;
  return saveLesson(
    {
      id,
      student_id,
      lesson_date,
      content,
      performance,
      problems,
      homework_completion,
      homework,
      next_plan,
      feedback,
      knowledge_updates: [],
    },
    {},
    lesson.updated_at,
  );
}
export async function deleteLesson(lesson: Lesson) {
  const result = await requiredDb().rpc('delete_lesson', {
    p_lesson_id: lesson.id,
    p_expected_updated_at: lesson.updated_at,
  });
  if (isNetworkError(result.error)) throw new Error('lesson_delete_network');
  if (unwrap(result) !== lesson.id) throw new Error('lesson_delete_network');
}
