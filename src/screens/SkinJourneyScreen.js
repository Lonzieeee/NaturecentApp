import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AnimatedCard } from '../components/AnimatedCard';
import { buildRecommendations } from '../utils/recommendations';
import { COLORS } from '../theme/colors';
import { sharedStyles } from '../theme/sharedStyles';
import checkoutService from '../services/api/checkoutService';

function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function parsePriceValue(product) {
  if (Number.isFinite(Number(product?.priceNumber))) return Number(product.priceNumber);
  const raw = String(product?.price || '').replace(/[^0-9.]/g, '');
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

function formatKenyaPhoneInput(value = '') {
  const digits = String(value).replace(/\D/g, '').slice(0, 12);
  if (!digits) return '';

  if (digits.startsWith('254')) {
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 6);
    const p3 = digits.slice(6, 9);
    const p4 = digits.slice(9, 12);
    return [p1, p2, p3, p4].filter(Boolean).join(' ');
  }

  if (digits.startsWith('0')) {
    const p1 = digits.slice(0, 4);
    const p2 = digits.slice(4, 7);
    const p3 = digits.slice(7, 10);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }

  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 6);
  const p3 = digits.slice(6, 9);
  const p4 = digits.slice(9, 12);
  return [p1, p2, p3, p4].filter(Boolean).join(' ');
}

function normalizeKenyaPhoneForApi(value = '') {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('1'))) return `254${digits}`;
  return digits;
}

export function SkinJourneyScreen({
  user,
  products,
  analysisProfile,
  onBack,
  onLogout,
  onOpenScan,
  onToggleCheckin,
  checkins,
  streak,
}) {
  const scrollRef = useRef(null);
  const consistencyAnim = useRef(new Animated.Value(0)).current;
  const donePulse = useRef(new Animated.Value(0)).current;
  const snapshotAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const [now, setNow] = useState(() => new Date());
  const [activeTab, setActiveTab] = useState('Home');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [isMonthMenuOpen, setIsMonthMenuOpen] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [shopScreen, setShopScreen] = useState('none');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [shippingForm, setShippingForm] = useState({
    fullName: user?.name || '',
    phone: '',
    city: '',
    area: '',
    notes: '',
  });
  const [shippingErrors, setShippingErrors] = useState({});
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutDebug, setCheckoutDebug] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [hasTriedAutoOpenPayment, setHasTriedAutoOpenPayment] = useState(false);
  const profileForView = analysisProfile || { scores: { glow: 2, clear: 2, baby: 0, bold: 0 } };
  const recommendations = buildRecommendations(profileForView, products).slice(0, 4);
  const oilName = recommendations?.[0]?.name || 'Glow Restore Oil';
  const morningSteps = ['Face wash', oilName, 'Sunscreen'];
  const nightSteps = ['Face wash', oilName, 'Moisturizer'];
  const todayKey = toDateKey(now);
  const todayCheckin = checkins[todayKey] || { morning: {}, night: {} };
  const healthScore = useMemo(() => {
    const total = Object.values(profileForView.scores || {}).reduce((sum, v) => sum + Number(v || 0), 0);
    return Math.min(95, Math.max(45, 40 + total * 5));
  }, [profileForView.scores]);

  const completedMorning = morningSteps.filter((s) => todayCheckin.morning?.[s]).length;
  const completedNight = nightSteps.filter((s) => todayCheckin.night?.[s]).length;
  const completedAll = completedMorning + completedNight;
  const dailyTarget = morningSteps.length + nightSteps.length;
  const monthLabels = useMemo(
    () => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    []
  );
  const weekEntries = useMemo(() => {
    const nowMonth = now.getMonth();
    const nowYear = now.getFullYear();
    const baseDate =
      selectedMonth === nowMonth ? new Date(now) : new Date(nowYear, selectedMonth + 1, 0);
    const entries = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(baseDate);
      date.setDate(baseDate.getDate() - i);
      const key = toDateKey(date);
      const dayData = checkins[key];
      const morningDone = dayData?.morning && Object.values(dayData.morning).every(Boolean);
      const nightDone = dayData?.night && Object.values(dayData.night).every(Boolean);
      entries.push({
        key,
        weekDay: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNumber: date.toLocaleDateString('en-US', { day: '2-digit' }),
        done: Boolean(morningDone && nightDone),
      });
    }
    return entries;
  }, [checkins, now, selectedMonth]);
  const weeklyDoneDays = weekEntries.filter((entry) => entry.done).length;
  const weeklySkipped = Math.max(0, 7 - weeklyDoneDays);
  const streakProgressPercent = Math.min(100, Math.round((streak / 14) * 100));
  const dailyCompletionPercent = Math.round((completedAll / dailyTarget) * 100);
  const consistencyPercent = Math.round(dailyCompletionPercent * 0.6 + streakProgressPercent * 0.4);
  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const todayLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const estimatedDailyMinutes = 6 + Math.round(consistencyPercent / 8) + Math.min(streak, 8);
  const estimatedDailySeconds = ((consistencyPercent % 6) + 1) * 10;
  const avatarUri = user?.avatarUrl || user?.photoURL || '';
  const userInitials = useMemo(() => {
    const base = (user?.name || user?.email || '').trim();
    if (!base) return 'U';
    const words = base.split(/\s+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }, [user?.name, user?.email]);
  const progressWidth = consistencyAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['8%', '100%'],
  });
  const bubbleLeft = consistencyAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '92%'],
  });
  const doneScale = donePulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const selectedEntry =
    weekEntries.find((entry) => entry.key === selectedDateKey) || weekEntries[weekEntries.length - 1];
  const selectedCheckin = selectedEntry
    ? checkins[selectedEntry.key] || { morning: {}, night: {} }
    : { morning: {}, night: {} };
  const selectedMorningMap = selectedCheckin.morning || {};
  const selectedNightMap = selectedCheckin.night || {};
  const selectedMorningItems = morningSteps.map((name) => ({ name, done: !!selectedMorningMap[name] }));
  const selectedNightItems = nightSteps.map((name) => ({ name, done: !!selectedNightMap[name] }));
  const hasRecordedCheckin =
    Object.keys(selectedMorningMap).length > 0 || Object.keys(selectedNightMap).length > 0;
  const selectedCompletedCount =
    selectedMorningItems.filter((item) => item.done).length +
    selectedNightItems.filter((item) => item.done).length;
  const selectedTotalCount = selectedMorningItems.length + selectedNightItems.length;
  const selectedStatusLabel = !hasRecordedCheckin
    ? 'No log'
    : selectedCompletedCount === selectedTotalCount
      ? 'Complete'
      : 'Partial';
  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + parsePriceValue(item.product) * Math.max(0, Number(item.quantity || 0)),
        0
      ),
    [cartItems]
  );
  const cartItemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + Math.max(0, Number(item.quantity || 0)), 0),
    [cartItems]
  );
  const upsellProducts = useMemo(
    () =>
      recommendations
        .filter((product) => product?.id && product.id !== selectedProduct?.id)
        .slice(0, 3),
    [recommendations, selectedProduct?.id]
  );

  useEffect(() => {
    setShippingForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.name || '',
    }));
  }, [user?.name]);

  useEffect(() => {
    Animated.timing(consistencyAnim, {
      toValue: consistencyPercent,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [consistencyPercent, consistencyAnim]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(donePulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(donePulse, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, [donePulse]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selectedMonth > now.getMonth()) {
      setSelectedMonth(now.getMonth());
    }
  }, [now, selectedMonth]);

  useEffect(() => {
    if (activeTab !== 'Home') return;
    snapshotAnims.forEach((anim) => anim.setValue(0));
    Animated.stagger(
      90,
      snapshotAnims.map((anim) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        })
      )
    ).start();
  }, [activeTab, snapshotAnims]);

  useEffect(() => {
    if (!weekEntries.some((entry) => entry.key === selectedDateKey) && weekEntries.length > 0) {
      setSelectedDateKey(weekEntries[weekEntries.length - 1].key);
    }
  }, [selectedDateKey, weekEntries]);

  function handlePlanPress() {
    setActiveTab('Plan');
    scrollRef.current?.scrollToEnd({ animated: true });
  }

  function handleContinueTodayPress() {
    setSelectedMonth(now.getMonth());
    setSelectedDateKey(todayKey);
    setIsMonthMenuOpen(false);
    setActiveTab('Plan');
  }

  function handlePlanStepToggle(period, step) {
    if (!selectedEntry) return;
    onToggleCheckin?.(period, step, selectedEntry.key);
  }

  function openProductWorkflow(product) {
    setSelectedProduct(product);
    setShopScreen('product');
  }

  function closeProductScreen() {
    setShopScreen('none');
    setSelectedProduct(null);
  }

  function handleAddSelectedProductToCart() {
    if (!selectedProduct) return;
    addProductToCart(selectedProduct);
    setShopScreen('upsell');
  }

  function addProductToCart(product) {
    if (!product?.id) return;
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex >= 0) {
        return prev.map((item, index) =>
          index === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function handleAddUpsellProduct(product) {
    addProductToCart(product);
  }

  function handleCartQtyChange(productId, delta) {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleCartBack() {
    if (selectedProduct) {
      setShopScreen('upsell');
      return;
    }
    setShopScreen('none');
  }

  function handleProceedToShipping() {
    setCheckoutError('');
    setCheckoutDebug('');
    setCheckoutSuccess('');
    setShippingErrors({});
    setShopScreen('shipping');
  }

  function updateShippingField(field, value) {
    const nextValue = field === 'phone' ? formatKenyaPhoneInput(value) : value;
    setShippingForm((prev) => ({ ...prev, [field]: nextValue }));
    setShippingErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateShippingForm() {
    const nextErrors = {};
    const fullName = shippingForm.fullName.trim();
    const normalizedPhone = normalizeKenyaPhoneForApi(shippingForm.phone);
    const city = shippingForm.city.trim();
    if (!fullName) nextErrors.fullName = 'Full name is required.';
    if (!normalizedPhone) nextErrors.phone = 'Phone number is required.';
    else if (!/^254[17]\d{8}$/.test(normalizedPhone)) {
      nextErrors.phone = 'Use a valid Kenya phone number.';
    }
    if (!city) nextErrors.city = 'City / Town is required.';
    setShippingErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function sanitizeCheckoutUrl(rawUrl = '') {
    const value = String(rawUrl || '').trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith('//')) return `https:${value}`;
    if (/^www\./i.test(value)) return `https://${value}`;
    return value;
  }

  async function openPaymentUrl(rawUrl, options = {}) {
    const { silent = false } = options;
    const normalizedUrl = sanitizeCheckoutUrl(rawUrl);
    if (!normalizedUrl) return false;
    try {
      const canOpen = await Linking.canOpenURL(normalizedUrl);
      if (!canOpen) {
        if (!silent) setCheckoutError('Payment link is invalid. Please tap Pay now to retry.');
        return false;
      }
      await Linking.openURL(normalizedUrl);
      return true;
    } catch {
      if (!silent) setCheckoutError('Could not open payment page automatically. Please tap Pay now.');
      return false;
    }
  }

  async function handleCheckoutSubmit() {
    if (cartItemCount === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }
    if (!validateShippingForm()) {
      setCheckoutError('Please fix the highlighted delivery fields.');
      return;
    }

    setCheckoutSubmitting(true);
    setCheckoutError('');
    setCheckoutDebug('');
    setCheckoutSuccess('');
    setCheckoutUrl('');
    setHasTriedAutoOpenPayment(false);
    try {
      const result = await checkoutService.createCheckoutSession({
        user,
        cartItems,
        shippingAddress: {
          ...shippingForm,
          phone: normalizeKenyaPhoneForApi(shippingForm.phone),
        },
      });
      const successText = result?.orderId
        ? `Order created successfully. Order ID: ${result.orderId}`
        : 'Order created successfully.';
      const paymentUrl = sanitizeCheckoutUrl(result?.checkoutUrl || '');
      setCheckoutSuccess(successText);
      setCheckoutUrl(paymentUrl);
      setShopScreen('checkout-success');
    } catch (error) {
      setCheckoutError(error?.message || 'Checkout failed. Please try again.');
      if (error?.debug) {
        setCheckoutDebug(JSON.stringify(error.debug, null, 2));
      }
    } finally {
      setCheckoutSubmitting(false);
    }
  }

  function clearShoppingFlow() {
    checkoutService.clearCheckoutContext(user).catch(() => {
      // Non-blocking: local reset continues even if key cleanup fails.
    });
    setSelectedProduct(null);
    setCartItems([]);
    setShippingForm({
      fullName: user?.name || '',
      phone: '',
      city: '',
      area: '',
      notes: '',
    });
    setShippingErrors({});
    setCheckoutError('');
    setCheckoutDebug('');
    setCheckoutSuccess('');
    setCheckoutUrl('');
    setHasTriedAutoOpenPayment(false);
    setShopScreen('none');
  }

  useEffect(() => {
    if (shopScreen !== 'checkout-success' || !checkoutUrl || hasTriedAutoOpenPayment) return;
    setHasTriedAutoOpenPayment(true);
    const timeout = setTimeout(() => {
      openPaymentUrl(checkoutUrl, { silent: false });
    }, 250);
    return () => clearTimeout(timeout);
  }, [shopScreen, checkoutUrl, hasTriedAutoOpenPayment]);

  return (
    <View style={styles.screenWrap}>
      {shopScreen === 'product' && selectedProduct ? (
        <ScrollView
          contentContainerStyle={[sharedStyles.scrollContent, styles.shopScreenContent]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.shopTopRow}>
            <Pressable onPress={closeProductScreen} style={styles.shopBackCircle}>
              <Text style={styles.shopBackText}>←</Text>
            </Pressable>
            <Pressable onPress={() => setShopScreen('cart')} style={[styles.shopBackCircle, styles.cartIconWrap]}>
              <Text style={styles.shopBackText}>🛒</Text>
              {cartItemCount > 0 && (
                <View style={styles.cartCountBadge}>
                  <Text style={styles.cartCountBadgeText}>{cartItemCount > 99 ? '99+' : cartItemCount}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <View style={styles.shopHeroCard}>
            <Image
              source={{
                uri:
                  selectedProduct.image ||
                  'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/clearbloom.webp',
              }}
              style={styles.shopHeroImage}
              resizeMode="contain"
            />
            <View style={styles.shopImageDots}>
              <View style={[styles.shopDot, styles.shopDotActive]} />
              <View style={styles.shopDot} />
              <View style={styles.shopDot} />
            </View>
          </View>

          <View style={styles.shopInfoCard}>
            <Text style={styles.shopProductName}>{selectedProduct.name}</Text>
            <Text style={styles.shopProductSubtitle}>{selectedProduct.concern || 'Daily skin support'}</Text>
            <Text style={styles.shopProductPrice}>{selectedProduct.price}</Text>
            <Text style={styles.shopProductDesc}>
              {selectedProduct.description || 'Nature-powered formula curated to support your skin goals.'}
            </Text>
          </View>

          <Pressable style={styles.shopAddButton} onPress={handleAddSelectedProductToCart}>
            <Text style={styles.shopAddButtonText}>Add to cart</Text>
          </Pressable>
        </ScrollView>
      ) : shopScreen === 'upsell' ? (
        <View style={styles.cartScreenWrap}>
          <View style={styles.cartTopRow}>
            <Pressable onPress={() => setShopScreen('product')} style={styles.shopBackCircle}>
              <Text style={styles.shopBackText}>←</Text>
            </Pressable>
            <Text style={styles.cartTitle}>You may also like</Text>
            <Pressable onPress={() => setShopScreen('cart')} style={[styles.shopBackCircle, styles.cartIconWrap]}>
              <Text style={styles.shopBackText}>🛒</Text>
              {cartItemCount > 0 && (
                <View style={styles.cartCountBadge}>
                  <Text style={styles.cartCountBadgeText}>{cartItemCount > 99 ? '99+' : cartItemCount}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <Text style={styles.upsellSubtext}>
            Add a few extras before checkout, just like a quick combo add-on.
          </Text>
          <View style={styles.upsellHighlightCard}>
            <Text style={styles.upsellHighlightLabel}>Frequently bought together</Text>
            <Text style={styles.upsellHighlightValue}>
              {`Current bag: ${cartItems.reduce((sum, item) => sum + item.quantity, 0)} item(s)`}
            </Text>
          </View>

          <ScrollView contentContainerStyle={styles.cartListContent} showsVerticalScrollIndicator={false}>
            {upsellProducts.length === 0 ? (
              <View style={styles.cartEmptyCard}>
                <Text style={styles.cartEmptyTitle}>All recommended products are already in your cart.</Text>
              </View>
            ) : (
              upsellProducts.map((product) => (
                <View key={`up-${product.id}`} style={styles.upsellItemCard}>
                  {(() => {
                    const isAdded = cartItems.some((item) => item.product.id === product.id);
                    return (
                      <>
                  <Image
                    source={{
                      uri:
                        product.image ||
                        'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/clearbloom.webp',
                    }}
                    style={styles.upsellItemImage}
                  />
                  <View style={styles.upsellItemInfo}>
                    <Text style={styles.upsellComboTag}>Best with your selection</Text>
                    <Text style={styles.cartItemName} numberOfLines={1}>{product.name}</Text>
                    <Text style={styles.cartItemSub} numberOfLines={1}>
                      {product.concern || 'Skin support'}
                    </Text>
                    <Text style={styles.cartItemPrice}>{product.price}</Text>
                  </View>
                  <Pressable
                    style={[styles.upsellAddBtn, isAdded && styles.upsellAddBtnAdded]}
                    onPress={() => handleAddUpsellProduct(product)}
                    disabled={isAdded}
                  >
                    <Text style={[styles.upsellAddBtnText, isAdded && styles.upsellAddBtnTextAdded]}>
                      {isAdded ? 'Added ✓' : 'Add'}
                    </Text>
                  </Pressable>
                      </>
                    );
                  })()}
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.upsellActionRow}>
            <Pressable style={styles.upsellSkipBtn} onPress={() => setShopScreen('cart')}>
              <Text style={styles.upsellSkipBtnText}>No thanks</Text>
            </Pressable>
            <Pressable style={[styles.shopAddButton, styles.upsellContinueBtn]} onPress={() => setShopScreen('cart')}>
              <Text style={styles.shopAddButtonText}>Continue to cart</Text>
            </Pressable>
          </View>
        </View>
      ) : shopScreen === 'cart' ? (
        <View style={styles.cartScreenWrap}>
          <View style={styles.cartTopRow}>
            <Pressable onPress={handleCartBack} style={styles.shopBackCircle}>
              <Text style={styles.shopBackText}>←</Text>
            </Pressable>
            <Text style={styles.cartTitle}>Shopping cart</Text>
            <View style={[styles.shopBackCircle, styles.cartIconWrap]}>
              <Text style={styles.shopBackText}>🛒</Text>
              {cartItemCount > 0 && (
                <View style={styles.cartCountBadge}>
                  <Text style={styles.cartCountBadgeText}>{cartItemCount > 99 ? '99+' : cartItemCount}</Text>
                </View>
              )}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.cartListContent} showsVerticalScrollIndicator={false}>
            {cartItems.length === 0 ? (
              <View style={styles.cartEmptyCard}>
                <Text style={styles.cartEmptyTitle}>Your cart is empty</Text>
                <Text style={styles.cartEmptySub}>Tap a product from For You to add it here.</Text>
              </View>
            ) : (
              cartItems.map((item) => (
                <View key={`cart-${item.product.id}`} style={styles.cartItemCard}>
                  <Image
                    source={{
                      uri:
                        item.product.image ||
                        'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/clearbloom.webp',
                    }}
                    style={styles.cartItemImage}
                  />
                  <View style={styles.cartItemInfo}>
                    <Text style={styles.cartItemName} numberOfLines={1}>{item.product.name}</Text>
                    <Text style={styles.cartItemSub} numberOfLines={1}>
                      {item.product.concern || 'Naturecent skincare'}
                    </Text>
                    <Text style={styles.cartItemPrice}>{item.product.price}</Text>
                  </View>
                  <View style={styles.cartQtyControls}>
                    <Pressable
                      style={styles.cartQtyBtn}
                      onPress={() => handleCartQtyChange(item.product.id, 1)}
                    >
                      <Text style={styles.cartQtyBtnText}>+</Text>
                    </Pressable>
                    <Text style={styles.cartQtyValue}>{item.quantity}</Text>
                    <Pressable
                      style={styles.cartQtyBtn}
                      onPress={() => handleCartQtyChange(item.product.id, -1)}
                    >
                      <Text style={styles.cartQtyBtnText}>−</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.cartSummaryCard}>
            <View style={styles.cartSummaryRow}>
              <Text style={styles.cartSummaryLabel}>Shipping</Text>
              <Text style={styles.cartSummaryValue}>Free</Text>
            </View>
            <View style={styles.cartSummaryRow}>
              <Text style={styles.cartSummaryLabel}>Subtotal</Text>
              <Text style={styles.cartSummaryValue}>{`KES ${cartSubtotal.toLocaleString('en-KE')}`}</Text>
            </View>
            {!!checkoutError && <Text style={styles.checkoutErrorText}>{checkoutError}</Text>}
            <Pressable style={styles.shopAddButton} onPress={handleProceedToShipping}>
              <Text style={styles.shopAddButtonText}>Proceed to checkout</Text>
            </Pressable>
          </View>
        </View>
      ) : shopScreen === 'shipping' ? (
        <View style={styles.cartScreenWrap}>
          <View style={styles.cartTopRow}>
            <Pressable onPress={() => setShopScreen('cart')} style={styles.shopBackCircle}>
              <Text style={styles.shopBackText}>←</Text>
            </Pressable>
            <Text style={styles.cartTitle}>Delivery details</Text>
            <View style={[styles.shopBackCircle, styles.cartIconWrap]}>
              <Text style={styles.shopBackText}>🛒</Text>
              {cartItemCount > 0 && (
                <View style={styles.cartCountBadge}>
                  <Text style={styles.cartCountBadgeText}>{cartItemCount > 99 ? '99+' : cartItemCount}</Text>
                </View>
              )}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.cartListContent} showsVerticalScrollIndicator={false}>
            <View style={styles.shippingIntroCard}>
              <Text style={styles.shippingIntroEyebrow}>Checkout Step 1 of 2</Text>
              <Text style={styles.shippingIntroTitle}>Delivery Details</Text>
              <Text style={styles.shippingIntroSub}>
                Add your contact and delivery location so we can process your order smoothly.
              </Text>
            </View>

            <View style={styles.shippingCard}>
              <Text style={styles.shippingTitle}>Contact information</Text>
              <View style={styles.shippingFieldLabelRow}>
                <Text style={styles.shippingFieldIcon}>👤</Text>
                <Text style={styles.shippingFieldLabel}>Full name</Text>
              </View>
              <TextInput
                style={[styles.shippingInput, shippingErrors.fullName && styles.shippingInputError]}
                value={shippingForm.fullName}
                onChangeText={(text) => updateShippingField('fullName', text)}
                placeholder="Full name"
                placeholderTextColor="#9DA6AE"
              />
              {!!shippingErrors.fullName && <Text style={styles.shippingFieldErrorText}>{shippingErrors.fullName}</Text>}
              <View style={styles.shippingFieldLabelRow}>
                <Text style={styles.shippingFieldIcon}>📞</Text>
                <Text style={styles.shippingFieldLabel}>Phone number</Text>
              </View>
              <TextInput
                style={[styles.shippingInput, shippingErrors.phone && styles.shippingInputError]}
                value={shippingForm.phone}
                onChangeText={(text) => updateShippingField('phone', text)}
                placeholder="Phone number"
                keyboardType="phone-pad"
                placeholderTextColor="#9DA6AE"
              />
              {!!shippingErrors.phone && <Text style={styles.shippingFieldErrorText}>{shippingErrors.phone}</Text>}
              <Text style={styles.shippingSectionLabel}>Delivery location</Text>
              <View style={styles.shippingRow}>
                <View style={styles.shippingCol}>
                  <View style={styles.shippingFieldLabelRow}>
                    <Text style={styles.shippingFieldIcon}>📍</Text>
                    <Text style={styles.shippingFieldLabel}>City / Town</Text>
                  </View>
                  <TextInput
                    style={[styles.shippingInput, shippingErrors.city && styles.shippingInputError]}
                    value={shippingForm.city}
                    onChangeText={(text) => updateShippingField('city', text)}
                    placeholder="e.g Nairobi"
                    placeholderTextColor="#9DA6AE"
                  />
                  {!!shippingErrors.city && <Text style={styles.shippingFieldErrorText}>{shippingErrors.city}</Text>}
                </View>
                <View style={styles.shippingCol}>
                  <View style={styles.shippingFieldLabelRow}>
                    <Text style={styles.shippingFieldIcon}>🏠</Text>
                    <Text style={styles.shippingFieldLabel}>Area / Estate</Text>
                  </View>
                  <TextInput
                    style={styles.shippingInput}
                    value={shippingForm.area}
                    onChangeText={(text) => updateShippingField('area', text)}
                    placeholder="Optional"
                    placeholderTextColor="#9DA6AE"
                  />
                </View>
              </View>
              <View style={styles.shippingFieldLabelRow}>
                <Text style={styles.shippingFieldIcon}>📝</Text>
                <Text style={styles.shippingFieldLabel}>Delivery notes</Text>
              </View>
              <TextInput
                style={[styles.shippingInput, styles.shippingInputNotes]}
                value={shippingForm.notes}
                onChangeText={(text) => updateShippingField('notes', text)}
                placeholder="Delivery notes (optional)"
                multiline
                placeholderTextColor="#9DA6AE"
              />
            </View>

            <View style={styles.shippingOrderSummaryCard}>
              <Text style={styles.shippingOrderSummaryTitle}>Order summary</Text>
              {cartItems.map((item) => (
                <View key={`ship-item-${item.product.id}`} style={styles.shippingItemRow}>
                  <Image
                    source={{
                      uri:
                        item.product.image ||
                        'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/clearbloom.webp',
                    }}
                    style={styles.shippingItemImage}
                  />
                  <View style={styles.shippingItemMeta}>
                    <Text style={styles.shippingItemName} numberOfLines={1}>
                      {item.product.name}
                    </Text>
                    <Text style={styles.shippingItemQty}>{`Qty ${item.quantity}`}</Text>
                  </View>
                  <Text style={styles.shippingItemPrice}>{item.product.price}</Text>
                </View>
              ))}
              <View style={styles.cartSummaryRow}>
                <Text style={styles.cartSummaryLabel}>Items</Text>
                <Text style={styles.cartSummaryValue}>{`${cartItemCount} item(s)`}</Text>
              </View>
              <View style={styles.cartSummaryRow}>
                <Text style={styles.cartSummaryLabel}>Shipping</Text>
                <Text style={styles.cartSummaryValue}>Free</Text>
              </View>
              <View style={styles.cartSummaryRow}>
                <Text style={styles.cartSummaryLabel}>Subtotal</Text>
                <Text style={styles.cartSummaryValue}>{`KES ${cartSubtotal.toLocaleString('en-KE')}`}</Text>
              </View>
            </View>
          </ScrollView>

          {!!checkoutError && <Text style={styles.checkoutErrorText}>{checkoutError}</Text>}
          {!!checkoutDebug && (
            <View style={styles.checkoutDebugCard}>
              <Text style={styles.checkoutDebugTitle}>Debug details</Text>
              <Text style={styles.checkoutDebugText}>{checkoutDebug}</Text>
            </View>
          )}
          <Pressable
            style={[styles.checkoutPrimaryBtn, checkoutSubmitting && styles.checkoutBtnDisabled]}
            onPress={handleCheckoutSubmit}
            disabled={checkoutSubmitting}
          >
            <Text style={styles.checkoutPrimaryBtnText}>
              {checkoutSubmitting ? 'Submitting order...' : 'Proceed to payment'}
            </Text>
          </Pressable>
        </View>
      ) : shopScreen === 'checkout-success' ? (
        <View style={styles.cartScreenWrap}>
          <View style={styles.checkoutSuccessCard}>
            <Text style={styles.checkoutSuccessTitle}>Order created 🎉</Text>
            <Text style={styles.checkoutSuccessText}>
              {checkoutSuccess || 'We have successfully created your checkout.'}
            </Text>
            <Text style={styles.checkoutSuccessText}>
              {checkoutUrl
                ? 'Continue to payment and choose your payment method.'
                : 'Order created, but payment link is not available yet. Please contact support or retry.'}
            </Text>
            {!!checkoutError && <Text style={styles.checkoutErrorText}>{checkoutError}</Text>}
            {!!checkoutUrl && (
              <Pressable
                style={styles.checkoutPrimaryBtn}
                onPress={() => {
                  openPaymentUrl(checkoutUrl, { silent: false });
                }}
              >
                <Text style={styles.checkoutPrimaryBtnText}>Pay now</Text>
              </Pressable>
            )}
            <Pressable style={styles.shopAddButton} onPress={clearShoppingFlow}>
              <Text style={styles.shopAddButtonText}>Back to Home</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
      {activeTab === 'Home' && (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[sharedStyles.scrollContent, { paddingTop: 30, paddingBottom: 96 }]}
          showsVerticalScrollIndicator={false}
        >
        <AnimatedCard index={0} style={[sharedStyles.card, styles.heroCard]}>
        <View style={styles.topActions}>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>‹ Back</Text>
          </Pressable>
          <Pressable onPress={onLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>
        <Image
          source={{ uri: 'https://pub-4f2f828d8afd481c97de7c6bd410724a.r2.dev/logotrial.png' }}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.welcomeText}>{`${greeting}, ${user.name}`}</Text>
        <Text style={styles.heroSubtext}>Your skin journey starts here.</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{`Streak: ${streak} day${streak === 1 ? '' : 's'}`}</Text>
        </View>
        </AnimatedCard>

        <AnimatedCard index={1} style={[sharedStyles.card, styles.analysisCard]}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>Your Skin Health</Text>
          <Pressable style={styles.scanButton} onPress={onOpenScan}>
            <Text style={styles.scanButtonText}>Open Scan</Text>
          </Pressable>
        </View>
        <View style={styles.healthRow}>
          <View>
            <Text style={styles.healthPercent}>{`${healthScore}%`}</Text>
            <Text style={styles.healthHint}>Based on your latest analysis</Text>
          </View>
          <View style={styles.healthRing}>
            <Text style={styles.healthRingText}>Skin</Text>
          </View>
        </View>
        </AnimatedCard>

        <AnimatedCard index={2} style={[sharedStyles.card, styles.snapshotCard]}>
        <View style={styles.snapshotHeader}>
          <View>
            <Text style={styles.snapshotTitle}>Today Snapshot</Text>
            <Text style={styles.snapshotDate}>{todayLabel}</Text>
          </View>
          <View style={styles.snapshotRing}>
            <Text style={styles.snapshotRingValue}>{`${dailyCompletionPercent}%`}</Text>
            <Text style={styles.snapshotRingHint}>Today</Text>
          </View>
        </View>
        <View style={styles.snapshotStatsRow}>
          <Animated.View
            style={[
              styles.snapshotStatChip,
              {
                opacity: snapshotAnims[0],
                transform: [
                  {
                    translateY: snapshotAnims[0].interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.snapshotStatLabel}>Skin score</Text>
            <Text style={styles.snapshotStatValue}>{healthScore}</Text>
          </Animated.View>
          <Animated.View
            style={[
              styles.snapshotStatChip,
              {
                opacity: snapshotAnims[1],
                transform: [
                  {
                    translateY: snapshotAnims[1].interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.snapshotStatLabel}>Routine done</Text>
            <Text style={styles.snapshotStatValue}>{`${completedAll}/${dailyTarget}`}</Text>
          </Animated.View>
          <Animated.View
            style={[
              styles.snapshotStatChip,
              {
                opacity: snapshotAnims[2],
                transform: [
                  {
                    translateY: snapshotAnims[2].interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.snapshotStatLabel}>Consistency</Text>
            <Text style={styles.snapshotStatValue}>{`${consistencyPercent}%`}</Text>
          </Animated.View>
        </View>
        <Pressable style={styles.continueBtn} onPress={handleContinueTodayPress}>
          <Text style={styles.continueBtnText}>{"Continue today's plan"}</Text>
        </Pressable>
        </AnimatedCard>

        <AnimatedCard index={3} style={sharedStyles.card}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>{"Today's Routine Preview"}</Text>
          <Pressable onPress={handleContinueTodayPress}>
            <Text style={styles.readMore}>{'View full plan >'}</Text>
          </Pressable>
        </View>
        <View style={styles.previewRow}>
          <View style={styles.previewPill}>
            <Text style={styles.previewPillTitle}>Morning</Text>
            <Text style={styles.previewPillMeta}>{`${completedMorning}/${morningSteps.length} done`}</Text>
          </View>
          <View style={styles.previewPill}>
            <Text style={styles.previewPillTitle}>Night</Text>
            <Text style={styles.previewPillMeta}>{`${completedNight}/${nightSteps.length} done`}</Text>
          </View>
        </View>
        </AnimatedCard>

        <AnimatedCard index={4} style={sharedStyles.card}>
        <View style={styles.rowBetween}>
          <Text style={sharedStyles.sectionTitle}>For You</Text>
          <Text style={styles.readMore}>{'Read more >'}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>
          {recommendations.map((product, index) => (
            <Pressable
              key={`${product.id}-${index}`}
              style={styles.productCard}
              onPress={() => openProductWorkflow(product)}
            >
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
              <Text style={styles.productPrice}>{product.price}</Text>
              <Text style={styles.productTapHint}>Tap to view workflow</Text>
            </Pressable>
          ))}
        </ScrollView>
        </AnimatedCard>

        </ScrollView>
      )}

      {activeTab === 'Plan' && (
        <ScrollView
          contentContainerStyle={[sharedStyles.scrollContent, styles.planScreenContent, { paddingTop: 30 }]}
          showsVerticalScrollIndicator={false}
        >
          <AnimatedCard index={0} style={styles.planShell}>
            <View style={styles.planTopRow}>
              <Pressable onPress={onBack} style={styles.planBackCircle}>
                <Text style={styles.planBackText}>‹</Text>
              </Pressable>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.planAvatar} />
              ) : (
                <View style={styles.planAvatarFallback}>
                  <Text style={styles.planAvatarInitials}>{userInitials}</Text>
                </View>
              )}
            </View>

            <View style={styles.planHeaderRow}>
              <Text style={styles.planTitle}>Are you consistent with skincare?</Text>
              <Pressable style={styles.monthChip} onPress={() => setIsMonthMenuOpen((v) => !v)}>
                <Text style={styles.monthChipText}>{`${monthLabels[selectedMonth]} ▾`}</Text>
              </Pressable>
            </View>
            {isMonthMenuOpen && (
              <View style={styles.monthMenu}>
                {monthLabels.map((label, monthIndex) => {
                  const disabled = monthIndex > now.getMonth();
                  const selected = monthIndex === selectedMonth;
                  return (
                    <Pressable
                      key={`mo-${label}`}
                      disabled={disabled}
                      onPress={() => {
                        setSelectedMonth(monthIndex);
                        setIsMonthMenuOpen(false);
                      }}
                      style={[
                        styles.monthMenuItem,
                        selected && styles.monthMenuItemSelected,
                        disabled && styles.monthMenuItemDisabled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.monthMenuText,
                          selected && styles.monthMenuTextSelected,
                          disabled && styles.monthMenuTextDisabled,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <View style={styles.calendarWeekdayRow}>
              {weekEntries.map((entry) => (
                <Text key={`w-${entry.key}`} style={styles.calendarWeekday}>
                  {entry.weekDay}
                </Text>
              ))}
            </View>
            <View style={styles.calendarDateRow}>
              {weekEntries.map((entry) => (
                <Pressable key={`d-${entry.key}`} onPress={() => setSelectedDateKey(entry.key)}>
                  <Animated.View
                    style={[
                      styles.dateCircle,
                      entry.done && styles.dateCircleActive,
                      entry.key === selectedDateKey && styles.dateCircleSelected,
                      entry.done && { transform: [{ scale: doneScale }] },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dateText,
                        entry.done && styles.dateTextActive,
                        entry.key === selectedDateKey && styles.dateTextSelected,
                      ]}
                    >
                      {entry.dayNumber}
                    </Text>
                  </Animated.View>
                </Pressable>
              ))}
            </View>

            <View style={styles.planRoutineCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.planRoutineTitle}>
                  {`Routine on ${selectedEntry?.weekDay || ''} ${selectedEntry?.dayNumber || ''}`}
                </Text>
                <View style={styles.planRoutineHeaderRight}>
                  <Text
                    style={[
                      styles.planRoutineStatus,
                      selectedStatusLabel === 'Complete' && styles.planRoutineStatusComplete,
                      selectedStatusLabel === 'No log' && styles.planRoutineStatusEmpty,
                    ]}
                  >
                    {selectedStatusLabel}
                  </Text>
                  <Text style={styles.planRoutineCount}>{`${selectedCompletedCount}/${selectedTotalCount}`}</Text>
                </View>
              </View>
              {!hasRecordedCheckin && (
                <Text style={styles.planRoutineEmptyText}>
                  No check-in recorded for this date yet.
                </Text>
              )}
              <View style={styles.planRoutineColumns}>
                <View style={styles.planRoutineColumn}>
                  <Text style={styles.planRoutineLabel}>Morning</Text>
                  {selectedMorningItems.map((item) => (
                    <Pressable
                      key={`pm-${item.name}`}
                      style={[styles.planStepRow, item.done && styles.planStepRowDone]}
                      onPress={() => handlePlanStepToggle('morning', item.name)}
                    >
                      <View style={styles.planStepMain}>
                        <View style={[styles.planStepCheck, item.done && styles.planStepCheckDone]}>
                          <Text style={[styles.planStepCheckText, item.done && styles.planStepCheckTextDone]}>
                            {item.done ? '✓' : '○'}
                          </Text>
                        </View>
                        <Text style={styles.planStepText} numberOfLines={1}>{item.name}</Text>
                      </View>
                      <Text style={[styles.planStepStatePill, item.done && styles.planStepStatePillDone]}>
                        {item.done ? 'Done' : hasRecordedCheckin ? 'Missed' : 'Pending'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.planRoutineColumn}>
                  <Text style={styles.planRoutineLabel}>Night</Text>
                  {selectedNightItems.map((item) => (
                    <Pressable
                      key={`pn-${item.name}`}
                      style={[styles.planStepRow, item.done && styles.planStepRowDone]}
                      onPress={() => handlePlanStepToggle('night', item.name)}
                    >
                      <View style={styles.planStepMain}>
                        <View style={[styles.planStepCheck, item.done && styles.planStepCheckDone]}>
                          <Text style={[styles.planStepCheckText, item.done && styles.planStepCheckTextDone]}>
                            {item.done ? '✓' : '○'}
                          </Text>
                        </View>
                        <Text style={styles.planStepText} numberOfLines={1}>{item.name}</Text>
                      </View>
                      <Text style={[styles.planStepStatePill, item.done && styles.planStepStatePillDone]}>
                        {item.done ? 'Done' : hasRecordedCheckin ? 'Missed' : 'Pending'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.consistencyCard}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.consistencyTitle}>Routine Consistency</Text>
                  <Text style={styles.consistencySub}>
                    {`Consistency improves skin balance by ${consistencyPercent}%`}
                  </Text>
                </View>
                <View style={styles.refreshCircle}>
                  <Text style={styles.refreshText}>↻</Text>
                </View>
              </View>

              <View style={styles.progressScaleRow}>
                <Text style={styles.progressScaleLabel}>0%</Text>
                <Text style={styles.progressScaleLabel}>50%</Text>
                <Text style={styles.progressScaleLabel}>100%</Text>
              </View>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                <Animated.View style={[styles.progressBubble, { left: bubbleLeft }]}>
                  <Text style={styles.progressBubbleText}>{consistencyPercent}</Text>
                </Animated.View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statCardPrimary}>
                  <Text style={styles.statTitle}>Daily Time</Text>
                  <Text style={styles.statValue}>{`${estimatedDailyMinutes}m ${estimatedDailySeconds}s`}</Text>
                  <Text style={styles.statHint}>{`Best streak: ${streak} day${streak === 1 ? '' : 's'}`}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statTitle}>Days Skipped</Text>
                  <Text style={styles.statValue}>{`${weeklySkipped} total`}</Text>
                  <Text style={styles.statHint}>{`This week: ${weeklySkipped} day${weeklySkipped === 1 ? '' : 's'}`}</Text>
                </View>
              </View>
            </View>
          </AnimatedCard>
        </ScrollView>
      )}

      <View style={styles.bottomNav}>
        <Pressable style={styles.navItem} onPress={() => setActiveTab('Home')}>
          <Text style={[styles.navIcon, activeTab === 'Home' && styles.navIconActive]}>⌂</Text>
          <Text style={[styles.navLabel, activeTab === 'Home' && styles.navLabelActive]}>Home</Text>
        </Pressable>
        <Pressable
          style={styles.navCenterButton}
          onPress={() => {
            setActiveTab('Scan');
            onOpenScan();
          }}
        >
          <Text style={styles.navCenterText}>+</Text>
        </Pressable>
        <Pressable style={styles.navItem} onPress={handlePlanPress}>
          <Text style={[styles.navIcon, activeTab === 'Plan' && styles.navIconActive]}>◫</Text>
          <Text style={[styles.navLabel, activeTab === 'Plan' && styles.navLabelActive]}>Plan</Text>
        </Pressable>
      </View>
      </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrap: {
    flex: 1,
  },
  heroCard: {
    backgroundColor: '#EDF7FB',
    borderColor: '#D6ECF4',
  },
  topActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  backButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EE866F',
    backgroundColor: '#FCE9E4',
  },
  backButtonText: {
    color: '#EE866F',
    fontWeight: '700',
    fontSize: 11,
  },
  logoutButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EE866F',
  },
  logoutText: {
    color: '#EE866F',
    fontWeight: '700',
    fontSize: 11,
  },
  logo: {
    width: 140,
    height: 40,
    marginBottom: 6,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  heroSubtext: {
    marginTop: 6,
    color: COLORS.mutedText,
    lineHeight: 20,
  },
  badge: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#F7F1E8',
  },
  badgeText: {
    color: '#6A4A28',
    fontWeight: '700',
    fontSize: 12,
  },
  analysisCard: {
    borderColor: '#EEDFD0',
  },
  snapshotCard: {
    borderColor: '#E5D8EA',
    backgroundColor: '#FCF8FD',
  },
  snapshotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  snapshotTitle: {
    color: '#1F2327',
    fontSize: 18,
    fontWeight: '700',
  },
  snapshotDate: {
    marginTop: 3,
    color: '#7A838D',
    fontSize: 12,
  },
  snapshotRing: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 7,
    borderColor: '#E6CDEE',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapshotRingValue: {
    color: '#613A6B',
    fontSize: 15,
    fontWeight: '700',
  },
  snapshotRingHint: {
    color: '#8D7994',
    fontSize: 10,
    fontWeight: '600',
  },
  snapshotStatsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  snapshotStatChip: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7DBEB',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  snapshotStatLabel: {
    color: '#7D8690',
    fontSize: 11,
    fontWeight: '600',
  },
  snapshotStatValue: {
    marginTop: 4,
    color: '#1F2327',
    fontSize: 14,
    fontWeight: '700',
  },
  continueBtn: {
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: '#7E4585',
    paddingVertical: 11,
    alignItems: 'center',
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressText: {
    marginTop: 2,
    color: '#8A939C',
    fontSize: 12,
    fontWeight: '600',
  },
  healthRow: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthPercent: {
    fontSize: 44,
    lineHeight: 48,
    color: COLORS.text,
    fontWeight: '700',
  },
  healthHint: {
    marginTop: 2,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  healthRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 8,
    borderColor: '#F1C94A',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8E9',
  },
  healthRingText: {
    color: '#8E6A1B',
    fontWeight: '700',
    fontSize: 11,
  },
  scanButton: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#EE866F',
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  readMore: {
    color: '#9AA3AD',
    fontSize: 12,
    fontWeight: '600',
  },
  previewRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  previewPill: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7EAEE',
    backgroundColor: '#FBFCFD',
    padding: 10,
  },
  previewPillTitle: {
    color: '#333B43',
    fontSize: 13,
    fontWeight: '700',
  },
  previewPillMeta: {
    marginTop: 4,
    color: '#7A838D',
    fontSize: 12,
    fontWeight: '600',
  },
  productRow: {
    gap: 10,
    paddingRight: 8,
  },
  productCard: {
    width: 150,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4E7E6',
    backgroundColor: '#FCFDFC',
    padding: 8,
  },
  productImage: {
    width: '100%',
    height: 115,
    borderRadius: 8,
    backgroundColor: '#EDF0F2',
  },
  productName: {
    marginTop: 7,
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 13,
    lineHeight: 18,
  },
  productPrice: {
    marginTop: 5,
    color: '#6A4A28',
    fontWeight: '700',
    fontSize: 12,
  },
  productTapHint: {
    marginTop: 6,
    color: '#7E4585',
    fontSize: 11,
    fontWeight: '700',
  },
  shopScreenContent: {
    paddingTop: 30,
    paddingBottom: 40,
  },
  shopTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  shopBackCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5D8EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopBackText: {
    color: '#2A2F33',
    fontSize: 18,
    fontWeight: '700',
  },
  shopHeroCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E7DDE9',
    backgroundColor: '#FFFFFF',
    padding: 14,
    alignItems: 'center',
  },
  shopHeroImage: {
    width: '100%',
    height: 280,
    borderRadius: 18,
    backgroundColor: '#F5EEF6',
  },
  shopImageDots: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
  },
  shopDot: {
    width: 10,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#E3DDE6',
  },
  shopDotActive: {
    width: 20,
    backgroundColor: '#444D55',
  },
  shopInfoCard: {
    marginTop: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E3EA',
    padding: 14,
  },
  shopProductName: {
    color: '#1F2327',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
  },
  shopProductSubtitle: {
    marginTop: 4,
    color: '#40484F',
    fontWeight: '500',
    fontSize: 14,
  },
  shopProductPrice: {
    marginTop: 12,
    color: '#1F2327',
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '800',
  },
  shopProductDesc: {
    marginTop: 8,
    color: '#7A838D',
    fontSize: 12,
    lineHeight: 18,
  },
  shopAddButton: {
    marginTop: 16,
    borderRadius: 999,
    backgroundColor: '#11161A',
    paddingVertical: 15,
    alignItems: 'center',
  },
  shopAddButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 24,
    lineHeight: 28,
  },
  cartScreenWrap: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 24,
    backgroundColor: '#F8F5F2',
  },
  cartTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cartTitle: {
    color: '#1F2327',
    fontSize: 20,
    fontWeight: '700',
  },
  cartTopSpacer: {
    width: 44,
  },
  cartIconWrap: {
    position: 'relative',
  },
  cartCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#EE866F',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartCountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  cartListContent: {
    gap: 10,
    paddingBottom: 16,
  },
  cartEmptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5DAE8',
    backgroundColor: '#FFFFFF',
    padding: 14,
  },
  cartEmptyTitle: {
    color: '#1F2327',
    fontSize: 15,
    fontWeight: '700',
  },
  cartEmptySub: {
    marginTop: 5,
    color: '#7A838D',
    fontSize: 12,
  },
  cartItemCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3EA',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartItemImage: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: '#F0F2F4',
  },
  cartItemInfo: {
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
  },
  cartItemName: {
    color: '#1F2327',
    fontSize: 14,
    fontWeight: '700',
  },
  cartItemSub: {
    marginTop: 2,
    color: '#7B848D',
    fontSize: 12,
  },
  cartItemPrice: {
    marginTop: 6,
    color: '#1F2327',
    fontSize: 13,
    fontWeight: '700',
  },
  cartQtyControls: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cartQtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#DFD6E4',
    backgroundColor: '#F7F2FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartQtyBtnText: {
    color: '#5E2E66',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
  cartQtyValue: {
    color: '#2B3035',
    fontSize: 12,
    fontWeight: '700',
  },
  cartSummaryCard: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8DFEA',
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  cartSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cartSummaryLabel: {
    color: '#6F7882',
    fontSize: 13,
  },
  cartSummaryValue: {
    color: '#1F2327',
    fontSize: 13,
    fontWeight: '700',
  },
  checkoutErrorText: {
    marginTop: 8,
    marginBottom: 2,
    color: '#C24734',
    fontSize: 12,
    fontWeight: '700',
  },
  checkoutDebugCard: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2D9E6',
    backgroundColor: '#FFFFFF',
    padding: 10,
  },
  checkoutDebugTitle: {
    color: '#6A3B73',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  checkoutDebugText: {
    color: '#525B64',
    fontSize: 11,
    lineHeight: 16,
    fontFamily: 'monospace',
  },
  shippingCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8DFEA',
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  shippingIntroCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7D8EB',
    backgroundColor: '#F8F1FA',
    padding: 12,
  },
  shippingIntroEyebrow: {
    color: '#6A3B73',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  shippingIntroTitle: {
    marginTop: 4,
    color: '#1F2327',
    fontSize: 20,
    fontWeight: '800',
  },
  shippingIntroSub: {
    marginTop: 6,
    color: '#6F7882',
    fontSize: 12,
    lineHeight: 18,
  },
  shippingTitle: {
    color: '#1F2327',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  shippingSectionLabel: {
    marginTop: 2,
    marginBottom: 6,
    color: '#5D666F',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  shippingFieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shippingFieldIcon: {
    fontSize: 13,
  },
  shippingFieldLabel: {
    color: '#4F5861',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  shippingInput: {
    borderWidth: 1,
    borderColor: '#E2D9E6',
    borderRadius: 12,
    backgroundColor: '#FCFBFD',
    color: '#1F2327',
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 8,
  },
  shippingInputError: {
    borderColor: '#D85C49',
    backgroundColor: '#FFF6F4',
  },
  shippingFieldErrorText: {
    marginTop: -3,
    marginBottom: 8,
    color: '#C24734',
    fontSize: 11,
    fontWeight: '600',
  },
  shippingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  shippingCol: {
    flex: 1,
  },
  shippingInputNotes: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  shippingOrderSummaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8DFEA',
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  shippingOrderSummaryTitle: {
    color: '#1F2327',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  shippingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE5F0',
    backgroundColor: '#FCFBFD',
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
  },
  shippingItemImage: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EEF1F4',
  },
  shippingItemMeta: {
    flex: 1,
    marginHorizontal: 8,
  },
  shippingItemName: {
    color: '#1F2327',
    fontSize: 12,
    fontWeight: '700',
  },
  shippingItemQty: {
    marginTop: 3,
    color: '#7A838D',
    fontSize: 11,
    fontWeight: '600',
  },
  shippingItemPrice: {
    color: '#1F2327',
    fontSize: 12,
    fontWeight: '700',
  },
  checkoutPrimaryBtn: {
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: '#11161A',
    paddingVertical: 14,
    alignItems: 'center',
  },
  checkoutPrimaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  checkoutBtnDisabled: {
    opacity: 0.6,
  },
  checkoutSuccessCard: {
    marginTop: 40,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3D8E8',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  checkoutSuccessTitle: {
    color: '#1F2327',
    fontSize: 22,
    fontWeight: '800',
  },
  checkoutSuccessText: {
    marginTop: 8,
    color: '#6F7882',
    fontSize: 13,
    lineHeight: 19,
  },
  upsellSubtext: {
    marginBottom: 8,
    color: '#7A838D',
    fontSize: 12,
    lineHeight: 18,
  },
  upsellHighlightCard: {
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7D8EB',
    backgroundColor: '#F8F1FA',
    padding: 10,
  },
  upsellHighlightLabel: {
    color: '#6A3B73',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  upsellHighlightValue: {
    marginTop: 4,
    color: '#2A2F33',
    fontSize: 13,
    fontWeight: '700',
  },
  upsellItemCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3EA',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  upsellItemImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F0F2F4',
  },
  upsellItemInfo: {
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
  },
  upsellComboTag: {
    alignSelf: 'flex-start',
    marginBottom: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#FCE9E4',
    color: '#B65B49',
    fontSize: 10,
    fontWeight: '700',
  },
  upsellAddBtn: {
    borderRadius: 999,
    backgroundColor: '#7E4585',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  upsellAddBtnAdded: {
    backgroundColor: '#EAF8EF',
    borderWidth: 1,
    borderColor: '#B9DEC8',
  },
  upsellAddBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  upsellAddBtnTextAdded: {
    color: '#24834C',
  },
  upsellActionRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  upsellSkipBtn: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DCCFE1',
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    alignItems: 'center',
  },
  upsellSkipBtnText: {
    color: '#5C636B',
    fontSize: 14,
    fontWeight: '700',
  },
  upsellContinueBtn: {
    flex: 1.5,
    marginTop: 0,
    paddingVertical: 13,
  },
  routineRow: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#ECEFED',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routineText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  checkBtn: {
    borderWidth: 1,
    borderColor: '#EE866F',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  checkBtnDone: {
    backgroundColor: '#FCE9E4',
  },
  checkLabel: {
    color: '#EE866F',
    fontSize: 11,
    fontWeight: '700',
  },
  checkLabelDone: {
    color: '#D86951',
  },
  routineCardsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  routineCard: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
  },
  morningCard: {
    backgroundColor: '#FFF7EE',
    borderColor: '#F1D8BA',
  },
  nightCard: {
    backgroundColor: '#F2F7FF',
    borderColor: '#D7E3F7',
  },
  routineCardTitle: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 14,
  },
  routineCardMeta: {
    color: '#8A939C',
    fontSize: 11,
    marginTop: 3,
    marginBottom: 8,
  },
  stepChip: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EAEA',
    marginBottom: 6,
  },
  stepChipDone: {
    backgroundColor: '#EAF8EF',
    borderColor: '#B6E0C4',
  },
  stepChipText: {
    color: '#4F5B65',
    fontSize: 12,
    fontWeight: '600',
  },
  stepChipTextDone: {
    color: '#21824A',
  },
  planScreenContent: {
    paddingBottom: 96,
  },
  planShell: {
    backgroundColor: '#F4EFF5',
    borderColor: '#E8DFEA',
    borderRadius: 26,
    padding: 14,
  },
  planTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planBackCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBackText: {
    color: '#1F2327',
    fontSize: 24,
    lineHeight: 26,
  },
  planAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  planAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0DDEB',
    borderWidth: 1,
    borderColor: '#E1CDE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planAvatarInitials: {
    color: '#6D3D75',
    fontWeight: '700',
    fontSize: 14,
  },
  planHeaderRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planTitle: {
    color: '#1F2327',
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    flex: 1,
  },
  monthChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  monthChipText: {
    color: '#2A2F33',
    fontSize: 14,
    fontWeight: '600',
  },
  monthMenu: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2D9E6',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  monthMenuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1EBF3',
  },
  monthMenuItemSelected: {
    backgroundColor: '#F5ECF7',
  },
  monthMenuItemDisabled: {
    backgroundColor: '#F8F8FA',
  },
  monthMenuText: {
    color: '#2D343A',
    fontSize: 13,
    fontWeight: '600',
  },
  monthMenuTextSelected: {
    color: '#6E3E76',
  },
  monthMenuTextDisabled: {
    color: '#A8AFB8',
  },
  calendarWeekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  calendarWeekday: {
    color: '#636E78',
    fontSize: 12,
    width: 38,
    textAlign: 'center',
  },
  calendarDateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircleActive: {
    backgroundColor: '#EEDAF0',
  },
  dateCircleSelected: {
    borderWidth: 2,
    borderColor: '#7E4585',
  },
  dateText: {
    color: '#404A53',
    fontWeight: '600',
  },
  dateTextActive: {
    color: '#7E4585',
  },
  dateTextSelected: {
    color: '#5E2D67',
    fontWeight: '700',
  },
  planRoutineCard: {
    marginTop: 14,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5D6E8',
    backgroundColor: '#FFFFFF',
  },
  planRoutineTitle: {
    color: '#1F2327',
    fontWeight: '700',
    fontSize: 16,
  },
  planRoutineHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planRoutineStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E5B15',
    backgroundColor: '#FFF4DE',
    borderWidth: 1,
    borderColor: '#F6DEAE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  planRoutineStatusComplete: {
    color: '#1F7A47',
    backgroundColor: '#EAF8EF',
    borderColor: '#BDE1CB',
  },
  planRoutineStatusEmpty: {
    color: '#6A7180',
    backgroundColor: '#F2F4F7',
    borderColor: '#E0E5EA',
  },
  planRoutineCount: {
    color: '#6D3D75',
    fontWeight: '700',
    fontSize: 14,
  },
  planRoutineEmptyText: {
    marginTop: 8,
    color: '#76808A',
    fontSize: 12,
  },
  planRoutineColumns: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  planRoutineColumn: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#F8F3FA',
    padding: 10,
  },
  planRoutineLabel: {
    color: '#5A3D67',
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 6,
  },
  planStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ECE1EF',
  },
  planStepRowDone: {
    backgroundColor: '#F3FBF6',
  },
  planStepMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  planStepCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#D7DDE3',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  planStepCheckDone: {
    borderColor: '#9ED0B2',
    backgroundColor: '#EAF8EF',
  },
  planStepCheckText: {
    color: '#A2AAB3',
    fontSize: 10,
    fontWeight: '700',
  },
  planStepCheckTextDone: {
    color: '#24834C',
  },
  planStepText: {
    color: '#47515A',
    fontSize: 12,
    flexShrink: 1,
  },
  planStepStatePill: {
    color: '#AD4F43',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EBC3BD',
    backgroundColor: '#FCEDEA',
  },
  planStepStatePillDone: {
    color: '#24834C',
    borderColor: '#B8DDC7',
    backgroundColor: '#EAF8EF',
  },
  consistencyCard: {
    marginTop: 16,
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E8EE',
  },
  consistencyTitle: {
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '700',
    color: '#1F2327',
  },
  consistencySub: {
    color: '#7A838D',
    marginTop: 4,
  },
  refreshCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F6F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: {
    color: '#434D55',
    fontWeight: '700',
  },
  progressScaleRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressScaleLabel: {
    color: '#7A838D',
    fontWeight: '600',
    fontSize: 12,
  },
  progressTrack: {
    marginTop: 8,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F4EAF6',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  progressFill: {
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E9CFF0',
  },
  progressBubble: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2D2E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBubbleText: {
    color: '#4A4E54',
    fontWeight: '700',
    fontSize: 12,
  },
  statsRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  statCardPrimary: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F0DDEB',
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5D6E8',
    backgroundColor: '#FFFFFF',
  },
  statTitle: {
    color: '#3A4249',
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    marginTop: 6,
    color: '#101418',
    fontSize: 22,
    fontWeight: '700',
  },
  statHint: {
    marginTop: 4,
    color: '#7A838D',
    fontSize: 12,
  },
  bottomNav: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E9E7',
    borderRadius: 22,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  navItem: {
    width: 74,
    alignItems: 'center',
    gap: 2,
  },
  navIcon: {
    color: '#9AA3AD',
    fontSize: 14,
    lineHeight: 16,
    fontWeight: '700',
  },
  navIconActive: {
    color: '#2A2F33',
  },
  navLabel: {
    color: '#9AA3AD',
    fontWeight: '600',
    fontSize: 12,
  },
  navLabelActive: {
    color: '#2A2F33',
    fontWeight: '700',
  },
  navCenterButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2327',
  },
  navCenterText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
  },
});

