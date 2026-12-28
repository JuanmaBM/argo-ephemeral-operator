import { Icon, type SymbolName } from './Icon';
import type { EphemeralApplication as App } from '../api/types';
export function Flow({ app }: { app: Pick<App, 'spec'> & Partial<Pick<App, 'status'>> }) {
  const { spec: s, status: t } = app;
  const steps: [SymbolName, string, string, string][] = [
    [
      'branch',
      'Git source',
      s.repoURL.replace(/^https?:\/\//, '').replace(/\.git$/, ''),
      s.targetRevision || 'HEAD',
    ],
    [
      'refresh',
      'Argo CD',
      t?.argoApplicationName || (t ? 'Not reported' : 'Created by operator'),
      s.syncPolicy?.automated ? 'Automated sync' : 'Manual sync',
    ],
    [
      'box',
      'Deployment namespace',
      t?.namespace || s.namespaceName || 'Assigned by operator',
      t?.namespace ? 'Reported by operator' : 'Requested destination',
    ],
  ];
  return (
    <ol className="flow">
      {steps.map(([icon, k, v, desc], i) => (
        <li key={k}>
          <div>
            <span className="flow-icon">
              <Icon name={icon} size={17} />
            </span>
            {k}
          </div>
          <strong>{v}</strong>
          <small>{desc}</small>
          {i < 2 && <Icon name="arrow" />}
        </li>
      ))}
    </ol>
  );
}
