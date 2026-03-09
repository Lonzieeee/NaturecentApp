import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BackControl } from '../components/BackControl';
import { COLORS } from '../theme/colors';

export function AuthScreen({ onSignUp, onLogin, authNotice, authError, onBack }) {
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const heroFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, { toValue: 1, duration: 2200, useNativeDriver: true }),
        Animated.timing(heroFloat, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    ).start();
  }, [heroFloat]);

  const disabled =
    !email.trim() || !password.trim() || (mode === 'signup' && !name.trim());
  const translateY = heroFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  return (
    <View style={styles.container}>
      <BackControl onPress={onBack} />

      <View style={styles.topVisualArea}>
        <Image
          source={{ uri: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/logotrial.png' }}
          style={styles.logo}
          resizeMode="contain"
        />
        <Animated.View style={[styles.visualWrap, { transform: [{ translateY }] }]}>
          <Image
            source={{ uri: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/WC0A1345(1).jpg' }}
            style={styles.visualImage}
            resizeMode="cover"
          />
        </Animated.View>
      </View>

      <View style={styles.card}>
      <View style={styles.modeRow}>
        <Pressable
          style={[styles.modeButton, mode === 'signup' && styles.modeButtonActive]}
          onPress={() => setMode('signup')}
        >
          <Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>Sign Up</Text>
        </Pressable>
        <Pressable
          style={[styles.modeButton, mode === 'login' && styles.modeButtonActive]}
          onPress={() => setMode('login')}
        >
          <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>Log In</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</Text>
      <Text style={styles.subtitle}>
        {mode === 'signup'
          ? `We will save your progress so next time you see: Welcome back, ${name.trim() || 'you'}.`
          : 'Log in to continue your skin analysis journey.'}
      </Text>

      {!!authNotice && <Text style={styles.noticeText}>{authNotice}</Text>}
      {mode === 'signup' && (
        <TextInput
          placeholder="Your name"
          placeholderTextColor={COLORS.mutedText}
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
      )}
      <TextInput
        placeholder="Email"
        placeholderTextColor={COLORS.mutedText}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      <TextInput
        placeholder="Password"
        placeholderTextColor={COLORS.mutedText}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      {!!authError && <Text style={styles.errorText}>{authError}</Text>}

      <Pressable
        disabled={disabled}
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={() => {
          const payload = {
            name: name.trim(),
            email: email.trim(),
            password,
          };
          if (mode === 'signup') {
            onSignUp(payload);
          } else {
            onLogin(payload);
          }
        }}
      >
        <Text style={styles.buttonText}>{mode === 'signup' ? 'Create Account' : 'Log In'}</Text>
      </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F5F2',
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
  },
  topVisualArea: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  logo: {
    width: 130,
    height: 44,
    marginBottom: 8,
  },
  visualWrap: {
    width: 148,
    height: 148,
    borderRadius: 74,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#EEDFD0',
    backgroundColor: '#EFE7E1',
  },
  visualImage: {
    width: '100%',
    height: '100%',
  },
  card: {
    marginTop: 4,
    marginHorizontal: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8ECEA',
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: '#EEE8E2',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  modeButton: {
    flex: 1,
    borderRadius: 9,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  modeText: {
    color: '#8A939C',
    fontWeight: '600',
  },
  modeTextActive: {
    color: '#2A2F33',
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    color: COLORS.mutedText,
    lineHeight: 20,
    marginBottom: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E3E6E5',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    color: COLORS.text,
  },
  button: {
    backgroundColor: '#EE866F',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  errorText: {
    color: '#D86951',
    fontWeight: '600',
    marginBottom: 8,
  },
  noticeText: {
    color: '#8E6A1B',
    backgroundColor: '#FFF8E9',
    borderWidth: 1,
    borderColor: '#F1C94A',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

