-- ABHI CITY Relational MySQL Schema
-- Covers accounts, character customizations, maps/properties, rooms, live games,
-- trades, social/friends, chat, history, statistics, and sound preferences.

CREATE DATABASE IF NOT EXISTS abhi_city
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE abhi_city;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(32) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('player', 'admin') NOT NULL DEFAULT 'player',
  is_online TINYINT(1) NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_online (is_online)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS characters (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(64) NOT NULL,
  display_name VARCHAR(64) NOT NULL,
  tagline VARCHAR(140) NOT NULL,
  asset_path VARCHAR(255) NOT NULL,
  default_hat_color VARCHAR(16) NOT NULL,
  default_hair_color VARCHAR(16) NOT NULL,
  default_outfit_color VARCHAR(16) NOT NULL,
  default_accent_color VARCHAR(16) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_characters_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  nickname VARCHAR(40) NOT NULL,
  selected_character_id VARCHAR(64) NOT NULL,
  avatar_bg_color VARCHAR(16) NOT NULL DEFAULT '#19D3AE',
  bio VARCHAR(240) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_profiles_char FOREIGN KEY (selected_character_id) REFERENCES characters(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS character_customizations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  character_id VARCHAR(64) NOT NULL,
  hat_color VARCHAR(16) NULL,
  hair_color VARCHAR(16) NULL,
  clothing_color VARCHAR(16) NULL,
  accessory_color VARCHAR(16) NULL,
  skin_accent_color VARCHAR(16) NULL,
  token_ring_color VARCHAR(16) NOT NULL DEFAULT '#19D3AE',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_char_custom_user_char (user_id, character_id),
  CONSTRAINT fk_char_custom_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_char_custom_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maps (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  subtitle VARCHAR(140) NOT NULL,
  theme_key VARCHAR(40) NOT NULL,
  accent_color VARCHAR(16) NOT NULL,
  starting_money INT NOT NULL DEFAULT 1500,
  start_salary INT NOT NULL DEFAULT 200,
  board_size INT NOT NULL DEFAULT 40,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS property_groups (
  id VARCHAR(64) PRIMARY KEY,
  map_id VARCHAR(64) NOT NULL,
  name VARCHAR(64) NOT NULL,
  color_hex VARCHAR(16) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_prop_groups_map FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE CASCADE,
  INDEX idx_prop_groups_map (map_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS properties (
  id VARCHAR(80) PRIMARY KEY,
  map_id VARCHAR(64) NOT NULL,
  group_id VARCHAR(64) NULL,
  tile_index INT NOT NULL,
  tile_type ENUM('start','property','airport','utility','treasure','surprise','tax','prison','go_to_prison','vacation') NOT NULL,
  name VARCHAR(80) NOT NULL,
  country_code VARCHAR(8) NULL,
  purchase_price INT NOT NULL DEFAULT 0,
  base_rent INT NOT NULL DEFAULT 0,
  rent_1_house INT NOT NULL DEFAULT 0,
  rent_2_houses INT NOT NULL DEFAULT 0,
  rent_3_houses INT NOT NULL DEFAULT 0,
  rent_4_houses INT NOT NULL DEFAULT 0,
  rent_hotel INT NOT NULL DEFAULT 0,
  house_cost INT NOT NULL DEFAULT 0,
  hotel_cost INT NOT NULL DEFAULT 0,
  mortgage_value INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_properties_map_tile (map_id, tile_index),
  CONSTRAINT fk_properties_map FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE CASCADE,
  CONSTRAINT fk_properties_group FOREIGN KEY (group_id) REFERENCES property_groups(id) ON DELETE SET NULL,
  INDEX idx_properties_map (map_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(12) NOT NULL,
  host_user_id BIGINT UNSIGNED NULL,
  map_id VARCHAR(64) NOT NULL,
  mode ENUM('public','private','friends','bot_practice','team') NOT NULL DEFAULT 'private',
  status ENUM('lobby','in_progress','finished','closed') NOT NULL DEFAULT 'lobby',
  max_players TINYINT UNSIGNED NOT NULL DEFAULT 6,
  starting_money INT NOT NULL DEFAULT 1500,
  turn_time_seconds INT NOT NULL DEFAULT 60,
  settings_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_game_rooms_code (room_code),
  CONSTRAINT fk_rooms_host FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_rooms_map FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE RESTRICT,
  INDEX idx_rooms_status_mode (status, mode)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_players (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  player_key VARCHAR(64) NOT NULL,
  display_name VARCHAR(40) NOT NULL,
  character_id VARCHAR(64) NOT NULL,
  token_color VARCHAR(16) NOT NULL,
  team_index TINYINT UNSIGNED NULL,
  is_bot TINYINT(1) NOT NULL DEFAULT 0,
  is_host TINYINT(1) NOT NULL DEFAULT 0,
  is_ready TINYINT(1) NOT NULL DEFAULT 0,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_room_players_key (room_id, player_key),
  CONSTRAINT fk_room_players_room FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_room_players_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_room_players_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS games (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  map_id VARCHAR(64) NOT NULL,
  status ENUM('active','finished','abandoned') NOT NULL DEFAULT 'active',
  winner_player_key VARCHAR(64) NULL,
  winner_user_id BIGINT UNSIGNED NULL,
  turn_number INT NOT NULL DEFAULT 1,
  state_snapshot_json LONGTEXT NULL,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_games_room FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_games_map FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE RESTRICT,
  CONSTRAINT fk_games_winner_user FOREIGN KEY (winner_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_games_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_players (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  player_key VARCHAR(64) NOT NULL,
  display_name VARCHAR(40) NOT NULL,
  character_id VARCHAR(64) NOT NULL,
  seat_order TINYINT UNSIGNED NOT NULL,
  team_index TINYINT UNSIGNED NULL,
  is_bot TINYINT(1) NOT NULL DEFAULT 0,
  cash_balance INT NOT NULL DEFAULT 1500,
  board_position INT NOT NULL DEFAULT 0,
  in_prison TINYINT(1) NOT NULL DEFAULT 0,
  prison_turns TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_bankrupt TINYINT(1) NOT NULL DEFAULT 0,
  final_rank TINYINT UNSIGNED NULL,
  net_worth INT NOT NULL DEFAULT 1500,
  UNIQUE KEY uq_game_players_key (game_id, player_key),
  CONSTRAINT fk_game_players_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_game_players_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_game_players_char FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS player_assets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  game_player_id BIGINT UNSIGNED NOT NULL,
  total_properties INT NOT NULL DEFAULT 0,
  total_houses INT NOT NULL DEFAULT 0,
  total_hotels INT NOT NULL DEFAULT 0,
  mortgaged_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_player_assets_player (game_player_id),
  CONSTRAINT fk_player_assets_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_player_assets_gp FOREIGN KEY (game_player_id) REFERENCES game_players(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS property_ownership (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  property_id VARCHAR(80) NOT NULL,
  owner_player_id BIGINT UNSIGNED NOT NULL,
  is_mortgaged TINYINT(1) NOT NULL DEFAULT 0,
  acquired_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_prop_ownership (game_id, property_id),
  CONSTRAINT fk_prop_own_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_prop_own_prop FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  CONSTRAINT fk_prop_own_owner FOREIGN KEY (owner_player_id) REFERENCES game_players(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS property_buildings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ownership_id BIGINT UNSIGNED NOT NULL,
  houses_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  has_hotel TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_prop_buildings_own (ownership_id),
  CONSTRAINT fk_prop_bldg_own FOREIGN KEY (ownership_id) REFERENCES property_ownership(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  from_player_id BIGINT UNSIGNED NULL,
  to_player_id BIGINT UNSIGNED NULL,
  tx_type ENUM('salary','purchase','rent','tax','card','build','mortgage','unmortgage','trade','prison_fine','bankruptcy') NOT NULL,
  amount INT NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_game_tx_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_game_tx_from FOREIGN KEY (from_player_id) REFERENCES game_players(id) ON DELETE SET NULL,
  CONSTRAINT fk_game_tx_to FOREIGN KEY (to_player_id) REFERENCES game_players(id) ON DELETE SET NULL,
  INDEX idx_game_tx_game (game_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trade_offers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  proposer_player_id BIGINT UNSIGNED NOT NULL,
  recipient_player_id BIGINT UNSIGNED NOT NULL,
  offered_cash INT NOT NULL DEFAULT 0,
  requested_cash INT NOT NULL DEFAULT 0,
  status ENUM('pending','accepted','rejected','cancelled','expired') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_trade_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_trade_proposer FOREIGN KEY (proposer_player_id) REFERENCES game_players(id) ON DELETE CASCADE,
  CONSTRAINT fk_trade_recipient FOREIGN KEY (recipient_player_id) REFERENCES game_players(id) ON DELETE CASCADE,
  INDEX idx_trade_game_status (game_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trade_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trade_offer_id BIGINT UNSIGNED NOT NULL,
  side ENUM('offered','requested') NOT NULL,
  property_id VARCHAR(80) NOT NULL,
  CONSTRAINT fk_trade_items_offer FOREIGN KEY (trade_offer_id) REFERENCES trade_offers(id) ON DELETE CASCADE,
  CONSTRAINT fk_trade_items_prop FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS friends (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  friend_user_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_friends_pair (user_id, friend_user_id),
  CONSTRAINT fk_friends_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_friends_friend FOREIGN KEY (friend_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS friend_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sender_user_id BIGINT UNSIGNED NOT NULL,
  receiver_user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending','accepted','declined') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_friend_req_pair (sender_user_id, receiver_user_id),
  CONSTRAINT fk_friend_req_sender FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_friend_req_receiver FOREIGN KEY (receiver_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  sender_user_id BIGINT UNSIGNED NULL,
  sender_name VARCHAR(40) NOT NULL,
  channel ENUM('global','team') NOT NULL DEFAULT 'global',
  team_index TINYINT UNSIGNED NULL,
  message_text VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_room FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_sender FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_chat_room_time (room_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  map_id VARCHAR(64) NOT NULL,
  placement TINYINT UNSIGNED NOT NULL,
  won TINYINT(1) NOT NULL DEFAULT 0,
  final_cash INT NOT NULL DEFAULT 0,
  final_net_worth INT NOT NULL DEFAULT 0,
  properties_owned INT NOT NULL DEFAULT 0,
  duration_seconds INT NOT NULL DEFAULT 0,
  played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_map FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE RESTRICT,
  INDEX idx_history_user_time (user_id, played_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS player_statistics (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  games_played INT UNSIGNED NOT NULL DEFAULT 0,
  games_won INT UNSIGNED NOT NULL DEFAULT 0,
  games_lost INT UNSIGNED NOT NULL DEFAULT 0,
  total_earnings BIGINT NOT NULL DEFAULT 0,
  properties_purchased INT UNSIGNED NOT NULL DEFAULT 0,
  bankruptcies INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_stats_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sound_preferences (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  music_volume TINYINT UNSIGNED NOT NULL DEFAULT 60,
  sfx_volume TINYINT UNSIGNED NOT NULL DEFAULT 80,
  is_muted TINYINT(1) NOT NULL DEFAULT 0,
  reduced_motion TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sound_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
