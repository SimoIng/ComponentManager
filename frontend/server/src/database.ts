import { Pool } from 'pg';
import dotenv from 'dotenv';

// Carica le variabili dal file .env
dotenv.config();

// Pool = "piscina" di connessioni. Invece di aprire/chiudere
// una connessione per ogni query, ne tiene pronte 20
// e le riutilizza. Molto più veloce.
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'component_manager',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,  // massimo 20 connessioni simultanee
});

// Esporta il pool per usarlo nelle routes
export default pool;

// Crea tutte le tabelle se non esistono
export async function initDatabase() {
  const client = await pool.connect();

  try {
    await client.query(`

      -- UTENTI (autenticazione)
      CREATE TABLE IF NOT EXISTS utenti (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        nome VARCHAR(200),
        ruolo VARCHAR(50) DEFAULT 'operatore',
        attivo BOOLEAN DEFAULT true,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- COMPONENTI (inventario)
      CREATE TABLE IF NOT EXISTS componenti (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(300) NOT NULL,
        codice VARCHAR(100),
        descrizione TEXT,
        categoria VARCHAR(200),
        quantita INTEGER DEFAULT 0,
        quantita_minima INTEGER DEFAULT 0,
        prezzo_unitario REAL DEFAULT 0,
        fornitore VARCHAR(300),
        posizione VARCHAR(200),
        note TEXT,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- ASSEMBLAGGI
      CREATE TABLE IF NOT EXISTS assemblaggi (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(300) NOT NULL,
        descrizione TEXT,
        stato VARCHAR(50) DEFAULT 'completato',
        immagine TEXT,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- COMPONENTI USATI negli assemblaggi (tabella ponte)
      CREATE TABLE IF NOT EXISTS assemblaggio_componenti (
        id SERIAL PRIMARY KEY,
        assemblaggio_id INTEGER REFERENCES assemblaggi(id) ON DELETE CASCADE,
        componente_id INTEGER REFERENCES componenti(id),
        quantita_usata INTEGER DEFAULT 1
      );

      -- CLIENTI
      CREATE TABLE IF NOT EXISTS clienti (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(300) NOT NULL,
        telefono VARCHAR(100),
        email VARCHAR(200),
        indirizzo TEXT,
        citta VARCHAR(200),
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- VENDITE
      CREATE TABLE IF NOT EXISTS vendite (
        id SERIAL PRIMARY KEY,
        cliente_id INTEGER REFERENCES clienti(id) ON DELETE CASCADE,
        note TEXT,
        data_vendita TIMESTAMP DEFAULT NOW()
      );

      -- ITEMS delle vendite (tabella ponte)
      CREATE TABLE IF NOT EXISTS vendita_items (
        id SERIAL PRIMARY KEY,
        vendita_id INTEGER REFERENCES vendite(id) ON DELETE CASCADE,
        tipo VARCHAR(50) NOT NULL,
        riferimento_id INTEGER NOT NULL,
        quantita INTEGER DEFAULT 1,
        nome VARCHAR(300),
        codice VARCHAR(100)
      );

      -- FORNITORI
      CREATE TABLE IF NOT EXISTS fornitori (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(300) NOT NULL,
        email VARCHAR(200),
        telefono VARCHAR(100),
        indirizzo TEXT,
        sito_web VARCHAR(300),
        categoria_merceologica VARCHAR(200),
        note TEXT,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- INTERVENTI
      CREATE TABLE IF NOT EXISTS interventi (
        id SERIAL PRIMARY KEY,
        cliente_nome VARCHAR(300),
        descrizione TEXT NOT NULL,
        problema TEXT,
        stato VARCHAR(50) DEFAULT 'aperto',
        priorita VARCHAR(50) DEFAULT 'media',
        note_risoluzione TEXT,
        data_intervento TIMESTAMP DEFAULT NOW(),
        data_risoluzione TIMESTAMP,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- CESPITI
      CREATE TABLE IF NOT EXISTS cespiti (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(300) NOT NULL,
        descrizione TEXT,
        categoria VARCHAR(100) DEFAULT 'altro',
        codice_inventario VARCHAR(100),
        numero_serie VARCHAR(200),
        data_acquisto DATE,
        prezzo_acquisto REAL DEFAULT 0,
        anni_ammortamento INTEGER DEFAULT 5,
        fornitore_id INTEGER,
        fornitore_nome VARCHAR(300),
        ubicazione VARCHAR(200),
        assegnato_a VARCHAR(200),
        stato VARCHAR(50) DEFAULT 'in_uso',
        scadenza_garanzia DATE,
        marca VARCHAR(200),
        modello VARCHAR(200),
        sistema_operativo VARCHAR(200),
        processore VARCHAR(200),
        ram VARCHAR(100),
        disco VARCHAR(200),
        note TEXT,
        data_creazione TIMESTAMP DEFAULT NOW()
      );

      -- STORICO MOVIMENTI (audit trail)
      CREATE TABLE IF NOT EXISTS movimenti (
        id SERIAL PRIMARY KEY,
        tipo VARCHAR(50) NOT NULL,
        entita VARCHAR(100) NOT NULL,
        entita_id INTEGER,
        descrizione TEXT,
        utente_nome VARCHAR(200),
        data_creazione TIMESTAMP DEFAULT NOW()
      );

    `);

    console.log('✅ Tabelle create/verificate con successo');
  } catch (err) {
    console.error('❌ Errore creazione tabelle:', err);
    throw err;
  } finally {
    client.release();  // SEMPRE rilasciare la connessione al pool
  }
}