import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Estendiamo Request per aggiungere i dati dell'utente
// Così nelle route possiamo fare req.user.userId
export interface AuthRequest extends Request {
  user?: {
    userId: number;
    username: string;
    ruolo: string;
  };
}

// Middleware: controlla il token JWT su ogni richiesta protetta
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {

  // 1. Leggi l'header Authorization
  const authHeader = req.headers.authorization;

  // 2. Se manca → 401
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token mancante' });
  }

  // 3. Estrai il token (dopo "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // 4. Verifica la firma con JWT_SECRET
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: number;
      username: string;
      ruolo: string;
    };

    // 5. Attacca i dati utente alla request
    req.user = decoded;

    // 6. Passa alla route successiva
    next();
  } catch (err) {
    // Firma invalida o token scaduto
    return res.status(401).json({ error: 'Token non valido' });
  }
}