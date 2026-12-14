import { requiredDb } from './client';
import { aiErrorMessage } from '@/shared/lib/errors';
import { isRecord } from '@/shared/lib/objects';

type Action =
  | { action: 'lesson_feedback'; lesson_id: string }
  | { action: 'student_insights'; student_id: string }
  | {
      action: 'monthly_report';
      student_id: string;
      period_start: string;
      period_end: string;
      context?: string;
    };

export async function invokeAI(input: Action): Promise<Record<string, unknown>> {
  const { data, error } = await requiredDb().functions.invoke<unknown>('ai-assistant', {
    body: input,
    timeout: 70000,
  });
  if (error) {
    let detail: unknown;
    try {
      detail = await error.context?.json();
    } catch {
      /* non-JSON gateway error */
    }
    if (isRecord(detail) && detail.error) throw new Error(aiErrorMessage(detail.error));
    if (
      typeof window !== 'undefined' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname)
    ) {
      throw new Error('本地无法连接 AI 服务，请检查网络及后端允许的站点地址。');
    }
    throw new Error('AI 服务暂时不可用，请检查连接或稍后重试。');
  }
  if (!isRecord(data)) throw new Error('没有收到完整的 AI 回复，请稍后重试。');
  if (data.error) throw new Error(aiErrorMessage(data.error));
  return data;
}

export async function studentInsights(id: string) {
  const { insights, suggestions } = await invokeAI({ action: 'student_insights', student_id: id });
  if (
    typeof insights !== 'string' ||
    !insights.trim() ||
    !Array.isArray(suggestions) ||
    !suggestions.every((v): v is string => typeof v === 'string')
  ) {
    throw new Error('没有收到完整的学情建议，请稍后重试。');
  }
  return { content: insights, suggestions };
}
