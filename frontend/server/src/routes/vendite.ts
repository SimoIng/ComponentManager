import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/vendite/cliente/:clienteId
router.get('/cliente/:clienteId', async (req: AuthRequest, res: Response) => {
  try {
    const vendite = await pool.query(
      'SELECT * FROM vendite WHERE cliente_id = $1 ORDER BY data_vendita DESC',
      [req.params.clienteId]
    );

    const result = [];
    for (const v of vendite.rows) {
      const items = await pool.query(
        'SELECT * FROM vendita_items WHERE vendita_id = $1',
        [v.id]
      );
      result.push({
        ...v,
        items: items.rows.map(i => ({
          tipo: i.tipo,
          riferimentoId: i.riferimento_id,
          quantita: i.quantita,
          nome: i.nome,
          codice: i.codice,
        }))
      });
    }

    res.json(result);
  } catch (err) {
    console.error('Errore getVenditeByCliente:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/vendite
router.post('/', async (req: AuthRequest, res: Response) => {
  const { clienteId, note, items } = req.body;
  if (!clienteId || !items || items.length === 0) {
    return res.status(400).json({ error: 'ClienteId e items obbligatori' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const vendita = await client.query(
      `INSERT INTO vendite (cliente_id, note) VALUES ($1, $2) RETURNING *`,
      [clienteId, note]
    );

    for (const item of items) {
      // Recupera nome/codice
      let nome = null, codice = null;
      if (item.tipo === 'componente') {
        const comp = await client.query('SELECT nome, codice FROM componenti WHERE id=$1', [item.riferimentoId]);
        if (comp.rows[0]) { nome = comp.rows[0].nome; codice = comp.rows[0].codice; }
      } else {
        const ass = await client.query('SELECT nome FROM assemblaggi WHERE id=$1', [item.riferimentoId]);
        if (ass.rows[0]) { nome = ass.rows[0].nome; }
      }

      await client.query(
        `INSERT INTO vendita_items (vendita_id, tipo, riferimento_id, quantita, nome, codice)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [vendita.rows[0].id, item.tipo, item.riferimentoId, item.quantita, nome, codice]
      );
    }

    await client.query('COMMIT');
    await logMovimento('creazione', 'vendita', vendita.rows[0].id,
      `Nuova vendita per cliente #${clienteId}`, req.user?.username);
    res.status(201).json(vendita.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Errore createVendita:', err);
    res.status(500).json({ error: 'Errore interno' });
  } finally {
    client.release();
  }
});

// PUT /api/vendite/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { clienteId, note, items } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('UPDATE vendite SET note=$1 WHERE id=$2', [note, req.params.id]);
    await client.query('DELETE FROM vendita_items WHERE vendita_id=$1', [req.params.id]);

    for (const item of items) {
      let nome = null, codice = null;
      if (item.tipo === 'componente') {
        const comp = await client.query('SELECT nome, codice FROM componenti WHERE id=$1', [item.riferimentoId]);
        if (comp.rows[0]) { nome = comp.rows[0].nome; codice = comp.rows[0].codice; }
      } else {
        const ass = await client.query('SELECT nome FROM assemblaggi WHERE id=$1', [item.riferimentoId]);
        if (ass.rows[0]) { nome = ass.rows[0].nome; }
      }

      await client.query(
        `INSERT INTO vendita_items (vendita_id, tipo, riferimento_id, quantita, nome, codice)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [req.params.id, item.tipo, item.riferimentoId, item.quantita, nome, codice]
      );
    }

    await client.query('COMMIT');
    await logMovimento('modifica', 'vendita', parseInt(req.params.id as string),
      `Modificata vendita #${req.params.id}`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Errore updateVendita:', err);
    res.status(500).json({ error: 'Errore interno' });
  } finally {
    client.release();
  }
});

// DELETE /api/vendite/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('DELETE FROM vendite WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovata' });
    await logMovimento('eliminazione', 'vendita', parseInt(req.params.id as string),
      `Eliminata vendita #${req.params.id}`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteVendita:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;