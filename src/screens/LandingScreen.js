import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

const LANDING_SLIDES = [
  {
    image: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/WC0A1269(1).jpg',
    title: 'Glowing skin deserves good skincare.',
    subtitle:
      'Start your skin analysis journey and get routine + product recommendations that fit you.',
    ringText: 'Explore AI • Explore Nature •',
  },
  {
    image: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/WC0A1335(1).jpg',
    title: 'Nature-powered care for every skin story.',
    subtitle:
      'Scan, discover your best oil match, and track progress with morning and night routines.',
    ringText: 'Analyze • Recommend • Improve •',
  },
  {
    image: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/WC0A1345(1).jpg',
    title: 'Every face has a skincare blueprint.',
    subtitle:
      'Use AI analysis to reveal your skin needs and follow a routine that evolves with your progress.',
    ringText: 'Scan • Track • Glow • Repeat •',
  },
];

export function LandingScreen({ onGetStarted }) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 2800, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2800, useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0.2,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setSlideIndex((prev) => (prev + 1) % LANDING_SLIDES.length);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }, 20000);

    return () => clearInterval(interval);
  }, [fadeAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const currentSlide = LANDING_SLIDES[slideIndex];

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Image
          source={{ uri: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/logotrial.png' }}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <Animated.View style={[styles.heroBlock, { opacity: fadeAnim }]}>
        <Animated.View style={[styles.heroWrap, { transform: [{ translateY }] }]}>
          <View style={styles.ovalBg} />
          <Image
            source={{ uri: currentSlide.image }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.orbitOne} />
          <View style={styles.orbitTwo} />
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.textBlock, { opacity: fadeAnim }]}>
        <Text style={styles.title}>{currentSlide.title}</Text>
        <Text style={styles.subtitle}>
          {currentSlide.subtitle}
        </Text>
      </Animated.View>

      <View style={styles.ctaRow}>
        <Text style={styles.ctaRingText}>{currentSlide.ringText}</Text>
        <Pressable style={styles.button} onPress={onGetStarted}>
          <Text style={styles.buttonText}>Get Started</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FA',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 28,
  },
  topRow: {
    width: '100%',
    alignItems: 'flex-start',
    marginBottom: 2,
  },
  logo: {
    width: 130,
    height: 46,
  },
  heroBlock: {
    marginTop: 6,
    alignItems: 'center',
  },
  heroWrap: {
    width: 290,
    height: 350,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  ovalBg: {
    position: 'absolute',
    width: 210,
    height: 270,
    borderRadius: 140,
    backgroundColor: '#CFB08C',
    top: 40,
  },
  orbitOne: {
    position: 'absolute',
    width: 238,
    height: 286,
    borderRadius: 150,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    top: 28,
    transform: [{ rotate: '-8deg' }],
  },
  orbitTwo: {
    position: 'absolute',
    width: 248,
    height: 296,
    borderRadius: 160,
    borderWidth: 1,
    borderColor: '#DCE6EF',
    top: 24,
    transform: [{ rotate: '8deg' }],
  },
  heroImage: {
    width: 210,
    height: 270,
    borderRadius: 140,
    marginTop: 40,
  },
  textBlock: {
    marginTop: 16,
  },
  title: {
    fontSize: 42,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 50,
  },
  subtitle: {
    marginTop: 10,
    color: COLORS.mutedText,
    lineHeight: 20,
    maxWidth: 320,
  },
  ctaRow: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaRingText: {
    color: '#6B7280',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  button: {
    backgroundColor: '#C19A6B',
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#A9804D',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
  },
});

