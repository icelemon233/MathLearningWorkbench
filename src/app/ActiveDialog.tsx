import { lazy } from 'react';
import { Dialog } from '@/shared/ui/Dialog';
import { useWorkbench, type DialogState } from './workbench';

const StudentForm = lazy(() => import('@/features/students/StudentForm'));
const MasteryForm = lazy(() => import('@/features/knowledge/MasteryForm'));
const KnowledgeForm = lazy(() => import('@/features/knowledge/KnowledgeForm'));
const LessonForm = lazy(() => import('@/features/lessons/LessonForm'));
const DeleteLesson = lazy(() => import('@/features/lessons/DeleteLesson'));
const FeedbackEditor = lazy(() => import('@/features/lessons/FeedbackEditor'));
const ReportForm = lazy(() => import('@/features/reports/ReportForm'));
const ReportPreview = lazy(() => import('@/features/reports/ReportPreview'));
const ThemeSettings = lazy(() => import('@/features/settings/ThemeSettings'));
const Search = lazy(() => import('./Search'));

function dialogContents(state: DialogState, close: () => void) {
  switch (state.kind) {
    case 'student':
      return {
        title: state.student ? '编辑学生档案' : '添加学生',
        body: <StudentForm student={state.student} />,
      };
    case 'knowledge':
      return {
        title: state.point ? '编辑知识点' : '添加知识点',
        body: <KnowledgeForm point={state.point} />,
      };
    case 'mastery':
      return {
        title: '记录掌握情况',
        body: <MasteryForm studentId={state.studentId} current={state.current} />,
      };
    case 'lesson':
      return {
        title: state.lesson ? '编辑课堂记录' : '记录一节课',
        wide: true,
        body: <LessonForm {...state} />,
      };
    case 'deleteLesson':
      return { title: '删除课堂记录', body: <DeleteLesson lesson={state.lesson} /> };
    case 'feedback':
      return { title: '课后反馈', body: <FeedbackEditor lesson={state.lesson} /> };
    case 'report':
      return { title: '生成学习力报告', wide: true, body: <ReportForm studentId={state.studentId} /> };
    case 'reportView':
      return { title: '学习力报告', wide: true, body: <ReportPreview report={state.report} /> };
    case 'theme':
      return { title: '主题色设置', body: <ThemeSettings close={close} /> };
    case 'search':
      return { title: '搜索工作台', body: <Search /> };
    case 'insights':
      return {
        title: state.name + '的学情建议',
        body: (
          <div className="page-stack">
            <p className="prewrap">{state.content}</p>
            {state.suggestions.length > 0 && (
              <section>
                <h3>下一步建议</h3>
                <ul className="insight-list">
                  {state.suggestions.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ),
      };
  }
}
export default function ActiveDialog({ state, error }: { state: DialogState; error: string }) {
  const { close, busy } = useWorkbench();
  const { title, wide, body } = dialogContents(state, close);
  return (
    <Dialog title={title} close={close} busy={busy} error={error} wide={wide}>
      {body}
    </Dialog>
  );
}
