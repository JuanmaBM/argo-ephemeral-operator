import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import http from 'node:http';
import { once } from 'node:events';

test('Argo UI against a local HTTP fixture (no cluster)', async (t) => {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { ephemeralAppsApi: api, checkAccess } = await vite.ssrLoadModule(
    '/src/api/ephemeralApps.ts',
  );
  const {
    default: client,
    InvalidResponse,
    UnconfirmedChange,
    describeError,
  } = await vite.ssrLoadModule('/src/api/client.ts');
  let token = 'existing',
    redirect;
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: () => token,
      removeItem: () => {
        token = null;
      },
    },
  });
  globalThis.window = {
    location: {
      replace: (path) => {
        redirect = path;
      },
    },
  };
  let last,
    body,
    status = 200;
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    last = {
      method: req.method,
      url: req.url,
      auth: req.headers.authorization,
      payload: raw && JSON.parse(raw),
    };
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  client.defaults.baseURL = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  client.defaults.proxy = false;
  const app = {
    metadata: { name: 'example', namespace: 'team' },
    spec: {
      repoURL: 'https://example.org/repo',
      path: 'deploy',
      expirationDate: '2035-01-01T00:00:00Z',
    },
  };
  const route = '/api/v1/ephemeral-apps/example?namespace=team';
  await t.test('List and empty Kubernetes list', async () => {
    body = { items: [app] };
    assert.deepEqual(await api.list(), [app]);
    assert.equal(last.url, '/api/v1/ephemeral-apps');
    assert.equal(last.auth, 'Bearer existing');
    body = { items: null };
    assert.deepEqual(await api.list(), []);
  });
  await t.test('Reject HTML and malformed responses', async () => {
    body = '<html>wrong proxy</html>';
    await assert.rejects(api.list(), InvalidResponse);
    await assert.rejects(api.getMetrics(), InvalidResponse);
    body = { items: [{}] };
    await assert.rejects(api.list(), InvalidResponse);
  });
  await t.test('Detail, create, expiry and delete', async () => {
    body = app;
    await api.get('example', 'team');
    assert.equal(last.url, route);
    status = 201;
    await api.create(app);
    assert.equal(last.method, 'POST');
    assert.equal(last.url, '/api/v1/ephemeral-apps/create');
    assert.deepEqual(last.payload, app);
    status = 200;
    const patch = { spec: { expirationDate: app.spec.expirationDate } };
    await api.update('example', patch, 'team');
    assert.equal(last.method, 'PATCH');
    assert.equal(last.url, route);
    assert.deepEqual(last.payload, patch);
    body = '<html>wrong proxy</html>';
    await assert.rejects(api.delete('example', 'team'), InvalidResponse);
    status = 204;
    await api.delete('example', 'team');
    assert.equal(last.method, 'DELETE');
    assert.equal(last.url, route);
  });
  await t.test(
    'Accept a pending resource without status or revision and reject mismatched identity',
    async () => {
      status = 200;
      body = app;
      assert.equal((await api.get('example', 'team')).status, undefined);
      await assert.rejects(api.get('example', 'other'), InvalidResponse);
      await assert.rejects(api.get('unrelated', 'team'), InvalidResponse);
      await assert.rejects(api.get('create', 'team'));
    },
  );
  await t.test('Reject stale PATCH responses and accept whole-second precision', async () => {
    body = app;
    await assert.rejects(
      api.update('example', { spec: { expirationDate: '2035-01-02T00:00:00Z' } }, 'team'),
      UnconfirmedChange,
    );
    await api.update(
      'example',
      { spec: { expirationDate: '2035-01-01T00:00:00.500Z', path: 'ignored' } },
      'team',
    );
    assert.deepEqual(Object.keys(last.payload.spec), ['expirationDate']);
  });
  await t.test('Reject unconfirmed creation and malformed conditions', async () => {
    body = app;
    status = 200;
    await assert.rejects(api.create(app), UnconfirmedChange);
    body = { ...app, status: { conditions: {} } };
    await assert.rejects(api.get('example', 'team'), InvalidResponse);
  });
  await t.test('Read-only access check uses candidate token', async () => {
    status = 200;
    body = {
      totalEnvironments: 3,
      activeEnvironments: 1,
      creatingEnvironments: 2,
      failedEnvironments: 0,
    };
    assert.deepEqual(await checkAccess('candidate', new AbortController().signal), body);
    assert.equal(last.method, 'GET');
    assert.equal(last.url, '/api/v1/metrics');
    assert.equal(last.auth, 'Bearer candidate');
    assert.equal(token, 'existing');
  });
  await t.test('Rejected candidate does not drop current session', async () => {
    status = 401;
    await assert.rejects(checkAccess('wrong', new AbortController().signal));
    assert.equal(token, 'existing');
    assert.equal(redirect, undefined);
  });
  await t.test('Permission denied and expired session', async () => {
    status = 403;
    await assert.rejects(api.list(), (e) => describeError(e).includes('Access denied'));
    assert.equal(token, 'existing');
    status = 401;
    await assert.rejects(api.list());
    assert.equal(token, null);
    assert.equal(redirect, '/settings?expired=1');
  });
});
