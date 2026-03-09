function stripHtmlTags(html) {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeProducts(response) {
  const list =
    (Array.isArray(response) && response) ||
    response?.products ||
    response?.data ||
    response?.content ||
    response?.results ||
    response?._embedded?.products ||
    response?.items ||
    [];

  if (!Array.isArray(list)) return [];

  const normalized = list
    .filter((item) => item?.active !== false)
    .map((item, index) => {
      const priceNumber = Number(
        item?.price ?? item?.unitPrice ?? item?.unit_price ?? item?.pricing?.price ?? 0
      );
      const name = item?.name || item?.title || 'Product';
      const description = stripHtmlTags(item?.description || item?.shortDescription || '');
      const concern = stripHtmlTags(item?.helpsWith || item?.benefits || description);
      const image =
        item?.image_url ||
        item?.imageUrl ||
        item?.image ||
        item?.icon_url ||
        item?.iconUrl ||
        item?.profilePhoto ||
        item?.profile?.imageUrl ||
        '';

      return {
        id: item?.publicId || item?.public_id || item?.id || `api_${index + 1}`,
        publicId: item?.publicId || item?.public_id || item?.id || null,
        name,
        description,
        concern,
        image,
        priceNumber,
        price: priceNumber ? `KES ${priceNumber.toLocaleString('en-KE')}` : 'KES —',
      };
    });

  // Some API responses include duplicate public IDs; keep first to ensure stable React keys.
  const seen = new Set();
  return normalized.filter((item) => {
    const key = item.id || `${item.name}-${item.price}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

