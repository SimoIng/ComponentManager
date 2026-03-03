import { Router, Response } from 'express';
import pool from '../database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/dashboard/stats
router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const componenti = await pool.query('SELECT COUNT(*) as total, COALESCE(SUM(quantita),0) as pezzi FROM componenti');
    const assemblaggi = await pool.query('SELECT COUNT(*) as total FROM assemblaggi');
    const clienti = await pool.query('SELECT COUNT(*) as total FROM clienti');
    const vendite = await pool.query('SELECT COUNT(*) as total FROM vendite');
    const fornitori = await pool.query('SELECT COUNT(*) as total FROM fornitori');
    const interventiAperti = await pool.query("SELECT COUNT(*) as total FROM interventi WHERE stato != 'risolto'");
    const cespiti = await pool.query('SELECT COUNT(*) as total, COALESCE(SUM(prezzo_acquisto),0) as valore FROM cespiti');
    const scorte = await pool.query('SELECT COUNT(*) as total FROM componenti WHERE quantita <= quantita_minima AND quantita_minima > 0');

    res.json({
      componenti: {
        totale: parseInt(componenti.rows[0].total),
        pezzi: parseInt(componenti.rows[0].pezzi),
      },
      assemblaggi: parseInt(assemblaggi.rows[0].total),
      clienti: parseInt(clienti.rows[0].total),
      vendite: parseInt(vendite.rows[0].total),
      fornitori: parseInt(fornitori.rows[0].total),
      interventiAperti: parseInt(interventiAperti.rows[0].total),
      cespiti: {
        totale: parseInt(cespiti.rows[0].total),
        valore: parseFloat(cespiti.rows[0].valore),
      },
      scorteBasse: parseInt(scorte.rows[0].total),
    });
  } catch (err) {
    console.error('Errore getStats:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;