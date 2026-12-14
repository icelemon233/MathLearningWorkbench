import { STATUS_OPTIONS, type MasteryStatus } from '@/shared/model/records';
import type { MasteryCounts } from './mastery';
import { PanelHeading } from '@/shared/ui/Content';

export function MasterySummary({
  counts,
  onFilter,
}: {
  counts: MasteryCounts;
  onFilter?: (status: MasteryStatus) => void;
}) {
  const total = Object.values(counts).reduce((n, v) => n + v, 0);
  return (
    <div className="mastery-summary">
      <PanelHeading title="知识掌握" count={total} />
      <div className="mastery-bar" aria-hidden="true">
        {STATUS_OPTIONS.map(
          ({ value }) =>
            counts[value] > 0 && <span key={value} className={value} style={{ flexGrow: counts[value] }} />,
        )}
      </div>
      <div className="mastery-legend">
        {STATUS_OPTIONS.map(({ label, value }) => {
          const detail = (
            <>
              <i className={value} aria-hidden="true" />
              <span>{label}</span>
              <b>{counts[value]}</b>
            </>
          );
          return onFilter ? (
            <button type="button" key={value} onClick={() => onFilter(value)}>
              {detail}
            </button>
          ) : (
            <span key={value}>{detail}</span>
          );
        })}
      </div>
    </div>
  );
}
