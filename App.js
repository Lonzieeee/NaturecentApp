import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, SafeAreaView, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from './src/theme/colors';
import productService from './src/services/api/productService';
import { normalizeProducts } from './src/utils/normalizeProducts';
import { LOCAL_PRODUCTS } from './src/data/localProducts';
import authService from './src/services/api/authService';
import { authStorage } from './src/services/api/authStorage';
import journeyService from './src/services/api/journeyService';
import { LandingScreen } from './src/screens/LandingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { SkinJourneyScreen } from './src/screens/SkinJourneyScreen';
import { ScanFaceScreen } from './src/screens/ScanFaceScreen';

const STORAGE_KEYS = {
  started: 'naturecent_started',
  user: 'naturecent_user',
  legacyAnalysis: 'naturecent_analysis',
  legacyCheckins: 'naturecent_checkins',
};

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function parseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function getUserStorageKeys(email = '') {
  const normalized = String(email || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  const scope = normalized || 'anonymous';
  return {
    analysis: `naturecent_analysis_${scope}`,
    checkins: `naturecent_checkins_${scope}`,
  };
}

function computeStreak(checkins) {
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 365; i += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const day = checkins[key];
    const doneMorning = day?.morning && Object.values(day.morning).every(Boolean);
    const doneNight = day?.night && Object.values(day.night).every(Boolean);
    if (doneMorning && doneNight) {
      streak += 1;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [user, setUser] = useState(null);
  const [analysisProfile, setAnalysisProfile] = useState(null);
  const [checkins, setCheckins] = useState({});
  const [authNotice, setAuthNotice] = useState('');
  const [authError, setAuthError] = useState('');
  const [products, setProducts] = useState(LOCAL_PRODUCTS);
  const [flowScreen, setFlowScreen] = useState('journey');
  const [screenHistory, setScreenHistory] = useState([]);
  const fade = useRef(new Animated.Value(1)).current;
  const moveX = useRef(new Animated.Value(0)).current;

  async function hydrateJourneyForUser(targetUser, options = {}) {
    const userKeys = getUserStorageKeys(targetUser?.email);
    const localEntries = await AsyncStorage.multiGet([userKeys.analysis, userKeys.checkins]);
    const localMap = Object.fromEntries(localEntries);
    const localAnalysis = parseJson(localMap[userKeys.analysis], null);
    const localCheckins = parseJson(localMap[userKeys.checkins], {});
    const legacyAnalysis = parseJson(options.legacyAnalysisRaw, null);
    const legacyCheckins = parseJson(options.legacyCheckinsRaw, {});

    let nextAnalysis = localAnalysis ?? legacyAnalysis;
    let nextCheckins = Object.keys(localCheckins || {}).length > 0 ? localCheckins : legacyCheckins;

    try {
      const remote = await journeyService.getJourney();
      if (remote?.analysisProfile) nextAnalysis = remote.analysisProfile;
      if (remote?.checkins && typeof remote.checkins === 'object') nextCheckins = remote.checkins;
    } catch {
      // Keep local data when backend journey endpoint is unavailable.
    }

    setAnalysisProfile(nextAnalysis || null);
    setCheckins(nextCheckins || {});

    await AsyncStorage.multiSet([
      [userKeys.analysis, JSON.stringify(nextAnalysis || null)],
      [userKeys.checkins, JSON.stringify(nextCheckins || {})],
    ]);
  }

  useEffect(() => {
    let mounted = true;

    async function loadProducts() {
      try {
        const response = await productService.getProducts();
        const normalized = normalizeProducts(response);
        if (mounted && normalized.length > 0) {
          setProducts(normalized);
        }
      } catch (error) {
        if (mounted) {
          setProducts(LOCAL_PRODUCTS);
        }
      }
    }

    loadProducts();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const entries = await AsyncStorage.multiGet([
          STORAGE_KEYS.started,
          STORAGE_KEYS.user,
          STORAGE_KEYS.legacyAnalysis,
          STORAGE_KEYS.legacyCheckins,
        ]);
        const map = Object.fromEntries(entries);
        const started = map[STORAGE_KEYS.started] === 'true';
        const storedUser = parseJson(map[STORAGE_KEYS.user], null);
        const token = await authStorage.getToken();
        const expired = authStorage.isTokenExpired(token);
        if (storedUser && (!token || expired)) {
          await authStorage.clearSession();
          await AsyncStorage.removeItem(STORAGE_KEYS.user);
          setUser(null);
          setAuthNotice('Session expired. Please log in again.');
        } else {
          setUser(storedUser);
        }
        setHasStarted(started);
        if (storedUser && token && !expired) {
          await hydrateJourneyForUser(storedUser, {
            legacyAnalysisRaw: map[STORAGE_KEYS.legacyAnalysis],
            legacyCheckinsRaw: map[STORAGE_KEYS.legacyCheckins],
          });
        } else {
          setAnalysisProfile(null);
          setCheckins({});
        }
      } finally {
        setReady(true);
      }
    }
    bootstrap();
  }, []);

  useEffect(() => {
    fade.setValue(0.2);
    moveX.setValue(10);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.timing(moveX, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [hasStarted, user, analysisProfile, flowScreen, fade, moveX]);

  async function handleGetStarted() {
    setHasStarted(true);
    setScreenHistory([]);
    await AsyncStorage.setItem(STORAGE_KEYS.started, 'true');
  }

  async function handleSignUp(payload) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    try {
      const response = await authService.signup({
        firstName: payload.name.trim(),
        lastName: '',
        email: normalizedEmail,
        password: payload.password,
      });
      const data = response?.data || response || {};
      const customer = data?.customer || data?.customerResponse || data?.user || {};
      const resolvedUser = {
        name: customer?.firstName || payload.name.trim(),
        email: customer?.email || normalizedEmail,
      };
      setAuthNotice('');
      setAuthError('');
      setUser(resolvedUser);
      setFlowScreen('journey');
      setScreenHistory([]);
      await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(resolvedUser));
      await hydrateJourneyForUser(resolvedUser);
    } catch (apiError) {
      if (apiError?.status === 409) {
        setAuthError('Account already exists. Log in instead.');
      } else {
        setAuthError(apiError?.message || 'Sign up failed. Please try again.');
      }
    }
  }

  async function handleLogin(payload) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    try {
      const response = await authService.login({
        email: normalizedEmail,
        password: payload.password,
      });
      const data = response?.data || response || {};
      const customer = data?.customer || data?.customerResponse || data?.user || {};
      const resolvedUser = {
        name: customer?.firstName || normalizedEmail.split('@')[0],
        email: customer?.email || normalizedEmail,
      };
      setAuthNotice('');
      setAuthError('');
      setUser(resolvedUser);
      setFlowScreen('journey');
      setScreenHistory([]);
      await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(resolvedUser));
      await hydrateJourneyForUser(resolvedUser);
    } catch (apiError) {
      setAuthError(apiError?.message || 'Invalid email or password.');
    }
  }

  async function handleLogout() {
    await authService.logout();
    setUser(null);
    setAuthNotice('');
    setAuthError('');
    setFlowScreen('journey');
    setScreenHistory([]);
    setAnalysisProfile(null);
    setCheckins({});
    await AsyncStorage.removeItem(STORAGE_KEYS.user);
  }

  async function handleSaveAnalysis(profile) {
    setAnalysisProfile(profile);
    const userKeys = getUserStorageKeys(user?.email);
    await AsyncStorage.setItem(userKeys.analysis, JSON.stringify(profile));
    try {
      await journeyService.saveJourney({
        analysisProfile: profile,
        checkins,
      });
    } catch {
      // Non-blocking: local cache remains source of truth when offline.
    }
  }

  async function handleToggleCheckin(period, step, dateKey = getTodayKey()) {
    const next = {
      ...checkins,
      [dateKey]: {
        morning: { ...(checkins[dateKey]?.morning || {}) },
        night: { ...(checkins[dateKey]?.night || {}) },
      },
    };
    next[dateKey][period][step] = !next[dateKey][period][step];
    setCheckins(next);
    const userKeys = getUserStorageKeys(user?.email);
    await AsyncStorage.setItem(userKeys.checkins, JSON.stringify(next));
    try {
      await journeyService.saveJourney({
        analysisProfile,
        checkins: next,
      });
    } catch {
      // Non-blocking: local cache remains source of truth when offline.
    }
  }

  function navigateTo(screen) {
    setScreenHistory((prev) => [...prev, flowScreen]);
    setFlowScreen(screen);
  }

  function goBack() {
    setScreenHistory((prev) => {
      if (prev.length === 0) {
        if (hasStarted) {
          setHasStarted(false);
          AsyncStorage.setItem(STORAGE_KEYS.started, 'false');
        }
        setFlowScreen('journey');
        return prev;
      }
      const next = [...prev];
      const previousScreen = next.pop();
      if (previousScreen) setFlowScreen(previousScreen);
      return next;
    });
  }

  if (!ready) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateX: moveX }] }}>
        {!hasStarted && <LandingScreen onGetStarted={handleGetStarted} />}
        {hasStarted && !user && (
          <AuthScreen
            onSignUp={handleSignUp}
            onLogin={handleLogin}
            authNotice={authNotice}
            authError={authError}
            onBack={goBack}
          />
        )}
        {hasStarted && user && flowScreen === 'journey' && (
          <SkinJourneyScreen
            user={user}
            products={products}
            analysisProfile={analysisProfile}
            onBack={goBack}
            onLogout={handleLogout}
            onOpenScan={() => navigateTo('scan')}
            onToggleCheckin={handleToggleCheckin}
            checkins={checkins}
            streak={computeStreak(checkins)}
          />
        )}
        {hasStarted && user && flowScreen === 'scan' && (
          <ScanFaceScreen
            onBack={goBack}
            onComplete={async (result) => {
              await handleSaveAnalysis(result);
              goBack();
            }}
          />
        )}
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
