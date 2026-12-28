import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('Demo uses only in-memory resources and never asks for credentials', async (t) => {
  const vite = await createServer({
    mode: 'demo',
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { ephemeralAppsApi: api, checkAccess } = await vite.ssrLoadModule(
    '/src/api/ephemeralApps.ts',
  );
  const { demo, demoAdapter } = await vite.ssrLoadModule('/src/api/demo.ts');
  const { default: client } = await vite.ssrLoadModule('/src/api/client.ts');
  assert.equal(demo, true);
  assert.equal(client.defaults.adapter, demoAdapter);
  await assert.rejects(checkAccess('fixture-only', new AbortController().signal), /disabled/);
  const [first] = await api.list();
  const { name, namespace } = first.metadata;
  const other = 'ui-fixture';
  await api.create({ metadata: { name, namespace: other }, spec: first.spec });
  const expirationDate = '2039-01-02T00:00:00Z';
  await api.update(name, { spec: { expirationDate } }, other);
  assert.equal((await api.get(name, other)).spec.expirationDate, expirationDate);
  await api.delete(name, other);
  assert.equal((await api.get(name, namespace)).spec.expirationDate, first.spec.expirationDate);
});
