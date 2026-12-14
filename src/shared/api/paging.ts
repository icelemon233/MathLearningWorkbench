import { requireRow } from './client';

type Page<T> = { data: T[] | null; error: unknown; count: number | null };
type Query<T> = (from: number, to: number) => PromiseLike<Page<T>>;

// Ranges are inclusive. Advance by the rows actually received because a hosted
// API can set a smaller limit. All callers end their ordering with a unique ID.
export async function readAll<T extends { id: string }>(read: Query<T>): Promise<T[]> {
  const result: T[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  const size = 500;
  while (true) {
    const response = await read(result.length, result.length + size - 1);
    const rows = requireRow(response);
    if (response.count != null) {
      if (total !== null && response.count !== total) throw new Error('data_changed');
      total = response.count;
    }
    for (const row of rows) {
      if (seen.has(row.id)) throw new Error('data_changed');
      seen.add(row.id);
      result.push(row);
    }
    if (total !== null) {
      if (result.length === total) return result;
      if (result.length > total || !rows.length) throw new Error('data_changed');
    } else if (!rows.length) return result;
  }
}
