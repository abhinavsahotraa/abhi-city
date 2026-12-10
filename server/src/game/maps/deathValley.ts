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
  baseRent: number,
  rents: [number, number, number, number, number]
): BoardTileConfig {
  return {
    index,
    id,
    type: 'property',
    name,
    countryCode,
    groupId,
    groupColor,
    price,
    baseRent,
    rents,
    houseCost,
    hotelCost: houseCost,
    mortgageValue: Math.floor(price / 2),
  };
}

export const deathValleyMap: MapConfig = {
  id: 'death_valley',
  name: 'Death Valley',
  subtitle: 'High-stakes transatlantic showdown across Canada, USA, UK, and Germany.',
  themeKey: 'death_valley',
  accentColor: '#FFC857',
  secondaryColor: '#EF4444',
  boardCenterBg: 'radial-gradient(circle at 50% 45%, #2B1B2E 0%, #101827 72%)',
  startingMoney: 1500,
  startSalary: 200,
  groups: [
    { id: 'ca_east', name: 'Canada East', color: '#F43F5E' },
    { id: 'ca_west', name: 'Canada Metro', color: '#FB7185' },
    { id: 'us_west', name: 'USA Coast & Tech', color: '#38BDF8' },
    { id: 'us_east', name: 'USA Powerhouses', color: '#F59E0B' },
    { id: 'uk_north', name: 'UK Midlands & North', color: '#10B981' },
    { id: 'uk_south', name: 'UK Capital & Heritage', color: '#14B8A6' },
    { id: 'de_north', name: 'Germany Industry', color: '#8B5CF6' },
    { id: 'de_south', name: 'Germany Capitals', color: '#EC4899' },
  ],
  tiles: [
    // Bottom row: 0 -> 10
    { index: 0, id: 'dv_start', type: 'start', name: 'START', price: 0, baseRent: 0, subtitle: 'Collect $200' },
    prop(1, 'dv_ottawa', 'Ottawa', 'CA', 'ca_east', '#F43F5E', 60, 50, 2, [10, 30, 90, 160, 250]),
    { index: 2, id: 'dv_treasure_1', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    prop(3, 'dv_quebec_city', 'Quebec City', 'CA', 'ca_east', '#F43F5E', 60, 50, 4, [20, 60, 180, 320, 450]),
    { index: 4, id: 'dv_earnings_tax', type: 'tax', name: 'Earnings Tax', price: 0, baseRent: 0, taxAmount: 200, taxPercent: 10, subtitle: 'Pay $200 or 10%' },
    { index: 5, id: 'dv_airport_yyz', type: 'airport', name: 'YYZ Airport', countryCode: 'CA', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'Toronto Pearson' },
    prop(6, 'dv_montreal', 'Montreal', 'CA', 'ca_west', '#FB7185', 100, 50, 6, [30, 90, 270, 400, 550]),
    { index: 7, id: 'dv_surprise_1', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(8, 'dv_vancouver', 'Vancouver', 'CA', 'ca_west', '#FB7185', 100, 50, 6, [30, 90, 270, 400, 550]),
    prop(9, 'dv_toronto', 'Toronto', 'CA', 'ca_west', '#FB7185', 120, 50, 8, [40, 100, 300, 450, 600]),

    // Left column: 10 -> 20
    { index: 10, id: 'dv_prison', type: 'prison', name: 'Prison', price: 0, baseRent: 0, subtitle: 'Just Visiting / Jail' },
    prop(11, 'dv_seattle', 'Seattle', 'US', 'us_west', '#38BDF8', 140, 100, 10, [50, 150, 450, 625, 750]),
    { index: 12, id: 'dv_power', type: 'utility', name: 'Power Company', price: 150, baseRent: 4, mortgageValue: 75, subtitle: '4x / 10x Dice' },
    prop(13, 'dv_boston', 'Boston', 'US', 'us_west', '#38BDF8', 140, 100, 10, [50, 150, 450, 625, 750]),
    prop(14, 'dv_chicago', 'Chicago', 'US', 'us_west', '#38BDF8', 160, 100, 12, [60, 180, 500, 700, 900]),
    { index: 15, id: 'dv_airport_ord', type: 'airport', name: 'ORD Airport', countryCode: 'US', price: 200, baseRent: 25, mortgageValue: 100, subtitle: "Chicago O'Hare" },
    prop(16, 'dv_san_francisco', 'San Francisco', 'US', 'us_east', '#F59E0B', 180, 100, 14, [70, 200, 550, 750, 950]),
    { index: 17, id: 'dv_treasure_2', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    prop(18, 'dv_new_york', 'New York', 'US', 'us_east', '#F59E0B', 200, 100, 16, [80, 220, 600, 800, 1000]),
    prop(19, 'dv_glasgow', 'Glasgow', 'GB', 'uk_north', '#10B981', 210, 150, 17, [85, 240, 650, 840, 1020]),

    // Top row: 20 -> 30
    { index: 20, id: 'dv_vacation', type: 'vacation', name: 'Vacation', price: 0, baseRent: 0, subtitle: 'Free Rest & Pool' },
    prop(21, 'dv_liverpool', 'Liverpool', 'GB', 'uk_north', '#10B981', 220, 150, 18, [90, 250, 700, 875, 1050]),
    { index: 22, id: 'dv_surprise_2', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(23, 'dv_birmingham', 'Birmingham', 'GB', 'uk_north', '#10B981', 240, 150, 20, [100, 300, 750, 925, 1100]),
    prop(24, 'dv_manchester', 'Manchester', 'GB', 'uk_south', '#14B8A6', 260, 150, 22, [110, 330, 800, 975, 1150]),
    { index: 25, id: 'dv_airport_lhr', type: 'airport', name: 'LHR Airport', countryCode: 'GB', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'London Heathrow' },
    prop(26, 'dv_cambridge', 'Cambridge', 'GB', 'uk_south', '#14B8A6', 260, 150, 22, [110, 330, 800, 975, 1150]),
    prop(27, 'dv_london', 'London', 'GB', 'uk_south', '#14B8A6', 280, 150, 24, [120, 360, 850, 1025, 1200]),
    { index: 28, id: 'dv_water', type: 'utility', name: 'Water Company', price: 150, baseRent: 4, mortgageValue: 75, subtitle: '4x / 10x Dice' },
    prop(29, 'dv_wolfsburg', 'Wolfsburg', 'DE', 'de_north', '#8B5CF6', 290, 200, 25, [125, 375, 880, 1060, 1240]),

    // Right column: 30 -> 39
    { index: 30, id: 'dv_go_to_prison', type: 'go_to_prison', name: 'Go To Prison', price: 0, baseRent: 0, subtitle: 'Direct Transfer' },
    prop(31, 'dv_cologne', 'Cologne', 'DE', 'de_north', '#8B5CF6', 300, 200, 26, [130, 390, 900, 1100, 1275]),
    prop(32, 'dv_hamburg', 'Hamburg', 'DE', 'de_north', '#8B5CF6', 320, 200, 28, [150, 450, 1000, 1200, 1400]),
    { index: 33, id: 'dv_treasure_3', type: 'treasure', name: 'Treasure', price: 0, baseRent: 0, subtitle: 'Mystery Vault' },
    prop(34, 'dv_frankfurt', 'Frankfurt', 'DE', 'de_south', '#EC4899', 340, 200, 32, [165, 480, 1050, 1250, 1450]),
    { index: 35, id: 'dv_airport_fra', type: 'airport', name: 'FRA Airport', countryCode: 'DE', price: 200, baseRent: 25, mortgageValue: 100, subtitle: 'Frankfurt Intl' },
    { index: 36, id: 'dv_surprise_3', type: 'surprise', name: 'Surprise', price: 0, baseRent: 0, subtitle: 'City Event' },
    prop(37, 'dv_munich', 'Munich', 'DE', 'de_south', '#EC4899', 360, 200, 36, [180, 520, 1150, 1350, 1600]),
    { index: 38, id: 'dv_premium_tax', type: 'tax', name: 'Premium Tax', price: 0, baseRent: 0, taxAmount: 100, subtitle: 'Pay $100' },
    prop(39, 'dv_berlin', 'Berlin', 'DE', 'de_south', '#EC4899', 400, 200, 50, [200, 600, 1400, 1700, 2000]),
  ],
};
