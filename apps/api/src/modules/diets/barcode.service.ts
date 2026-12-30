import { FoodPreference } from '@fitpro/constants';
import { FoodModel, IFood, IMicronutrients } from './diet.models.js';

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : 0;
}

function inferPreference(product: any): FoodPreference {
  const tags: string[] = Array.isArray(product?.ingredients_analysis_tags)
    ? product.ingredients_analysis_tags.map((t: string) => t.toLowerCase())
    : [];
  if (tags.includes('en:vegan')) return FoodPreference.VEGAN;
  if (tags.includes('en:vegetarian')) return FoodPreference.VEG;
  if (tags.includes('en:non-vegetarian')) return FoodPreference.NON_VEG;
  return FoodPreference.VEG;
}

/**
 * Looks up a barcode locally in MongoDB first, then queries Open Food Facts
 * and caches the normalized product into FoodModel for future instant lookups.
 */
export async function lookupAndCacheBarcode(rawBarcode: string): Promise<IFood | null> {
  const barcode = rawBarcode.replace(/[^\dA-Za-z-]/g, '').trim();
  if (!barcode) return null;

  const existing = await FoodModel.findOne({ barcode });
  if (existing) return existing;

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'FitProCoaching/1.0 (https://fitpro.local)' },
    signal: AbortSignal.timeout(8000),
  });

  if (!resp.ok) return null;
  const json = (await resp.json()) as any;
  if (!json || json.status !== 1 || !json.product) return null;

  const p = json.product;
  const n = p.nutriments || {};
  const name: string = (p.product_name || p.product_name_en || p.brands || '').trim();
  if (!name) return null;

  const servingWeight = num(p.serving_quantity) || 100;
  const hasServing = n['energy-kcal_serving'] !== undefined;
  const servingLabel: string = p.serving_size || (hasServing ? `${servingWeight}g` : '100g');

  const kcal = hasServing
    ? num(n['energy-kcal_serving'])
    : num(n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : 0));
  const protein = hasServing ? num(n.proteins_serving) : num(n.proteins_100g);
  const carbs = hasServing ? num(n.carbohydrates_serving) : num(n.carbohydrates_100g);
  const fat = hasServing ? num(n.fat_serving) : num(n.fat_100g);

  // Open Food Facts reports sodium in g, iron/calcium/potassium/vit-c in g or mg depending on key
  const sodiumG = hasServing ? num(n.sodium_serving) : num(n.sodium_100g);
  const micros: IMicronutrients = {
    fiberG: hasServing ? num(n.fiber_serving) : num(n.fiber_100g),
    sugarG: hasServing ? num(n.sugars_serving) : num(n.sugars_100g),
    sodiumMg: Math.round(sodiumG * 1000),
    calciumMg: Math.round((hasServing ? num(n.calcium_serving) : num(n.calcium_100g)) * 1000),
    ironMg: Number(((hasServing ? num(n.iron_serving) : num(n.iron_100g)) * 1000).toFixed(2)),
    potassiumMg: Math.round((hasServing ? num(n.potassium_serving) : num(n.potassium_100g)) * 1000),
    vitaminCMg: Number(((hasServing ? num(n['vitamin-c_serving']) : num(n['vitamin-c_100g'])) * 1000).toFixed(2)),
    vitaminDMcg: Number(((hasServing ? num(n['vitamin-d_serving']) : num(n['vitamin-d_100g'])) * 1_000_000).toFixed(2)),
  };

  return FoodModel.create({
    name,
    servingSize: servingLabel,
    servingWeightGrams: servingWeight > 0 ? servingWeight : 100,
    calories: Math.round(kcal),
    protein,
    carbs,
    fat,
    preference: inferPreference(p),
    barcode,
    micronutrients: micros,
    tags: ['barcode', 'openfoodfacts'],
    isVerified: false,
    createdBy: null,
  });
}
