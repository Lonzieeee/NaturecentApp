import { StyleSheet } from 'react-native';
import { COLORS } from './colors';

export const sharedStyles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  bodyText: {
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 21,
  },
});

