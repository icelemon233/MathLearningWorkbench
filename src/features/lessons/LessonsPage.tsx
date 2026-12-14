import { useState } from 'react';
import { useWorkbench } from '@/app/workbench';
import { AddButton, PageHeading } from '@/shared/ui/Content';
import LessonRecords from './LessonRecords';

export default function LessonsPage() {
  const { data, open, currentId, busy, destination } = useWorkbench();
  const [filter, setFilter] = useState(destination.studentId);
  const target = filter
    ? data.students.find((student) => student.id === filter && !student.archived)?.id
    : currentId;
  return (
    <>
      <PageHeading
        title="课堂记录"
        action={
          <AddButton disabled={!target || busy} onClick={() => open({ kind: 'lesson', studentId: target })}>
            记录课堂
          </AddButton>
        }
      />
      <section className="panel">
        <LessonRecords initialMonth={destination.month} filter={filter} onFilter={setFilter} />
      </section>
    </>
  );
}
