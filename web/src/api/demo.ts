import type { EphemeralApplication as App, Phase } from './types';
export const demo = import.meta.env.MODE === 'demo';
const date = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();
const seed: [string, string, string, Phase, number][] = [
  ['checkout-preview', 'commerce', 'pr-482', 'Active', 17],
  ['catalog-v2', 'platform', 'feature/search', 'Creating', 24],
  ['auth-gateway', 'identity', 'fix/session', 'Expiring', 0.6],
  ['billing-api', 'commerce', 'release/v3', 'Failed', 8],
  ['design-system', 'platform', 'main', 'Active', 32],
  ['storefront', 'commerce', 'feature/cart', 'Active', 6],
  ['worker-queue', 'platform', 'HEAD', 'Pending', 48],
];
let rows: App[] = demo
  ? seed.map(([name, namespace, targetRevision, phase, h], i) => ({
      apiVersion: 'demo',
      kind: 'EphemeralApplication',
      metadata: { name, namespace, creationTimestamp: date(-i - 1) },
      spec: {
        targetRevision,
        repoURL: 'https://github.com/example/' + name + '.git',
        path: 'deploy/preview',
        syncPolicy: { automated: { selfHeal: true, prune: false } },
        expirationDate: date(h),
      },
      status: {
        phase,
        lastSyncTime: phase === 'Active' ? date(-0.15 * (i + 1)) : undefined,
        namespace: 'preview-' + name,
        argoApplicationName: 'preview-' + name,
        conditions:
          phase === 'Failed'
            ? [
                {
                  type: 'Ready',
                  status: 'False',
                  reason: 'RevisionNotFound',
                  message: 'Check that the requested revision exists in Git.',
                  lastTransitionTime: date(-0.2),
                },
                {
                  type: 'NamespaceReady',
                  status: 'True',
                  reason: 'Created',
                  message: 'Deployment namespace created.',
                  lastTransitionTime: date(-1),
                },
              ]
            : phase === 'Active'
              ? [
                  {
                    type: 'Ready',
                    status: 'True',
                    reason: 'Synced',
                    message: 'Application matches the requested revision.',
                    lastTransitionTime: date(-0.15 * (i + 1)),
                  },
                ]
              : [],
        message:
          phase === 'Failed' ? 'Argo CD could not resolve the requested Git revision.' : undefined,
      },
    }))
  : [];
const match = (n: string, ns: string) => (a: App) =>
  a.metadata.name === n && a.metadata.namespace === ns;
export const demoAdapter: import('axios').AxiosAdapter = async (config) => {
  const [path, query] = config.url!.split('?');
  const ns = new URLSearchParams(query).get('namespace') || 'default';
  const name = decodeURIComponent(path.split('/').pop()!);
  let data: unknown;
  if (path === '/metrics') {
    const count = (phase: Phase) => rows.filter((r) => r.status?.phase === phase).length;
    data = {
      totalEnvironments: rows.length,
      creatingEnvironments: count('Creating'),
      activeEnvironments: count('Active'),
      failedEnvironments: count('Failed'),
    };
  } else if (config.method === 'post') {
    const { metadata, spec } = JSON.parse(config.data);
    if (rows.some(match(metadata.name, metadata.namespace))) throw Error('Already exists');
    delete spec.secrets;
    delete spec.configMaps;
    data = {
      metadata: { ...metadata, creationTimestamp: date(0) },
      spec,
      status: { phase: 'Creating', namespace: spec.namespaceName || 'preview-' + metadata.name },
    };
    rows = [data as App, ...rows];
  } else if (path === '/ephemeral-apps') data = { items: rows };
  else {
    const app = rows.find(match(name, ns));
    if (!app) throw Error('Unknown environment');
    if (config.method === 'delete') rows = rows.filter((r) => r !== app);
    if (config.method === 'patch')
      rows = rows.map((r) =>
        r === app
          ? {
              ...app,
              status:
                app.status?.phase === 'Expiring' &&
                Date.parse(JSON.parse(config.data).spec.expirationDate) > Date.now() + 3600000
                  ? { ...app.status, phase: 'Active' as const }
                  : app.status,
              spec: { ...app.spec, ...JSON.parse(config.data).spec },
            }
          : r,
      );
    data = rows.find(match(name, ns));
  }
  return {
    data,
    status: config.method === 'delete' ? 204 : config.method === 'post' ? 201 : 200,
    statusText: '',
    headers: {},
    config,
  };
};
