import { Pressable, StyleSheet, Text, View } from 'react-native';

export function BackControl({ onPress, label = 'Back' }) {
  return (
    <View style={styles.wrap}>
      <Pressable style={styles.button} onPress={onPress}>
        <View style={styles.iconBubble}>
          <Text style={styles.arrow}>‹</Text>
        </View>
        <Text style={styles.text}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    paddingTop: 24,
    paddingHorizontal: 20,
  },
  button: {
    alignSelf: 'flex-start',
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E3E6E5',
    backgroundColor: '#FFFFFF',
    paddingLeft: 6,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCE9E4',
  },
  arrow: {
    color: '#EE866F',
    fontWeight: '700',
    fontSize: 20,
    lineHeight: 20,
    marginTop: -1,
  },
  text: {
    color: '#EE866F',
    fontWeight: '700',
    fontSize: 12,
  },
});

