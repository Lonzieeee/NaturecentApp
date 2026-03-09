import { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BackControl } from '../components/BackControl';
import { COLORS } from '../theme/colors';

function mockScanResult() {
  const variants = [
    {
      selected: {
        'skin-type': 'Combination',
        'main-concern': 'Blemishes & Breakouts',
        'secondary-concern': 'Even skin tone',
        lifestyle: 'Busy & Minimal routine',
      },
      scores: { glow: 3, clear: 6, baby: 0, bold: 0 },
    },
    {
      selected: {
        'skin-type': 'Dry',
        'main-concern': 'Hydration & Moisture',
        'secondary-concern': 'Texture & Smoothness',
        lifestyle: 'Natural & Organic focused',
      },
      scores: { glow: 6, clear: 1, baby: 4, bold: 0 },
    },
  ];
  return variants[Math.floor(Math.random() * variants.length)];
}

export function ScanFaceScreen({ onBack, onComplete }) {
  const [phase, setPhase] = useState('idle');
  const pulse = useRef(new Animated.Value(1)).current;

  const statusText = useMemo(() => {
    if (phase === 'idle') return 'Align your face inside the frame, then start scan.';
    if (phase === 'scanning') return 'Capturing skin details...';
    if (phase === 'analyzing') return 'Analyzing and preparing recommendations...';
    return 'Analysis complete.';
  }, [phase]);

  function startScan() {
    setPhase('scanning');
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();

    setTimeout(() => setPhase('analyzing'), 1600);
    setTimeout(() => {
      setPhase('done');
      onComplete(mockScanResult());
    }, 3400);
  }

  return (
    <View style={styles.container}>
      <BackControl onPress={onBack} />
      <View style={styles.topRow}>
        <View style={styles.sideSpace} />
        <Text style={styles.title}>AI Skin Scan</Text>
        <View style={styles.sideSpace} />
      </View>

      <Animated.View style={[styles.frame, { transform: [{ scale: pulse }] }]}>
        <View style={styles.faceGuide} />
      </Animated.View>

      <Text style={styles.status}>{statusText}</Text>
      <Text style={styles.disclaimer}>
        Demo flow for now. We will connect your real AI skin health API next.
      </Text>

      {phase === 'idle' ? (
        <Pressable style={styles.primaryButton} onPress={startScan}>
          <Text style={styles.primaryText}>Start Scan</Text>
        </Pressable>
      ) : (
        <View style={styles.progressWrap}>
          <View style={[styles.progressBar, phase !== 'scanning' && styles.progressFilled]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F5F2',
    paddingHorizontal: 20,
    paddingTop: 0,
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  sideSpace: {
    width: 56,
  },
  title: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 18,
  },
  frame: {
    marginTop: 10,
    width: 280,
    height: 360,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#EEDFD0',
    backgroundColor: '#EDE5DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceGuide: {
    width: 190,
    height: 250,
    borderRadius: 130,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderStyle: 'dashed',
  },
  status: {
    marginTop: 16,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  disclaimer: {
    marginTop: 8,
    color: COLORS.mutedText,
    lineHeight: 18,
    textAlign: 'center',
    fontSize: 12,
    maxWidth: 320,
  },
  primaryButton: {
    marginTop: 18,
    backgroundColor: '#EE866F',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  progressWrap: {
    marginTop: 18,
    width: '80%',
    height: 10,
    borderRadius: 10,
    backgroundColor: '#EEE8E2',
    overflow: 'hidden',
  },
  progressBar: {
    width: '45%',
    height: '100%',
    backgroundColor: '#F0B7AA',
  },
  progressFilled: {
    width: '100%',
    backgroundColor: '#EE866F',
  },
});

