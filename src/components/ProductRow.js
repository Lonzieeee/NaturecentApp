import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function ProductRow({ product }) {
  return (
    <View style={styles.productRow}>
      <View>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.productConcern}>{product.concern}</Text>
      </View>
      <View style={styles.priceWrap}>
        <Text style={styles.price}>{product.price}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingVertical: 12,
  },
  productName: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },
  productConcern: {
    fontSize: 13,
    color: COLORS.mutedText,
    marginTop: 2,
  },
  priceWrap: {
    backgroundColor: '#F7F1E8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  price: {
    color: '#6A4A28',
    fontWeight: '700',
  },
});

