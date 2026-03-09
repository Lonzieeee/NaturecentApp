import apiClient from './apiClient';

const READ_ENDPOINTS = [
  '/api/v1/customers/me/journey',
  '/api/v1/customers/me/app-progress',
  '/v1/customers/me/journey',
];

const WRITE_ENDPOINTS = [
  '/api/v1/customers/me/journey',
  '/api/v1/customers/me/app-progress',
  '/v1/customers/me/journey',
];

function pickPayload(raw = {}) {
  const data = raw?.data || raw || {};
  return data?.journey || data?.progress || data;
}

function normalizeJourney(raw = {}) {
  const payload = pickPayload(raw);
  return {
    analysisProfile: payload?.analysisProfile || payload?.analysis || null,
    checkins: payload?.checkins || payload?.routineCheckins || {},
  };
}

const journeyService = {
  async getJourney() {
    let lastError;
    for (const endpoint of READ_ENDPOINTS) {
      try {
        const response = await apiClient.get(endpoint, {
          headers: { Accept: 'application/hal+json' },
        });
        return normalizeJourney(response);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error('Unable to load journey data.');
  },

  async saveJourney(payload) {
    const body = {
      analysisProfile: payload?.analysisProfile || null,
      checkins: payload?.checkins || {},
    };
    let lastError;
    for (const endpoint of WRITE_ENDPOINTS) {
      try {
        const response = await apiClient.put(endpoint, body, {
          headers: { Accept: 'application/hal+json' },
        });
        return normalizeJourney(response || body);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error('Unable to save journey data.');
  },
};

export default journeyService;

