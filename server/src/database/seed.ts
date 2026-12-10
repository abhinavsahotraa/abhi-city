import { getMysqlPool } from './pool.js';
import { CHARACTERS } from '../config/characters.js';
import { MAP_LIST } from '../game/maps/index.js';

export async function runSeeds(): Promise<void> {
  const pool = getMysqlPool();

  for (const ch of CHARACTERS) {
    await pool.query(
      `INSERT INTO characters (id, slug, display_name, tagline, asset_path, default_hat_color, default_hair_color, default_outfit_color, default_accent_color, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), tagline = VALUES(tagline), asset_path = VALUES(asset_path)`,
      [
        ch.id,
        ch.slug,
        ch.displayName,
        ch.tagline,
        ch.assetPath,
        ch.defaultHatColor,
        ch.defaultHairColor,
        ch.defaultOutfitColor,
        ch.defaultAccentColor,
        ch.sortOrder,
      ]
    );
  }

  for (const map of MAP_LIST) {
    await pool.query(
      `INSERT INTO maps (id, name, subtitle, theme_key, accent_color, starting_money, start_salary, board_size, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name), subtitle = VALUES(subtitle), starting_money = VALUES(starting_money), start_salary = VALUES(start_salary), board_size = VALUES(board_size)`,
      [map.id, map.name, map.subtitle, map.themeKey, map.accentColor, map.startingMoney, map.startSalary, map.tiles.length]
    );

    for (let i = 0; i < map.groups.length; i++) {
      const grp = map.groups[i];
      await pool.query(
        `INSERT INTO property_groups (id, map_id, name, color_hex, sort_order)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), color_hex = VALUES(color_hex), sort_order = VALUES(sort_order)`,
        [`${map.id}_${grp.id}`, map.id, grp.name, grp.color, i]
      );
    }

    for (const tile of map.tiles) {
      const groupId = tile.groupId ? `${map.id}_${tile.groupId}` : null;
      await pool.query(
        `INSERT INTO properties (id, map_id, group_id, tile_index, tile_type, name, country_code, purchase_price, base_rent, rent_1_house, rent_2_houses, rent_3_houses, rent_4_houses, rent_hotel, house_cost, hotel_cost, mortgage_value)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), purchase_price = VALUES(purchase_price), base_rent = VALUES(base_rent)`,
        [
          tile.id,
          map.id,
          groupId,
          tile.index,
          tile.type,
          tile.name,
          tile.countryCode ?? null,
          tile.price,
          tile.baseRent,
          tile.rents?.[0] ?? 0,
          tile.rents?.[1] ?? 0,
          tile.rents?.[2] ?? 0,
          tile.rents?.[3] ?? 0,
          tile.rents?.[4] ?? 0,
          tile.houseCost ?? 0,
          tile.hotelCost ?? 0,
          tile.mortgageValue ?? 0,
        ]
      );
    }
  }

  console.log(`[DB] Seeded ${CHARACTERS.length} characters and ${MAP_LIST.length} maps into MySQL.`);
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  runSeeds()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[DB] Seed failed:', err);
      process.exit(1);
    });
}
