export function aiErrorMessage(value: unknown): string {
  const detail = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
  if (detail?.code === 'invalid_model_output') return 'AI 返回内容格式不符合要求，尚未保存，请重新生成。';
  if (detail?.code === 'incomplete_model_output') return 'AI 输出尚未完成，本次内容未保存，请重新生成。';
  const message = typeof value === 'string' ? value : detail?.message;
  return typeof message === 'string' && message.trim() && !message.includes('\uFFFD')
    ? message.trim()
    : 'AI 服务暂时不可用，请稍后重试。';
}
export const errorMessage = (error: unknown) => {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String(error.message)
        : '操作失败，请稍后重试';
  if (/lesson_delete_network/.test(raw))
    return '删除结果暂时无法确认，请检查网络并刷新列表，核对记录是否仍然存在。';
  if (/lesson_delete_conflict/.test(raw))
    return '这节课已在其他设备更新，本次未删除。请取消、刷新后重新确认。';
  if (/lesson_missing/.test(raw)) return '这节课已被删除或无法访问。请取消并刷新列表。';
  if (/mastery_conflict/.test(raw)) return '这个知识点已在其他记录中更新。请刷新后核对掌握情况，再保存。';
  if (/knowledge_option_conflict/.test(raw)) return '这个知识点已在其他设备更新，请刷新后重试。';
  if (/knowledge_option_missing/.test(raw)) return '这个知识点已从选项中删除，请重新选择或输入名称恢复。';
  if (/lesson_conflict/.test(raw)) return '这节课已在其他设备更新。请关闭表单、刷新后重新编辑。';
  if (/student_conflict/.test(raw)) return '学生档案已在其他设备更新。请保留修改内容，刷新后再核对。';
  if (/record_uncertain/.test(raw))
    return '暂时无法确认保存结果。请检查网络，恢复后可在此重试，系统会核对原记录。';
  if (/student_missing/.test(raw)) return '学生已归档或不可用，请刷新后核对。';
  if (/knowledge_point_missing/.test(raw)) return '有知识点已被移除，请取消勾选后重试。';
  if (/invalid_lesson/.test(raw)) return '请核对课堂内容、日期和知识点。每节课堂最多关联 200 个知识点。';
  if (/data_changed/.test(raw)) return '读取期间记录发生了变化，请重新刷新。';
  if (/Failed to fetch|NetworkError|fetch failed|AbortError|Load failed|timeout/i.test(raw))
    return '网络连接中断，请检查网络，恢复后刷新并核对保存结果。';
  if (/Invalid login credentials/.test(raw)) return '邮箱或密码不正确';
  if (/duplicate key|duplicate_knowledge_point/.test(raw)) return '这条记录已存在，请刷新后查看。';
  if (/invalid_report_period/.test(raw)) return '报告日期无效，起止日期之间最多支持 366 天。';
  if (/empty_month/.test(raw)) return '这个周期没有课堂记录，请先记录课堂或调整日期。';
  if (/report_source_changed/.test(raw)) return '生成期间课堂记录发生了变化，本次报告未保存，请核对后重试。';
  if (/owner_required|row-level security/.test(raw)) return '此账户没有保存记录的权限，请重新登录。';
  if (/rate_limit|too_many_requests/.test(raw)) return '请求较频繁，请稍后重试';
  return error instanceof Error && /[\u3400-\u9fff]/.test(raw) && !raw.includes('�')
    ? raw
    : '操作失败，请稍后重试。未保存的内容仍在当前页面。';
};
