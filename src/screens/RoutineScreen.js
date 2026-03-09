import { ScrollView, StyleSheet, Text } from 'react-native';
import { AnimatedCard } from '../components/AnimatedCard';
import { sharedStyles } from '../theme/sharedStyles';
import { buildRoutine } from '../utils/recommendations';

export function RoutineScreen({ profile, recommendations }) {
  const routine = buildRoutine(profile, recommendations);

  return (
    <ScrollView contentContainerStyle={sharedStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <AnimatedCard index={0} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Morning Routine</Text>
        {routine.morning.map((step) => (
          <Text key={`am-${step}`} style={styles.stepText}>
            {`- ${step}`}
          </Text>
        ))}
      </AnimatedCard>
      <AnimatedCard index={1} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Evening Routine</Text>
        {routine.evening.map((step) => (
          <Text key={`pm-${step}`} style={styles.stepText}>
            {`- ${step}`}
          </Text>
        ))}
      </AnimatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stepText: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 22,
  },
});

