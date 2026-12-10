export interface CharacterDefinition {
  id: string;
  slug: string;
  displayName: string;
  tagline: string;
  assetPath: string;
  defaultHatColor: string;
  defaultHairColor: string;
  defaultOutfitColor: string;
  defaultAccentColor: string;
  /** RGB target bands so client-side layer recoloring shifts only specific regions while preserving black ink & skin */
  customizableRegions: {
    hat?: { label: string; sampleHex: string; hueRange: [number, number] };
    hair?: { label: string; sampleHex: string; isDarkHair?: boolean };
    accent?: { label: string; sampleHex: string; hueRange: [number, number] };
  };
  sortOrder: number;
}

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'char_01_peace_hippie',
    slug: 'peace-hippie',
    displayName: 'Zen Groover',
    tagline: 'Peace, love, and hostile property takeovers.',
    assetPath: '/assets/characters/char_01_peace_hippie.png',
    defaultHatColor: '#4ECDC4',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#19D3AE',
    defaultAccentColor: '#4ECDC4',
    customizableRegions: {
      hat: { label: 'Headband Color', sampleHex: '#63B8A5', hueRange: [130, 195] },
      hair: { label: 'Hair Tint', sampleHex: '#1F1D1B', isDarkHair: true },
    },
    sortOrder: 1,
  },
  {
    id: 'char_02_dj_snapback',
    slug: 'dj-snapback',
    displayName: 'DJ Cashflow',
    tagline: 'Drops sick beats and raises rent on every drop.',
    assetPath: '/assets/characters/char_02_dj_snapback.png',
    defaultHatColor: '#D96B43',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#FFC857',
    defaultAccentColor: '#D8CA58',
    customizableRegions: {
      hat: { label: 'Snapback Cap', sampleHex: '#D96B43', hueRange: [0, 35] },
      accent: { label: 'Headphone Trim', sampleHex: '#D8CA58', hueRange: [40, 75] },
    },
    sortOrder: 2,
  },
  {
    id: 'char_03_eyepatch_rogue',
    slug: 'eyepatch-rogue',
    displayName: 'One-Eye Jack',
    tagline: 'Lost an eye in a boardroom brawl, never misses rent.',
    assetPath: '/assets/characters/char_03_eyepatch_rogue.png',
    defaultHatColor: '#1E1B18',
    defaultHairColor: '#2B2623',
    defaultOutfitColor: '#8B5CF6',
    defaultAccentColor: '#E06A7B',
    customizableRegions: {
      accent: { label: 'Bandage / Scar Accent', sampleHex: '#E06A7B', hueRange: [320, 360] },
    },
    sortOrder: 3,
  },
  {
    id: 'char_04_coffee_nerd',
    slug: 'coffee-nerd',
    displayName: 'Espresso Eddy',
    tagline: 'Triple-shot caffeine powers his real-estate spreadsheets.',
    assetPath: '/assets/characters/char_04_coffee_nerd.png',
    defaultHatColor: '#C48A69',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#7B68EE',
    defaultAccentColor: '#6D628C',
    customizableRegions: {
      hat: { label: 'Coffee Cap', sampleHex: '#C48A69', hueRange: [15, 40] },
      accent: { label: 'Glasses Frame', sampleHex: '#6D628C', hueRange: [220, 290] },
    },
    sortOrder: 4,
  },
  {
    id: 'char_05_clown_jester',
    slug: 'clown-jester',
    displayName: 'Bobo Tycoon',
    tagline: 'Laughs all the way to the bank while you go bankrupt.',
    assetPath: '/assets/characters/char_05_clown_jester.png',
    defaultHatColor: '#DFD268',
    defaultHairColor: '#DFD268',
    defaultOutfitColor: '#69B8A3',
    defaultAccentColor: '#D6453A',
    customizableRegions: {
      hair: { label: 'Hair Tufts', sampleHex: '#DFD268' },
      accent: { label: 'Eye Paint', sampleHex: '#69B8A3', hueRange: [130, 195] },
    },
    sortOrder: 5,
  },
  {
    id: 'char_06_outback_drifter',
    slug: 'outback-drifter',
    displayName: 'Dusty Maverick',
    tagline: 'Rides in from the desert to buy every airport.',
    assetPath: '/assets/characters/char_06_outback_drifter.png',
    defaultHatColor: '#8D765F',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#C96F66',
    defaultAccentColor: '#C97B72',
    customizableRegions: {
      hat: { label: 'Outback Hat', sampleHex: '#8D765F', hueRange: [20, 55] },
      accent: { label: 'Sunglass Tint', sampleHex: '#C97B72', hueRange: [340, 20] },
    },
    sortOrder: 6,
  },
  {
    id: 'char_07_inmate_317',
    slug: 'inmate-317',
    displayName: 'Convict #317',
    tagline: 'Knows every shortcut in and out of Prison.',
    assetPath: '/assets/characters/char_07_inmate_317.png',
    defaultHatColor: '#E5B94E',
    defaultHairColor: '#2B2623',
    defaultOutfitColor: '#E87448',
    defaultAccentColor: '#E5B94E',
    customizableRegions: {
      hat: { label: 'Cap Stripes', sampleHex: '#E5B94E', hueRange: [35, 65] },
      accent: { label: 'Badge #317', sampleHex: '#E07246', hueRange: [5, 34] },
    },
    sortOrder: 7,
  },
  {
    id: 'char_08_biker_enforcer',
    slug: 'biker-enforcer',
    displayName: 'Brutus Steel',
    tagline: 'Collects overdue rent in person, no exceptions.',
    assetPath: '/assets/characters/char_08_biker_enforcer.png',
    defaultHatColor: '#4A5568',
    defaultHairColor: '#2B2623',
    defaultOutfitColor: '#101827',
    defaultAccentColor: '#FFC857',
    customizableRegions: {
      accent: { label: 'Piercing Hardware', sampleHex: '#D8B49A', hueRange: [15, 45] },
    },
    sortOrder: 8,
  },
  {
    id: 'char_09_lumberjack_beanie',
    slug: 'lumberjack-beanie',
    displayName: 'Timber Jack',
    tagline: 'Chops down monopolies and builds hotels by noon.',
    assetPath: '/assets/characters/char_09_lumberjack_beanie.png',
    defaultHatColor: '#56B3A4',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#D9534F',
    defaultAccentColor: '#D9534F',
    customizableRegions: {
      hat: { label: 'Knit Beanie', sampleHex: '#56B3A4', hueRange: [135, 195] },
      accent: { label: 'Axe Patch', sampleHex: '#D9534F', hueRange: [340, 20] },
    },
    sortOrder: 9,
  },
  {
    id: 'char_10_grumpy_magistrate',
    slug: 'grumpy-magistrate',
    displayName: 'Judge Grump',
    tagline: 'Rules every trade in his favor. Order in the city!',
    assetPath: '/assets/characters/char_10_grumpy_magistrate.png',
    defaultHatColor: '#1E1B18',
    defaultHairColor: '#7D689E',
    defaultOutfitColor: '#1E1B18',
    defaultAccentColor: '#7D689E',
    customizableRegions: {
      hair: { label: 'Wavy Wig Hair', sampleHex: '#7D689E' },
    },
    sortOrder: 10,
  },
  {
    id: 'char_11_chill_smirker',
    slug: 'chill-smirker',
    displayName: 'Slick Mikey',
    tagline: 'Always three trades ahead with a knowing smirk.',
    assetPath: '/assets/characters/char_11_chill_smirker.png',
    defaultHatColor: '#1E1B18',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#19D3AE',
    defaultAccentColor: '#8B5CF6',
    customizableRegions: {
      hair: { label: 'Hair Tint', sampleHex: '#1F1D1B', isDarkHair: true },
    },
    sortOrder: 11,
  },
  {
    id: 'char_12_captain_bandana',
    slug: 'captain-bandana',
    displayName: 'Captain Goldsmoke',
    tagline: 'Commands the high seas, airports, and luxury towers.',
    assetPath: '/assets/characters/char_12_captain_bandana.png',
    defaultHatColor: '#C9443A',
    defaultHairColor: '#1E1B18',
    defaultOutfitColor: '#FFC857',
    defaultAccentColor: '#E5BF59',
    customizableRegions: {
      hat: { label: 'Skull Bandana', sampleHex: '#C9443A', hueRange: [340, 20] },
      accent: { label: 'Aviator Shades', sampleHex: '#E5BF59', hueRange: [35, 65] },
    },
    sortOrder: 12,
  },
];
