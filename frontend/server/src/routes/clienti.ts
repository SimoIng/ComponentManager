import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/clienti
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM clienti ORDER BY nome');
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getClienti:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// GET /api/clienti/search?q=testo
router.get('/search', async (req: AuthRequest, res: Response) => {
  const q = `%${req.query.q || ''}%`;
  try {
    const result = await pool.query(
      `SELECT * FROM clienti WHERE nome ILIKE $1 OR citta ILIKE $1 ORDER BY nome`,
      [q]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Errore searchClienti:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/clienti
router.post('/', async (req: AuthRequest, res: Response) => {
  const { nome, telefono, email, indirizzo, citta } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome obbligatorio' });

  try {
    const result = await pool.query(
      `INSERT INTO clienti (nome, telefono, email, indirizzo, citta)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nome, telefono, email, indirizzo, citta]
    );
    const cliente = result.rows[0];
    await logMovimento('creazione', 'cliente', cliente.id,
      `Aggiunto cliente "${nome}"`, req.user?.username);
    res.status(201).json(cliente);
  } catch (err) {
    console.error('Errore addCliente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/clienti/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { nome, telefono, email, indirizzo, citta } = req.body;
  try {
    const result = await pool.query(
      `UPDATE clienti SET nome=$1, telefono=$2, email=$3, indirizzo=$4, citta=$5
       WHERE id=$6 RETURNING *`,
      [nome, telefono, email, indirizzo, citta, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('modifica', 'cliente', parseInt(req.params.id as string),
      `Modificato cliente "${nome}"`, req.user?.username);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore updateCliente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// DELETE /api/clienti/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT nome FROM clienti WHERE id=$1', [req.params.id]);
    const result = await pool.query('DELETE FROM clienti WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('eliminazione', 'cliente', parseInt(req.params.id as string),
      `Eliminato cliente "${existing.rows[0]?.nome}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteCliente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;