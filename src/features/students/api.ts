import { requiredDb, requireRow } from '@/shared/api/client';
import { changedFields, isNetworkError } from '@/shared/lib/objects';
import type { Student } from '@/shared/model/records';

export type StudentDetails = Omit<Student, 'id' | 'owner_id' | 'created_at' | 'updated_at' | 'archived'>;
export async function updateStudent(
  previous: Student,
  changes: Partial<StudentDetails> & { archived?: boolean },
) {
  const patch = changedFields(previous, changes);
  if (!Object.keys(patch).length) return previous;
  const result = await requiredDb()
    .from('students')
    .update(patch)
    .eq('id', previous.id)
    .eq('updated_at', previous.updated_at)
    .select()
    .maybeSingle();
  return requireRow(result, 'student_conflict');
}

export async function createStudent(id: string, details: StudentDetails) {
  const db = requiredDb();
  const result = await db
    .from('students')
    .insert({ id, ...details })
    .select()
    .single();
  if (!result.error) return requireRow(result);
  if (result.error.code !== '23505' && !isNetworkError(result.error)) throw result.error;
  // A successful insert can lose its HTTP response. Confirm the same request
  // instead of allocating a second student ID on retry.
  const { data } = await db.from('students').select().eq('id', id).maybeSingle();
  if (data && data.id === id && !Object.keys(changedFields(data, details)).length) return data;
  throw new Error(data ? 'student_conflict' : 'record_uncertain');
}
