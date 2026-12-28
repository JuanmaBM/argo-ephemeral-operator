import { demo } from './demo';
import apiClient, { InvalidResponse, UnconfirmedChange } from './client';
import type {
  EphemeralApplicationList,
  EphemeralApplication,
  CreateEnvironmentRequest,
  MetricsResponse,
} from './types';

function resource(name: string, namespace: string) {
  if (name === 'create' || !/^[a-z0-9][a-z0-9.-]*$/.test(name) || !namespace)
    throw new Error('Invalid resource');
  return (
    '/ephemeral-apps/' + encodeURIComponent(name) + '?namespace=' + encodeURIComponent(namespace)
  );
}
function environment(a: EphemeralApplication) {
  if (
    typeof a?.metadata?.name !== 'string' ||
    !a.metadata.name ||
    typeof a.spec?.path !== 'string' ||
    typeof a.spec?.expirationDate !== 'string' ||
    (a.status?.conditions != null && !Array.isArray(a.status.conditions)) ||
    typeof a.spec?.repoURL !== 'string' ||
    !Number.isFinite(Date.parse(a.spec.expirationDate))
  )
    throw new InvalidResponse();
  return a;
}
function matching(data: EphemeralApplication, name: string, namespace: string) {
  const app = environment(data);
  if (app.metadata.name !== name || (app.metadata.namespace || 'default') !== namespace)
    throw new InvalidResponse();
  return app;
}
function metrics(m: MetricsResponse) {
  if (
    ![
      m?.totalEnvironments,
      m?.activeEnvironments,
      m?.creatingEnvironments,
      m?.failedEnvironments,
    ].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw new InvalidResponse();
  return m;
}
export async function checkAccess(token: string, signal: AbortSignal) {
  if (demo || !token.trim()) throw Error('Credentials disabled or missing');
  const { data } = await apiClient.get<MetricsResponse>('/metrics', {
    headers: { Authorization: 'Bearer ' + token.trim() },
    signal,
  });
  return metrics(data);
}
export const ephemeralAppsApi = {
  // List all ephemeral applications
  list: async (): Promise<EphemeralApplication[]> => {
    const { data } = await apiClient.get<EphemeralApplicationList>('/ephemeral-apps');
    if (data?.items === null) return [];
    if (!Array.isArray(data?.items)) throw new InvalidResponse();
    return data.items.map(environment);
  },

  // Get a single ephemeral application
  get: async (name: string, namespace = 'default'): Promise<EphemeralApplication> => {
    const { data } = await apiClient.get<EphemeralApplication>(resource(name, namespace));
    return matching(data, name, namespace);
  },

  // Create a new ephemeral application
  create: async (request: CreateEnvironmentRequest): Promise<EphemeralApplication> => {
    const { data, status } = await apiClient.post<EphemeralApplication>(
      '/ephemeral-apps/create',
      request,
    );
    if (status !== 201) throw new UnconfirmedChange();
    return matching(data, request.metadata.name, request.metadata.namespace || 'default');
  },

  // Update an ephemeral application (extend expiration)
  update: async (
    name: string,
    updates: { spec: { expirationDate: string } },
    namespace = 'default',
  ): Promise<EphemeralApplication> => {
    const expirationDate = updates.spec.expirationDate;
    const requested = Date.parse(expirationDate);
    if (!Number.isFinite(requested)) throw new Error('Invalid expiration');
    const { data } = await apiClient.patch<EphemeralApplication>(resource(name, namespace), {
      spec: { expirationDate },
    });
    const app = matching(data, name, namespace);
    // Kubernetes metav1.Time is serialized at whole-second precision.
    if (Math.floor(Date.parse(app.spec.expirationDate) / 1000) !== Math.floor(requested / 1000))
      throw new UnconfirmedChange();
    return app;
  },

  // Delete an ephemeral application
  delete: async (name: string, namespace = 'default'): Promise<void> => {
    const response = await apiClient.delete(resource(name, namespace));
    if (response.status !== 204) throw new InvalidResponse();
  },

  // Get metrics
  getMetrics: async (): Promise<MetricsResponse> => {
    const { data } = await apiClient.get<MetricsResponse>('/metrics');
    return metrics(data);
  },
};
