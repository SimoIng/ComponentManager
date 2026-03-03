import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database';

// Routes
import authRoutes from './routes/auth';
import componentiRoutes from './routes/componenti';
import clientiRoutes from './routes/clienti';
import fornitoriRoutes from './routes/fornitori';
import interventiRoutes from './routes/interventi';
import cespitiRoutes from './routes/cespiti';
import assemblaggiRoutes from './routes/assemblaggi';
import venditeRoutes from './routes/vendite';
import dashboardRoutes from './routes/dashboard';
import storicoRoutes from './routes/storico';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ====================
// MIDDLEWARE
// ====================
app.use(cors());
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// ====================
// ROUTE DI TEST
// ====================
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ⚠️ ROUTE DEBUG TEMPORANEA (puoi rimuoverla dopo il test)
app.get('/api/test-dashboard', (_req, res) => {
  res.json({ ok: true });
});

// ====================
// ROUTES API
// ====================
app.use('/api/auth', authRoutes);
app.use('/api/componenti', componentiRoutes);
app.use('/api/clienti', clientiRoutes);
app.use('/api/fornitori', fornitoriRoutes);
app.use('/api/interventi', interventiRoutes);
app.use('/api/cespiti', cespitiRoutes);
app.use('/api/assemblaggi', assemblaggiRoutes);
app.use('/api/vendite', venditeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/storico', storicoRoutes);

// ====================
// AVVIO SERVER
// ====================
async function start() {
  try {
    await initDatabase();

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
    process.exit(1);
  }
}

export default app;
start();