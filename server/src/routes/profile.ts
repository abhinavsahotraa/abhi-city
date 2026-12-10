import { Router } from 'express';
import { z } from 'zod';
import { dbRepo } from '../database/repository.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { CHARACTERS } from '../config/characters.js';

const router = Router();

const updateProfileSchema = z.object({
  nickname: z.string().trim().min(2).max(32).optional(),
  selectedCharacterId: z.string().optional(),
  avatarBgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  bio: z.string().max(240).optional(),
  customization: z
    .object({
      hatColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      hairColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      clothingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      accessoryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      tokenRingColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    })
    .optional(),
});

router.get('/profile', requireAuth, async (req: AuthedRequest, res) => {
  const profile = await dbRepo.getProfile(req.auth!.userId);
  const stats = await dbRepo.getPlayerStats(req.auth!.userId);
  const history = await dbRepo.getMatchHistory(req.auth!.userId);
  res.json({ profile, stats, history });
});

router.put('/profile', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update.' });
    return;
  }
  const data = parsed.data;
  if (data.selectedCharacterId && !CHARACTERS.some((c) => c.id === data.selectedCharacterId)) {
    res.status(400).json({ error: 'Invalid character selected.' });
    return;
  }
  const updated = await dbRepo.updateProfileAndCharacter(req.auth!.userId, data);
  res.json({ profile: updated });
});

router.get('/profile/sound', requireAuth, async (req: AuthedRequest, res) => {
  const soundPreferences = await dbRepo.getSoundPreferences(req.auth!.userId);
  res.json({ soundPreferences });
});

router.put('/profile/sound', requireAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({
    musicVolume: z.number().int().min(0).max(100).optional(),
    sfxVolume: z.number().int().min(0).max(100).optional(),
    isMuted: z.boolean().optional(),
    reducedMotion: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid sound preferences.' });
    return;
  }
  const soundPreferences = await dbRepo.updateSoundPreferences(req.auth!.userId, parsed.data);
  res.json({ soundPreferences });
});

router.get('/friends', requireAuth, async (req: AuthedRequest, res) => {
  const data = await dbRepo.listFriendsAndRequests(req.auth!.userId);
  res.json(data);
});

router.get('/friends/search', requireAuth, async (req: AuthedRequest, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    res.json({ users: [] });
    return;
  }
  const users = await dbRepo.searchUsers(q, req.auth!.userId);
  res.json({ users });
});

router.post('/friends/request', requireAuth, async (req: AuthedRequest, res) => {
  const username = String(req.body?.username || '').trim();
  if (!username) {
    res.status(400).json({ error: 'Username required.' });
    return;
  }
  const result = await dbRepo.sendFriendRequest(req.auth!.userId, username);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

router.post('/friends/respond', requireAuth, async (req: AuthedRequest, res) => {
  const requestId = Number(req.body?.requestId);
  const accept = Boolean(req.body?.accept);
  if (!requestId) {
    res.status(400).json({ error: 'Invalid requestId.' });
    return;
  }
  const result = await dbRepo.respondFriendRequest(req.auth!.userId, requestId, accept);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

router.delete('/friends/:friendId', requireAuth, async (req: AuthedRequest, res) => {
  const friendId = Number(req.params.friendId);
  if (friendId) {
    await dbRepo.removeFriend(req.auth!.userId, friendId);
  }
  res.json({ ok: true });
});

export default router;
