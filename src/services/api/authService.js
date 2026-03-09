import apiClient from './apiClient';
import { authStorage } from './authStorage';

function extractTokens(response = {}) {
  const data = response.data || response;
  return {
    token:
      data.token ||
      data.accessToken ||
      data.access_token ||
      data.id_token ||
      data.jwt ||
      data?.auth?.token ||
      null,
    refreshToken:
      data.refresh_token ||
      data.refreshToken ||
      data?.auth?.refreshToken ||
      null,
  };
}

function extractCustomerProfile(response = {}, fallbacks = {}) {
  const data = response.data || response || {};
  const customer =
    data?.customer ||
    data?.customerResponse ||
    data?.user?.customer ||
    data?.user ||
    data;

  return {
    firstName: customer?.firstName || fallbacks.firstName || '',
    lastName: customer?.lastName || fallbacks.lastName || '',
    email: customer?.email || fallbacks.email || '',
    publicId: customer?.publicId || customer?.customerPublicId || '',
    customerPublicId: customer?.publicId || customer?.customerPublicId || '',
  };
}

const authService = {
  async signup(userData) {
    const response = await apiClient.post(
      '/users/auth/signup',
      {
        firstName: userData.firstName,
        lastName: userData.lastName || '',
        email: userData.email,
        password: userData.password,
      },
      {
        headers: {
          'X-Tenant': 'naturecent.com',
          Accept: 'application/hal+json',
        },
      }
    );

    const { token, refreshToken } = extractTokens(response);
    if (!token) {
      throw new Error('Authentication token missing from signup response.');
    }
    await authStorage.saveTokens(token, refreshToken);
    await authStorage.saveUserProfile(
      extractCustomerProfile(response, {
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
      })
    );
    return response;
  },

  async login(credentials) {
    const response = await apiClient.post(
      '/users/auth/signin',
      {
        email: credentials.email,
        password: credentials.password,
      },
      {
        headers: {
          'X-Tenant': 'naturecent.com',
          Accept: 'application/hal+json',
        },
      }
    );

    const { token, refreshToken } = extractTokens(response);
    if (!token) {
      throw new Error('Authentication token missing from login response.');
    }
    await authStorage.saveTokens(token, refreshToken);
    await authStorage.saveUserProfile(extractCustomerProfile(response, { email: credentials.email }));
    return response;
  },

  async logout() {
    await authStorage.clearTokens();
    await authStorage.clearUserProfile();
  },
};

export default authService;

