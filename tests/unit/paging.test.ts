import { describe, it, expect } from 'vitest';
import { readAll } from '@/shared/api/paging';

const rows = Array.from({ length: 1025 }, (_, i) => ({ id: 'id-' + i }));
describe('complete workspace reads', () => {
  it.each([0, 1, 500, 501, 1000, 1025])('fetches all %i rows under a smaller server cap', async (total) => {
    const calls: number[] = [];
    const loaded = await readAll(async (from, to) => {
      calls.push(from);
      return { data: rows.slice(from, Math.min(total, from + 137, to + 1)), count: total, error: null };
    });
    expect(loaded).toEqual(rows.slice(0, total));
    expect(calls).toHaveLength(Math.max(1, Math.ceil(total / 137)));
  });
  it('continues to the empty page if a server omits its count', async () => {
    const loaded = await readAll(async (from) => ({
      data: rows.slice(from, from + 99),
      count: null,
      error: null,
    }));
    expect(loaded).toEqual(rows);
  });
  it('rejects duplicate pages, data drift and premature truncation', async () => {
    await expect(readAll(async () => ({ data: rows.slice(0, 2), count: null, error: null }))).rejects.toThrow(
      'data_changed',
    );
    await expect(
      readAll(async (from) => ({ data: rows.slice(from, from + 1), count: from ? 4 : 3, error: null })),
    ).rejects.toThrow('data_changed');
    await expect(readAll(async () => ({ data: [], count: 4, error: null }))).rejects.toThrow('data_changed');
  });
  it('never publishes an incomplete response when a later page fails', async () => {
    await expect(
      readAll(async (from) =>
        from
          ? { data: null, count: null, error: new Error('offline') }
          : { data: rows.slice(0, 1), count: 2, error: null },
      ),
    ).rejects.toThrow('offline');
  });
});
