-- ABHI CITY Seed Data (Characters + Playable Maps)
-- Run programmatically via `npm run db:seed` for full tile synchronization,
-- or source this file directly for base character and map rows.

USE abhi_city;

INSERT INTO characters (id, slug, display_name, tagline, asset_path, default_hat_color, default_hair_color, default_outfit_color, default_accent_color, sort_order) VALUES
('char_01_peace_hippie', 'peace-hippie', 'Zen Groover', 'Peace, love, and hostile property takeovers.', '/assets/characters/char_01_peace_hippie.png', '#4ECDC4', '#1E1B18', '#19D3AE', '#4ECDC4', 1),
('char_02_dj_snapback', 'dj-snapback', 'DJ Cashflow', 'Drops sick beats and raises rent on every drop.', '/assets/characters/char_02_dj_snapback.png', '#D96B43', '#1E1B18', '#FFC857', '#D8CA58', 2),
('char_03_eyepatch_rogue', 'eyepatch-rogue', 'One-Eye Jack', 'Lost an eye in a boardroom brawl, never misses rent.', '/assets/characters/char_03_eyepatch_rogue.png', '#1E1B18', '#2B2623', '#8B5CF6', '#E06A7B', 3),
('char_04_coffee_nerd', 'coffee-nerd', 'Espresso Eddy', 'Triple-shot caffeine powers his real-estate spreadsheets.', '/assets/characters/char_04_coffee_nerd.png', '#C48A69', '#1E1B18', '#7B68EE', '#6D628C', 4),
('char_05_clown_jester', 'clown-jester', 'Bobo Tycoon', 'Laughs all the way to the bank while you go bankrupt.', '/assets/characters/char_05_clown_jester.png', '#DFD268', '#DFD268', '#69B8A3', '#D6453A', 5),
('char_06_outback_drifter', 'outback-drifter', 'Dusty Maverick', 'Rides in from the desert to buy every airport.', '/assets/characters/char_06_outback_drifter.png', '#8D765F', '#1E1B18', '#C96F66', '#C97B72', 6),
('char_07_inmate_317', 'inmate-317', 'Convict #317', 'Knows every shortcut in and out of Prison.', '/assets/characters/char_07_inmate_317.png', '#E5B94E', '#2B2623', '#E87448', '#E5B94E', 7),
('char_08_biker_enforcer', 'biker-enforcer', 'Brutus Steel', 'Collects overdue rent in person, no exceptions.', '/assets/characters/char_08_biker_enforcer.png', '#4A5568', '#2B2623', '#101827', '#FFC857', 8),
('char_09_lumberjack_beanie', 'lumberjack-beanie', 'Timber Jack', 'Chops down monopolies and builds hotels by noon.', '/assets/characters/char_09_lumberjack_beanie.png', '#56B3A4', '#1E1B18', '#D9534F', '#D9534F', 9),
('char_10_grumpy_magistrate', 'grumpy-magistrate', 'Judge Grump', 'Rules every trade in his favor. Order in the city!', '/assets/characters/char_10_grumpy_magistrate.png', '#1E1B18', '#7D689E', '#1E1B18', '#7D689E', 10),
('char_11_chill_smirker', 'chill-smirker', 'Slick Mikey', 'Always three trades ahead with a knowing smirk.', '/assets/characters/char_11_chill_smirker.png', '#1E1B18', '#1E1B18', '#19D3AE', '#8B5CF6', 11),
('char_12_captain_bandana', 'captain-bandana', 'Captain Goldsmoke', 'Commands the high seas, airports, and luxury towers.', '/assets/characters/char_12_captain_bandana.png', '#C9443A', '#1E1B18', '#FFC857', '#E5BF59', 12)
ON DUPLICATE KEY UPDATE display_name = VALUES(display_name);

INSERT INTO maps (id, name, subtitle, theme_key, accent_color, starting_money, start_salary, board_size, is_active) VALUES
('mr_worldwide', 'Mr. Worldwide', '25 iconic global cities across 9 nations — the flagship Abhi City world tour.', 'worldwide', '#19D3AE', 1500, 200, 44, 1),
('death_valley', 'Death Valley', 'High-stakes transatlantic showdown across Canada, USA, UK, and Germany.', 'death_valley', '#FFC857', 1500, 200, 40, 1),
('neon_metropolis', 'Neon Skylines', 'Futuristic Asia-Pacific & Gulf financial hubs illuminated in electric teal and violet.', 'neon_skyline', '#38BDF8', 1600, 220, 40, 1),
('riviera_gold', 'Riviera Gold', 'Sunlit Mediterranean ports, Alpine banking capitals, and royal European estates.', 'riviera_gold', '#FFC857', 1500, 200, 40, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);
