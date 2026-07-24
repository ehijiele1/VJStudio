import { BrandAssets, DEFAULT_BRAND_ASSETS } from './types';

const BRAND_STORAGE_KEY = 'vanniejay_brand_assets';

export function getBrandAssets(): BrandAssets {
  if (typeof window === 'undefined') return DEFAULT_BRAND_ASSETS;
  try {
    const saved = localStorage.getItem(BRAND_STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_BRAND_ASSETS, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Failed to parse brand assets from storage:', e);
  }
  return DEFAULT_BRAND_ASSETS;
}

export function saveBrandAssets(assets: BrandAssets): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(assets));
  } catch (e) {
    console.warn('Failed to save brand assets to storage:', e);
  }
}
