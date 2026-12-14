import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.117.3';
import { ApiError, databaseError } from './logic.ts';

// A project may return fewer rows than requested. Do not generate guidance
// from a partial or inconsistent set of assessments.
export async function readKnowledge(client: SupabaseClient, studentId: string) {
  const rows: unknown[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  let byteCount = 0;
  const encoder = new TextEncoder();
  const changed = () => new ApiError(409, 'knowledge_source_changed', '读取期间知识记录有变化，请重新生成。');
  while (true) {
    const start = rows.length;
    const { data, count, error } = await client.from('student_knowledge')
      .select('id,status,note,updated_at,knowledge_point:knowledge_points!inner(grade,chapter,title)', { count: 'exact' })
      .eq('student_id', studentId)
      .eq('knowledge_point.archived', false)
      .order('id')
      .range(start, start + 199);
    if (error) throw databaseError(error);
    if (!data) throw changed();
    if (count !== null) {
      if (total !== null && count !== total) throw changed();
      total = count;
    }
    for (const row of data) {
      if (typeof row.id !== 'string' || seen.has(row.id)) throw changed();
      seen.add(row.id);
      // The final, stricter prompt limit is enforced by messagesFor. Bound
      // additions while paging as well so unusually large inputs fail early.
      byteCount += encoder.encode(JSON.stringify(row)).byteLength;
      if (byteCount > 320000) {
        throw new ApiError(413, 'source_too_large', '知识记录过长，请先精简备注。');
      }
      rows.push(row);
    }
    if (total === null) {
      if (!data.length) return rows;
    } else {
      if (rows.length === total) return rows;
      if (!data.length || rows.length > total) throw changed();
    }
  }
}
