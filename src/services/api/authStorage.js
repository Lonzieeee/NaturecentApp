import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'naturecent_auth_token';
const REFRESH_TOKEN_KEY = 'naturecent_refresh_token';
const USER_PROFILE_KEY = 'naturecent_user_profile';

export const authStorage = {
  async saveTokens(token, refreshToken = null) {
    const writes = [[TOKEN_KEY, token]];
    if (refreshToken) writes.push([REFRESH_TOKEN_KEY, refreshToken]);
    await AsyncStorage.multiSet(writes);
  },

  async getToken() {
    return AsyncStorage.getItem(TOKEN_KEY);
  },

  async clearTokens() {
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY]);
  },

  async saveUserProfile(profile = {}) {
    const clean = {
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      email: profile.email || '',
      publicId: profile.publicId || profile.customerPublicId || '',
      customerPublicId: profile.customerPublicId || profile.publicId || '',
    };
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(clean));
  },

  async getUserProfile() {
    const raw = await AsyncStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async clearUserProfile() {
    await AsyncStorage.removeItem(USER_PROFILE_KEY);
  },

  isTokenExpired(token) {
    if (!token) return true;
    try {
      if (typeof globalThis.atob !== 'function') return false;
      const parts = token.split('.');
      if (parts.length < 2) return true;
      const payloadRaw = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(globalThis.atob(payloadRaw));
      if (!payload?.exp) return false;
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  },

  async clearSession() {
    await this.clearTokens();
    await this.clearUserProfile();
  },
};

