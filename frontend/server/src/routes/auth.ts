import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../database';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username e password obbligatori' });
  }

  try {
    // 1. Cerca l'utente nel DB
    const result = await pool.query(
      'SELECT * FROM utenti WHERE username = $1 AND attivo = true',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenziali non valide' });
    }

    const utente = result.rows[0];

    // 2. Confronta la password con l'hash salvato
    const passwordValida = await bcrypt.compare(password, utente.password_hash);

    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenziali non valide' });
    }

    // 3. Genera il token JWT (scade in 24 ore)
    const token = jwt.sign(
      {
        userId: utente.id,
        username: utente.username,
        ruolo: utente.ruolo,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // 4. Rispondi con token + dati utente (senza password!)
    res.json({
      token,
      user: {
        id: utente.id,
        username: utente.username,
        nome: utente.nome,
        ruolo: utente.ruolo,
      },
    });
  } catch (err) {
    console.error('Errore login:', err);
    res.status(500).json({ error: 'Errore interno del server' });
  }
});

// POST /api/auth/register (per creare il primo admin)
router.post('/register', async (req: Request, res: Response) => {
  const { username, password, nome, ruolo } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username e password obbligatori' });
  }

  try {
    // Hash della password (10 rounds di salt)
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO utenti (username, password_hash, nome, ruolo)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, nome, ruolo`,
      [username, passwordHash, nome || username, ruolo || 'operatore']
    );

    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.code === '23505') {
      // Violazione UNIQUE
      return res.status(409).json({ error: 'Username già esistente' });
    }
    console.error('Errore registrazione:', err);
    res.status(500).json({ error: 'Errore interno del server' });
  }
});

export default router;