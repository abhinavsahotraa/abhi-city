import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';
import type mysql from 'mysql2/promise';
import { getMysqlPool, testMysqlConnection } from './pool.js';
import { runMigrations } from './migrate.js';
import { runSeeds } from './seed.js';
import { CHARACTERS } from '../config/characters.js';
import { CharacterCustomization } from '../game/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  passwordHash: string;
  role: 'player' | 'admin';
  isOnline: boolean;
  createdAt: string;
}

export interface UserProfileRecord {
  userId: number;
  username: string;
  nickname: string;
  selectedCharacterId: string;
  avatarBgColor: string;
  bio: string;
  customization: CharacterCustomization;
}

export interface SoundPreferencesRecord {
  userId: number;
  musicVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  reducedMotion: boolean;
}

export interface PlayerStatsRecord {
  userId: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  totalEarnings: number;
  propertiesPurchased: number;
  bankruptcies: number;
  winPercentage: number;
}

export interface MatchHistoryRecord {
  id: number;
  gameId: string;
  mapId: string;
  placement: number;
  won: boolean;
  finalCash: number;
  finalNetWorth: number;
  propertiesOwned: number;
  durationSeconds: number;
  playedAt: string;
}

export interface FriendRecord {
  userId: number;
  username: string;
  nickname: string;
  selectedCharacterId: string;
  isOnline: boolean;
}

export interface FriendRequestRecord {
  id: number;
  senderUserId: number;
  senderUsername: string;
  senderNickname: string;
  senderCharacterId: string;
  receiverUserId: number;
  receiverUsername: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface GameSummaryForPersistence {
  gameId: string;
  roomCode: string;
  mapId: string;
  mode: string;
  startedAt: number;
  endedAt: number;
  winnerKey: string | null;
  players: Array<{
    userId: number | null;
    playerKey: string;
    displayName: string;
    characterId: string;
    seatOrder: number;
    teamIndex: number | null;
    isBot: boolean;
    finalCash: number;
    finalNetWorth: number;
    propertiesOwned: number;
    placement: number;
    won: boolean;
    isBankrupt: boolean;
  }>;
}

class DatabaseRepository {
  private useMysql = false;
  private mysqlPool: mysql.Pool | null = null;
  private sqlite: DatabaseSync | null = null;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    const mysqlAvailable = await testMysqlConnection();
    if (mysqlAvailable) {
      try {
        await runMigrations();
        this.mysqlPool = getMysqlPool();
        await runSeeds();
        this.useMysql = true;
        this.initialized = true;
        console.log('[DB] Connected to MySQL backend.');
        return;
      } catch (err) {
        console.warn('[DB] MySQL detected but migration/seed failed, falling back to local SQLite:', err);
      }
    }

    const dataDir = path.resolve(__dirname, '../../data');
    fs.mkdirSync(dataDir, { recursive: true });
    const sqlitePath = path.join(dataDir, 'abhi_city_local.sqlite');
    this.sqlite = new DatabaseSync(sqlitePath);
    this.initSqliteSchema();
    this.useMysql = false;
    this.initialized = true;
    console.log(
      `[DB] MySQL not reachable at configured host/port. Using local SQLite fallback at ${sqlitePath}. (Run MySQL + npm run db:migrate for MySQL persistence.)`
    );
  }

  getBackendType(): 'mysql' | 'sqlite_fallback' {
    return this.useMysql ? 'mysql' : 'sqlite_fallback';
  }

  private initSqliteSchema(): void {
    if (!this.sqlite) return;
    this.sqlite.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'player',
        is_online INTEGER NOT NULL DEFAULT 0,
        last_seen_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        nickname TEXT NOT NULL,
        selected_character_id TEXT NOT NULL,
        avatar_bg_color TEXT NOT NULL DEFAULT '#19D3AE',
        bio TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS character_customizations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL,
        hat_color TEXT,
        hair_color TEXT,
        clothing_color TEXT,
        accessory_color TEXT,
        token_ring_color TEXT NOT NULL DEFAULT '#19D3AE',
        UNIQUE(user_id, character_id)
      );
      CREATE TABLE IF NOT EXISTS sound_preferences (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        music_volume INTEGER NOT NULL DEFAULT 60,
        sfx_volume INTEGER NOT NULL DEFAULT 80,
        is_muted INTEGER NOT NULL DEFAULT 0,
        reduced_motion INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS player_statistics (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        games_played INTEGER NOT NULL DEFAULT 0,
        games_won INTEGER NOT NULL DEFAULT 0,
        games_lost INTEGER NOT NULL DEFAULT 0,
        total_earnings INTEGER NOT NULL DEFAULT 0,
        properties_purchased INTEGER NOT NULL DEFAULT 0,
        bankruptcies INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS game_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_uuid TEXT NOT NULL,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        map_id TEXT NOT NULL,
        placement INTEGER NOT NULL,
        won INTEGER NOT NULL DEFAULT 0,
        final_cash INTEGER NOT NULL DEFAULT 0,
        final_net_worth INTEGER NOT NULL DEFAULT 0,
        properties_owned INTEGER NOT NULL DEFAULT 0,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        played_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS friends (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        friend_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, friend_user_id)
      );
      CREATE TABLE IF NOT EXISTS friend_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        receiver_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(sender_user_id, receiver_user_id)
      );
    `);
  }

  async createUser(username: string, email: string, passwordHash: string, characterId = CHARACTERS[0].id): Promise<UserRecord> {
    if (this.useMysql && this.mysqlPool) {
      const conn = await this.mysqlPool.getConnection();
      try {
        await conn.beginTransaction();
        const [res] = await conn.query<mysql.ResultSetHeader>(
          'INSERT INTO users (username, email, password_hash, is_online) VALUES (?, ?, ?, 1)',
          [username, email, passwordHash]
        );
        const userId = res.insertId;
        await conn.query(
          'INSERT INTO user_profiles (user_id, nickname, selected_character_id) VALUES (?, ?, ?)',
          [userId, username, characterId]
        );
        await conn.query('INSERT INTO player_statistics (user_id) VALUES (?)', [userId]);
        await conn.query('INSERT INTO sound_preferences (user_id) VALUES (?)', [userId]);
        await conn.commit();
        return {
          id: userId,
          username,
          email,
          passwordHash,
          role: 'player',
          isOnline: true,
          createdAt: new Date().toISOString(),
        };
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    const db = this.sqlite!;
    const insertUser = db.prepare('INSERT INTO users (username, email, password_hash, is_online) VALUES (?, ?, ?, 1)');
    const info = insertUser.run(username, email, passwordHash);
    const userId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO user_profiles (user_id, nickname, selected_character_id) VALUES (?, ?, ?)').run(
      userId,
      username,
      characterId
    );
    db.prepare('INSERT INTO player_statistics (user_id) VALUES (?)').run(userId);
    db.prepare('INSERT INTO sound_preferences (user_id) VALUES (?)').run(userId);
    return {
      id: userId,
      username,
      email,
      passwordHash,
      role: 'player',
      isOnline: true,
      createdAt: new Date().toISOString(),
    };
  }

  async findUserByEmailOrUsername(identifier: string): Promise<UserRecord | null> {
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT id, username, email, password_hash, role, is_online, created_at FROM users WHERE email = ? OR username = ? LIMIT 1',
        [identifier, identifier]
      );
      if (!rows.length) return null;
      const r = rows[0];
      return {
        id: Number(r.id),
        username: String(r.username),
        email: String(r.email),
        passwordHash: String(r.password_hash),
        role: r.role === 'admin' ? 'admin' : 'player',
        isOnline: Boolean(r.is_online),
        createdAt: String(r.created_at),
      };
    }

    const row = this.sqlite!.prepare(
      'SELECT id, username, email, password_hash, role, is_online, created_at FROM users WHERE email = ? OR username = ? LIMIT 1'
    ).get(identifier, identifier) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: Number(row.id),
      username: String(row.username),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      role: row.role === 'admin' ? 'admin' : 'player',
      isOnline: Boolean(row.is_online),
      createdAt: String(row.created_at),
    };
  }

  async findUserById(userId: number): Promise<UserRecord | null> {
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT id, username, email, password_hash, role, is_online, created_at FROM users WHERE id = ? LIMIT 1',
        [userId]
      );
      if (!rows.length) return null;
      const r = rows[0];
      return {
        id: Number(r.id),
        username: String(r.username),
        email: String(r.email),
        passwordHash: String(r.password_hash),
        role: r.role === 'admin' ? 'admin' : 'player',
        isOnline: Boolean(r.is_online),
        createdAt: String(r.created_at),
      };
    }

    const row = this.sqlite!.prepare(
      'SELECT id, username, email, password_hash, role, is_online, created_at FROM users WHERE id = ? LIMIT 1'
    ).get(userId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: Number(row.id),
      username: String(row.username),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      role: row.role === 'admin' ? 'admin' : 'player',
      isOnline: Boolean(row.is_online),
      createdAt: String(row.created_at),
    };
  }

  async setUserOnline(userId: number, isOnline: boolean): Promise<void> {
    if (this.useMysql && this.mysqlPool) {
      await this.mysqlPool.query(
        'UPDATE users SET is_online = ?, last_seen_at = CURRENT_TIMESTAMP WHERE id = ?',
        [isOnline ? 1 : 0, userId]
      );
      return;
    }
    this.sqlite!.prepare("UPDATE users SET is_online = ?, last_seen_at = datetime('now') WHERE id = ?").run(
      isOnline ? 1 : 0,
      userId
    );
  }

  async getProfile(userId: number): Promise<UserProfileRecord | null> {
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, p.avatar_bg_color, p.bio
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [userId]
      );
      if (!rows.length) return null;
      const r = rows[0];
      const charId = String(r.selected_character_id);
      const custom = await this.getCharacterCustomization(userId, charId);
      return {
        userId: Number(r.user_id),
        username: String(r.username),
        nickname: String(r.nickname),
        selectedCharacterId: charId,
        avatarBgColor: String(r.avatar_bg_color),
        bio: String(r.bio),
        customization: custom,
      };
    }

    const r = this.sqlite!.prepare(
      `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, p.avatar_bg_color, p.bio
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ? LIMIT 1`
    ).get(userId) as Record<string, unknown> | undefined;
    if (!r) return null;
    const charId = String(r.selected_character_id);
    const custom = await this.getCharacterCustomization(userId, charId);
    return {
      userId: Number(r.user_id),
      username: String(r.username),
      nickname: String(r.nickname),
      selectedCharacterId: charId,
      avatarBgColor: String(r.avatar_bg_color),
      bio: String(r.bio),
      customization: custom,
    };
  }

  async getCharacterCustomization(userId: number, characterId: string): Promise<CharacterCustomization> {
    const def = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
    const fallback: CharacterCustomization = {
      hatColor: def.defaultHatColor,
      hairColor: def.defaultHairColor,
      clothingColor: def.defaultOutfitColor,
      accessoryColor: def.defaultAccentColor,
      tokenRingColor: '#19D3AE',
    };

    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT hat_color, hair_color, clothing_color, accessory_color, token_ring_color FROM character_customizations WHERE user_id = ? AND character_id = ? LIMIT 1',
        [userId, characterId]
      );
      if (!rows.length) return fallback;
      const r = rows[0];
      return {
        hatColor: (r.hat_color as string) || fallback.hatColor,
        hairColor: (r.hair_color as string) || fallback.hairColor,
        clothingColor: (r.clothing_color as string) || fallback.clothingColor,
        accessoryColor: (r.accessory_color as string) || fallback.accessoryColor,
        tokenRingColor: String(r.token_ring_color || '#19D3AE'),
      };
    }

    const r = this.sqlite!.prepare(
      'SELECT hat_color, hair_color, clothing_color, accessory_color, token_ring_color FROM character_customizations WHERE user_id = ? AND character_id = ? LIMIT 1'
    ).get(userId, characterId) as Record<string, unknown> | undefined;
    if (!r) return fallback;
    return {
      hatColor: (r.hat_color as string) || fallback.hatColor,
      hairColor: (r.hair_color as string) || fallback.hairColor,
      clothingColor: (r.clothing_color as string) || fallback.clothingColor,
      accessoryColor: (r.accessory_color as string) || fallback.accessoryColor,
      tokenRingColor: String(r.token_ring_color || '#19D3AE'),
    };
  }

  async updateProfileAndCharacter(
    userId: number,
    updates: {
      nickname?: string;
      selectedCharacterId?: string;
      avatarBgColor?: string;
      bio?: string;
      customization?: Partial<CharacterCustomization>;
    }
  ): Promise<UserProfileRecord | null> {
    const current = await this.getProfile(userId);
    if (!current) return null;

    const nickname = updates.nickname ?? current.nickname;
    const charId = updates.selectedCharacterId ?? current.selectedCharacterId;
    const avatarBgColor = updates.avatarBgColor ?? current.avatarBgColor;
    const bio = updates.bio ?? current.bio;

    if (this.useMysql && this.mysqlPool) {
      await this.mysqlPool.query(
        'UPDATE user_profiles SET nickname = ?, selected_character_id = ?, avatar_bg_color = ?, bio = ? WHERE user_id = ?',
        [nickname, charId, avatarBgColor, bio, userId]
      );
      if (updates.customization) {
        const c = { ...current.customization, ...updates.customization };
        await this.mysqlPool.query(
          `INSERT INTO character_customizations (user_id, character_id, hat_color, hair_color, clothing_color, accessory_color, token_ring_color)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE hat_color = VALUES(hat_color), hair_color = VALUES(hair_color), clothing_color = VALUES(clothing_color), accessory_color = VALUES(accessory_color), token_ring_color = VALUES(token_ring_color)`,
          [userId, charId, c.hatColor ?? null, c.hairColor ?? null, c.clothingColor ?? null, c.accessoryColor ?? null, c.tokenRingColor]
        );
      }
    } else {
      this.sqlite!.prepare(
        'UPDATE user_profiles SET nickname = ?, selected_character_id = ?, avatar_bg_color = ?, bio = ? WHERE user_id = ?'
      ).run(nickname, charId, avatarBgColor, bio, userId);

      if (updates.customization) {
        const c = { ...current.customization, ...updates.customization };
        this.sqlite!.prepare(
          `INSERT INTO character_customizations (user_id, character_id, hat_color, hair_color, clothing_color, accessory_color, token_ring_color)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, character_id) DO UPDATE SET
             hat_color = excluded.hat_color,
             hair_color = excluded.hair_color,
             clothing_color = excluded.clothing_color,
             accessory_color = excluded.accessory_color,
             token_ring_color = excluded.token_ring_color`
        ).run(userId, charId, c.hatColor ?? null, c.hairColor ?? null, c.clothingColor ?? null, c.accessoryColor ?? null, c.tokenRingColor);
      }
    }

    return this.getProfile(userId);
  }

  async getSoundPreferences(userId: number): Promise<SoundPreferencesRecord> {
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT user_id, music_volume, sfx_volume, is_muted, reduced_motion FROM sound_preferences WHERE user_id = ? LIMIT 1',
        [userId]
      );
      if (!rows.length) return { userId, musicVolume: 60, sfxVolume: 80, isMuted: false, reducedMotion: false };
      const r = rows[0];
      return {
        userId,
        musicVolume: Number(r.music_volume),
        sfxVolume: Number(r.sfx_volume),
        isMuted: Boolean(r.is_muted),
        reducedMotion: Boolean(r.reduced_motion),
      };
    }

    const r = this.sqlite!.prepare(
      'SELECT user_id, music_volume, sfx_volume, is_muted, reduced_motion FROM sound_preferences WHERE user_id = ? LIMIT 1'
    ).get(userId) as Record<string, unknown> | undefined;
    if (!r) return { userId, musicVolume: 60, sfxVolume: 80, isMuted: false, reducedMotion: false };
    return {
      userId,
      musicVolume: Number(r.music_volume),
      sfxVolume: Number(r.sfx_volume),
      isMuted: Boolean(r.is_muted),
      reducedMotion: Boolean(r.reduced_motion),
    };
  }

  async updateSoundPreferences(userId: number, prefs: Partial<Omit<SoundPreferencesRecord, 'userId'>>): Promise<SoundPreferencesRecord> {
    const cur = await this.getSoundPreferences(userId);
    const next = {
      musicVolume: prefs.musicVolume ?? cur.musicVolume,
      sfxVolume: prefs.sfxVolume ?? cur.sfxVolume,
      isMuted: prefs.isMuted ?? cur.isMuted,
      reducedMotion: prefs.reducedMotion ?? cur.reducedMotion,
    };

    if (this.useMysql && this.mysqlPool) {
      await this.mysqlPool.query(
        `INSERT INTO sound_preferences (user_id, music_volume, sfx_volume, is_muted, reduced_motion)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE music_volume = VALUES(music_volume), sfx_volume = VALUES(sfx_volume), is_muted = VALUES(is_muted), reduced_motion = VALUES(reduced_motion)`,
        [userId, next.musicVolume, next.sfxVolume, next.isMuted ? 1 : 0, next.reducedMotion ? 1 : 0]
      );
    } else {
      this.sqlite!.prepare(
        `INSERT INTO sound_preferences (user_id, music_volume, sfx_volume, is_muted, reduced_motion)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET music_volume = excluded.music_volume, sfx_volume = excluded.sfx_volume, is_muted = excluded.is_muted, reduced_motion = excluded.reduced_motion`
      ).run(userId, next.musicVolume, next.sfxVolume, next.isMuted ? 1 : 0, next.reducedMotion ? 1 : 0);
    }

    return { userId, ...next };
  }

  async getPlayerStats(userId: number): Promise<PlayerStatsRecord> {
    const compute = (r: Record<string, unknown>): PlayerStatsRecord => {
      const gp = Number(r.games_played || 0);
      const gw = Number(r.games_won || 0);
      return {
        userId,
        gamesPlayed: gp,
        gamesWon: gw,
        gamesLost: Number(r.games_lost || 0),
        totalEarnings: Number(r.total_earnings || 0),
        propertiesPurchased: Number(r.properties_purchased || 0),
        bankruptcies: Number(r.bankruptcies || 0),
        winPercentage: gp > 0 ? Math.round((gw / gp) * 100) : 0,
      };
    };

    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT * FROM player_statistics WHERE user_id = ? LIMIT 1',
        [userId]
      );
      return rows.length ? compute(rows[0]) : compute({});
    }
    const row = this.sqlite!.prepare('SELECT * FROM player_statistics WHERE user_id = ? LIMIT 1').get(userId) as
      | Record<string, unknown>
      | undefined;
    return row ? compute(row) : compute({});
  }

  async getMatchHistory(userId: number, limit = 20): Promise<MatchHistoryRecord[]> {
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT id, game_id, map_id, placement, won, final_cash, final_net_worth, properties_owned, duration_seconds, played_at FROM game_history WHERE user_id = ? ORDER BY played_at DESC LIMIT ?',
        [userId, limit]
      );
      return rows.map((r) => ({
        id: Number(r.id),
        gameId: String(r.game_id),
        mapId: String(r.map_id),
        placement: Number(r.placement),
        won: Boolean(r.won),
        finalCash: Number(r.final_cash),
        finalNetWorth: Number(r.final_net_worth),
        propertiesOwned: Number(r.properties_owned),
        durationSeconds: Number(r.duration_seconds),
        playedAt: String(r.played_at),
      }));
    }

    const rows = this.sqlite!.prepare(
      'SELECT id, game_uuid, map_id, placement, won, final_cash, final_net_worth, properties_owned, duration_seconds, played_at FROM game_history WHERE user_id = ? ORDER BY id DESC LIMIT ?'
    ).all(userId, limit) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: Number(r.id),
      gameId: String(r.game_uuid),
      mapId: String(r.map_id),
      placement: Number(r.placement),
      won: Boolean(r.won),
      finalCash: Number(r.final_cash),
      finalNetWorth: Number(r.final_net_worth),
      propertiesOwned: Number(r.properties_owned),
      durationSeconds: Number(r.duration_seconds),
      playedAt: String(r.played_at),
    }));
  }

  async recordCompletedGame(summary: GameSummaryForPersistence): Promise<void> {
    const durationSeconds = Math.max(1, Math.round((summary.endedAt - summary.startedAt) / 1000));

    if (this.useMysql && this.mysqlPool) {
      const conn = await this.mysqlPool.getConnection();
      try {
        await conn.beginTransaction();
        const [roomRes] = await conn.query<mysql.ResultSetHeader>(
          `INSERT INTO game_rooms (room_code, map_id, mode, status, settings_json)
           VALUES (?, ?, ?, 'finished', '{}')
           ON DUPLICATE KEY UPDATE status = 'finished'`,
          [`${summary.roomCode}_${Date.now().toString().slice(-4)}`, summary.mapId, summary.mode]
        );
        const roomId = roomRes.insertId;
        const winner = summary.players.find((p) => p.playerKey === summary.winnerKey);
        const [gameRes] = await conn.query<mysql.ResultSetHeader>(
          `INSERT INTO games (room_id, map_id, status, winner_player_key, winner_user_id, ended_at)
           VALUES (?, ?, 'finished', ?, ?, CURRENT_TIMESTAMP)`,
          [roomId, summary.mapId, summary.winnerKey, winner?.userId ?? null]
        );
        const dbGameId = gameRes.insertId;

        for (const p of summary.players) {
          await conn.query(
            `INSERT INTO game_players (game_id, user_id, player_key, display_name, character_id, seat_order, team_index, is_bot, cash_balance, is_bankrupt, final_rank, net_worth)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              dbGameId,
              p.userId,
              p.playerKey,
              p.displayName,
              p.characterId,
              p.seatOrder,
              p.teamIndex,
              p.isBot ? 1 : 0,
              p.finalCash,
              p.isBankrupt ? 1 : 0,
              p.placement,
              p.finalNetWorth,
            ]
          );

          if (p.userId) {
            await conn.query(
              `INSERT INTO game_history (game_id, user_id, map_id, placement, won, final_cash, final_net_worth, properties_owned, duration_seconds)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                dbGameId,
                p.userId,
                summary.mapId,
                p.placement,
                p.won ? 1 : 0,
                p.finalCash,
                p.finalNetWorth,
                p.propertiesOwned,
                durationSeconds,
              ]
            );
            await conn.query(
              `UPDATE player_statistics
               SET games_played = games_played + 1,
                   games_won = games_won + ?,
                   games_lost = games_lost + ?,
                   total_earnings = total_earnings + ?,
                   properties_purchased = properties_purchased + ?,
                   bankruptcies = bankruptcies + ?
               WHERE user_id = ?`,
              [
                p.won ? 1 : 0,
                p.won ? 0 : 1,
                Math.max(0, p.finalNetWorth),
                p.propertiesOwned,
                p.isBankrupt ? 1 : 0,
                p.userId,
              ]
            );
          }
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        console.error('[DB] Failed to persist MySQL game summary:', err);
      } finally {
        conn.release();
      }
      return;
    }

    const db = this.sqlite!;
    for (const p of summary.players) {
      if (!p.userId) continue;
      db.prepare(
        `INSERT INTO game_history (game_uuid, user_id, map_id, placement, won, final_cash, final_net_worth, properties_owned, duration_seconds)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        summary.gameId,
        p.userId,
        summary.mapId,
        p.placement,
        p.won ? 1 : 0,
        p.finalCash,
        p.finalNetWorth,
        p.propertiesOwned,
        durationSeconds
      );
      db.prepare(
        `UPDATE player_statistics
         SET games_played = games_played + 1,
             games_won = games_won + ?,
             games_lost = games_lost + ?,
             total_earnings = total_earnings + ?,
             properties_purchased = properties_purchased + ?,
             bankruptcies = bankruptcies + ?
         WHERE user_id = ?`
      ).run(
        p.won ? 1 : 0,
        p.won ? 0 : 1,
        Math.max(0, p.finalNetWorth),
        p.propertiesOwned,
        p.isBankrupt ? 1 : 0,
        p.userId
      );
    }
  }

  async searchUsers(query: string, excludeUserId: number): Promise<FriendRecord[]> {
    const pattern = `%${query}%`;
    if (this.useMysql && this.mysqlPool) {
      const [rows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, u.is_online
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         WHERE u.id != ? AND (u.username LIKE ? OR p.nickname LIKE ?)
         LIMIT 15`,
        [excludeUserId, pattern, pattern]
      );
      return rows.map((r) => ({
        userId: Number(r.user_id),
        username: String(r.username),
        nickname: String(r.nickname),
        selectedCharacterId: String(r.selected_character_id),
        isOnline: Boolean(r.is_online),
      }));
    }

    const rows = this.sqlite!.prepare(
      `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, u.is_online
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id != ? AND (u.username LIKE ? OR p.nickname LIKE ?)
       LIMIT 15`
    ).all(excludeUserId, pattern, pattern) as Record<string, unknown>[];
    return rows.map((r) => ({
      userId: Number(r.user_id),
      username: String(r.username),
      nickname: String(r.nickname),
      selectedCharacterId: String(r.selected_character_id),
      isOnline: Boolean(r.is_online),
    }));
  }

  async listFriendsAndRequests(userId: number): Promise<{
    friends: FriendRecord[];
    incoming: FriendRequestRecord[];
    outgoing: FriendRequestRecord[];
  }> {
    if (this.useMysql && this.mysqlPool) {
      const [fRows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, u.is_online
         FROM friends f
         JOIN users u ON u.id = f.friend_user_id
         JOIN user_profiles p ON p.user_id = u.id
         WHERE f.user_id = ?`,
        [userId]
      );
      const [reqRows] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        `SELECT fr.id, fr.sender_user_id, su.username AS sender_username, sp.nickname AS sender_nickname, sp.selected_character_id AS sender_char_id,
                fr.receiver_user_id, ru.username AS receiver_username, fr.status, fr.created_at
         FROM friend_requests fr
         JOIN users su ON su.id = fr.sender_user_id
         JOIN user_profiles sp ON sp.user_id = su.id
         JOIN users ru ON ru.id = fr.receiver_user_id
         WHERE (fr.receiver_user_id = ? OR fr.sender_user_id = ?) AND fr.status = 'pending'`,
        [userId, userId]
      );
      const mappedReqs: FriendRequestRecord[] = reqRows.map((r) => ({
        id: Number(r.id),
        senderUserId: Number(r.sender_user_id),
        senderUsername: String(r.sender_username),
        senderNickname: String(r.sender_nickname),
        senderCharacterId: String(r.sender_char_id),
        receiverUserId: Number(r.receiver_user_id),
        receiverUsername: String(r.receiver_username),
        status: 'pending',
        createdAt: String(r.created_at),
      }));
      return {
        friends: fRows.map((r) => ({
          userId: Number(r.user_id),
          username: String(r.username),
          nickname: String(r.nickname),
          selectedCharacterId: String(r.selected_character_id),
          isOnline: Boolean(r.is_online),
        })),
        incoming: mappedReqs.filter((r) => r.receiverUserId === userId),
        outgoing: mappedReqs.filter((r) => r.senderUserId === userId),
      };
    }

    const db = this.sqlite!;
    const fRows = db.prepare(
      `SELECT u.id AS user_id, u.username, p.nickname, p.selected_character_id, u.is_online
       FROM friends f
       JOIN users u ON u.id = f.friend_user_id
       JOIN user_profiles p ON p.user_id = u.id
       WHERE f.user_id = ?`
    ).all(userId) as Record<string, unknown>[];

    const reqRows = db.prepare(
      `SELECT fr.id, fr.sender_user_id, su.username AS sender_username, sp.nickname AS sender_nickname, sp.selected_character_id AS sender_char_id,
              fr.receiver_user_id, ru.username AS receiver_username, fr.status, fr.created_at
       FROM friend_requests fr
       JOIN users su ON su.id = fr.sender_user_id
       JOIN user_profiles sp ON sp.user_id = su.id
       JOIN users ru ON ru.id = fr.receiver_user_id
       WHERE (fr.receiver_user_id = ? OR fr.sender_user_id = ?) AND fr.status = 'pending'`
    ).all(userId, userId) as Record<string, unknown>[];

    const mappedReqs: FriendRequestRecord[] = reqRows.map((r) => ({
      id: Number(r.id),
      senderUserId: Number(r.sender_user_id),
      senderUsername: String(r.sender_username),
      senderNickname: String(r.sender_nickname),
      senderCharacterId: String(r.sender_char_id),
      receiverUserId: Number(r.receiver_user_id),
      receiverUsername: String(r.receiver_username),
      status: 'pending',
      createdAt: String(r.created_at),
    }));

    return {
      friends: fRows.map((r) => ({
        userId: Number(r.user_id),
        username: String(r.username),
        nickname: String(r.nickname),
        selectedCharacterId: String(r.selected_character_id),
        isOnline: Boolean(r.is_online),
      })),
      incoming: mappedReqs.filter((r) => r.receiverUserId === userId),
      outgoing: mappedReqs.filter((r) => r.senderUserId === userId),
    };
  }

  async sendFriendRequest(senderId: number, receiverUsername: string): Promise<{ ok: boolean; error?: string }> {
    const target = await this.findUserByEmailOrUsername(receiverUsername);
    if (!target) return { ok: false, error: 'Player not found.' };
    if (target.id === senderId) return { ok: false, error: 'You cannot add yourself.' };

    if (this.useMysql && this.mysqlPool) {
      const [existingFriend] = await this.mysqlPool.query<mysql.RowDataPacket[]>(
        'SELECT id FROM friends WHERE user_id = ? AND friend_user_id = ?',
        [senderId, target.id]
      );
      if (existingFriend.length) return { ok: false, error: 'Already friends.' };

      await this.mysqlPool.query(
        `INSERT INTO friend_requests (sender_user_id, receiver_user_id, status)
         VALUES (?, ?, 'pending')
         ON DUPLICATE KEY UPDATE status = 'pending'`,
        [senderId, target.id]
      );
      return { ok: true };
    }

    const db = this.sqlite!;
    const existing = db.prepare('SELECT id FROM friends WHERE user_id = ? AND friend_user_id = ?').get(senderId, target.id);
    if (existing) return { ok: false, error: 'Already friends.' };

    db.prepare(
      `INSERT INTO friend_requests (sender_user_id, receiver_user_id, status)
       VALUES (?, ?, 'pending')
       ON CONFLICT(sender_user_id, receiver_user_id) DO UPDATE SET status = 'pending'`
    ).run(senderId, target.id);
    return { ok: true };
  }

  async respondFriendRequest(userId: number, requestId: number, accept: boolean): Promise<{ ok: boolean; error?: string }> {
    if (this.useMysql && this.mysqlPool) {
      const conn = await this.mysqlPool.getConnection();
      try {
        const [rows] = await conn.query<mysql.RowDataPacket[]>(
          "SELECT * FROM friend_requests WHERE id = ? AND receiver_user_id = ? AND status = 'pending' LIMIT 1",
          [requestId, userId]
        );
        if (!rows.length) return { ok: false, error: 'Request not found.' };
        const req = rows[0];
        await conn.beginTransaction();
        await conn.query('UPDATE friend_requests SET status = ? WHERE id = ?', [accept ? 'accepted' : 'declined', requestId]);
        if (accept) {
          await conn.query('INSERT IGNORE INTO friends (user_id, friend_user_id) VALUES (?, ?), (?, ?)', [
            userId,
            req.sender_user_id,
            req.sender_user_id,
            userId,
          ]);
        }
        await conn.commit();
        return { ok: true };
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    const db = this.sqlite!;
    const req = db
      .prepare("SELECT * FROM friend_requests WHERE id = ? AND receiver_user_id = ? AND status = 'pending' LIMIT 1")
      .get(requestId, userId) as Record<string, unknown> | undefined;
    if (!req) return { ok: false, error: 'Request not found.' };
    db.prepare('UPDATE friend_requests SET status = ? WHERE id = ?').run(accept ? 'accepted' : 'declined', requestId);
    if (accept) {
      const senderId = Number(req.sender_user_id);
      db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_user_id) VALUES (?, ?)').run(userId, senderId);
      db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_user_id) VALUES (?, ?)').run(senderId, userId);
    }
    return { ok: true };
  }

  async removeFriend(userId: number, friendUserId: number): Promise<void> {
    if (this.useMysql && this.mysqlPool) {
      await this.mysqlPool.query(
        'DELETE FROM friends WHERE (user_id = ? AND friend_user_id = ?) OR (user_id = ? AND friend_user_id = ?)',
        [userId, friendUserId, friendUserId, userId]
      );
      return;
    }
    this.sqlite!.prepare(
      'DELETE FROM friends WHERE (user_id = ? AND friend_user_id = ?) OR (user_id = ? AND friend_user_id = ?)'
    ).run(userId, friendUserId, friendUserId, userId);
  }
}

export const dbRepo = new DatabaseRepository();
