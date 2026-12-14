import { displayDate } from '@/shared/lib/dates';
import type { AppData, Lesson } from '@/shared/model/records';

type Target =
  | { kind: 'student'; id: string; archived: boolean }
  | { kind: 'lesson'; id: string; lesson: Lesson }
  | { kind: 'knowledge'; id: string }
  | { kind: 'report'; id: string };

export type SearchResult = {
  title: string;
  label: string;
  avatar?: string;
  target: Target;
};

// Show the matching passage, even when the match is past the visible lines.
function excerpt(text: string, term: string) {
  const index = term ? text.toLowerCase().indexOf(term) : 0;
  const start = Math.max(0, index - 7);
  const end = start + Math.max(160, term.length + 14);
  return (start ? '…' : '') + text.slice(start, end) + (text.length > end ? '…' : '');
}

export function searchResults(data: AppData, term: string, limit: number) {
  const matches = (text: string) => !term || text.toLowerCase().includes(term);
  const people = new Map(data.students.map((student) => [student.id, student.name]));
  const preview: SearchResult[] = [];
  const remaining: SearchResult[] = [];
  let total = 0;

  // Reserve space for each kind of record before filling the remaining slots.
  function group(slots: number) {
    let count = 0;
    return (result: SearchResult) => {
      total++;
      if (count++ < slots) preview.push(result);
      else if (remaining.length < limit) remaining.push(result);
    };
  }

  const addStudent = group(6);
  for (const student of data.students) {
    const { id, name, grade, archived, school } = student;
    if (![name, grade, school].some(matches)) continue;
    const detail = term && school && matches(school) ? school + ' · ' + grade : grade;
    addStudent({
      target: { kind: 'student', id, archived },
      avatar: id,
      title: name,
      label: detail + (archived ? ' · 已归档' : ''),
    });
  }

  const addLesson = group(6);
  for (const lesson of data.lessons) {
    const name = people.get(lesson.student_id) ?? '学生';
    const date = displayDate(lesson.lesson_date);
    const text = [lesson.content, lesson.problems, lesson.feedback].find(matches);
    if (text === undefined && ![name, date, lesson.lesson_date].some(matches)) continue;
    addLesson({
      target: { kind: 'lesson', id: lesson.id, lesson },
      avatar: lesson.student_id,
      title: excerpt(text || lesson.content, term),
      label: name + ' · ' + date,
    });
  }

  const addPoint = group(5);
  for (const point of data.knowledgePoints) {
    if (point.archived || ![point.title, point.grade, point.chapter].some(matches)) continue;
    addPoint({
      target: { kind: 'knowledge', id: point.id },
      title: excerpt(point.title, term),
      label: point.grade + ' · ' + point.chapter,
    });
  }

  const addReport = group(4);
  for (const report of data.reports) {
    if (![report.student_name, report.title].some(matches)) continue;
    addReport({
      target: { kind: 'report', id: report.id },
      avatar: report.student_id,
      title: excerpt(report.title, term),
      label: report.student_name + ' · 月报',
    });
  }
  const items = preview.concat(remaining.slice(0, Math.max(0, limit - preview.length)));
  return { items, more: total - items.length };
}
