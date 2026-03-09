import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AnimatedCard } from '../components/AnimatedCard';
import { ANALYSIS_QUESTIONS } from '../data/analysis';
import { LOCAL_PRODUCTS } from '../data/localProducts';
import { COLORS } from '../theme/colors';
import { sharedStyles } from '../theme/sharedStyles';

const ROUTINE_STEPS = [
  { id: 's1', name: 'Face wash', time: '08:00 AM' },
  { id: 's2', name: 'Hydrating toner', time: '08:12 AM' },
  { id: 's3', name: 'Vitamin C serum', time: '08:18 AM' },
  { id: 's4', name: 'Moisturizer', time: '08:24 AM' },
  { id: 's5', name: 'Sunscreen', time: '08:28 AM' },
];

export function AnalyzeScreen({ onFinish, currentProfile, products = [] }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [scores, setScores] = useState({ glow: 0, baby: 0, bold: 0, clear: 0 });
  const [selected, setSelected] = useState({});
  const [activeConcern, setActiveConcern] = useState('Acne');
  const [checkedSteps, setCheckedSteps] = useState({ s1: true, s2: true });

  const question = ANALYSIS_QUESTIONS[stepIndex];
  const featuredProducts = (products.length ? products : LOCAL_PRODUCTS).slice(0, 4);
  const progress = useMemo(
    () => `${stepIndex + 1} / ${ANALYSIS_QUESTIONS.length}`,
    [stepIndex]
  );

  function handleSelect(option) {
    const nextSelected = { ...selected, [question.id]: option.text };
    const nextScores = { ...scores };
    Object.entries(option.points || {}).forEach(([key, points]) => {
      nextScores[key] = (nextScores[key] || 0) + points;
    });
    setSelected(nextSelected);
    setScores(nextScores);
    if (stepIndex < ANALYSIS_QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
      return;
    }
    onFinish({
      scores: nextScores,
      selected: nextSelected,
    });
    setStepIndex(0);
    setScores({ glow: 0, baby: 0, bold: 0, clear: 0 });
    setSelected({});
  }

  return (
    <ScrollView contentContainerStyle={sharedStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <AnimatedCard index={0} style={[sharedStyles.card, styles.topCard]}>
        <Text style={sharedStyles.sectionTitle}>Skin Analysis</Text>
        <Text style={sharedStyles.bodyText}>
          Start your skin health flow, then follow your daily check-in routine.
        </Text>
        <Text style={styles.progressText}>Step {progress}</Text>
        <Pressable style={styles.scanButton}>
          <Text style={styles.scanButtonText}>AI Skin Health Analysis</Text>
        </Pressable>
      </AnimatedCard>

      <AnimatedCard index={1} style={sharedStyles.card}>
        <Text style={styles.stepLabel}>{question.step}</Text>
        <Text style={styles.questionPrompt}>{question.question}</Text>
        <Text style={styles.questionDescription}>{question.description}</Text>
        <View style={styles.optionList}>
          {question.options.map((option) => (
            <Pressable
              key={option.text}
              style={styles.optionButton}
              onPress={() => handleSelect(option)}
            >
              <Text style={styles.optionLabel}>{option.text}</Text>
              {!!option.description && (
                <Text style={styles.optionDescription}>{option.description}</Text>
              )}
            </Pressable>
          ))}
        </View>
      </AnimatedCard>

      <AnimatedCard index={2} style={sharedStyles.card}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>Your Daily Routine</Text>
          <Text style={styles.seeAll}>See all</Text>
        </View>
        <View style={styles.dayRow}>
          {[1, 2, 3, 4, 5].map((day) => {
            const done = day <= 3;
            return (
              <View key={day} style={styles.dayItem}>
                <View style={[styles.dayDot, done && styles.dayDotDone]}>
                  <Text style={[styles.dayDotText, done && styles.dayDotTextDone]}>{done ? 'OK' : '-'}</Text>
                </View>
                <Text style={styles.dayText}>{`Day ${day}`}</Text>
              </View>
            );
          })}
        </View>
      </AnimatedCard>

      <AnimatedCard index={3} style={sharedStyles.card}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>Best Solution Product</Text>
          <Text style={styles.seeAll}>See all</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.concernRow}>
          {['Acne', 'Moisture', 'Wrinkle', 'Pimples', 'Dark Circles'].map((label) => {
            const active = label === activeConcern;
            return (
              <Pressable
                key={label}
                style={[styles.concernChip, active && styles.concernChipActive]}
                onPress={() => setActiveConcern(label)}
              >
                <Text style={[styles.concernText, active && styles.concernTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>
          {featuredProducts.map((product) => (
            <View key={product.id} style={styles.productCard}>
              <Image
                source={{
                  uri:
                    product.image ||
                    'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/clearbloom.webp',
                }}
                style={styles.productImage}
                resizeMode="cover"
              />
              <Text numberOfLines={2} style={styles.productName}>
                {product.name}
              </Text>
            </View>
          ))}
        </ScrollView>
      </AnimatedCard>

      <AnimatedCard index={4} style={sharedStyles.card}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>Skincare & Time</Text>
          <Text style={styles.stepCount}>2/5 Steps</Text>
        </View>
        {ROUTINE_STEPS.map((item) => {
          const checked = !!checkedSteps[item.id];
          return (
            <View key={item.id} style={styles.routineItem}>
              <View>
                <Text style={styles.routineName}>{item.name}</Text>
                <Text style={styles.routineTime}>{item.time}</Text>
              </View>
              <Pressable
                style={[styles.checkButton, checked && styles.checkButtonDone]}
                onPress={() =>
                  setCheckedSteps((prev) => ({
                    ...prev,
                    [item.id]: !prev[item.id],
                  }))
                }
              >
                <Text style={[styles.checkText, checked && styles.checkTextDone]}>
                  {checked ? 'Done' : 'Check-in'}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </AnimatedCard>

      {!!currentProfile && (
        <AnimatedCard index={5} style={sharedStyles.card}>
          <Text style={sharedStyles.sectionTitle}>Current Analysis Summary</Text>
          {Object.entries(currentProfile.selected || {}).map(([key, value]) => (
            <Text key={key} style={sharedStyles.bodyText}>
              {`${key}: ${value}`}
            </Text>
          ))}
        </AnimatedCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topCard: {
    borderColor: COLORS.fresh,
  },
  progressText: {
    marginTop: 10,
    color: '#2B3A40',
    fontWeight: '600',
  },
  scanButton: {
    marginTop: 12,
    backgroundColor: '#EE866F',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  questionPrompt: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  questionDescription: {
    color: COLORS.mutedText,
    marginBottom: 10,
    lineHeight: 20,
  },
  stepLabel: {
    color: '#6A4A28',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  optionList: {
    gap: 8,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FCFDFC',
  },
  optionLabel: {
    color: COLORS.text,
    fontWeight: '600',
  },
  optionDescription: {
    color: COLORS.mutedText,
    marginTop: 4,
    lineHeight: 18,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAll: {
    color: '#EE866F',
    fontSize: 12,
    fontWeight: '600',
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dayItem: {
    alignItems: 'center',
    gap: 6,
  },
  dayDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDotDone: {
    backgroundColor: '#EE866F',
  },
  dayDotText: {
    color: '#98A1AB',
    fontWeight: '700',
    fontSize: 10,
  },
  dayDotTextDone: {
    color: '#FFFFFF',
  },
  dayText: {
    fontSize: 11,
    color: COLORS.mutedText,
  },
  concernRow: {
    gap: 8,
    marginBottom: 10,
    paddingRight: 4,
  },
  concernChip: {
    backgroundColor: '#F2F3F5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  concernChipActive: {
    backgroundColor: '#EE866F',
  },
  concernText: {
    color: '#818A94',
    fontSize: 12,
    fontWeight: '600',
  },
  concernTextActive: {
    color: '#FFFFFF',
  },
  productRow: {
    gap: 10,
    paddingRight: 6,
  },
  productCard: {
    width: 130,
    backgroundColor: '#FCFDFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 8,
  },
  productImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    backgroundColor: '#EDF0F2',
  },
  productName: {
    marginTop: 6,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  stepCount: {
    color: '#8A939C',
    fontSize: 12,
    fontWeight: '600',
  },
  routineItem: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routineName: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 14,
  },
  routineTime: {
    color: '#8A939C',
    fontSize: 12,
    marginTop: 2,
  },
  checkButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EE866F',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  checkButtonDone: {
    backgroundColor: '#FCE9E4',
  },
  checkText: {
    color: '#EE866F',
    fontSize: 11,
    fontWeight: '700',
  },
  checkTextDone: {
    color: '#D86951',
  },
});

