import { Icon } from './Icon';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import type { EphemeralApplication as App } from '../api/types';
import { Countdown } from './Feedback';
import { Dialog } from './Dialog';
import { StatusBadge } from './StatusBadge/StatusBadge';

export const identity = (a: App) => (a.metadata.namespace || 'default') + '/' + a.metadata.name;
export const expires = (a: App) => Date.parse(a.spec.expirationDate);
const hour = 3600000;
type Selection = { rows: App[]; inspect: (app: App) => void };
export function Attention({ rows, inspect, now }: { now: number } & Selection) {
  const [group, open] = useState<number>();
  const soon = rows.filter((a) => expires(a) <= now + hour);
  const failed = rows.filter((a) => a.status?.phase === 'Failed');
  const groups = [failed, soon];
  const itemsInView = group === undefined ? undefined : groups[group];
  if (!soon.length && !failed.length) return null;
  return (
    <div className="attention">
      {groups.map((items, i) => {
        const app = items[0];
        if (!app) return null;
        return (
          <button
            key={i}
            className={'signal ' + (i ? 'Expiring' : 'Failed')}
            onClick={() => (items.length > 1 ? open(i) : inspect(app))}
          >
            <span className="signal-mark">
              <Icon name={i ? 'clock' : 'error'} size={17} />
            </span>
            <span className="signal-copy">
              <strong>
                {items.length > 1
                  ? i
                    ? 'Due within 1h or overdue'
                    : 'Failed deployments'
                  : i
                    ? expires(app) <= now
                      ? 'Expiration reached'
                      : 'Expires within an hour'
                    : 'Deployment failed'}
              </strong>
              <span>
                {identity(app)}
                {items.length > 1 ? ' · +' + (items.length - 1) + ' more' : ''}
              </span>
            </span>
            {i ? (
              <Countdown date={app.spec.expirationDate} />
            ) : (
              <span className="review-link">Inspect</span>
            )}
            <Icon name="arrow" />
          </button>
        );
      })}
      {itemsInView && (
        <Dialog
          title={group ? 'Due within 1h or overdue' : 'Failed deployments'}
          close={() => open(undefined)}
        >
          <div className="queue">
            {itemsInView.length === 0 && <p>No open items.</p>}
            {itemsInView.map((item) => (
              <button
                key={identity(item)}
                onClick={() => {
                  open(undefined);
                  inspect(item);
                }}
              >
                <span>{identity(item)}</span>
                <Countdown date={item.spec.expirationDate} />
                <Icon name="arrow" />
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}
export function Schedule({ rows, inspect, now }: Selection & { now: number }) {
  const [range, set] = useState(24);
  return (
    <div className="schedule">
      <div className="cat-toolbar">
        <strong>Time to expiration</strong>
        <div className="cat-segments" role="group" aria-label="Time scale">
          {[6, 24, 48].map((n) => (
            <button key={n} aria-pressed={range === n} onClick={() => set(n)}>
              {n}h
            </button>
          ))}
        </div>
      </div>
      <div className="lane axis" aria-hidden="true">
        <span>Resource</span>
        <span>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i}>{i ? '+' + (i * range) / 4 + 'h' : 'Now'}</span>
          ))}
        </span>
        <span>Remaining</span>
      </div>
      {rows.map((a) => {
        const ratio = (expires(a) - now) / (range * hour);
        return (
          <button
            key={identity(a)}
            className={'lane ' + (a.status?.phase || 'Pending')}
            onClick={() => inspect(a)}
          >
            <span>
              <strong>{a.metadata.name}</strong>
              <small>
                {a.metadata.namespace || 'default'} · {a.status?.phase || 'Pending'}
              </small>
            </span>
            <span className="track" aria-hidden="true">
              <span
                className={ratio > 1 ? 'beyond' : ''}
                style={{ width: Math.min(100, Math.max(0, ratio * 100)) + '%' }}
              />
            </span>
            <Countdown date={a.spec.expirationDate} />
          </button>
        );
      })}
      <small className="scale-note">
        Select a row to inspect it. Stripes indicate an expiration beyond this scale.
      </small>
    </div>
  );
}
export function Inspect({
  app,
  close,
  change,
}: {
  app: App;
  close: () => void;
  change: () => void;
}) {
  const { metadata: m, status: s, spec } = app;
  const [copy, set] = useState('');
  return (
    <Dialog drawer title="Environment overview" close={close}>
      <div className="cat-dialog-body overview">
        <small>{m.namespace || 'default'}</small>
        <h2>{m.name}</h2>
        <StatusBadge phase={s?.phase || 'Pending'} />
        {s?.message && <p className="operator-note">{s.message}</p>}
        <div className="cat-panel">
          <strong>Time remaining</strong>
          <Countdown date={spec.expirationDate} />
          <small>{new Date(spec.expirationDate).toLocaleString()}</small>
        </div>
        <dl>
          {Object.entries({
            'Deployment namespace': s?.namespace,
            Repository: spec.repoURL,
            Revision: spec.targetRevision || 'HEAD',
            Path: spec.path,
            'Argo CD application': s?.argoApplicationName,
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || '—'}</dd>
            </div>
          ))}
        </dl>
        {s?.namespace && (
          <button
            className="btn btn-secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(s.namespace!);
                set('Namespace copied');
              } catch {
                set('Copy unavailable. Select the namespace above.');
              }
            }}
          >
            Copy deployment namespace
          </button>
        )}
        <p role="status">{copy}</p>
        {!!s?.conditions?.length && (
          <>
            <h3>Reported conditions</h3>
            <ul className="cat-timeline">
              {[...s.conditions]
                .sort((a, b) => Date.parse(b.lastTransitionTime) - Date.parse(a.lastTransitionTime))
                .map((c) => (
                  <li key={c.type}>
                    <strong>
                      {c.type} · {c.status}
                    </strong>
                    <p>
                      {c.reason} {c.message}
                    </p>
                    <small>{new Date(c.lastTransitionTime).toLocaleString()}</small>
                  </li>
                ))}
            </ul>
          </>
        )}
      </div>
      <footer className="cat-dialog-footer">
        <Link
          to={
            '/environments/' +
            encodeURIComponent(m.name) +
            '?namespace=' +
            encodeURIComponent(m.namespace || 'default')
          }
        >
          Full details
        </Link>
        <button className="btn btn-primary" onClick={change}>
          Change expiration
        </button>
      </footer>
    </Dialog>
  );
}
