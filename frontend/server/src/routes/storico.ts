import { Router, Response } from 'express';
import pool from '../database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/storico
router.get('/', async (req: AuthRequest, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 100;
  try {
    const result = await pool.query(
      'SELECT * FROM movimenti ORDER BY data_creazione DESC LIMIT $1',
      [limit]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getStorico:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;