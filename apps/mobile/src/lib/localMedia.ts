import { ImageSourcePropType } from 'react-native';

/**
 * Bundled real FitPro studio photography (copied from apps/web/public/images/)
 * so every screen renders crisp visuals instantaneously — even offline or without apps/web running.
 */
export const STUDIO_IMAGES: Record<string, ImageSourcePropType> = {
  '/images/client-workout-hero.jpg': require('../../assets/images/client-workout-hero.jpg'),
  '/images/workout-active-hero.jpg': require('../../assets/images/workout-active-hero.jpg'),
  '/images/workout-rest-hero.jpg': require('../../assets/images/workout-rest-hero.jpg'),
  '/images/ex-arms-shoulders.jpg': require('../../assets/images/ex-arms-shoulders.jpg'),
  '/images/ex-back.jpg': require('../../assets/images/ex-back.jpg'),
  '/images/ex-cardio-hiit.jpg': require('../../assets/images/ex-cardio-hiit.jpg'),
  '/images/ex-chest.jpg': require('../../assets/images/ex-chest.jpg'),
  '/images/exercise-core-demo.jpg': require('../../assets/images/exercise-core-demo.jpg'),
  '/images/exercise-strength-demo.jpg': require('../../assets/images/exercise-strength-demo.jpg'),
  '/images/food-dal-curry.jpg': require('../../assets/images/food-dal-curry.jpg'),
  '/images/food-egg-protein.jpg': require('../../assets/images/food-egg-protein.jpg'),
  '/images/food-paneer-dairy.jpg': require('../../assets/images/food-paneer-dairy.jpg'),
  '/images/meal-breakfast.jpg': require('../../assets/images/meal-breakfast.jpg'),
  '/images/meal-dinner.jpg': require('../../assets/images/meal-dinner.jpg'),
  '/images/meal-lunch.jpg': require('../../assets/images/meal-lunch.jpg'),
  '/images/meal-snack.jpg': require('../../assets/images/meal-snack.jpg'),
  '/images/recipe-moong-chilla.jpg': require('../../assets/images/recipe-moong-chilla.jpg'),
  '/images/recipe-overnight-oats.jpg': require('../../assets/images/recipe-overnight-oats.jpg'),
};

export function resolveImageSource(url?: string | null): ImageSourcePropType | null {
  if (!url) return null;
  if (STUDIO_IMAGES[url]) return STUDIO_IMAGES[url];
  if (url.startsWith('/images/')) {
    const clean = url.split('?')[0];
    if (STUDIO_IMAGES[clean]) return STUDIO_IMAGES[clean];
  }
  if (/^https?:\/\//i.test(url)) return { uri: url };
  return null;
}

export function getMealFallbackSource(mealType?: string): ImageSourcePropType {
  switch ((mealType || '').toLowerCase()) {
    case 'breakfast':
      return STUDIO_IMAGES['/images/meal-breakfast.jpg'];
    case 'lunch':
      return STUDIO_IMAGES['/images/meal-lunch.jpg'];
    case 'snacks':
    case 'snack':
      return STUDIO_IMAGES['/images/meal-snack.jpg'];
    case 'dinner':
      return STUDIO_IMAGES['/images/meal-dinner.jpg'];
    default:
      return STUDIO_IMAGES['/images/food-dal-curry.jpg'];
  }
}

export function getMuscleFallbackSource(muscleGroup?: string): ImageSourcePropType {
  switch ((muscleGroup || '').toLowerCase()) {
    case 'chest':
      return STUDIO_IMAGES['/images/ex-chest.jpg'];
    case 'back':
      return STUDIO_IMAGES['/images/ex-back.jpg'];
    case 'shoulders':
    case 'biceps':
    case 'triceps':
    case 'arms':
      return STUDIO_IMAGES['/images/ex-arms-shoulders.jpg'];
    case 'core':
      return STUDIO_IMAGES['/images/exercise-core-demo.jpg'];
    case 'cardio':
    case 'hiit':
      return STUDIO_IMAGES['/images/ex-cardio-hiit.jpg'];
    default:
      return STUDIO_IMAGES['/images/exercise-strength-demo.jpg'];
  }
}

export function getRecipeFallbackSource(name?: string): ImageSourcePropType {
  const n = (name || '').toLowerCase();
  if (n.includes('chilla') || n.includes('moong')) return STUDIO_IMAGES['/images/recipe-moong-chilla.jpg'];
  if (n.includes('oat')) return STUDIO_IMAGES['/images/recipe-overnight-oats.jpg'];
  if (n.includes('paneer')) return STUDIO_IMAGES['/images/food-paneer-dairy.jpg'];
  if (n.includes('egg')) return STUDIO_IMAGES['/images/food-egg-protein.jpg'];
  return STUDIO_IMAGES['/images/meal-lunch.jpg'];
}

export function getWorkoutHeroSource(isRestDay?: boolean, active?: boolean): ImageSourcePropType {
  if (isRestDay) return STUDIO_IMAGES['/images/workout-rest-hero.jpg'];
  if (active) return STUDIO_IMAGES['/images/workout-active-hero.jpg'];
  return STUDIO_IMAGES['/images/client-workout-hero.jpg'];
}

export function getClassFallbackSource(category?: string): ImageSourcePropType {
  const c = (category || '').toLowerCase();
  if (c === 'yoga' || c === 'mobility' || c === 'pilates') return STUDIO_IMAGES['/images/workout-rest-hero.jpg'];
  if (c === 'hiit' || c === 'cardio') return STUDIO_IMAGES['/images/ex-cardio-hiit.jpg'];
  return STUDIO_IMAGES['/images/workout-active-hero.jpg'];
}
