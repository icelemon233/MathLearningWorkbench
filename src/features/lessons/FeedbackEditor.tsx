import { useState } from 'react';
import { Alert, Button, Input } from 'antd';
import { BulbOutlined, CopyOutlined } from '@ant-design/icons';
import { useWorkbench } from '@/app/workbench';
import { invokeAI } from '@/shared/api/ai';
import { displayDate } from '@/shared/lib/dates';
import { useDirty } from '@/shared/ui/Dialog';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import type { Lesson } from '@/shared/model/records';
import { saveFeedback } from './api';
import { ARCHIVED_LESSON_MESSAGE } from './policy';
import './lessons.css';

export default function FeedbackEditor({ lesson }: { lesson: Lesson }) {
  const { data, run, busy } = useWorkbench();
  const student = data.students.find((s) => s.id === lesson.student_id);
  const active = data.lessons.find((row) => row.id === lesson.id);
  const [replace, setReplace] = useState(false);
  const [feedback, setFeedback] = useState(lesson.feedback);
  const [baseline, setBaseline] = useState(lesson);
  const dirty = useDirty();
  const readOnly = !student || student.archived || !active;
  const unsaved = feedback !== baseline.feedback;
  const generate = () =>
    run(async () => {
      if (readOnly) throw new Error(ARCHIVED_LESSON_MESSAGE);
      const result = await invokeAI({ action: 'lesson_feedback', lesson_id: lesson.id });
      if (typeof result.feedback !== 'string' || !result.feedback.trim() || result.feedback.length > 12000)
        throw new Error('没有收到完整的反馈内容。');
      setFeedback(result.feedback);
      setBaseline(active);
      dirty(result.feedback !== active.feedback);
    }, '反馈已整理，请核对后保存');
  const save = () =>
    run(
      async () => {
        if (readOnly) throw new Error(ARCHIVED_LESSON_MESSAGE);
        const saved = await saveFeedback(baseline, feedback.trim());
        setBaseline(saved);
        setFeedback(saved.feedback);
        dirty(false);
      },
      '课后反馈已保存',
      ['lessons'],
    );
  const fields = [
    ['content', '本节课内容'],
    ['performance', '课堂表现'],
    ['problems', '暴露问题'],
    ['homework_completion', '上次作业完成情况'],
    ['homework', '本次课后作业'],
    ['next_plan', '下节课计划'],
  ] as const;
  return (
    <div className="page-stack">
      {readOnly && (
        <Alert
          type="info"
          title={active ? ARCHIVED_LESSON_MESSAGE : '这节课已被删除，可复制现有文字。'}
          showIcon
        />
      )}
      <div className="lesson-source">
        <div>
          <StudentAvatar id={lesson.student_id} size={40} />
          <strong>{student?.name ?? '学生记录'}</strong>
          <time>{displayDate(lesson.lesson_date)}</time>
        </div>
        <details>
          <summary>查看本节课原始记录</summary>
          <dl className="details">
            {fields.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{(active ?? lesson)[key] || '未填写'}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
      <div>
        <div className="feedback-toolbar">
          <label htmlFor="lesson-feedback">反馈内容</label>
          {!readOnly && (
            <Button
              icon={<BulbOutlined aria-hidden="true" />}
              loading={busy}
              disabled={busy || replace}
              aria-label="AI 整理反馈"
              aria-busy={busy}
              onClick={() => {
                if (unsaved) setReplace(true);
                else void generate();
              }}
            >
              AI 整理反馈
            </Button>
          )}
        </div>
        {replace && !readOnly && (
          <div className="replace-confirm" role="group" aria-label="确认替换">
            <p>用新内容替换未保存的反馈？</p>
            <div className="row-actions">
              <Button onClick={() => setReplace(false)}>保留原稿</Button>
              <Button
                type="primary"
                onClick={() => {
                  setReplace(false);
                  void generate();
                }}
              >
                重新整理
              </Button>
            </div>
          </div>
        )}
        <Input.TextArea
          id="lesson-feedback"
          aria-label="课后反馈"
          value={feedback}
          autoSize={{ minRows: 9, maxRows: 18 }}
          maxLength={12000}
          disabled={busy}
          readOnly={readOnly}
          onChange={(e) => {
            setReplace(false);
            setFeedback(e.target.value);
            dirty(e.target.value !== baseline.feedback);
          }}
          placeholder={readOnly ? '本节课尚未保存反馈。' : '写下课堂反馈，或用 AI 根据已保存的课堂记录整理。'}
        />
      </div>
      <div className="form-footer">
        <Button
          icon={<CopyOutlined aria-hidden="true" />}
          disabled={!feedback.trim() || busy}
          onClick={() =>
            void run(async () => {
              if (!navigator.clipboard) throw new Error('当前浏览器无法自动复制，请选中文字复制。');
              await navigator.clipboard.writeText(feedback);
            }, '反馈已复制')
          }
        >
          复制文字
        </Button>
        {!readOnly && (
          <Button
            type="primary"
            loading={busy}
            aria-label="保存反馈"
            aria-busy={busy}
            disabled={busy || !feedback.trim()}
            onClick={() => {
              setReplace(false);
              void save();
            }}
          >
            保存反馈
          </Button>
        )}
      </div>
    </div>
  );
}
