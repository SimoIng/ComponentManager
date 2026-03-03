import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/interventi
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM interventi ORDER BY data_creazione DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getInterventi:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/interventi
router.post('/', async (req: AuthRequest, res: Response) => {
  const { clienteNome, descrizione, problema, stato, priorita,
          noteRisoluzione, dataIntervento } = req.body;
  if (!descrizione) return res.status(400).json({ error: 'Descrizione obbligatoria' });

  try {
    const result = await pool.query(
      `INSERT INTO interventi (cliente_nome, descrizione, problema, stato, priorita,
         note_risoluzione, data_intervento)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [clienteNome, descrizione, problema, stato || 'aperto',
       priorita || 'media', noteRisoluzione, dataIntervento || new Date()]
    );
    await logMovimento('creazione', 'intervento', result.rows[0].id,
      `Nuovo intervento: "${descrizione}"`, req.user?.username);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Errore addIntervento:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/interventi/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { clienteNome, descrizione, problema, stato, priorita,
          noteRisoluzione, dataIntervento, dataRisoluzione } = req.body;
  try {
    const result = await pool.query(
      `UPDATE interventi SET cliente_nome=$1, descrizione=$2, problema=$3,
         stato=$4, priorita=$5, note_risoluzione=$6, data_intervento=$7, data_risoluzione=$8
       WHERE id=$9 RETURNING *`,
      [clienteNome, descrizione, problema, stato, priorita,
       noteRisoluzione, dataIntervento, dataRisoluzione, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('modifica', 'intervento', parseInt(req.params.id as string),
      `Modificato intervento "${descrizione}"`, req.user?.username);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore updateIntervento:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/interventi/:id/toggle — toggle stato aperto/risolto
router.put('/:id/toggle', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT * FROM interventi WHERE id=$1', [req.params.id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });

    const intervento = existing.rows[0];
    const nuovoStato = intervento.stato === 'risolto' ? 'aperto' : 'risolto';
    const dataRisoluzione = nuovoStato === 'risolto' ? new Date() : null;

    const result = await pool.query(
      `UPDATE interventi SET stato=$1, data_risoluzione=$2 WHERE id=$3 RETURNING *`,
      [nuovoStato, dataRisoluzione, req.params.id]
    );
    await logMovimento('modifica', 'intervento', parseInt(req.params.id as string),
      `Stato cambiato a "${nuovoStato}"`, req.user?.username);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore toggleIntervento:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// DELETE /api/interventi/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT descrizione FROM interventi WHERE id=$1', [req.params.id]);
    const result = await pool.query('DELETE FROM interventi WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('eliminazione', 'intervento', parseInt(req.params.id as string),
      `Eliminato intervento "${existing.rows[0]?.descrizione}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteIntervento:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;