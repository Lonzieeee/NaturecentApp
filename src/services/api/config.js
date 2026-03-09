const API_CONFIG = {
  baseURL: 'https://api.nakkei.com',
  timeout: 30000,
  defaultHeaders: {
    'Content-Type': 'application/json',
    Accept: 'application/hal+json',
    'X-Tenant': 'naturecent.com',
  },
};

export default API_CONFIG;

