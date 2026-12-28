import { demo, demoAdapter } from './demo';
import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api/v1',
  ...(demo ? { adapter: demoAdapter } : {}),
  timeout: 15000,
});

export class UnconfirmedChange extends Error {}
export class InvalidResponse extends Error {}
export function describeError(error: unknown) {
  if (error instanceof UnconfirmedChange)
    return 'The API did not confirm the requested change. Refresh before retrying.';
  if (error instanceof InvalidResponse)
    return 'Unexpected API response. Check the API URL and reverse proxy.';
  if (!axios.isAxiosError(error))
    return 'Request failed. Check the environment configuration and try again.';
  if (error.code === 'ECONNABORTED') return 'The API timed out. Check the connection and retry.';
  if (!error.response) return 'Cannot reach the API. Check the network and proxy.';
  switch (error.response.status) {
    case 401:
      return 'Authentication failed. Check the ServiceAccount token in Settings.';
    case 403:
      return 'Access denied. Check the permissions for this operation.';
    case 404:
      return 'Resource or API endpoint not found.';
    case 409:
      return 'Resource conflict. Refresh the list and check the name and namespace.';
    case 400:
    case 422:
      return 'Invalid request. Check the fields and try again.';
    default:
      return 'API request failed (HTTP ' + error.response.status + ').';
  }
}

apiClient.interceptors.request.use((config) => {
  if (!demo && !config.headers.has('Authorization')) {
    const token = sessionStorage.getItem('k8s_token');
    if (token) config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!demo && axios.isAxiosError(error) && error.response?.status === 401) {
      const current = sessionStorage.getItem('k8s_token');
      if (current && error.config?.headers.Authorization === 'Bearer ' + current) {
        sessionStorage.removeItem('k8s_token');
        window.location.replace('/settings?expired=1');
      }
    }
    return Promise.reject(error);
  },
);
export default apiClient;
