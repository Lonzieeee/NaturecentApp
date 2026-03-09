import API_CONFIG from './config';
import { authStorage } from './authStorage';

class ApiClient {
  constructor(config = API_CONFIG) {
    this.baseURL = config.baseURL;
    this.timeout = config.timeout;
    this.defaultHeaders = config.defaultHeaders;
  }

  buildURL(endpoint) {
    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
      return endpoint;
    }
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${this.baseURL}${cleanEndpoint}`;
  }

  async request(endpoint, options = {}) {
    const {
      method = 'GET',
      headers = {},
      body,
      timeout = this.timeout,
    } = options;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const token = await authStorage.getToken();
      const mergedHeaders = { ...this.defaultHeaders, ...headers };
      if (token && !mergedHeaders.Authorization) {
        mergedHeaders.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(this.buildURL(endpoint), {
        method,
        headers: mergedHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status === 204) return null;

      const contentType = response.headers.get('content-type') || '';
      const isJson = contentType.includes('json');
      const payload = isJson ? await response.json() : await response.text();

      if (!response.ok) {
        if (response.status === 401) {
          await authStorage.clearSession();
          const unauthorized = new Error('Session expired. Please log in again.');
          unauthorized.status = 401;
          throw unauthorized;
        }
        const err = new Error(
          payload?.message || payload?.error || `API Error: ${response.status}`
        );
        err.status = response.status;
        err.data = payload;
        throw err;
      }

      return payload;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - please try again');
      }
      throw error;
    }
  }

  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }
}

const apiClient = new ApiClient();
export default apiClient;

