import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS } from '../theme/colors';

export function ActionChip({ label }) {
  return (
    <Pressable style={styles.actionChip}>
      <Text style={styles.actionChipText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actionChip: {
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
  },
  actionChipText: {
    color: '#513A22',
    fontSize: 13,
    fontWeight: '600',
  },
});

