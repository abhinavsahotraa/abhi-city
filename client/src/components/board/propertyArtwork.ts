import { BoardTileConfig } from '../../types/game';

const CITY_SLUG_OVERRIDES: Record<string, string> = {
  'new delhi': 'new_delhi',
  'tel aviv': 'tel_aviv',
  'los angeles': 'los_angeles',
  'san francisco': 'san_francisco',
  'new york': 'new_york',
  'quebec city': 'quebec_city',
  'kuala lumpur': 'kuala_lumpur',
  'abu dhabi': 'abu_dhabi',
  'hong kong': 'hong_kong',
  'ho chi minh': 'ho_chi_minh',
  bengaluru: 'bengaluru',
  bangalore: 'bengaluru',
};

export function getTileArtworkPath(tile: BoardTileConfig): string {
  if (tile.type === 'airport') return '/assets/properties/airport.webp';
  if (tile.type === 'utility') {
    return tile.name.toLowerCase().includes('power')
      ? '/assets/properties/power.webp'
      : '/assets/properties/water.webp';
  }
  if (tile.type === 'start') return '/assets/properties/start.webp';
  if (tile.type === 'prison') return '/assets/properties/prison.webp';
  if (tile.type === 'vacation') return '/assets/properties/vacation.webp';
  if (tile.type === 'go_to_prison') return '/assets/properties/go_to_prison.webp';
  if (tile.type === 'treasure') return '/assets/properties/treasure.webp';
  if (tile.type === 'surprise') return '/assets/properties/surprise.webp';
  if (tile.type === 'tax') return '/assets/properties/tax.webp';

  const lower = tile.name.toLowerCase().trim();
  const slug = CITY_SLUG_OVERRIDES[lower] || lower.replace(/[^a-z0-9]+/g, '_');
  return `/assets/properties/${slug}.webp`;
}

export function getTileCategoryLabel(tile: BoardTileConfig): string {
  switch (tile.type) {
    case 'property':
      return 'City District';
    case 'airport':
      return 'International Airport';
    case 'utility':
      return 'City Utility';
    case 'treasure':
      return 'Treasure Vault';
    case 'surprise':
      return 'Surprise Event';
    case 'tax':
      return 'Municipal Tax';
    case 'start':
      return 'Starting Gate';
    case 'prison':
      return 'City Prison';
    case 'vacation':
      return 'Resort & Pool';
    case 'go_to_prison':
      return 'Police Transfer';
  }
}
