import apiClient from './apiClient';

const productService = {
  async getProducts(params = {}) {
    const baseParams = Object.keys(params).length ? params : { page: 0, size: 24 };
    const page = Number(baseParams.page ?? 0);
    const size = Number(baseParams.size ?? baseParams.elementPerPage ?? 24);
    const direction = baseParams.direction || 'asc';
    const key = baseParams.key || 'position';

    const v2Params = new URLSearchParams({
      page: String(page),
      elementPerPage: String(size),
      direction: String(direction),
      key: String(key),
    }).toString();

    const legacyParams = new URLSearchParams({
      page: String(page),
      size: String(size),
    }).toString();

    const candidates = [
      `/api/v1/products/all?${v2Params}`,
      `/v1/products/get/all?${legacyParams}`,
    ];

    let lastError;
    for (const endpoint of candidates) {
      try {
        return await apiClient.get(endpoint, {
          headers: { Accept: 'application/hal+json' },
        });
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  },
};

export default productService;

