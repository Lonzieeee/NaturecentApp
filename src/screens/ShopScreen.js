import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AnimatedCard } from '../components/AnimatedCard';
import { ProductRow } from '../components/ProductRow';
import { COLORS } from '../theme/colors';
import { sharedStyles } from '../theme/sharedStyles';

export function ShopScreen({ profile, products, loadingProducts, productsError }) {
  const [query, setQuery] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(false);

  const list = useMemo(() => {
    let items = products;
    if (onlyMatched && profile?.scores) {
      const categories = Object.entries(profile.scores)
        .sort((a, b) => b[1] - a[1])
        .map(([key]) => key)
        .slice(0, 2);
      items = items.filter((item) => {
        const text = `${item.name} ${item.description || ''} ${item.concern || ''}`.toLowerCase();
        return categories.some((category) => text.includes(category === 'glow' ? 'glow' : category));
      });
    }

    if (!query.trim()) {
      return items;
    }

    const lowered = query.toLowerCase();
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(lowered) ||
        (item.concern || '').toLowerCase().includes(lowered) ||
        (item.description || '').toLowerCase().includes(lowered)
    );
  }, [onlyMatched, products, profile, query]);

  return (
    <ScrollView contentContainerStyle={sharedStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <AnimatedCard index={0} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Marketplace</Text>
        <TextInput
          placeholder="Search oils or skin concerns..."
          placeholderTextColor={COLORS.mutedText}
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
        />
        <Pressable
          style={[styles.filterButton, onlyMatched && styles.filterButtonActive]}
          onPress={() => setOnlyMatched((prev) => !prev)}
        >
          <Text style={[styles.filterText, onlyMatched && styles.filterTextActive]}>
            {onlyMatched ? 'Showing matched products' : 'Show products for my skin type'}
          </Text>
        </Pressable>
      </AnimatedCard>
      <AnimatedCard index={1} style={sharedStyles.card}>
        {loadingProducts && <Text style={sharedStyles.bodyText}>Loading products from live API...</Text>}
        {!!productsError && (
          <Text style={sharedStyles.bodyText}>Live API unavailable. Showing fallback products.</Text>
        )}
        {list.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
        {list.length === 0 && <Text style={sharedStyles.bodyText}>No products match this search.</Text>}
      </AnimatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  searchInput: {
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: '#FCFDFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  filterButton: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#FBF6F0',
  },
  filterButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterText: {
    color: '#6A4A28',
    fontWeight: '600',
    fontSize: 12,
  },
  filterTextActive: {
    color: COLORS.white,
  },
});

