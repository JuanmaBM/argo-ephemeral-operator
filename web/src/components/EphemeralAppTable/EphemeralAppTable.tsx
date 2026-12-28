import { MetricsCards } from '../MetricsCards/MetricsCards';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '../Icon';
import { Attention, Schedule, Inspect, identity, expires } from '../Operations';
import { Countdown } from '../Feedback';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNowStrict } from 'date-fns';
import type { EphemeralApplication as App } from '../../api/types';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import { UpdateAppModal } from '../CreateAppModal/UpdateAppModal';
export const time = (v?: string) =>
  v && Number.isFinite(Date.parse(v))
    ? formatDistanceToNowStrict(new Date(v), { addSuffix: true })
    : '—';
export function EphemeralAppTable({ environments }: { environments: App[] }) {
  const client = useQueryClient();
  const [saved] = useState(() =>
    client.getQueryData<{
      search: string;
      phase: string;
      namespace: string;
      page: number;
      size: number;
      order: number;
      timeline: boolean;
    }>(['console-view']),
  );
  const [search, q] = useState(saved?.search ?? ''),
    [phase, setPhase] = useState(saved?.phase ?? ''),
    [namespace, setNamespace] = useState(saved?.namespace ?? ''),
    [page, go] = useState(saved?.page ?? 1),
    [size, resize] = useState(saved?.size ?? 10),
    [order, sort] = useState(saved?.order ?? 0);
  const [timeline, view] = useState(saved?.timeline ?? false),
    [selected, select] = useState('');
  useEffect(() => {
    client.setQueryData(['console-view'], {
      search,
      phase,
      namespace,
      page,
      size,
      order,
      timeline,
    });
  }, [client, search, phase, namespace, page, size, order, timeline]);
  const inspect = (app: App) => select(identity(app));
  const currentApp = environments.find((a) => identity(a) === selected);
  const input = useRef<HTMLInputElement>(null);
  const resource = (a: App) => a.metadata.namespace || 'default';
  const spaces = Array.from(new Set(environments.map(resource))).sort();
  if (namespace && !spaces.includes(namespace)) spaces.push(namespace);
  const reset = () => {
    setNamespace('');
    q('');
    setPhase('');
    go(1);
    input.current?.focus();
  };
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.key !== '/' ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
      )
        return;
      e.preventDefault();
      input.current?.focus();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const [action, edit] = useState<{ app: App; remove: boolean }>();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const results = environments.filter(
    ({ metadata: m, spec: s, status: t }) =>
      (!namespace || (m.namespace || 'default') === namespace) &&
      (!phase || phase === (t?.phase || 'Pending')) &&
      [m.name, m.namespace, s.repoURL, s.targetRevision, t?.namespace]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );

  const fields = [
    (a: App) => a.metadata.name,
    (a: App) => a.status?.phase || 'Pending',
    (a: App) => a.status?.namespace || '',
    (a: App) => a.spec.repoURL,
    (a: App) => Date.parse(a.spec.expirationDate) || 0,
  ];
  if (order && !timeline) {
    const get = fields[Math.abs(order) - 1];
    results.sort((a, b) => {
      const x = get(a),
        y = get(b);
      return Math.sign(order) * (x < y ? -1 : x > y ? 1 : 0);
    });
  }
  const chronological = [...results].sort((a, b) => expires(a) - expires(b));
  const now = Date.now();
  const pages = Math.max(1, Math.ceil(results.length / size)),
    current = Math.min(page, pages);
  return (
    <>
      <MetricsCards
        rows={environments}
        phase={search || namespace ? 'filtered' : phase}
        choose={(key) => {
          q('');
          setNamespace('');
          setPhase(key);
          go(1);
        }}
      />
      <Attention rows={chronological} inspect={inspect} now={now} />
      <section className="cat-panel records">
        <div className="viewbar">
          <div role="group" aria-label="Environment view" className="cat-segments">
            {['Table', 'Timeline'].map((name, i) => (
              <button
                key={name}
                aria-pressed={timeline === !!i}
                onClick={() => {
                  view(!!i);
                  go(1);
                }}
              >
                <Icon name={i ? 'timeline' : 'table'} /> {name}
              </button>
            ))}
          </div>
          <small role="status">
            {results.length} of {environments.length} environments
          </small>
        </div>
        <div className="cat-toolbar">
          <div className="find">
            <Icon name="search" />
            <input
              className="cat-control"
              type="search"
              ref={input}
              aria-keyshortcuts="/"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  q('');
                  go(1);
                }
              }}
              aria-label="Search environments"
              placeholder="Search environments…"
              value={search}
              onChange={(e) => {
                q(e.target.value);
                go(1);
              }}
            />
            {!search && <kbd aria-hidden="true">/</kbd>}
          </div>
          <select
            className="cat-control"
            aria-label="Status"
            value={phase}
            onChange={(e) => {
              setPhase(e.target.value);
              go(1);
            }}
          >
            <option value="">All statuses</option>
            {['Pending', 'Creating', 'Active', 'Expiring', 'Failed'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>

          <select
            className="cat-control"
            aria-label="Resource namespace"
            value={namespace}
            onChange={(e) => {
              setNamespace(e.target.value);
              go(1);
            }}
          >
            <option value="">All namespaces</option>
            {spaces.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          {!timeline && (
            <select
              className="cat-control mobile-sort"
              aria-label="Sort environments"
              value={order}
              onChange={(e) => {
                sort(Number(e.target.value));
                go(1);
              }}
            >
              <option value="0">Default order</option>
              {['Name', 'Status', 'Namespace', 'Repository', 'Expiration'].flatMap((label, i) =>
                [1, -1].map((n) => (
                  <option key={n * (i + 1)} value={n * (i + 1)}>
                    {label} {n === 1 ? '↑' : '↓'}
                  </option>
                )),
              )}
            </select>
          )}
          {(search || phase || namespace) && (
            <button className="btn btn-secondary" onClick={reset}>
              Clear filters
            </button>
          )}
        </div>
        {!results.length ? (
          <div className="cat-empty zero">
            <Icon name={environments.length ? 'search' : 'box'} size={26} />
            <strong>{environments.length ? 'No environments match' : 'No environments yet'}</strong>
            <p>
              {environments.length
                ? 'Try a different name, repository or namespace.'
                : 'Create an environment to see its deployment and expiration here.'}
            </p>
            {environments.length > 0 && (
              <button className="btn btn-secondary" onClick={reset}>
                Reset search and filters
              </button>
            )}
          </div>
        ) : timeline ? (
          <Schedule
            rows={chronological.slice((current - 1) * size, current * size)}
            inspect={inspect}
            now={now}
          />
        ) : (
          <div
            className="cat-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Environment list"
          >
            <table role="table" className="cat-table cat-table-hover">
              <thead>
                <tr>
                  {[
                    'Environment',
                    'Status',
                    'Deployment namespace',
                    'Repository / Revision',
                    'Expires in',
                  ].map((label, i) => {
                    const k = i + 1;
                    return (
                      <th
                        key={label}
                        scope="col"
                        aria-sort={
                          order === k ? 'ascending' : order === -k ? 'descending' : undefined
                        }
                      >
                        <button
                          onClick={() => {
                            sort(order === k ? -k : k);
                            go(1);
                          }}
                        >
                          {label}{' '}
                          <svg
                            className="sort-cue"
                            width="12"
                            height="14"
                            viewBox="0 0 12 14"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            fill="none"
                            aria-hidden="true"
                          >
                            {order !== -k && <path d="M3 5l3-3 3 3" />}
                            {order !== k && <path d="M3 9l3 3 3-3" />}
                          </svg>
                        </button>
                      </th>
                    );
                  })}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {results.slice((current - 1) * size, current * size).map((app) => {
                  const {
                    metadata: { name, namespace = 'default', creationTimestamp },
                    status: t,
                    spec: s,
                  } = app;
                  return (
                    <tr role="row" key={namespace + '/' + name}>
                      <th scope="row" role="rowheader">
                        <Link
                          to={
                            '/environments/' +
                            encodeURIComponent(name) +
                            '?namespace=' +
                            encodeURIComponent(namespace)
                          }
                        >
                          <Icon name="box" /> {name}
                        </Link>
                        <small title={creationTimestamp}>
                          {namespace} · created {time(creationTimestamp)}
                        </small>
                      </th>
                      <td role="cell">
                        <button
                          className="inspect-status"
                          aria-label={(t?.phase || 'Pending') + ' · Inspect ' + identity(app)}
                          onClick={() => inspect(app)}
                        >
                          <StatusBadge phase={t?.phase || 'Pending'} />
                        </button>
                      </td>
                      <td role="cell">
                        <code>{t?.namespace || '—'}</code>
                      </td>
                      <td role="cell">
                        <span title={s.repoURL}>
                          {s.repoURL.replace(/^https?:\/\//, '').replace(/\.git$/, '')}
                        </span>
                        <small>
                          <Icon name="branch" size={13} /> {s.targetRevision || 'HEAD'}
                        </small>
                      </td>
                      <td
                        role="cell"
                        title={s.expirationDate}
                        className={t?.phase === 'Expiring' ? 'urgent' : ''}
                      >
                        <Countdown date={s.expirationDate} />
                      </td>
                      <td role="cell">
                        <div className="actions">
                          {[false, true].map((remove) => {
                            const title =
                              (remove ? 'Delete ' : 'Change expiration for ') +
                              namespace +
                              '/' +
                              name;
                            return (
                              <button
                                key={title}
                                title={title}
                                aria-label={title}
                                onClick={() => edit({ app, remove })}
                              >
                                <svg
                                  aria-hidden="true"
                                  width="17"
                                  height="17"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path
                                    d={
                                      remove
                                        ? 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
                                        : 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2'
                                    }
                                  />
                                </svg>
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {results.length > 0 && (
          <div className="cat-toolbar pager">
            <small>
              {(current - 1) * size + 1}–{Math.min(current * size, results.length)} of{' '}
              {results.length} environments
            </small>
            {(pages > 1 || size !== 10) && (
              <>
                <label>
                  Rows{' '}
                  <select
                    className="cat-control"
                    value={size}
                    onChange={(e) => {
                      resize(Number(e.target.value));
                      go(1);
                    }}
                  >
                    {[5, 10, 25, 50].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn btn-secondary"
                  disabled={current === 1}
                  onClick={() => go(current - 1)}
                >
                  Previous
                </button>
                <span role="status">
                  {current} / {pages}
                </span>
                <button
                  className="btn btn-secondary"
                  disabled={current === pages}
                  onClick={() => go(current + 1)}
                >
                  Next
                </button>
              </>
            )}
          </div>
        )}
        {action && <UpdateAppModal {...action} onClose={() => edit(undefined)} />}
      </section>
      {currentApp && (
        <Inspect
          app={currentApp}
          close={() => select('')}
          change={() => {
            select('');
            edit({ app: currentApp, remove: false });
          }}
        />
      )}
    </>
  );
}
