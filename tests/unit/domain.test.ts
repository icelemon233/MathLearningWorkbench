import { describe, it, expect } from 'vitest';
import { validatePeriod, today, monthPeriod, displayDate } from '@/shared/lib/dates';
import { changedFields } from '@/shared/lib/objects';
import { decodeReport } from '@/features/reports/api';
import { decodeLesson } from '@/features/lessons/api';
import { errorMessage } from '@/shared/lib/errors';

describe('shared guardrails', () => {
  it('keeps Shanghai day boundaries independent of the host clock', () => {
    expect(today(new Date('2026-11-30T16:00:00Z'))).toBe('2026-12-01');
    expect(displayDate('2026-11-30T16:00:00Z')).toBe('2026.12.01');
    expect(displayDate('2026-11-30')).toBe('2026.11.30');
  });
  it('matches inclusive report limits, even in leap years', () => {
    expect(() => validatePeriod('2024-01-01', '2024-12-31')).not.toThrow();
    expect(() => validatePeriod('2024-01-01', '2025-01-01')).toThrow('366');
    expect(() => validatePeriod('1899-12-01', '1899-12-02')).toThrow('1900');
    expect(() => monthPeriod('2201-01')).toThrow();
    expect(() => validatePeriod('2024-02-29', '2024-02-29')).not.toThrow();
  });
  it('uses only modified fields, preserving null changes and empty drafts', () => {
    const previous = { name: '甲', start_date: '2026-01-01' as string | null, notes: '旧备注' };
    expect(changedFields(previous, { name: '甲', start_date: null, notes: '' })).toEqual({
      start_date: null,
      notes: '',
    });
    expect(changedFields(previous, { ...previous })).toEqual({});
  });
  it('rejects an incomplete report and invalid knowledge history', () => {
    expect(() => decodeReport({ content: {}, snapshot: {} })).toThrow('快照');
    expect(() =>
      decodeLesson({
        id: 'row',
        student_id: 'student',
        owner_id: 'owner',
        lesson_date: '2026-12-13',
        created_at: '2026-12-13T00:00:00Z',
        updated_at: '2026-12-13T00:00:00Z',
        content: '一次函数',
        feedback: '',
        homework: '',
        homework_completion: '',
        performance: '',
        problems: '',
        next_plan: '',
        knowledge_updates: [{ status: 'bogus' }],
      }),
    ).toThrow('知识');
  });
  it('does not infer writes from a dropped network response', () => {
    expect(errorMessage(new Error('Failed to fetch'))).not.toContain('尚未保存');
    expect(errorMessage(new Error('record_uncertain'))).toContain('核对');
  });
});
