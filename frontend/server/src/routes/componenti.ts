import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

// Tutte le route richiedono autenticazione
router.use(authMiddleware);

/**
 * Normalizza e valida :id
 * (TypeScript a volte vede req.params.id come string | string[])
 */
function getIdFromParams(req: AuthRequest, res: Response): number | null {
  const raw = (req.params as any).id as string | string[] | undefined;

  const idStr = Array.isArray(raw) ? raw[0] : raw;
  const id = parseInt(idStr ?? '', 10);

  if (!idStr || Number.isNaN(id)) {
    res.status(400).json({ error: 'id non valido' });
    return null;
  }

  return id;
}

// GET /api/componenti — lista tutti
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM componenti ORDER BY data_creazione DESC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getComponenti:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// GET /api/componenti/search?q=testo — ricerca
router.get('/search', async (req: AuthRequest, res: Response) => {
  const q = `%${req.query.q || ''}%`;
  try {
    const result = await pool.query(
      `SELECT * FROM componenti
       WHERE nome ILIKE $1 OR codice ILIKE $1 OR categoria ILIKE $1
       ORDER BY nome`,
      [q]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Errore searchComponenti:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// GET /api/componenti/:id — singolo componente
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = getIdFromParams(req, res);
  if (id === null) return;

  try {
    const result = await pool.query(
      'SELECT * FROM componenti WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Componente non trovato' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore getComponente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/componenti — crea nuovo
router.post('/', async (req: AuthRequest, res: Response) => {
  const {
    nome,
    codice,
    descrizione,
    categoria,
    quantita,
    quantitaMinima,
    prezzoUnitario,
    fornitore,
    posizione,
    note,
  } = req.body;

  if (!nome) {
    return res.status(400).json({ error: 'Nome obbligatorio' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO componenti (nome, codice, descrizione, categoria, quantita,
         quantita_minima, prezzo_unitario, fornitore, posizione, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        nome,
        codice,
        descrizione,
        categoria,
        quantita || 0,
        quantitaMinima || 0,
        prezzoUnitario || 0,
        fornitore,
        posizione,
        note,
      ]
    );

    const comp = result.rows[0];
    await logMovimento(
      'creazione',
      'componente',
      comp.id,
      `Aggiunto "${nome}"`,
      req.user?.username
    );

    res.status(201).json(comp);
  } catch (err) {
    console.error('Errore addComponente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/componenti/:id — aggiorna
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const id = getIdFromParams(req, res);
  if (id === null) return;

  const {
    nome,
    codice,
    descrizione,
    categoria,
    quantita,
    quantitaMinima,
    prezzoUnitario,
    fornitore,
    posizione,
    note,
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE componenti SET nome = $1, codice = $2, descrizione = $3,
         categoria = $4, quantita = $5, quantita_minima = $6,
         prezzo_unitario = $7, fornitore = $8, posizione = $9, note = $10
       WHERE id = $11
       RETURNING *`,
      [
        nome,
        codice,
        descrizione,
        categoria,
        quantita || 0,
        quantitaMinima || 0,
        prezzoUnitario || 0,
        fornitore,
        posizione,
        note,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Componente non trovato' });
    }

    await logMovimento(
      'modifica',
      'componente',
      id,
      `Modificato "${nome}"`,
      req.user?.username
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore updateComponente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// DELETE /api/componenti/:id — elimina
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const id = getIdFromParams(req, res);
  if (id === null) return;

  try {
    // Leggi PRIMA di eliminare (per il log)
    const existing = await pool.query(
      'SELECT nome FROM componenti WHERE id = $1',
      [id]
    );

    const result = await pool.query(
      'DELETE FROM componenti WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Componente non trovato' });
    }

    const nome = existing.rows[0]?.nome || 'sconosciuto';
    await logMovimento(
      'eliminazione',
      'componente',
      id,
      `Eliminato "${nome}"`,
      req.user?.username
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteComponente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;