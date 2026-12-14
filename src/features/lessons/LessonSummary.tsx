import { CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import { briefDate, displayDate, today } from '@/shared/lib/dates';
import type { Lesson, Student } from '@/shared/model/records';

export function FeedbackStatus({ lesson }: { lesson: Lesson }) {
  const done = !!lesson.feedback.trim();
  return (
    <span className={'feedback-state ' + (done ? 'complete' : 'pending-feedback')}>
      {done ? <CheckCircleOutlined aria-hidden="true" /> : <ClockCircleOutlined aria-hidden="true" />}
      {done ? '已有反馈' : '待整理'}
    </span>
  );
}
export function LessonSummary({
  lesson,
  student,
  compact = false,
}: {
  lesson: Lesson;
  student?: Student;
  compact?: boolean;
}) {
  const { open, busy } = useWorkbench();
  const date = lesson.lesson_date;
  const label = date.slice(0, 4) === today().slice(0, 4) ? briefDate(date) : displayDate(date);
  return (
    <button
      type="button"
      className={'lesson-summary ' + (compact ? 'compact' : '')}
      disabled={busy}
      onClick={() => open({ kind: 'feedback', lesson })}
    >
      {!compact && <StudentAvatar id={lesson.student_id} size={38} />}
      <span className="lesson-copy">
        <span className="summary-who">
          <strong>{student?.name ?? '学生记录'}</strong>
          {student?.archived && <span>已归档</span>}
          <time dateTime={date}>{label}</time>
        </span>
        <span className="summary-topic" title={lesson.content}>
          {lesson.content}
        </span>
      </span>
      <FeedbackStatus lesson={lesson} />
    </button>
  );
}
