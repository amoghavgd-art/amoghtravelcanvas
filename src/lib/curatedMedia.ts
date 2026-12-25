import { VisualCategory } from '../types';

export const HERO_AMBIENT_IMAGE = '/src/assets/images/hero_drift_coast_1798195152071.jpg';

const CATEGORY_FALLBACKS: Record<VisualCategory, string> = {
  nature: '/src/assets/images/vibe_misty_hills_1798195152206.jpg',
  food: '/src/assets/images/vibe_street_food_1798195152025.jpg',
  transit: '/src/assets/images/vibe_coastal_train_1798195152067.jpg',
  cafe: '/src/assets/images/vibe_courtyard_cafe_1798195151273.jpg',
  road: '/src/assets/images/vibe_desert_road_1798195151437.jpg',
  culture: '/src/assets/images/vibe_courtyard_cafe_1798195151273.jpg',
};

const ALL_FALLBACKS = [
  '/src/assets/images/vibe_misty_hills_1798195152206.jpg',
  '/src/assets/images/vibe_street_food_1798195152025.jpg',
  '/src/assets/images/vibe_coastal_train_1798195152067.jpg',
  '/src/assets/images/vibe_courtyard_cafe_1798195151273.jpg',
  '/src/assets/images/vibe_desert_road_1798195151437.jpg',
  '/src/assets/images/hero_drift_coast_1798195152071.jpg',
];

export function getFallbackImage(category: VisualCategory, seedText = ''): string {
  const lower = seedText.toLowerCase();
  if (/mist|fog|hill|mountain|valley|tea|forest|pine|ridge|peak|cliff/.test(lower)) {
    return CATEGORY_FALLBACKS.nature;
  }
  if (/food|ramen|street|market|noodle|spice|taco|alley|night|dinner|eat/.test(lower)) {
    return CATEGORY_FALLBACKS.food;
  }
  if (/train|rail|coast|sea|ocean|ferry|boat|bay|beach|harbor/.test(lower)) {
    return CATEGORY_FALLBACKS.transit;
  }
  if (/cafe|coffee|espresso|bakery|courtyard|wine|bar|tea house|pastry/.test(lower)) {
    return CATEGORY_FALLBACKS.cafe;
  }
  if (/road|desert|highway|drive|canyon|route|mesa|dune|pass/.test(lower)) {
    return CATEGORY_FALLBACKS.road;
  }
  if (CATEGORY_FALLBACKS[category]) {
    return CATEGORY_FALLBACKS[category];
  }
  const hash = Array.from(lower).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return ALL_FALLBACKS[hash % ALL_FALLBACKS.length];
}

export function getChaosLabel(level: number): string {
  if (level <= 20) return 'Strictly Optimized';
  if (level <= 45) return 'Curated Drift';
  if (level <= 70) return 'Detour Mode';
  if (level <= 90) return 'Unscripted';
  return 'Wing It';
}

export function formatCoord(val: number, pos: string, neg: string): string {
  const abs = Math.abs(val).toFixed(3);
  return `${abs}° ${val >= 0 ? pos : neg}`;
}
