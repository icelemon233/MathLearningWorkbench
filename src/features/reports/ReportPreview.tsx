import { Button } from 'antd';
import { DownloadOutlined, PrinterOutlined, LockOutlined } from '@ant-design/icons';
import type { MonthlyReport } from '@/shared/model/records';
import { useWorkbench } from '@/app/workbench';
import { displayDate } from '@/shared/lib/dates';
import { reportFields } from './api';
import { exportReportDocx, printReport } from './export-report';
import './reports.css';

export default function ReportPreview({ report }: { report: MonthlyReport }) {
  const { run, busy } = useWorkbench();
  const { student, lessons } = report.snapshot;
  return (
    <div className="page-stack">
      <article className="report-preview">
        <h2>{report.title}</h2>
        <div className="report-meta">
          <strong>
            {student.name} · {student.grade}
          </strong>
          <span>
            {displayDate(report.period_start)} — {displayDate(report.period_end)}
          </span>
        </div>
        {reportFields.map(
          ([key, label]) =>
            report.content[key].trim() && (
              <section key={key}>
                <h3>{label}</h3>
                <p className="prewrap">{report.content[key]}</p>
              </section>
            ),
        )}
        <div className="muted report-source">
          {lessons.length} 次课堂 · 生成于 {displayDate(report.created_at)}
        </div>
      </article>
      <div className="report-export-bar">
        <span className="muted">
          <LockOutlined aria-hidden="true" /> 已固定保存
        </span>
        <div className="row-actions">
          <Button
            icon={<DownloadOutlined aria-hidden="true" />}
            disabled={busy}
            onClick={() => void run(() => exportReportDocx(report), 'Word 已导出')}
          >
            导出 Word
          </Button>
          <Button
            type="primary"
            icon={<PrinterOutlined aria-hidden="true" />}
            disabled={busy}
            onClick={() => void run(() => printReport(report))}
          >
            打印 / 保存 PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
