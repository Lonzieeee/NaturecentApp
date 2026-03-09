import { useEffect, useRef } from 'react';
import { Animated, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionChip } from '../components/ActionChip';
import { AnimatedCard } from '../components/AnimatedCard';
import { sharedStyles } from '../theme/sharedStyles';
import { COLORS } from '../theme/colors';

export function HomeScreen({ recommendations, profile }) {
  const heroScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroScale, {
          toValue: 1.03,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(heroScale, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [heroScale]);

  const featured = recommendations.slice(0, 4);

  return (
    <ScrollView contentContainerStyle={sharedStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <AnimatedCard index={0} style={[sharedStyles.card, styles.heroCard]}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.eyebrow}>NATURECENT</Text>
            <Text style={styles.heroTitle}>The Secret of Nature, Bottled for You.</Text>
            <Text style={styles.heroText}>
              {profile
                ? 'Your analysis is complete. We matched products to your current skin priorities.'
                : 'By identifying your skin characteristics, we recommend formulations best suited to you.'}
            </Text>
          </View>
          <Animated.View style={[styles.heroImageWrap, { transform: [{ scale: heroScale }] }]}>
            <Image
              source={{
                uri: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/glow-restore.jpeg',
              }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          </Animated.View>
        </View>
      </AnimatedCard>

      <AnimatedCard index={1} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Quick Actions</Text>
        <View style={styles.row}>
          <ActionChip label="Start Analysis" />
          <ActionChip label="Take Quiz" />
          <ActionChip label="Shop Best Sellers" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={2} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Featured Formulations</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredRow}>
          {featured.map((product) => (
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
              <Text style={styles.productName} numberOfLines={1}>
                {product.name}
              </Text>
              <Text style={styles.productConcern} numberOfLines={2}>
                {product.concern || product.description || 'Organic skincare essential'}
              </Text>
              <Text style={styles.productPrice}>{product.price}</Text>
            </View>
          ))}
        </ScrollView>
      </AnimatedCard>

      <AnimatedCard index={3} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Why Choose Naturecent?</Text>
        <View style={styles.benefitRow}>
          <View style={styles.benefitChip}>
            <Text style={styles.benefitTitle}>100% Natural</Text>
          </View>
          <View style={styles.benefitChip}>
            <Text style={styles.benefitTitle}>Sustainable Sourcing</Text>
          </View>
          <View style={styles.benefitChip}>
            <Text style={styles.benefitTitle}>Skin-first Formulations</Text>
          </View>
        </View>
      </AnimatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#EDF7FB',
    borderColor: '#D6ECF4',
  },
  heroTopRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroTextWrap: {
    flex: 1,
  },
  heroImageWrap: {
    width: 98,
    height: 122,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#E6EEF1',
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: '#111111',
    fontWeight: '700',
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#111111',
    lineHeight: 28,
  },
  heroText: {
    marginTop: 8,
    fontSize: 14,
    color: '#2B3A40',
    lineHeight: 20,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featuredRow: {
    gap: 10,
    paddingRight: 6,
  },
  productCard: {
    width: 180,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: '#FCFDFC',
    padding: 10,
  },
  productImage: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    backgroundColor: '#E9ECEA',
  },
  productName: {
    marginTop: 8,
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 14,
  },
  productConcern: {
    marginTop: 4,
    color: COLORS.mutedText,
    fontSize: 12,
    lineHeight: 17,
    minHeight: 34,
  },
  productPrice: {
    marginTop: 7,
    color: '#6A4A28',
    fontWeight: '700',
  },
  benefitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  benefitChip: {
    backgroundColor: '#F7F1E8',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E7D2B4',
  },
  benefitTitle: {
    color: '#6A4A28',
    fontWeight: '600',
    fontSize: 12,
  },
});

