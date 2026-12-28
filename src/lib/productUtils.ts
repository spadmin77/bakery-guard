import type { Language } from '../translations';

export interface LocalizedProduct {
  id: string;
  name: string;
  photo?: string | null;
  name_am?: string | null;
  name_om?: string | null;
  base_unit_price: number;
  min_stock?: number;
  uom?: string | null;
  category?: string | null;
  status: 'Pending' | 'Confirmed';
}

/**
 * Returns the product name in the requested language.
 * Falls back to English name if the localized name is not set.
 */
export function getProductName(product: LocalizedProduct, language: Language): string {
  if (language === 'am' && product.name_am) return product.name_am;
  if (language === 'om' && product.name_om) return product.name_om;
  return product.name;
}

/**
 * Aggregates production batches of the same product into single entries.
 * Sums the quantities and preserves the latest metadata.
 */
export function aggregateProduction(batches: any[]): any[] {
  if (!batches || !batches.length) return [];

  const aggregated = (batches || []).reduce((acc: Record<string, any>, batch) => {
    // Only aggregate Confirmed batches for inventory/alerts
    if (batch.status !== 'Confirmed') return acc;

    const key = batch.product_type;
    if (!acc[key]) {
      acc[key] = {
        ...batch,
        qty: 0
      };
    }

    acc[key].qty += (Number(batch.qty) || 0);

    // Keep the most recent data if multiple batches exist
    const currentBatchDate = batch.date || batch.confirmed_at || '';
    const existingBatchDate = acc[key].date || acc[key].confirmed_at || '';

    if (currentBatchDate > existingBatchDate || (currentBatchDate === existingBatchDate && batch.created_at > acc[key].created_at)) {
      acc[key].created_at = batch.created_at;
      acc[key].unit_price = batch.unit_price;
      acc[key].date = batch.date;
      acc[key].confirmed_at = batch.confirmed_at;
    }

    return acc;
  }, Object.create(null));

  return Object.values(aggregated);
}
