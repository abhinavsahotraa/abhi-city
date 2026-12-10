import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { dbRepo } from '../database/repository.js';
import { AuthedRequest, requireAuth, signToken } from '../middleware/auth.js';
import { CHARACTERS } from '../config/characters.js';

const router = Router();

const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_.-]+$/),
  email: z.string().trim().email().max(255),
  password: z.string().min(6).max(100),
  characterId: z.string().optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(2).max(255),
  password: z.string().min(1).max(100),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration fields.', details: parsed.error.flatten() });
      return;
    }

    const { username, email, password, characterId } = parsed.data;
    const existingByEmail = await dbRepo.findUserByEmailOrUsername(email);
    if (existingByEmail) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }
    const existingByUser = await dbRepo.findUserByEmailOrUsername(username);
    if (existingByUser) {
      res.status(409).json({ error: 'Username is already taken.' });
      return;
    }

    const validChar = CHARACTERS.find((c) => c.id === characterId)?.id ?? CHARACTERS[0].id;
    const hash = await bcrypt.hash(password, 10);
    const user = await dbRepo.createUser(username, email, hash, validChar);
    const token = signToken({ userId: user.id, username: user.username });
    const profile = await dbRepo.getProfile(user.id);
    const stats = await dbRepo.getPlayerStats(user.id);
    const soundPreferences = await dbRepo.getSoundPreferences(user.id);

    res.status(201).json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
      profile,
      stats,
      soundPreferences,
    });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter your username/email and password.' });
      return;
    }

    const { identifier, password } = parsed.data;
    const user = await dbRepo.findUserByEmailOrUsername(identifier);
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    await dbRepo.setUserOnline(user.id, true);
    const token = signToken({ userId: user.id, username: user.username });
    const profile = await dbRepo.getProfile(user.id);
    const stats = await dbRepo.getPlayerStats(user.id);
    const soundPreferences = await dbRepo.getSoundPreferences(user.id);

    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
      profile,
      stats,
      soundPreferences,
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/logout', requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (req.auth) {
      await dbRepo.setUserOnline(req.auth.userId, false);
    }
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
  }
});

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await dbRepo.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const profile = await dbRepo.getProfile(user.id);
    const stats = await dbRepo.getPlayerStats(user.id);
    const soundPreferences = await dbRepo.getSoundPreferences(user.id);
    res.json({
      user: { id: user.id, username: user.username, email: user.email },
      profile,
      stats,
      soundPreferences,
    });
  } catch (err) {
    console.error('[Auth] Me error:', err);
    res.status(500).json({ error: 'Failed to load account.' });
  }
});

export default router;
