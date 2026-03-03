import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/cespiti
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM cespiti ORDER BY data_creazione DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Errore getCespiti:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/cespiti
router.post('/', async (req: AuthRequest, res: Response) => {
  const { nome, descrizione, categoria, codiceInventario, numeroSerie,
          dataAcquisto, prezzoAcquisto, anniAmmortamento, fornitoreId, fornitoreNome,
          ubicazione, assegnatoA, stato, scadenzaGaranzia,
          marca, modello, sistemaOperativo, processore, ram, disco, note } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome obbligatorio' });

  try {
    const result = await pool.query(
      `INSERT INTO cespiti (nome, descrizione, categoria, codice_inventario, numero_serie,
         data_acquisto, prezzo_acquisto, anni_ammortamento, fornitore_id, fornitore_nome,
         ubicazione, assegnato_a, stato, scadenza_garanzia,
         marca, modello, sistema_operativo, processore, ram, disco, note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING *`,
      [nome, descrizione, categoria || 'altro', codiceInventario, numeroSerie,
       dataAcquisto, prezzoAcquisto || 0, anniAmmortamento || 5, fornitoreId, fornitoreNome,
       ubicazione, assegnatoA, stato || 'in_uso', scadenzaGaranzia,
       marca, modello, sistemaOperativo, processore, ram, disco, note]
    );
    await logMovimento('creazione', 'cespite', result.rows[0].id,
      `Aggiunto cespite "${nome}" (${categoria || 'altro'})`, req.user?.username);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Errore addCespite:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// PUT /api/cespiti/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { nome, descrizione, categoria, codiceInventario, numeroSerie,
          dataAcquisto, prezzoAcquisto, anniAmmortamento, fornitoreId, fornitoreNome,
          ubicazione, assegnatoA, stato, scadenzaGaranzia,
          marca, modello, sistemaOperativo, processore, ram, disco, note } = req.body;
  try {
    const result = await pool.query(
      `UPDATE cespiti SET nome=$1, descrizione=$2, categoria=$3, codice_inventario=$4,
         numero_serie=$5, data_acquisto=$6, prezzo_acquisto=$7, anni_ammortamento=$8,
         fornitore_id=$9, fornitore_nome=$10, ubicazione=$11, assegnato_a=$12,
         stato=$13, scadenza_garanzia=$14, marca=$15, modello=$16,
         sistema_operativo=$17, processore=$18, ram=$19, disco=$20, note=$21
       WHERE id=$22 RETURNING *`,
      [nome, descrizione, categoria, codiceInventario, numeroSerie,
       dataAcquisto, prezzoAcquisto || 0, anniAmmortamento || 5, fornitoreId, fornitoreNome,
       ubicazione, assegnatoA, stato, scadenzaGaranzia,
       marca, modello, sistemaOperativo, processore, ram, disco, note, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('modifica', 'cespite', parseInt(req.params.id as string),
      `Modificato cespite "${nome}"`, req.user?.username);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Errore updateCespite:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/cespiti/importa — import massivo
router.post('/importa', async (req: AuthRequest, res: Response) => {
  const { lista } = req.body;
  if (!lista || !Array.isArray(lista)) return res.status(400).json({ error: 'Lista obbligatoria' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let importati = 0;

    for (const c of lista) {
      if (!c.nome) continue;
      await client.query(
        `INSERT INTO cespiti (nome, descrizione, categoria, codice_inventario, numero_serie,
           data_acquisto, prezzo_acquisto, anni_ammortamento, fornitore_nome,
           ubicazione, assegnato_a, stato, scadenza_garanzia,
           marca, modello, sistema_operativo, processore, ram, disco, note)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
        [c.nome, c.descrizione || '', c.categoria || 'altro', c.codiceInventario || '',
         c.numeroSerie || '', c.dataAcquisto || null, c.prezzoAcquisto || 0,
         c.anniAmmortamento || 5, c.fornitoreNome || '',
         c.ubicazione || '', c.assegnatoA || '', c.stato || 'in_uso',
         c.scadenzaGaranzia || null, c.marca || '', c.modello || '',
         c.sistemaOperativo || '', c.processore || '', c.ram || '', c.disco || '', c.note || '']
      );
      importati++;
    }

    await client.query('COMMIT');
    await logMovimento('importazione', 'cespite', 0,
      `Importati ${importati} cespiti`, req.user?.username);
    res.json({ importati });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Errore importaCespiti:', err);
    res.status(500).json({ error: 'Errore importazione' });
  } finally {
    client.release();
  }
});

// DELETE /api/cespiti/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT nome FROM cespiti WHERE id=$1', [req.params.id]);
    const result = await pool.query('DELETE FROM cespiti WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('eliminazione', 'cespite', parseInt(req.params.id as string),
      `Eliminato cespite "${existing.rows[0]?.nome}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteCespite:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;