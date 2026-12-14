import { Button, Alert } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { displayDate } from '@/shared/lib/dates';
import type { Lesson } from '@/shared/model/records';
import { deleteLesson } from './api';

export default function DeleteLesson({ lesson }: { lesson: Lesson }) {
  const { data, busy, run, close } = useWorkbench();
  const student = data.students.find((s) => s.id === lesson.student_id);
  return (
    <div className="page-stack">
      <Alert
        type="warning"
        showIcon
        title="删除后无法恢复"
        description="本节课及其课后反馈将一并删除。当前掌握情况和已保存的月报会保留。"
      />
      <h3>
        {student?.name} · {displayDate(lesson.lesson_date)}
      </h3>
      <p className="prewrap">{lesson.content}</p>
      <div className="form-footer">
        <Button disabled={busy} onClick={close}>
          取消
        </Button>
        <Button
          type="primary"
          danger
          icon={<DeleteOutlined aria-hidden="true" />}
          loading={busy}
          aria-busy={busy}
          aria-label="确认删除"
          onClick={() => {
            void run(() => deleteLesson(lesson), '课堂记录已删除', ['lessons', 'studentKnowledge']).then(
              (ok) => {
                if (ok) close();
              },
            );
          }}
        >
          确认删除
        </Button>
      </div>
    </div>
  );
}
