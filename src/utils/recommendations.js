const CATEGORY_KEYWORDS = {
  glow: ['glow', 'restore', 'radiance', 'bright'],
  clear: ['clear', 'bloom', 'blemish', 'acne', 'breakout'],
  baby: ['baby', 'sensitive', 'gentle'],
  bold: ['bold', 'scalp', 'hair'],
};

function sortCategories(scores = {}) {
  return Object.entries(scores)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);
}

function dedupeProducts(items = []) {
  const seen = new Set();
  const unique = [];
  for (const item of items) {
    const key = item?.id || `${item?.name || ''}-${item?.price || ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
}

export function buildRecommendations(profile, products = []) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const baseProducts = dedupeProducts(products);
  if (!profile?.scores) return baseProducts.slice(0, 4);

  const categories = sortCategories(profile.scores);
  const picked = [];

  for (const category of categories) {
    const keywords = CATEGORY_KEYWORDS[category] || [];
    for (const product of baseProducts) {
      const haystack = `${product.name} ${product.description || ''} ${product.concern || ''}`.toLowerCase();
      const match = keywords.some((keyword) => haystack.includes(keyword));
      const alreadyAdded = picked.some((item) => item.id === product.id);
      if (match && !alreadyAdded) picked.push(product);
    }
  }

  if (picked.length > 0) {
    return dedupeProducts(picked.concat(baseProducts)).slice(0, 4);
  }
  return baseProducts.slice(0, 4);
}

export function buildRoutine(profile, recommendations = []) {
  const firstChoice = recommendations?.[0]?.name || 'Glow Restore Oil';
  const secondChoice = recommendations?.[1]?.name || 'Clear Bloom';

  if (!profile?.scores) {
    return {
      morning: ['Gentle cleanser', firstChoice, 'SPF protection'],
      evening: ['Double cleanse', secondChoice, 'Overnight hydration'],
    };
  }

  return {
    morning: ['Gentle cleanser', firstChoice, 'Hydrating moisturizer', 'SPF protection'],
    evening: ['Double cleanse', secondChoice, 'Barrier support cream'],
  };
}

