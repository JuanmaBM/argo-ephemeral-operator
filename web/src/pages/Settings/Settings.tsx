import { Icon } from '../../components/Icon';
import { checkAccess } from '../../api/ephemeralApps';
import { describeError } from '../../api/client';
import { Link } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { demo } from '../../api/demo';
export function Settings() {
  const [token, set] = useState(''),
    [msg, notify] = useState('');
  const client = useQueryClient();
  const [busy, checking] = useState(false);
  const [connected, mark] = useState(false);
  const pending = useRef<AbortController>();
  useEffect(() => () => pending.current?.abort(), []);
  async function verify() {
    if (!token.trim() || demo || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    checking(true);
    mark(false);
    notify('Checking API access…');
    try {
      const result = await checkAccess(token, controller.signal);
      if (controller.signal.aborted) return;
      save(token.trim());
      mark(true);
      notify('Connected. Environments reported by the API: ' + result.totalEnvironments);
    } catch (error) {
      if (!controller.signal.aborted) notify(describeError(error));
    } finally {
      pending.current = undefined;
      if (!controller.signal.aborted) checking(false);
    }
  }
  function save(value: string) {
    if (demo) return;
    if (value) sessionStorage.setItem('k8s_token', value);
    else {
      sessionStorage.removeItem('k8s_token');
      localStorage.removeItem('k8s_token');
    }
    client.clear();
    set('');
    notify(value ? 'Token saved.' : 'Token removed.');
  }
  return (
    <>
      <h1>Settings</h1>
      <article className="cat-panel access">
        <h2>
          <Icon name="layers" /> Cluster access
        </h2>
        {demo ? (
          <>
            <p>
              Local demo · No cluster is connected. Changes reset on reload. Credentials are
              disabled.
            </p>
            <dl>
              <div>
                <dt>Backend</dt>
                <dd>In-memory data</dd>
              </div>
              <div>
                <dt>Writes to Kubernetes</dt>
                <dd>Disabled</dd>
              </div>
            </dl>
            <Link to="/environments">Open environments</Link>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verify();
            }}
          >
            <p>
              Access is checked with a read-only metrics request before saving. Use a Kubernetes
              ServiceAccount token. This tab keeps the token in session storage. Clear the token
              when finished. Use a trusted device.
            </p>
            <label>
              ServiceAccount token
              <input
                className="cat-control"
                disabled={busy}
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <footer>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => {
                  mark(false);
                  save('');
                }}
              >
                Clear token
              </button>
              <button aria-busy={busy} disabled={busy || !token.trim()} className="btn btn-primary">
                Test and save
              </button>
            </footer>
            <p role="status">
              {msg ||
                (new URLSearchParams(location.search).has('expired')
                  ? 'Session rejected. Enter a valid token.'
                  : '')}
            </p>
            {connected && <Link to="/environments">Open environments</Link>}
          </form>
        )}
      </article>
    </>
  );
}
