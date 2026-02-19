// electron/database.ts
import Database from 'better-sqlite3';
import * as path from 'path';
import { app } from 'electron';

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
  //if (!columnNames.includes('immagine')) {
 // db.exec('ALTER TABLE assemblaggi ADD COLUMN immagine TEXT');
//}
}

export function getDb(): Database.Database {
  return db;
}


