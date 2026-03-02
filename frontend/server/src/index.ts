import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database';
import authRoutes from './routes/auth';

// Carica .env PRIMA di tutto
dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3000');

// === MIDDLEWARE ===

// cors() permette al frontend (localhost:4200) di chiamare il server (localhost:3000)
// Senza cors, il browser blocca le richieste cross-origin
app.use(cors());

// express.json() fa il parsing del body JSON nelle richieste POST/PUT
// Senza questo, req.body sarebbe undefined
app.use(express.json());

// Log semplice: stampa ogni richiesta in console
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();  // passa al prossimo middleware/route
});

// === ROUTE DI TEST ===
// Serve per verificare che il server funzioni
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);

// === AVVIO ===
async function start() {
  try {
    // 1. Crea le tabelle nel database
    await initDatabase();

    // 2. Avvia il server HTTP
    app.listen(PORT, () => {
      console.log('');
      console.log('🚀 ================================');
      console.log(`🚀  Server avviato su porta ${PORT}`);
      console.log(`🚀  http://localhost:${PORT}`);
      console.log('🚀 ================================');
      console.log('');
    });
  } catch (err) {
    console.error('❌ Errore avvio server:', err);
    process.exit(1);  // esci con errore
  }
}

// Esporta app per le route che aggiungeremo
export default app;

// Avvia!
start();