import { expect, it, vi } from 'vitest';
import { createRefreshQueue } from '@/app/data/refresh';
import type { AppData } from '@/shared/model/records';

function delayed() {
  let release!: (value: Partial<AppData>) => void;
  let fail!: (error: Error) => void;
  const result = new Promise<Partial<AppData>>((ok, no) => {
    release = ok;
    fail = no;
  });
  return { result, release, fail };
}
it('commits only the latest refresh and merges unfinished tables', async () => {
  const old = delayed(),
    latest = delayed(),
    commit = vi.fn();
  const load = vi.fn().mockReturnValueOnce(old.result).mockReturnValueOnce(latest.result);
  const q = createRefreshQueue(load, commit);
  const first = q.refresh(['students']),
    second = q.refresh(['lessons']);
  expect(load.mock.calls[0]?.[1].aborted).toBe(true);
  expect(load.mock.calls[1]?.[0]).toEqual(['students', 'lessons']);
  latest.release({ lessons: [], students: [] });
  expect(await second).toBe(true);
  old.release({ reports: [] });
  expect(await first).toBe(false);
  expect(commit).toHaveBeenCalledExactlyOnceWith({ lessons: [], students: [] });
});
it('cancels a late failure on logout', async () => {
  const task = delayed(),
    commit = vi.fn();
  const q = createRefreshQueue(() => task.result, commit);
  const stale = q.refresh(['reports']);
  q.cancel();
  task.fail(new Error('stale'));
  expect(await stale).toBe(false);
  expect(commit).not.toHaveBeenCalled();
});
it('can retry missing slices after failure', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ students: [], knowledgePoints: [] });
  const q = createRefreshQueue(load, vi.fn());
  await expect(q.refresh(['students'])).rejects.toThrow('offline');
  expect(await q.refresh(['knowledgePoints'])).toBe(true);
  expect(load.mock.calls[1]?.[0]).toEqual(['students', 'knowledgePoints']);
});
