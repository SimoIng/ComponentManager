// electron/database.ts
import Database from 'better-sqlite3';
import * as path from 'path';
import { app } from 'electron';
import * as crypto from 'crypto';

let db: Database.Database;

export function initDatabase(): Database.Database {
  const dbPath = path.join(app.getPath('userData'), 'app-data.db');
  db = new Database(dbPath);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  createTables();
  migrateDatabase()
  return db;
}

function createTables(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categorie (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS componenti (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        codice TEXT NOT NULL UNIQUE,
        categoria TEXT NOT NULL,
        quantita INTEGER NOT NULL DEFAULT 0,
        descrizione TEXT,
        fornitore TEXT,
        prezzo_unitario REAL,
        barcode TEXT,
        firmware_dispositivo TEXT,
        firmware_modem TEXT,
        data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
);

    CREATE TABLE IF NOT EXISTS assemblaggi (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        descrizione TEXT,
        immagine TEXT,
        data_assemblaggio TEXT DEFAULT (datetime('now', 'localtime')),
        stato TEXT NOT NULL DEFAULT 'bozza'
);

    CREATE TABLE IF NOT EXISTS assemblaggio_componenti (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assemblaggio_id INTEGER NOT NULL,
      componente_id INTEGER NOT NULL,
      quantita_usata INTEGER NOT NULL,
      FOREIGN KEY (assemblaggio_id) REFERENCES assemblaggi(id) ON DELETE CASCADE,
      FOREIGN KEY (componente_id) REFERENCES componenti(id)
    );

    CREATE TABLE IF NOT EXISTS clienti (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      telefono TEXT,
      email TEXT,
      indirizzo TEXT,
      citta TEXT,
      data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS vendite (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL,
      note TEXT,
      data_vendita TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (cliente_id) REFERENCES clienti(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vendita_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vendita_id INTEGER NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('componente', 'assemblaggio')),
      riferimento_id INTEGER NOT NULL,
      quantita INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (vendita_id) REFERENCES vendite(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS movimenti (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      entita TEXT NOT NULL,
      entita_id INTEGER,
      descrizione TEXT NOT NULL,
      dettagli TEXT,
      data_movimento TEXT DEFAULT (datetime('now', 'localtime'))
    );

      CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titolo TEXT NOT NULL,
    descrizione TEXT,
    priorita TEXT NOT NULL DEFAULT 'media',
    stato TEXT NOT NULL DEFAULT 'aperto',
    data_scadenza TEXT,
    entita_tipo TEXT,
    entita_id INTEGER,
    entita_nome TEXT,
    data_creazione TEXT DEFAULT (datetime('now', 'localtime')),
  data_completamento TEXT
);

  CREATE TABLE IF NOT EXISTS lista_spesa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    quantita INTEGER NOT NULL DEFAULT 1,
    note TEXT,
    componente_id INTEGER,
    categoria TEXT,
    completato INTEGER NOT NULL DEFAULT 0,
    automatico INTEGER NOT NULL DEFAULT 0,
    data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
  );

    CREATE TABLE IF NOT EXISTS utenti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    nome TEXT NOT NULL,
    ruolo TEXT NOT NULL DEFAULT 'operatore',
    attivo INTEGER NOT NULL DEFAULT 1,
    data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
  );
    CREATE TABLE IF NOT EXISTS fornitori (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT,
    telefono TEXT,
    indirizzo TEXT,
    sito_web TEXT,
    categoria_merceologica TEXT,
    note TEXT,
    data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
  );
    CREATE TABLE IF NOT EXISTS interventi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_nome TEXT NOT NULL,
    descrizione TEXT NOT NULL,
    problema TEXT,
    stato TEXT NOT NULL DEFAULT 'aperto',
    priorita TEXT NOT NULL DEFAULT 'media',
    note_risoluzione TEXT,
    data_intervento TEXT DEFAULT (datetime('now', 'localtime')),
    data_risoluzione TEXT,
    data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
  );
      CREATE TABLE IF NOT EXISTS cespiti (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descrizione TEXT,
      categoria TEXT NOT NULL DEFAULT 'altro',
      codice_inventario TEXT,
      numero_serie TEXT,
      data_acquisto TEXT,
      prezzo_acquisto REAL DEFAULT 0,
      anni_ammortamento INTEGER DEFAULT 5,
      fornitore_id INTEGER,
      fornitore_nome TEXT,
      ubicazione TEXT,
      assegnato_a TEXT,
      stato TEXT NOT NULL DEFAULT 'in_uso',
      scadenza_garanzia TEXT,
      marca TEXT,
      modello TEXT,
      sistema_operativo TEXT,
      processore TEXT,
      ram TEXT,
      disco TEXT,
      note TEXT,
      data_creazione TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Categorie di default
  const count = db.prepare('SELECT COUNT(*) as n FROM categorie').get() as any;
  if (count.n === 0) {
    const insert = db.prepare('INSERT INTO categorie (nome) VALUES (?)');
    const defaults = ['Hub','Seneca','Bengs relay','Cavetteria', 'Connettore', 'Dispositivo', 'Altro'];
    for (const cat of defaults) {
      insert.run(cat);
    }
  }
}

function migrateDatabase(): void {
  // Aggiungi colonne se non esistono
  const columns = db.prepare("PRAGMA table_info(componenti)").all() as any[];
  const columnNames = columns.map((c: any) => c.name);

  if (!columnNames.includes('barcode')) {
    db.exec('ALTER TABLE componenti ADD COLUMN barcode TEXT');
  }
  if (!columnNames.includes('firmware_dispositivo')) {
    db.exec('ALTER TABLE componenti ADD COLUMN firmware_dispositivo TEXT');
  }
  if (!columnNames.includes('firmware_modem')) {
    db.exec('ALTER TABLE componenti ADD COLUMN firmware_modem TEXT');
  }

  /// Migrazione: aggiungi utente ai movimenti
  const movColumns = db.prepare("PRAGMA table_info(movimenti)").all() as any[];
  const movColumnNames = movColumns.map((c: any) => c.name);
  if (!movColumnNames.includes('utente_nome')) {
    db.exec('ALTER TABLE movimenti ADD COLUMN utente_nome TEXT');
}

// Crea admin di default se non esiste nessun utente
const utenti = db.prepare('SELECT COUNT(*) as count FROM utenti').get() as any;
if (utenti.count === 0) {
  const crypto = require('crypto');
  const hash = crypto.createHash('sha256').update('admin').digest('hex');
  db.prepare(`
    INSERT INTO utenti (username, password, nome, ruolo) VALUES (?, ?, ?, ?)
  `).run('admin', hash, 'Amministratore', 'admin');
}
}

export function getDb(): Database.Database {
  return db;
}


