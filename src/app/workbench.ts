import { createContext, useContext } from 'react';
import type {
  AppData,
  DataKey,
  KnowledgePoint,
  Lesson,
  MasteryStatus,
  MonthlyReport,
  Student,
  StudentKnowledge,
} from '@/shared/model/records';

export type Page = 'overview' | 'students' | 'lessons' | 'knowledge' | 'reports';
export type ProfileTab = 'lessons' | 'mastery';
export type Destination = {
  page: Page;
  studentId?: string;
  tab?: ProfileTab;
  status?: MasteryStatus;
  archived?: boolean;
  pointId?: string;
  month?: string;
};
export type DialogState =
  | { kind: 'student'; student?: Student }
  | { kind: 'knowledge'; point?: KnowledgePoint }
  | { kind: 'mastery'; studentId: string; current?: StudentKnowledge }
  | { kind: 'lesson'; lesson?: Lesson; studentId?: string; locked?: boolean }
  | { kind: 'deleteLesson'; lesson: Lesson }
  | { kind: 'feedback'; lesson: Lesson }
  | { kind: 'report'; studentId?: string }
  | { kind: 'reportView'; report: MonthlyReport }
  | { kind: 'insights'; name: string; content: string; suggestions: string[] }
  | { kind: 'search' }
  | { kind: 'theme' };

export type Run = (action: () => Promise<unknown>, message?: string, refresh?: DataKey[]) => Promise<boolean>;
export type Workbench = {
  data: AppData;
  destination: Destination;
  currentId: string;
  select: (id: string) => void;
  navigate: (to: Destination) => void;
  open: (dialog: DialogState) => void;
  close: () => void;
  busy: boolean;
  run: Run;
};
export const WorkbenchContext = createContext<Workbench | null>(null);
export function useWorkbench() {
  const value = useContext(WorkbenchContext);
  if (!value) throw new Error('工作台尚未就绪');
  return value;
}
