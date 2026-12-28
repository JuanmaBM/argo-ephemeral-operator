import { Icon, type SymbolName } from '../Icon';
import type { EphemeralApplication } from '../../api/types';
const measures: [string, SymbolName][] = [
  ['Total', 'layers'],
  ['Active', 'check'],
  ['Creating', 'refresh'],
  ['Failed', 'error'],
];
export function MetricsCards({
  rows,
  phase,
  choose,
}: {
  rows: EphemeralApplication[];
  phase: string;
  choose: (phase: string) => void;
}) {
  return (
    <section className="cat-stats" aria-label="Filter environments by status">
      {measures.map(([label, icon], index) => {
        const value = index ? rows.filter((a) => a.status?.phase === label).length : rows.length;
        const share = rows.length ? value / rows.length : 0;
        const key = index ? label : '';
        return (
          <button
            key={label}
            className={'cat-stat ' + label}
            aria-pressed={phase === key}
            onClick={() => choose(phase === key ? '' : key)}
          >
            <span className="metric-name">{label}</span>
            <span className="metric-data">
              <b className="cat-stat-value">{value}</b>
              {index > 0 && <small>{Math.round(100 * share)}%</small>}
            </span>
            <span className="dial" aria-hidden="true">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" strokeWidth="3.5">
                <circle cx="24" cy="24" r="20" stroke="var(--cat-color-border)" />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  pathLength="100"
                  stroke="currentColor"
                  strokeDasharray="100"
                  strokeDashoffset={100 - share * 100}
                  strokeLinecap={share ? 'round' : 'butt'}
                  transform="rotate(-90 24 24)"
                />
              </svg>
              <Icon name={icon} size={17} />
            </span>
          </button>
        );
      })}
    </section>
  );
}
