import { Router, Response } from 'express';
import pool from '../database';
import { logMovimento } from '../helpers';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/assemblaggi — lista con componenti
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const assemblaggi = await pool.query(
      'SELECT * FROM assemblaggi ORDER BY data_creazione DESC'
    );

    // Per ogni assemblaggio, carica i componenti usati
    const result = [];
    for (const a of assemblaggi.rows) {
      const comps = await pool.query(
        `SELECT ac.*, c.nome, c.codice, c.prezzo_unitario, c.quantita
         FROM assemblaggio_componenti ac
         JOIN componenti c ON c.id = ac.componente_id
         WHERE ac.assemblaggio_id = $1`,
        [a.id]
      );
      result.push({
        ...a,
        componenti: comps.rows.map(c => ({
          quantitaUsata: c.quantita_usata,
          componente: {
            id: c.componente_id,
            nome: c.nome,
            codice: c.codice,
            prezzoUnitario: c.prezzo_unitario,
            quantita: c.quantita,
          }
        }))
      });
    }

    res.json(result);
  } catch (err) {
    console.error('Errore getAssemblaggi:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

// POST /api/assemblaggi
router.post('/', async (req: AuthRequest, res: Response) => {
  const { nome, descrizione, stato, immagine, componenti } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome obbligatorio' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Crea assemblaggio
    const assResult = await client.query(
      `INSERT INTO assemblaggi (nome, descrizione, stato, immagine)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [nome, descrizione, stato || 'completato', immagine]
    );
    const assemblaggio = assResult.rows[0];

    // 2. Inserisci componenti e scala quantità
    if (componenti && Array.isArray(componenti)) {
      for (const c of componenti) {
        await client.query(
          `INSERT INTO assemblaggio_componenti (assemblaggio_id, componente_id, quantita_usata)
           VALUES ($1, $2, $3)`,
          [assemblaggio.id, c.componenteId, c.quantitaUsata]
        );
        // Scala la quantità dal magazzino
        await client.query(
          `UPDATE componenti SET quantita = quantita - $1 WHERE id = $2`,
          [c.quantitaUsata, c.componenteId]
        );
      }
    }

    await client.query('COMMIT');
    await logMovimento('creazione', 'assemblaggio', assemblaggio.id,
      `Creato assemblaggio "${nome}"`, req.user?.username);
    res.status(201).json(assemblaggio);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Errore createAssemblaggio:', err);
    res.status(500).json({ error: 'Errore interno' });
  } finally {
    client.release();
  }
});

// PUT /api/assemblaggi/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { nome, descrizione, stato, immagine, componenti } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Ripristina quantità dei vecchi componenti
    const oldComps = await client.query(
      'SELECT * FROM assemblaggio_componenti WHERE assemblaggio_id = $1',
      [req.params.id]
    );
    for (const oc of oldComps.rows) {
      await client.query(
        'UPDATE componenti SET quantita = quantita + $1 WHERE id = $2',
        [oc.quantita_usata, oc.componente_id]
      );
    }

    // 2. Elimina vecchi componenti
    await client.query(
      'DELETE FROM assemblaggio_componenti WHERE assemblaggio_id = $1',
      [req.params.id]
    );

    // 3. Aggiorna assemblaggio
    await client.query(
      `UPDATE assemblaggi SET nome=$1, descrizione=$2, stato=$3, immagine=$4
       WHERE id=$5`,
      [nome, descrizione, stato, immagine, req.params.id]
    );

    // 4. Inserisci nuovi componenti e scala quantità
    if (componenti && Array.isArray(componenti)) {
      for (const c of componenti) {
        await client.query(
          `INSERT INTO assemblaggio_componenti (assemblaggio_id, componente_id, quantita_usata)
           VALUES ($1, $2, $3)`,
          [req.params.id, c.componenteId, c.quantitaUsata]
        );
        await client.query(
          'UPDATE componenti SET quantita = quantita - $1 WHERE id = $2',
          [c.quantitaUsata, c.componenteId]
        );
      }
    }

    await client.query('COMMIT');
    await logMovimento('modifica', 'assemblaggio', parseInt(req.params.id as string),
      `Modificato assemblaggio "${nome}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Errore updateAssemblaggio:', err);
    res.status(500).json({ error: 'Errore interno' });
  } finally {
    client.release();
  }
});

// DELETE /api/assemblaggi/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT nome FROM assemblaggi WHERE id=$1', [req.params.id]);
    const result = await pool.query('DELETE FROM assemblaggi WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Non trovato' });
    await logMovimento('eliminazione', 'assemblaggio', parseInt(req.params.id as string),
      `Eliminato assemblaggio "${existing.rows[0]?.nome}"`, req.user?.username);
    res.json({ success: true });
  } catch (err) {
    console.error('Errore deleteAssemblaggio:', err);
    res.status(500).json({ error: 'Errore interno' });
  }
});

export default router;