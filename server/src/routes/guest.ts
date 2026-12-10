import { Router } from 'express';
import { guestStore } from '../game/guestStore.js';
import { roomManager } from '../socket/roomManager.js';

const router = Router();

function extractToken(req: { headers: Record<string, unknown> }): string | null {
  const headerToken = req.headers['x-guest-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) return headerToken.trim();
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

router.post('/session', (req, res) => {
  const existingToken = typeof req.body?.sessionToken === 'string' ? req.body.sessionToken : extractToken(req);
  const existing = existingToken ? guestStore.getByToken(existingToken) : null;

  if (existing) {
    const updated = guestStore.updateSession(existing.sessionToken, {
      nickname: req.body?.nickname,
      characterId: req.body?.characterId,
      customization: req.body?.customization,
    });
    res.json({
      restored: true,
      serverRestarted: false,
      serverInstanceId: guestStore.serverInstanceId,
      session: updated,
    });
    return;
  }

  const created = guestStore.createSession({
    nickname: req.body?.nickname,
    characterId: req.body?.characterId,
    customization: req.body?.customization,
  });

  res.status(201).json({
    restored: false,
    serverRestarted: Boolean(existingToken),
    serverInstanceId: guestStore.serverInstanceId,
    session: created,
  });
});

router.get('/session', (req, res) => {
  const token = extractToken(req);
  const session = guestStore.getByToken(token);
  if (!session) {
    res.status(404).json({
      error: 'Guest session expired or server restarted.',
      serverInstanceId: guestStore.serverInstanceId,
    });
    return;
  }
  res.json({
    serverInstanceId: guestStore.serverInstanceId,
    session,
  });
});

router.put('/session', (req, res) => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Guest session token required.' });
    return;
  }
  const updated = guestStore.updateSession(token, {
    nickname: req.body?.nickname,
    characterId: req.body?.characterId,
    customization: req.body?.customization,
  });
  if (!updated) {
    res.status(404).json({
      error: 'Guest session not found (server may have restarted).',
      serverInstanceId: guestStore.serverInstanceId,
    });
    return;
  }
  res.json({
    serverInstanceId: guestStore.serverInstanceId,
    session: updated,
  });
});

router.get('/history', (_req, res) => {
  res.json({
    serverInstanceId: guestStore.serverInstanceId,
    history: roomManager.getSessionGameHistory(),
  });
});

export default router;
