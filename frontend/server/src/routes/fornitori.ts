import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/fornitori
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM fornitori ORDER BY nome');
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getFornitori:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/fornitori
router.post('/', async (req: AuthRequest, res: Response) => {
  const { nome, email, telefono, indirizzo, sitoWeb, categoriaMerceologica, note } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome obbligatorio' });

  try {
    const result = await pool.query(
      `INSERT INTO fornitori (nome, email, telefono, indirizzo, sito_web, categoria_merceologica, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [nome, email, telefono, indirizzo, sitoWeb, categoriaMerceologica, note]
    );
    await logMovimento('creazione', 'fornitore', result.rows[0].id,
      `Aggiunto fornitore "${nome}"`, req.user?.username);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Errore addFornitore:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/fornitori/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { nome, email, telefono, indirizzo, sitoWeb, categoriaMerceologica, note } = req.body;
  try {
    const result = await pool.query(
      `UPDATE fornitori SET nome=$1, email=$2, telefono=$3, indirizzo=$4,
         sito_web=$5, categoria_merceologica=$6, note=$7
       WHERE id=$8 RETURNING *`,
      [nome, email, telefono, indirizzo, sitoWeb, categoriaMerceologica, note, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('modifica', 'fornitore', parseInt(req.params.id as string),
      `Modificato fornitore "${nome}"`, req.user?.username);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore updateFornitore:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// DELETE /api/fornitori/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT nome FROM fornitori WHERE id=$1', [req.params.id]);
    const result = await pool.query('DELETE FROM fornitori WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('eliminazione', 'fornitore', parseInt(req.params.id as string),
      `Eliminato fornitore "${existing.rows[0]?.nome}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteFornitore:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;