import { Router } from 'express';
import { CHARACTERS } from '../config/characters.js';
import { MAP_LIST, getMapById } from '../game/maps/index.js';
import { roomManager } from '../socket/roomManager.js';
import { dbRepo } from '../database/repository.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'abhi-city-server',
    database: dbRepo.getBackendType(),
    timestamp: Date.now(),
  });
});

router.get('/characters', (_req, res) => {
  res.json({ characters: CHARACTERS });
});

router.get('/maps', (_req, res) => {
  res.json({ maps: MAP_LIST });
});

router.get('/maps/:id', (req, res) => {
  res.json({ map: getMapById(req.params.id) });
});

router.get('/rooms', (_req, res) => {
  res.json({ rooms: roomManager.getPublicLobbyList() });
});

export default router;
