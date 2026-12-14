import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { StudentAvatar } from '@/shared/ui/StudentAvatar';
import type { Student } from '@/shared/model/records';

export default function StudentGallery({
  students,
  currentId,
  select,
}: {
  students: Student[];
  currentId: string;
  select: (id: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ left: false, right: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const left = el.scrollLeft > 2,
        right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setEnds((old) => (old.left === left && old.right === right ? old : { left, right }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    const active = el.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (active) {
      const rect = active.getBoundingClientRect(),
        bounds = el.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right)
        el.scrollLeft += rect.left - bounds.left - el.clientWidth / 2 + rect.width / 2;
    }
    measure();
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [students.length, currentId]);
  const scroll = (direction: number) => {
    const el = track.current;
    if (el)
      el.scrollBy({
        left: direction * el.clientWidth * 0.75,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  };
  const keydown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    switch (event.key) {
      case 'ArrowRight':
        next++;
        break;
      case 'ArrowLeft':
        next--;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = students.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const item = students[next];
    if (item) {
      select(item.id);
      track.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
    }
  };
  return (
    <section className="gallery" aria-label="在读学生">
      {ends.left && (
        <button
          type="button"
          className="gallery-scroll previous"
          aria-label="上一组学生"
          onClick={() => scroll(-1)}
        >
          <LeftOutlined aria-hidden="true" />
        </button>
      )}
      <div className="gallery-track" ref={track}>
        {students.map((student, index) => (
          <button
            type="button"
            className="gallery-person"
            key={student.id}
            aria-pressed={currentId === student.id}
            tabIndex={currentId === student.id ? 0 : -1}
            title={student.name + ' · ' + student.grade}
            aria-label={student.name + '，' + student.grade}
            onClick={() => select(student.id)}
            onKeyDown={(event) => keydown(event, index)}
          >
            <StudentAvatar id={student.id} />
            <span>{student.name}</span>
          </button>
        ))}
      </div>
      {ends.right && (
        <button
          type="button"
          className="gallery-scroll next"
          aria-label="下一组学生"
          onClick={() => scroll(1)}
        >
          <RightOutlined aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
