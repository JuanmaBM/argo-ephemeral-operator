import { useState } from 'react';
import { UpdateAppModal } from '../../components/CreateAppModal/UpdateAppModal';
import { Flow } from '../../components/Flow';
import { Icon } from '../../components/Icon';
import { notify } from '../../components/Feedback';
import { describeError } from '../../api/client';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useEphemeralApp } from '../../hooks/useEphemeralApps';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Countdown, Loading } from '../../components/Feedback';
function local(value?: string) {
  return value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString() : undefined;
}
export function EnvironmentDetail() {
  const { name } = useParams(),
    [params] = useSearchParams();
  const {
    data: a,
    isLoading,
    isError,
    error,
    refetch,
  } = useEphemeralApp(name!, params.get('namespace') || 'default');
  const [editing, edit] = useState(false);
  const auto = a?.spec.syncPolicy?.automated;
  return (
    <>
      <Link className="back" to="/environments">
        ← Environments
      </Link>
      <div className="cat-page-header">
        <h1>{name}</h1>
        {a && (
          <div className="cat-toolbar">
            <StatusBadge phase={a.status?.phase || 'Pending'} />
            <button
              className="btn btn-secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  notify('Link copied');
                } catch {
                  notify('Copy the URL from your address bar.');
                }
              }}
            >
              <Icon name="copy" /> Copy link
            </button>
            <button className="btn btn-primary" onClick={() => edit(true)}>
              <Icon name="clock" /> Change expiration
            </button>
          </div>
        )}
      </div>
      {isLoading && <Loading />}
      {isError && (
        <div role="alert">
          {a ? 'Refresh failed. Showing previous results.' : describeError(error)}{' '}
          <button className="btn btn-secondary" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      )}
      {a && (
        <>
          {a.status?.message && <p className="cat-panel">{a.status.message}</p>}
          {editing && <UpdateAppModal app={a} remove={false} onClose={() => edit(false)} />}
          <section className="cat-panel topology">
            <div className="cat-toolbar">
              <h2>Deployment path</h2>
              <Countdown date={a.spec.expirationDate} />
            </div>
            <Flow app={a} />
          </section>
          <div className="inspect">
            {Object.entries({
              Source: {
                'Resource namespace': a.metadata.namespace || 'default',
                'Deployment namespace': a.status?.namespace,
                'Argo CD application': a.status?.argoApplicationName,
                Repository: a.spec.repoURL,
                Path: a.spec.path,
                Revision: a.spec.targetRevision || 'HEAD',
              },
              Lifecycle: {
                Created: local(a.metadata.creationTimestamp),
                Expires: local(a.spec.expirationDate),
                'Last sync': local(a.status?.lastSyncTime),
                Sync: auto ? 'Automatic' : 'Manual',
                Prune: auto?.prune ? 'Enabled' : 'Disabled',
                'Self-heal': auto?.selfHeal ? 'Enabled' : 'Disabled',
              },
              Configuration: {
                'Requested secrets': a.spec.secrets?.length ?? 0,
                'Requested ConfigMaps': a.spec.configMaps?.length ?? 0,
                'Copied secrets': a.status?.copiedSecrets?.length ?? 0,
                'Copied ConfigMaps': a.status?.copiedConfigMaps?.length ?? 0,
              },
            }).map(([heading, values]) => (
              <article className="cat-panel" key={heading}>
                <h2>
                  <Icon
                    name={
                      heading === 'Lifecycle'
                        ? 'clock'
                        : heading === 'Configuration'
                          ? 'settings'
                          : 'branch'
                    }
                  />{' '}
                  {heading}
                </h2>
                <dl>
                  {Object.entries(values).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v ?? '—'}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
            <article className="cat-panel">
              <h2>
                <Icon name="layers" /> Conditions
              </h2>
              {a.status?.conditions?.length ? (
                a.status.conditions.map((c) => (
                  <p className="condition" key={c.type}>
                    <strong>
                      {c.type} · {c.status}
                    </strong>
                    <br />
                    {c.reason} {c.message}
                    <br />
                    {local(c.lastTransitionTime)}
                  </p>
                ))
              ) : (
                <p>No conditions reported yet.</p>
              )}
            </article>
          </div>
        </>
      )}
    </>
  );
}
