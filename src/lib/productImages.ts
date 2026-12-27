import handTowelImg from '../assets/images/prod_hand_towel_1798375412357.jpg';
import toiletTissueImg from '../assets/images/prod_toilet_tissue_1798375412592.jpg';
import facialTissueImg from '../assets/images/prod_facial_tissue_1798375412564.jpg';
import walletTissueImg from '../assets/images/prod_wallet_tissue_1798375412899.jpg';
import drinkingWaterImg from '../assets/images/prod_drinking_water_1798375414106.jpg';

export interface ProductImageLike {
  imageUrl?: string;
  category?: string;
  name?: string;
  nameBn?: string;
  sku?: string;
}

/**
 * Returns the product's custom uploaded photo if present,
 * otherwise a Vite-bundled studio category photo so products always render
 * with crisp visuals across every link, device, and offline session.
 */
export function getProductDisplayImage(product?: ProductImageLike | null): string | undefined {
  if (!product) return undefined;
  if (product.imageUrl && product.imageUrl.trim().length > 0) {
    return product.imageUrl;
  }
  const haystack = `${product.category || ''} ${product.name || ''} ${product.nameBn || ''} ${product.sku || ''}`.toLowerCase();

  if (haystack.includes('পানি') || haystack.includes('water') || haystack.includes('wtr-')) {
    return drinkingWaterImg;
  }
  if (haystack.includes('টয়লেট') || haystack.includes('toilet') || haystack.includes('tt-')) {
    return toiletTissueImg;
  }
  if (haystack.includes('ফেসিয়াল') || haystack.includes('facial') || haystack.includes('fac-')) {
    return facialTissueImg;
  }
  if (haystack.includes('ওয়ালেট') || haystack.includes('wallet') || haystack.includes('wal-')) {
    return walletTissueImg;
  }
  if (
    haystack.includes('হ্যান্ড টাওয়েল') ||
    haystack.includes('hand towel') ||
    haystack.includes('ht-') ||
    haystack.includes('restaurant') ||
    haystack.includes('rest-') ||
    haystack.includes('pn(') ||
    haystack.includes('pn-')
  ) {
    return handTowelImg;
  }
  return undefined;
}
