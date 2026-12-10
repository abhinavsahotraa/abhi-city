import { BoardTileConfig, MapConfig } from '../types.js';

function prop(
  index: number,
  id: string,
  name: string,
  countryCode: string,
  groupId: string,
  groupColor: string,
  price: number,
  houseCost: number,
  baseRent?: number,
  rents?: [number, number, number, number, number]
): BoardTileConfig {
  const bRent = baseRent ?? Math.max(4, Math.round(price * 0.08));
  const computedRents: [number, number, number, number, number] = rents ?? [
    bRent * 5,
    bRent * 15,
    bRent * 35,
    bRent * 50,
    bRent * 70,
  ];
  return {
    index,
    id,
    type: 'property',
    name,
    countryCode,
    groupId,
    groupColor,
    price,
    baseRent: bRent,
    rents: computedRents,
    houseCost,
    hotelCost: houseCost,
    mortgageValue: Math.floor(price / 2),
  };
}

export const mrWorldwideMap: MapConfig = {
  id: 'mr_worldwide',
  name: 'Mr. Worldwide',
  subtitle: '25 iconic global cities across 9 nations — the flagship Abhi City world tour.',
  themeKey: 'worldwide',
  accentColor: '#19D3AE',
  secondaryColor: '#8B5CF6',
  boardCenterBg: 'radial-gradient(circle at 50% 45%, #192942 0%, #101827 72%)',
  startingMoney: 1500,
  startSalary: 200,
  groups: [
    { id: 'br', name: 'Brazil', color: '#8D6E63' },
    { id: 'il', name: 'Israel', color: '#38BDF8' },
    { id: 'in', name: 'India', color: '#F472B6' },
    { id: 'it', name: 'Italy', color: '#FB923C' },
    { id: 'us', name: 'United States', color: '#EF4444' },
    { id: 'gb', name: 'United Kingdom', color: '#FACC15' },
    { id: 'jp', name: 'Japan', color: '#22C55E' },
    { id: 'fr', name: 'France', color: '#3B82F6' },
    { id: 'cn', name: 'China', color: '#A855F7' },
  ],
  tiles: [
    // Bottom row: 0 (BR corner) -> 11 (BL corner)
    { index: 0, id: 'mw_start', type: 'start', name: 'START', price: 0, baseRent: 0, subtitle: 'Collect $200' },
    prop(1, 'mw_salvador', 'Salvador', 'BR', 'br', '#8D6E63', 60, 50, 2, [10, 30, 90, 160, 250]),
    { index: 2, id: 'mw_treasure_1', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    prop(3, 'mw_rio', 'Rio', 'BR', 'br', '#8D6E63', 60, 50, 4, [20, 60, 180, 320, 450]),
    { index: 4, id: 'mw_earnings_tax', type: 'tax', name: 'Earnings Tax', price: 0, baseRent: 0, taxAmount: 200, taxPercent: 10, subtitle: 'Pay $200 or 10%' },
    { index: 5, id: 'mw_airport_tlv', type: 'airport', name: 'TLV Airport', countryCode: 'IL', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'International Hub' },
    prop(6, 'mw_tel_aviv', 'Tel Aviv', 'IL', 'il', '#38BDF8', 100, 50, 6, [30, 90, 270, 400, 550]),
    prop(7, 'mw_haifa', 'Haifa', 'IL', 'il', '#38BDF8', 100, 50, 6, [30, 90, 270, 400, 550]),
    { index: 8, id: 'mw_surprise_1', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(9, 'mw_jerusalem', 'Jerusalem', 'IL', 'il', '#38BDF8', 120, 50, 8, [40, 100, 300, 450, 600]),
    { index: 10, id: 'mw_power', type: 'utility', name: 'Power Company', price: 150, baseRent: 4, mortgageValue: 75, subtitle: '4x / 10x Dice' },

    // Left column: 11 (BL corner) -> 22 (TL corner)
    { index: 11, id: 'mw_prison', type: 'prison', name: 'Prison', price: 0, baseRent: 0, subtitle: 'Just Visiting / Jail' },
    prop(12, 'mw_mumbai', 'Mumbai', 'IN', 'in', '#F472B6', 140, 100, 10, [50, 150, 450, 625, 750]),
    prop(13, 'mw_new_delhi', 'New Delhi', 'IN', 'in', '#F472B6', 140, 100, 12, [60, 180, 500, 700, 900]),
    { index: 14, id: 'mw_treasure_2', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    { index: 15, id: 'mw_airport_jfk', type: 'airport', name: 'JFK Airport', countryCode: 'US', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'Transatlantic Hub' },
    prop(16, 'mw_venice', 'Venice', 'IT', 'it', '#FB923C', 160, 100, 12, [60, 180, 500, 700, 900]),
    prop(17, 'mw_bologna', 'Bologna', 'IT', 'it', '#FB923C', 180, 100, 14, [70, 200, 550, 750, 950]),
    prop(18, 'mw_milan', 'Milan', 'IT', 'it', '#FB923C', 180, 100, 14, [70, 200, 550, 750, 950]),
    { index: 19, id: 'mw_surprise_2', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(20, 'mw_rome', 'Rome', 'IT', 'it', '#FB923C', 200, 100, 16, [80, 220, 600, 800, 1000]),
    prop(21, 'mw_los_angeles', 'Los Angeles', 'US', 'us', '#EF4444', 220, 150, 18, [90, 250, 700, 875, 1050]),

    // Top row: 22 (TL corner) -> 33 (TR corner)
    { index: 22, id: 'mw_vacation', type: 'vacation', name: 'Vacation', price: 0, baseRent: 0, subtitle: 'Free Rest & Pool' },
    prop(23, 'mw_san_francisco', 'San Francisco', 'US', 'us', '#EF4444', 220, 150, 18, [90, 250, 700, 875, 1050]),
    prop(24, 'mw_new_york', 'New York', 'US', 'us', '#EF4444', 240, 150, 20, [100, 300, 750, 925, 1100]),
    { index: 25, id: 'mw_surprise_3', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    { index: 26, id: 'mw_airport_lhr', type: 'airport', name: 'LHR Airport', countryCode: 'GB', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'London Heathrow' },
    prop(27, 'mw_london', 'London', 'GB', 'gb', '#FACC15', 260, 150, 22, [110, 330, 800, 975, 1150]),
    prop(28, 'mw_birmingham', 'Birmingham', 'GB', 'gb', '#FACC15', 260, 150, 22, [110, 330, 800, 975, 1150]),
    { index: 29, id: 'mw_water', type: 'utility', name: 'Water Company', price: 150, baseRent: 4, mortgageValue: 75, subtitle: '4x / 10x Dice' },
    prop(30, 'mw_manchester', 'Manchester', 'GB', 'gb', '#FACC15', 280, 150, 24, [120, 360, 850, 1025, 1200]),
    prop(31, 'mw_liverpool', 'Liverpool', 'GB', 'gb', '#FACC15', 280, 150, 24, [120, 360, 850, 1025, 1200]),
    prop(32, 'mw_tokyo', 'Tokyo', 'JP', 'jp', '#22C55E', 300, 200, 26, [130, 390, 900, 1100, 1275]),

    // Right column: 33 (TR corner) -> 43 -> wraps to 0
    { index: 33, id: 'mw_go_to_prison', type: 'go_to_prison', name: 'Go To Prison', price: 0, baseRent: 0, subtitle: 'Direct Transfer' },
    prop(34, 'mw_yokohama', 'Yokohama', 'JP', 'jp', '#22C55E', 300, 200, 26, [130, 390, 900, 1100, 1275]),
    { index: 35, id: 'mw_treasure_3', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    prop(36, 'mw_paris', 'Paris', 'FR', 'fr', '#3B82F6', 320, 200, 28, [150, 450, 1000, 1200, 1400]),
    prop(37, 'mw_toulouse', 'Toulouse', 'FR', 'fr', '#3B82F6', 320, 200, 28, [150, 450, 1000, 1200, 1400]),
    { index: 38, id: 'mw_airport_pvg', type: 'airport', name: 'PVG Airport', countryCode: 'CN', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'Shanghai Pudong' },
    { index: 39, id: 'mw_surprise_4', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(40, 'mw_shanghai', 'Shanghai', 'CN', 'cn', '#A855F7', 350, 200, 35, [175, 500, 1100, 1300, 1500]),
    prop(41, 'mw_beijing', 'Beijing', 'CN', 'cn', '#A855F7', 350, 200, 35, [175, 500, 1100, 1300, 1500]),
    { index: 42, id: 'mw_premium_tax', type: 'tax', name: 'Premium Tax', price: 0, baseRent: 0, taxAmount: 100, subtitle: 'Pay $100' },
    prop(43, 'mw_shenzhen', 'Shenzhen', 'CN', 'cn', '#A855F7', 400, 200, 50, [200, 600, 1400, 1700, 2000]),
  ],
};
