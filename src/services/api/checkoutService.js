import apiClient from './apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authStorage } from './authStorage';
import productService from './productService';
import { normalizeProducts } from '../../utils/normalizeProducts';

const API_HEADERS = {
  Accept: 'application/hal+json',
};
const CHECKOUT_SESSION_PREFIX = 'naturecent_checkout_session_';
const CHECKOUT_CART_PREFIX = 'naturecent_checkout_cart_';

function formatApiDate(value = new Date()) {
  const iso = value instanceof Date ? value.toISOString() : String(value);
  return iso.endsWith('Z') ? iso.slice(0, -1) : iso;
}

function normalizeLineItems(cartItems = []) {
  return cartItems
    .filter((item) => item?.product?.id && Number(item?.quantity) > 0)
    .map((item) => ({
      productId: item.product.publicId || item.product.id,
      quantity: Number(item.quantity),
      unitPrice: Number(item.product.priceNumber || 0),
      name: item.product.name || 'Product',
    }));
}

function normalizeName(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function remapLineItemsWithServerProducts(lineItems = []) {
  const unresolved = lineItems.filter((item) => !isServerProductId(item.productId));
  if (unresolved.length === 0) return { lineItems, remapped: false };

  let apiProducts = [];
  try {
    const response = await productService.getProducts();
    apiProducts = normalizeProducts(response);
  } catch {
    return { lineItems, remapped: false };
  }
  if (!Array.isArray(apiProducts) || apiProducts.length === 0) {
    return { lineItems, remapped: false };
  }

  const byName = new Map();
  for (const product of apiProducts) {
    const key = normalizeName(product?.name);
    if (!key) continue;
    if (!byName.has(key) && isServerProductId(product?.publicId || product?.id)) {
      byName.set(key, product?.publicId || product?.id);
    }
  }

  let changed = false;
  const mapped = lineItems.map((item) => {
    if (isServerProductId(item.productId)) return item;
    const replacementId = byName.get(normalizeName(item.name));
    if (!replacementId) return item;
    changed = true;
    return { ...item, productId: replacementId };
  });

  return { lineItems: mapped, remapped: changed };
}

function isServerProductId(value = '') {
  const id = String(value || '').trim();
  return /^\d+$/.test(id) || /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

function withDebugError(message, debug = {}, cause) {
  const error = new Error(message);
  error.debug = debug;
  if (cause) {
    error.cause = cause;
    error.status = cause?.status;
  }
  return error;
}

function findCandidateUrl(value) {
  if (!value || typeof value !== 'object') return '';
  const directKeys = [
    'checkoutUrl',
    'paymentUrl',
    'redirectUrl',
    'paymentLink',
    'url',
    'href',
  ];
  for (const key of directKeys) {
    const raw = value?.[key];
    if (typeof raw === 'string' && /^https?:\/\//i.test(raw)) {
      return raw;
    }
  }
  for (const nested of Object.values(value)) {
    if (nested && typeof nested === 'object') {
      const found = findCandidateUrl(nested);
      if (found) return found;
    }
  }
  return '';
}

function normalizeCheckoutResponse(raw = {}) {
  const data = raw?.data || raw || {};
  const nestedUrl = findCandidateUrl(data);
  return {
    orderId: data?.orderId || data?.order?.publicId || data?.order?.id || data?.publicId || '',
    checkoutUrl:
      data?.checkoutUrl ||
      data?.redirectUrl ||
      data?.paymentUrl ||
      data?.paymentLink ||
      data?.payment?.checkoutUrl ||
      data?.payment?.url ||
      data?.payment?.redirectUrl ||
      data?.links?.checkout ||
      data?.links?.payment ||
      data?._links?.checkout?.href ||
      data?._links?.payment?.href ||
      data?._links?.redirect?.href ||
      nestedUrl ||
      '',
    raw: data,
  };
}

function extractCartId(cartResponse = {}) {
  const rawId = cartResponse?.id ?? null;
  if (typeof rawId === 'number') return String(rawId);
  if (typeof rawId === 'string' && /^\d+$/.test(rawId)) return rawId;
  return cartResponse?.publicId || cartResponse?.cartId || rawId || null;
}

function isCartOpen(cart = {}) {
  const status = String(cart?.status || cart?.cartStatus || '').toUpperCase();
  if (!status) return true;
  return status === 'OPEN' || status === 'ACTIVE';
}

function decodeJwtPayload(token = '') {
  try {
    if (typeof globalThis.atob !== 'function') return null;
    const parts = String(token).split('.');
    if (parts.length < 2) return null;
    const payloadRaw = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(globalThis.atob(payloadRaw));
  } catch {
    return null;
  }
}

async function resolveCustomerId(user = {}) {
  const profile = await authStorage.getUserProfile();
  if (profile?.publicId) return profile.publicId;
  if (profile?.customerPublicId) return profile.customerPublicId;

  const token = await authStorage.getToken();
  const payload = decodeJwtPayload(token);
  if (payload?.publicId) return payload.publicId;
  if (payload?.customerPublicId) return payload.customerPublicId;

  return user?.publicId || user?.customerPublicId || '';
}

function extractCartList(response = {}) {
  const data = response?.data || response || {};
  const list = data?.content || data?.data || data?._embedded?.shoppingCarts || data?.items || [];
  return Array.isArray(list) ? list : [];
}

function getScopeFromUser(user = {}) {
  const normalized = String(user?.email || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  return normalized || 'guest';
}

function getStorageKeys(user) {
  const scope = getScopeFromUser(user);
  return {
    session: `${CHECKOUT_SESSION_PREFIX}${scope}`,
    cart: `${CHECKOUT_CART_PREFIX}${scope}`,
  };
}

async function getOrCreateCheckoutContext(user) {
  const keys = getStorageKeys(user);
  const [sessionId, cartId] = await AsyncStorage.multiGet([keys.session, keys.cart]).then((entries) =>
    entries.map((item) => item[1] || '')
  );
  const nextSessionId = sessionId || `session-${Date.now()}`;
  if (!sessionId) {
    await AsyncStorage.setItem(keys.session, nextSessionId);
  }
  return { keys, sessionId: nextSessionId, cartId: cartId || '' };
}

async function persistCheckoutContext(keys, sessionId, cartId) {
  await AsyncStorage.multiSet([
    [keys.session, sessionId],
    [keys.cart, cartId],
  ]);
}

async function getOrCreateCartId({ sessionId, shippingAddress, existingCartId = '', customerId = '', user = {} }) {
  if (existingCartId) return existingCartId;

  if (customerId) {
    try {
      const cartsResponse = await apiClient.request(
        `/customers/ids/${encodeURIComponent(customerId)}/carts/get/all`,
        {
          method: 'GET',
          headers: API_HEADERS,
        }
      );
      const carts = extractCartList(cartsResponse);
      const preferredCart =
        carts.find((cart) => isCartOpen(cart) && extractCartId(cart)) || carts.find((cart) => extractCartId(cart));
      const customerCartId = extractCartId(preferredCart || {});
      if (customerCartId) return customerCartId;
    } catch {
      // fallback to create customer cart endpoint
    }

    try {
      const customerCart = await apiClient.request(
        `/customers/ids/${encodeURIComponent(customerId)}/carts/create`,
        {
          method: 'POST',
          headers: API_HEADERS,
          body: {
            sessionId,
            ...(user?.email ? { email: user.email } : {}),
          },
        }
      );
      const customerCartId = extractCartId(customerCart);
      if (customerCartId) return customerCartId;
    } catch {
      // fallback to generic cart strategy
    }
  }

  try {
    const existing = await apiClient.request(`/carts/sessions/${encodeURIComponent(sessionId)}/`, {
      method: 'GET',
      headers: API_HEADERS,
    });
    const existingId = extractCartId(existing);
    if (existingId) return existingId;
  } catch {
    // cart may not exist yet; continue to create
  }

  const created = await apiClient.request('/carts/', {
    method: 'POST',
    headers: API_HEADERS,
    body: {
      opened: formatApiDate(new Date()),
      quantity: 0,
      discount: 0,
      total: 0,
      tax: 0,
      reference: `mobile-${sessionId}`,
      status: 'OPEN',
      checked: true,
      sessionId,
      telephone: shippingAddress?.phone || null,
      email: null,
    },
  });
  const createdId = extractCartId(created);
  if (!createdId) {
    throw new Error('Unable to create cart on server.');
  }
  return createdId;
}

async function createFreshCartId(sessionId, shippingAddress) {
  const freshSessionId = `session-${Date.now()}`;
  const created = await apiClient.request('/carts/', {
    method: 'POST',
    headers: API_HEADERS,
    body: {
      opened: formatApiDate(new Date()),
      quantity: 0,
      discount: 0,
      total: 0,
      tax: 0,
      reference: `mobile-${freshSessionId}`,
      status: 'OPEN',
      checked: true,
      sessionId: freshSessionId,
      ...(shippingAddress?.phone ? { telephone: shippingAddress.phone } : {}),
    },
  });
  const createdId = extractCartId(created);
  if (!createdId) {
    throw new Error('Unable to create a fresh cart.');
  }
  return { cartId: createdId, sessionId: freshSessionId };
}

async function updateCartItems(cartId, sessionId, lineItems, shippingAddress) {
  const total = lineItems.reduce((sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0), 0);
  const body = {
    opened: formatApiDate(new Date()),
    closed: null,
    checked: true,
    quantity: lineItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    discount: 0,
    total,
    tax: 0,
    reference: `mobile-${sessionId}`,
    status: 'OPEN',
    sessionId,
    items: lineItems.map((item) => ({
      productId: item.productId,
      quantity: Number(item.quantity) || 0,
    })),
  };

  if (shippingAddress?.phone) body.telephone = shippingAddress.phone;

  await apiClient.request(`/carts/ids/${encodeURIComponent(cartId)}/update`, {
    method: 'PUT',
    headers: API_HEADERS,
    body,
  });
}

async function checkoutCart(cartId) {
  const endpoints = [
    `/carts/ids/${encodeURIComponent(cartId)}/checkout`,
    `/carts/ids/${encodeURIComponent(cartId)}/checkout/`,
  ];
  let lastError;
  let lastEndpoint = '';
  for (const endpoint of endpoints) {
    try {
      return await apiClient.request(endpoint, {
        method: 'POST',
        headers: API_HEADERS,
        body: {},
      });
    } catch (error) {
      lastError = error;
      lastEndpoint = endpoint;
    }
  }
  throw withDebugError(
    lastError?.message || 'Unable to complete checkout.',
    {
      stage: 'checkout',
      endpoint: lastEndpoint,
      cartId,
    },
    lastError
  );
}

const checkoutService = {
  async createCheckoutSession({ user, cartItems, shippingAddress }) {
    let lineItems = normalizeLineItems(cartItems);
    if (lineItems.length === 0) {
      throw withDebugError('Your cart is empty.', { stage: 'validate' });
    }
    const remapResult = await remapLineItemsWithServerProducts(lineItems);
    lineItems = remapResult.lineItems;
    const invalidItems = lineItems.filter((item) => !isServerProductId(item.productId));
    if (invalidItems.length > 0) {
      throw withDebugError(
        'Some items are not synced with the store yet. Please refresh products and try again.',
        {
          stage: 'validate',
          remapAttempted: true,
          remapped: remapResult.remapped,
          invalidItems: invalidItems.map((item) => item.productId),
          allItems: lineItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        }
      );
    }

    const customerId = await resolveCustomerId(user);
    const { keys, sessionId, cartId: storedCartId } = await getOrCreateCheckoutContext(user);
    let cartId = await getOrCreateCartId({
      sessionId,
      shippingAddress,
      existingCartId: storedCartId,
      customerId,
      user,
    });
    try {
      await updateCartItems(cartId, sessionId, lineItems, shippingAddress);
    } catch (syncError) {
      // Stored/reused cart can be invalid on backend. Create a fresh cart and retry once.
      const fresh = await createFreshCartId(sessionId, shippingAddress);
      cartId = fresh.cartId;
      const retrySessionId = fresh.sessionId;
      try {
        await updateCartItems(cartId, retrySessionId, lineItems, shippingAddress);
        await persistCheckoutContext(keys, retrySessionId, cartId);
      } catch (retryError) {
        throw withDebugError(
          retryError?.message ? `Cart sync failed: ${retryError.message}` : 'Cart sync failed. Please try again.',
          {
            stage: 'sync-retry',
            cartId,
            sessionId: retrySessionId,
            lineItems: lineItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          },
          retryError
        );
      }
      // Ensure following checkout uses the fresh session/cart context.
      const checkoutResponse = await checkoutCart(cartId);
      const normalized = normalizeCheckoutResponse(checkoutResponse);
      if (!normalized.orderId) {
        return {
          ...normalized,
          raw: {
            ...normalized.raw,
            cartId,
          },
        };
      }
      return normalized;
    }
    await persistCheckoutContext(keys, sessionId, cartId);

    let checkoutResponse;
    try {
      checkoutResponse = await checkoutCart(cartId);
    } catch (checkoutError) {
      if (String(checkoutError?.message || '').toLowerCase().includes('no value present')) {
        throw withDebugError(
          'Checkout could not find one of the cart values. Please re-add items and try again.',
          {
            stage: 'checkout',
            cartId,
            sessionId,
            customerId,
            lineItems: lineItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          },
          checkoutError
        );
      }
      throw checkoutError;
    }

    const normalized = normalizeCheckoutResponse(checkoutResponse);
    if (!normalized.orderId) {
      return {
        ...normalized,
        raw: {
          ...normalized.raw,
          cartId,
        },
      };
    }
    return normalized;
  },

  async clearCheckoutContext(user) {
    const keys = getStorageKeys(user);
    await AsyncStorage.multiRemove([keys.session, keys.cart]);
  },
};

export default checkoutService;


