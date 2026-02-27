// electron/ipc-handlers.ts
import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';
import { dialog } from 'electron';
import * as XLSX from 'xlsx';
import { ipcMain } from 'electron';
import { getDb } from './database';

export function registerIpcHandlers(): void {

    // Helper per registrare movimenti
  let currentUser: { id: number; nome: string } | null = null;

  ipcMain.handle('db:auth:setCurrentUser', (_event, user: any) => {
    currentUser = user;
    return true;
  });

  function logMovimento(tipo: string, entita: string, entitaId: number | null, descrizione: string, dettagli?: any) {
    getDb().prepare(`
      INSERT INTO movimenti (tipo, entita, entita_id, descrizione, dettagli, utente_nome)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(tipo, entita, entitaId, descrizione, dettagli ? JSON.stringify(dettagli) : null, currentUser?.nome || null);
  }

  // ===== CATEGORIE =====

  ipcMain.handle('db:categorie:getAll', () => {
    return getDb().prepare('SELECT * FROM categorie ORDER BY nome').all();
  });

  ipcMain.handle('db:categorie:add', (_event, nome: string) => {
    const stmt = getDb().prepare('INSERT INTO categorie (nome) VALUES (?)');
    const result = stmt.run(nome);
    return { id: result.lastInsertRowid, nome };
  });

  ipcMain.handle('db:categorie:delete', (_event, id: number) => {
    getDb().prepare('DELETE FROM categorie WHERE id = ?').run(id);
    return true;
  });

  // ===== COMPONENTI =====

  ipcMain.handle('db:componenti:getAll', () => {
  const rows = getDb().prepare('SELECT * FROM componenti ORDER BY nome').all() as any[];
  return rows.map((r: any) => ({
    id: r.id,
    nome: r.nome,
    codice: r.codice,
    categoria: r.categoria,
    quantita: r.quantita,
    descrizione: r.descrizione,
    fornitore: r.fornitore,
    prezzoUnitario: r.prezzo_unitario,
    dataCreazione: r.data_creazione,
    barcode: r.barcode,
    firmwareDispositivo: r.firmware_dispositivo,
    firmwareModem: r.firmware_modem,
  }));
});


  ipcMain.handle('db:componenti:getById', (_event, id: number) => {
  const r = getDb().prepare('SELECT * FROM componenti WHERE id = ?').get(id) as any;
  if (!r) return null;
  return {
    id: r.id,
    nome: r.nome,
    codice: r.codice,
    categoria: r.categoria,
    quantita: r.quantita,
    descrizione: r.descrizione,
    fornitore: r.fornitore,
    prezzoUnitario: r.prezzo_unitario,
    dataCreazione: r.data_creazione,
    barcode: r.barcode,
    firmwareDispositivo: r.firmware_dispositivo,
    firmwareModem: r.firmware_modem,
  };
});

 ipcMain.handle('db:componenti:search', (_event, query: string) => {
  const rows = getDb().prepare(`
    SELECT * FROM componenti 
    WHERE nome LIKE ? OR codice LIKE ? OR categoria LIKE ?
    ORDER BY nome
  `).all(`%${query}%`, `%${query}%`, `%${query}%`) as any[];
  return rows.map((r: any) => ({
    id: r.id,
    nome: r.nome,
    codice: r.codice,
    categoria: r.categoria,
    quantita: r.quantita,
    descrizione: r.descrizione,
    fornitore: r.fornitore,
    prezzoUnitario: r.prezzo_unitario,
    dataCreazione: r.data_creazione,
    barcode: r.barcode,
    firmwareDispositivo: r.firmware_dispositivo,
    firmwareModem: r.firmware_modem,
  }));
});

  ipcMain.handle('db:componenti:getByCategoria', (_event, categoria: string) => {
    const rows = getDb().prepare('SELECT * FROM componenti WHERE categoria = ? ORDER BY nome').all(categoria) as any[];
    return rows.map((r: any) => ({
      id: r.id,
      nome: r.nome,
      codice: r.codice,
      categoria: r.categoria,
      quantita: r.quantita,
      descrizione: r.descrizione,
      fornitore: r.fornitore,
      prezzoUnitario: r.prezzo_unitario,
      dataCreazione: r.data_creazione,
      barcode: r.barcode,
      firmwareDispositivo: r.firmware_dispositivo,
      firmwareModem: r.firmware_modem,
    }));
  });

  ipcMain.handle('db:componenti:add', (_event, componente: any) => {
    const stmt = getDb().prepare(`
      INSERT INTO componenti (nome, codice, categoria, quantita, descrizione, fornitore, prezzo_unitario,
      barcode, firmware_dispositivo, firmware_modem)
      VALUES (@nome, @codice, @categoria, @quantita, @descrizione, @fornitore, @prezzoUnitario, 
              @barcode, @firmwareDispositivo, @firmwareModem)
    `);
    const result = stmt.run(componente);
    const id = result.lastInsertRowid as number;
    logMovimento('creazione', 'componente', id, `Creato componente "${componente.nome}" (${componente.codice})`, { quantita: componente.quantita });
    return { ...componente, id };
  });





  ipcMain.handle('db:componenti:update', (_event, componente: any) => {
    const stmt = getDb().prepare(`
      UPDATE componenti SET 
        nome = @nome, codice = @codice, categoria = @categoria,
        quantita = @quantita, descrizione = @descrizione, data_creazione= @dataCreazione,
        fornitore = @fornitore, prezzo_unitario = @prezzoUnitario,
        barcode = @barcode, firmware_dispositivo = @firmwareDispositivo, 
        firmware_modem = @firmwareModem
      WHERE id = @id
    `);
    stmt.run(componente);
    logMovimento('modifica', 'componente', componente.id, `Modificato componente "${componente.nome}" (${componente.codice})`);
    return componente;
  });

  ipcMain.handle('db:componenti:delete', (_event, id: number) => {
    const comp = getDb().prepare('SELECT nome, codice FROM componenti WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM componenti WHERE id = ?').run(id);
    if (comp) logMovimento('eliminazione', 'componente', id, `Eliminato componente "${comp.nome}" (${comp.codice})`);
    return true;
  });

  ipcMain.handle('db:componenti:updateQuantita', (_event, id: number, nuovaQuantita: number) => {
    getDb().prepare('UPDATE componenti SET quantita = ? WHERE id = ?').run(nuovaQuantita, id);
    return true;
  });

  // ===== ASSEMBLAGGI =====

  ipcMain.handle('db:assemblaggi:getAll', () => {
    const assemblaggi = getDb().prepare('SELECT * FROM assemblaggi ORDER BY data_assemblaggio DESC').all() as any[];

    const stmtComponenti = getDb().prepare(`
      SELECT ac.quantita_usata, c.* 
      FROM assemblaggio_componenti ac
      JOIN componenti c ON ac.componente_id = c.id
      WHERE ac.assemblaggio_id = ?
    `);

    return assemblaggi.map(a => ({
      ...a,
      componenti: stmtComponenti.all(a.id).map((row: any) => ({
        componente: {
          id: row.id,
          nome: row.nome,
          codice: row.codice,
          categoria: row.categoria,
          quantita: row.quantita,
          descrizione: row.descrizione,
          fornitore: row.fornitore,
          prezzoUnitario: row.prezzo_unitario,
          dataCreazione: row.data_creazione,
          barcode: row.barcode,
          firmwareDispositivo: row.firmware_dispositivo,
          firmwareModem: row.firmware_modem,          
        },
        quantitaUsata: row.quantita_usata,
      })),
    }));
  });

ipcMain.handle('db:assemblaggi:create', (_event, assemblaggio: any) => {
    const db = getDb();

    const transaction = db.transaction((data: any) => {
      const result = db.prepare(`
        INSERT INTO assemblaggi (nome, descrizione, stato, immagine) VALUES (?, ?, ?, ?)
      `).run(data.nome, data.descrizione || null, data.stato || 'completato', data.immagine || null);

      const assemblaggioId = result.lastInsertRowid;

      const insertComp = db.prepare(`
        INSERT INTO assemblaggio_componenti (assemblaggio_id, componente_id, quantita_usata)
        VALUES (?, ?, ?)
      `);

      const updateQta = db.prepare(`
        UPDATE componenti SET quantita = quantita - ? WHERE id = ? AND quantita >= ?
      `);

      for (const comp of data.componenti) {
        const disponibile = db.prepare('SELECT quantita FROM componenti WHERE id = ?').get(comp.componenteId) as any;
        if (!disponibile || disponibile.quantita < comp.quantitaUsata) {
          throw new Error(`Quantità insufficiente per componente ID ${comp.componenteId}`);
        }

        insertComp.run(assemblaggioId, comp.componenteId, comp.quantitaUsata);
        updateQta.run(comp.quantitaUsata, comp.componenteId, comp.quantitaUsata);
      }

      return assemblaggioId;
    });

    const id = transaction(assemblaggio);
    logMovimento('assemblaggio', 'assemblaggio', id as number, `Creato assemblaggio "${assemblaggio.nome}"`, { componenti: assemblaggio.componenti.length });
    return { id };
  });

  ipcMain.handle('db:assemblaggi:update', (_event, assemblaggio: any) => {
    const db = getDb();

    const transaction = db.transaction((data: any) => {
      // 1. Ripristina le vecchie quantità nell'inventario
      const vecchiComponenti = db.prepare(`
        SELECT componente_id, quantita_usata 
        FROM assemblaggio_componenti 
        WHERE assemblaggio_id = ?
      `).all(data.id) as any[];

      const ripristina = db.prepare(`
        UPDATE componenti SET quantita = quantita + ? WHERE id = ?
      `);

      for (const vc of vecchiComponenti) {
        ripristina.run(vc.quantita_usata, vc.componente_id);
      }

      // Nel punto 2 dell'update, aggiungi immagine
      db.prepare(`
        UPDATE assemblaggi SET nome = ?, descrizione = ?, stato = ?, immagine = ?
        WHERE id = ?
      `).run(data.nome, data.descrizione || null, data.stato || 'completato', data.immagine || null, data.id);

      // 3. Rimuovi le vecchie associazioni componenti
      db.prepare('DELETE FROM assemblaggio_componenti WHERE assemblaggio_id = ?').run(data.id);

      // 4. Inserisci le nuove associazioni e sottrai dall'inventario
      const insertComp = db.prepare(`
        INSERT INTO assemblaggio_componenti (assemblaggio_id, componente_id, quantita_usata)
        VALUES (?, ?, ?)
      `);

      const sottraiQta = db.prepare(`
        UPDATE componenti SET quantita = quantita - ? WHERE id = ? AND quantita >= ?
      `);

      for (const comp of data.componenti) {
        const disponibile = db.prepare('SELECT quantita FROM componenti WHERE id = ?')
          .get(comp.componenteId) as any;
        
        if (!disponibile || disponibile.quantita < comp.quantitaUsata) {
          throw new Error(`Quantità insufficiente per componente ID ${comp.componenteId}`);
        }

        insertComp.run(data.id, comp.componenteId, comp.quantitaUsata);
        sottraiQta.run(comp.quantitaUsata, comp.componenteId, comp.quantitaUsata);
      }

      return data.id;
    });

    const id = transaction(assemblaggio);
    logMovimento('modifica', 'assemblaggio', id as number, `Modificato assemblaggio "${assemblaggio.nome}"`);
    return { id };
  });

  ipcMain.handle('db:assemblaggi:delete', (_event, id: number) => {
  const ass = getDb().prepare('SELECT nome FROM assemblaggi WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM assemblaggi WHERE id = ?').run(id);
    if (ass) logMovimento('eliminazione', 'assemblaggio', id, `Eliminato assemblaggio "${ass.nome}"`);
    return true;
  });

  ipcMain.handle('db:assemblaggi:selectImage', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Seleziona immagine',
    filters: [{ name: 'Immagini', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  // Copia l'immagine nella cartella dell'app
  const source = result.filePaths[0];
  const imagesDir = path.join(app.getPath('userData'), 'images');

  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  const fileName = Date.now() + '_' + path.basename(source);
  const dest = path.join(imagesDir, fileName);
  fs.copyFileSync(source, dest);

  return dest;
});

ipcMain.handle('db:assemblaggi:getImageBase64', (_event, imagePath: string) => {
  try {
    if (!imagePath || !fs.existsSync(imagePath)) return null;
    const ext = path.extname(imagePath).toLowerCase().replace('.', '');
    const mime = ext === 'svg' ? 'svg+xml' : ext === 'jpg' ? 'jpeg' : ext;
    const data = fs.readFileSync(imagePath);
    return `data:image/${mime};base64,${data.toString('base64')}`;
  } catch {
    return null;
  }
});

  // ===== CLIENTI =====

  ipcMain.handle('db:clienti:getAll', () => {
    return getDb().prepare('SELECT * FROM clienti ORDER BY nome').all();
  });

  ipcMain.handle('db:clienti:getById', (_event, id: number) => {
    return getDb().prepare('SELECT * FROM clienti WHERE id = ?').get(id);
  });

  ipcMain.handle('db:clienti:search', (_event, query: string) => {
    return getDb().prepare(`
      SELECT * FROM clienti 
      WHERE nome LIKE ? OR citta LIKE ? OR email LIKE ?
      ORDER BY nome
    `).all(`%${query}%`, `%${query}%`, `%${query}%`);
  });

  ipcMain.handle('db:clienti:add', (_event, cliente: any) => {
    const stmt = getDb().prepare(`
      INSERT INTO clienti (nome, telefono, email, indirizzo, citta)
      VALUES (@nome, @telefono, @email, @indirizzo, @citta)
    `);
    const result = stmt.run(cliente);
    const id = result.lastInsertRowid as number;
    logMovimento('creazione', 'cliente', id, `Creato cliente "${cliente.nome}"`);
    return { ...cliente, id };
  });

  ipcMain.handle('db:clienti:update', (_event, cliente: any) => {
    const stmt = getDb().prepare(`
      UPDATE clienti SET
        nome = @nome, telefono = @telefono, email = @email,
        indirizzo = @indirizzo, citta = @citta
      WHERE id = @id
    `);
    stmt.run(cliente);
    return cliente;
  });

   ipcMain.handle('db:clienti:delete', (_event, id: number) => {
    const cl = getDb().prepare('SELECT nome FROM clienti WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM clienti WHERE id = ?').run(id);
    if (cl) logMovimento('eliminazione', 'cliente', id, `Eliminato cliente "${cl.nome}"`);
    return true;
  });
  // ===== VENDITE =====

  ipcMain.handle('db:vendite:getAll', () => {
    const db = getDb();
    const vendite = db.prepare(`
      SELECT v.*, c.nome as cliente_nome, c.citta as cliente_citta
      FROM vendite v
      JOIN clienti c ON v.cliente_id = c.id
      ORDER BY v.data_vendita DESC
    `).all() as any[];

    const stmtItems = db.prepare('SELECT * FROM vendita_items WHERE vendita_id = ?');

    return vendite.map(v => {
      const items = stmtItems.all(v.id) as any[];
      return {
        ...v,
        cliente: { id: v.cliente_id, nome: v.cliente_nome, citta: v.cliente_citta },
        items: items.map((item: any) => {
          let nome = '';
          let codice = '';
          if (item.tipo === 'componente') {
            const comp = db.prepare('SELECT nome, codice FROM componenti WHERE id = ?').get(item.riferimento_id) as any;
            if (comp) { nome = comp.nome; codice = comp.codice; }
          } else {
            const ass = db.prepare('SELECT nome FROM assemblaggi WHERE id = ?').get(item.riferimento_id) as any;
            if (ass) { nome = ass.nome; }
          }
          return {
            id: item.id,
            tipo: item.tipo,
            riferimentoId: item.riferimento_id,
            quantita: item.quantita,
            nome,
            codice,
          };
        }),
      };
    });
  });

  ipcMain.handle('db:vendite:getByCliente', (_event, clienteId: number) => {
    const db = getDb();
    const vendite = db.prepare(`
      SELECT v.*, c.nome as cliente_nome, c.citta as cliente_citta
      FROM vendite v
      JOIN clienti c ON v.cliente_id = c.id
      WHERE v.cliente_id = ?
      ORDER BY v.data_vendita DESC
    `).all(clienteId) as any[];

    const stmtItems = db.prepare('SELECT * FROM vendita_items WHERE vendita_id = ?');

    return vendite.map(v => {
      const items = stmtItems.all(v.id) as any[];
      return {
        ...v,
        cliente: { id: v.cliente_id, nome: v.cliente_nome, citta: v.cliente_citta },
        items: items.map((item: any) => {
          let nome = '';
          let codice = '';
          if (item.tipo === 'componente') {
            const comp = db.prepare('SELECT nome, codice FROM componenti WHERE id = ?').get(item.riferimento_id) as any;
            if (comp) { nome = comp.nome; codice = comp.codice; }
          } else {
            const ass = db.prepare('SELECT nome FROM assemblaggi WHERE id = ?').get(item.riferimento_id) as any;
            if (ass) { nome = ass.nome; }
          }
          return {
            id: item.id,
            tipo: item.tipo,
            riferimentoId: item.riferimento_id,
            quantita: item.quantita,
            nome,
            codice,
          };
        }),
      };
    });
  });

  ipcMain.handle('db:vendite:create', (_event, vendita: any) => {
    const db = getDb();

    const transaction = db.transaction((data: any) => {
      const result = db.prepare(`
        INSERT INTO vendite (cliente_id, note) VALUES (?, ?)
      `).run(data.clienteId, data.note || null);

      const venditaId = result.lastInsertRowid;

      const insertItem = db.prepare(`
        INSERT INTO vendita_items (vendita_id, tipo, riferimento_id, quantita)
        VALUES (?, ?, ?, ?)
      `);

      for (const item of data.items) {
        insertItem.run(venditaId, item.tipo, item.riferimentoId, item.quantita);
      }

      return venditaId;
    });

    const id = transaction(vendita);
    const cliente = getDb().prepare('SELECT nome FROM clienti WHERE id = ?').get(vendita.clienteId) as any;
    logMovimento('vendita', 'vendita', id as number, `Registrata vendita per "${cliente?.nome || 'N/A'}"`, { items: vendita.items.length });
    return { id };
  });

  ipcMain.handle('db:vendite:update', (_event, vendita: any) => {
    const db = getDb();

    const transaction = db.transaction((data: any) => {
      // 1. Aggiorna la vendita
      db.prepare(`
        UPDATE vendite SET note = ? WHERE id = ?
      `).run(data.note || null, data.id);

      // 2. Rimuovi i vecchi items
      db.prepare('DELETE FROM vendita_items WHERE vendita_id = ?').run(data.id);

      // 3. Inserisci i nuovi items
      const insertItem = db.prepare(`
        INSERT INTO vendita_items (vendita_id, tipo, riferimento_id, quantita)
        VALUES (?, ?, ?, ?)
      `);

      for (const item of data.items) {
        insertItem.run(data.id, item.tipo, item.riferimentoId, item.quantita);
      }

      return data.id;
    });

    const id = transaction(vendita);
    return { id };
  });

  ipcMain.handle('db:vendite:delete', (_event, id: number) => {
    getDb().prepare('DELETE FROM vendite WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('db:componenti:importExcel', async () => {
  // 1. Apri il file dialog
  const result = await dialog.showOpenDialog({
    title: 'Importa componenti da Excel',
    filters: [{ name: 'Excel', extensions: ['xlsx', 'xls'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {        
    return { importati: 0, saltati: 0, errori: 0, annullato: true };
  }

  // 2. Leggi il file Excel
  const workbook = XLSX.readFile(result.filePaths[0]);
  const sheetName = workbook.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]) as any[];

  // 3. Inserisci nel DB, salta i duplicati
  const db = getDb();
  const insert = db.prepare(`
    INSERT OR IGNORE INTO componenti (nome, codice, categoria, quantita, descrizione, fornitore, prezzo_unitario)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let importati = 0;
  let saltati = 0;
  let errori = 0;

  for (const row of rows) {
    try {
      const nome = row['Nome'] || '';
      const codice = row['Codice'] || '';
      const categoria = row['Categoria'] || 'Altro';
      const quantita = Number(row['Quantita'] || row['Quantità'] || 0);
      const descrizione = row['Descrizione'] || null;
      const fornitore = row['Fornitore'] || null;
      const prezzoUnitario = Number(row['PrezzoUnitario'] || row['Prezzo'] || 0) || null;

      if (!nome || !codice) {
        errori++;
        continue;
      }

      const res = insert.run(nome, codice, categoria, quantita, descrizione, fornitore, prezzoUnitario);
      if (res.changes > 0) {
        importati++;
      } else {
        saltati++;
      }
    } catch (err) {
      errori++;
    }
  }

  if (importati > 0) logMovimento('import', 'componente', null, `Importati ${importati} componenti da Excel`, { importati, saltati, errori });

  return { importati, saltati, errori, totaleRighe: rows.length };
});



  // ===== DASHBOARD =====

  ipcMain.handle('db:dashboard:getStats', () => {
    const db = getDb();

    // Totale componenti (tipi diversi)
    const totaleComponenti = (db.prepare('SELECT COUNT(*) as count FROM componenti').get() as any).count;

    // Totale pezzi (somma quantità)
    const totalePezzi = (db.prepare('SELECT COALESCE(SUM(quantita), 0) as sum FROM componenti').get() as any).sum;

    // Valore inventario (somma quantità × prezzo)
    const valoreInventario = (db.prepare(`
      SELECT COALESCE(SUM(quantita * prezzo_unitario), 0) as valore 
      FROM componenti 
      WHERE prezzo_unitario IS NOT NULL
    `).get() as any).valore;

    // Totale assemblaggi
    const totaleAssemblaggi = (db.prepare('SELECT COUNT(*) as count FROM assemblaggi').get() as any).count;

    // Totale clienti
    const totaleClienti = (db.prepare('SELECT COUNT(*) as count FROM clienti').get() as any).count;

    // Totale vendite
    const totaleVendite = (db.prepare('SELECT COUNT(*) as count FROM vendite').get() as any).count;

    // Distribuzione per categoria
    const categorie = db.prepare(`
      SELECT categoria as nome, 
             COUNT(*) as count,
             COALESCE(SUM(quantita * prezzo_unitario), 0) as valore
      FROM componenti 
      GROUP BY categoria 
      ORDER BY count DESC
    `).all() as any[];

    // Scorte basse (quantità <= 5)
    const scorteBasse = db.prepare(`
      SELECT id, nome, codice, quantita, categoria 
      FROM componenti 
      WHERE quantita <= 5 
      ORDER BY quantita ASC 
      LIMIT 10
    `).all() as any[];

    // Ultimi 5 assemblaggi
    const ultimiAssemblaggi = db.prepare(`
      SELECT id, nome, stato, data_assemblaggio as data 
      FROM assemblaggi 
      ORDER BY data_assemblaggio DESC 
      LIMIT 5
    `).all() as any[];

    // Top 10 componenti più usati negli assemblaggi
    const topComponenti = db.prepare(`
      SELECT c.nome, c.codice, COALESCE(SUM(ac.quantita_usata), 0) as usato
      FROM assemblaggio_componenti ac
      JOIN componenti c ON ac.componente_id = c.id
      GROUP BY ac.componente_id
      ORDER BY usato DESC
      LIMIT 10
    `).all() as any[];

    return {
      totaleComponenti,
      totalePezzi,
      valoreInventario,
      totaleAssemblaggi,
      totaleClienti,
      totaleVendite,
      categorie,
      scorteBasse,
      ultimiAssemblaggi,
      topComponenti,
    };
  });

    // ===== MOVIMENTI =====

  ipcMain.handle('db:movimenti:getAll', (_event, limit: number = 50) => {
    return getDb().prepare(`
      SELECT * FROM movimenti ORDER BY data_movimento DESC LIMIT ?
    `).all(limit) as any[];
  });

  ipcMain.handle('db:movimenti:getByEntita', (_event, entita: string, entitaId: number) => {
    return getDb().prepare(`
      SELECT * FROM movimenti WHERE entita = ? AND entita_id = ? ORDER BY data_movimento DESC
    `).all(entita, entitaId) as any[];
  });

  ipcMain.handle('db:movimenti:search', (_event, query: string) => {
    return getDb().prepare(`
      SELECT * FROM movimenti WHERE descrizione LIKE ? ORDER BY data_movimento DESC LIMIT 100
    `).all(`%${query}%`) as any[];
  });


  // ===== TODOS =====

  ipcMain.handle('db:todos:getAll', () => {
    return getDb().prepare(`
      SELECT * FROM todos ORDER BY
        CASE stato WHEN 'aperto' THEN 0 WHEN 'in_corso' THEN 1 ELSE 2 END,
        CASE priorita WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END,
        data_scadenza ASC NULLS LAST
    `).all() as any[];
  });

  ipcMain.handle('db:todos:add', (_event, todo: any) => {
    const stmt = getDb().prepare(`
      INSERT INTO todos (titolo, descrizione, priorita, data_scadenza, entita_tipo, entita_id, entita_nome)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      todo.titolo, todo.descrizione || null, todo.priorita || 'media',
      todo.dataScadenza || null, todo.entitaTipo || null,
      todo.entitaId || null, todo.entitaNome || null
    );
    logMovimento('creazione', 'todo', result.lastInsertRowid as number, `Creata attività "${todo.titolo}"`);
    return { ...todo, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:todos:update', (_event, todo: any) => {
    getDb().prepare(`
      UPDATE todos SET titolo = ?, descrizione = ?, priorita = ?,
        data_scadenza = ?, entita_tipo = ?, entita_id = ?, entita_nome = ?
      WHERE id = ?
    `).run(
      todo.titolo, todo.descrizione || null, todo.priorita,
      todo.dataScadenza || null, todo.entitaTipo || null,
      todo.entitaId || null, todo.entitaNome || null, todo.id
    );
    return todo;
  });

  ipcMain.handle('db:todos:toggleStato', (_event, id: number, nuovoStato: string) => {
    const completamento = nuovoStato === 'completato' ? "datetime('now', 'localtime')" : 'NULL';
    getDb().prepare(`
      UPDATE todos SET stato = ?, data_completamento = ${completamento} WHERE id = ?
    `).run(nuovoStato, id);
    return true;
  });

  ipcMain.handle('db:todos:delete', (_event, id: number) => {
    const todo = getDb().prepare('SELECT titolo FROM todos WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM todos WHERE id = ?').run(id);
    if (todo) logMovimento('eliminazione', 'todo', id, `Eliminata attività "${todo.titolo}"`);
    return true;
  });

  // ===== LISTA SPESA =====

  ipcMain.handle('db:listaSpesa:getAll', () => {
    return getDb().prepare(`
      SELECT * FROM lista_spesa ORDER BY completato ASC, data_creazione DESC
    `).all() as any[];
  });

  ipcMain.handle('db:listaSpesa:add', (_event, item: any) => {
    const stmt = getDb().prepare(`
      INSERT INTO lista_spesa (nome, quantita, note, componente_id, categoria, automatico)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      item.nome, item.quantita || 1, item.note || null,
      item.componenteId || null, item.categoria || null, item.automatico ? 1 : 0
    );
    return { ...item, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:listaSpesa:toggle', (_event, id: number, completato: boolean) => {
    getDb().prepare('UPDATE lista_spesa SET completato = ? WHERE id = ?').run(completato ? 1 : 0, id);
    return true;
  });

  ipcMain.handle('db:listaSpesa:delete', (_event, id: number) => {
    getDb().prepare('DELETE FROM lista_spesa WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('db:listaSpesa:generaDaScorte', () => {
    const db = getDb();

    // Trova componenti con scorta bassa (≤ 5)
    const scorteBasse = db.prepare(`
      SELECT id, nome, codice, quantita, categoria FROM componenti WHERE quantita <= 5 ORDER BY quantita ASC
    `).all() as any[];

    const insert = db.prepare(`
      INSERT INTO lista_spesa (nome, quantita, note, componente_id, categoria, automatico)
      VALUES (?, ?, ?, ?, ?, 1)
    `);

    // Controlla se il componente è già nella lista
    const check = db.prepare('SELECT id FROM lista_spesa WHERE componente_id = ? AND completato = 0');

    let aggiunti = 0;
    for (const comp of scorteBasse) {
      const esiste = check.get(comp.id);
      if (!esiste) {
        const qtaSuggerita = 10 - comp.quantita; // suggerisce di arrivare a 10
        insert.run(
          `${comp.nome} (${comp.codice})`,
          qtaSuggerita > 0 ? qtaSuggerita : 1,
          `Scorta attuale: ${comp.quantita}`,
          comp.id, comp.categoria
        );
        aggiunti++;
      }
    }

    if (aggiunti > 0) logMovimento('creazione', 'lista_spesa', null, `Aggiunti ${aggiunti} componenti alla lista spesa da scorte basse`);
    return { aggiunti, totaleScorteBasse: scorteBasse.length };
  });

  ipcMain.handle('db:listaSpesa:svuotaCompletati', () => {
    const result = getDb().prepare('DELETE FROM lista_spesa WHERE completato = 1').run();
    return { rimossi: result.changes };
  });


    // ===== AUTENTICAZIONE =====

  ipcMain.handle('db:auth:login', (_event, username: string, password: string) => {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(password).digest('hex');
    const utente = getDb().prepare(`
      SELECT id, username, nome, ruolo FROM utenti
      WHERE username = ? AND password = ? AND attivo = 1
    `).get(username, hash) as any;
    if (!utente) throw new Error('Credenziali non valide');
    return utente;
  });

  ipcMain.handle('db:auth:cambiaPassword', (_event, userId: number, vecchia: string, nuova: string) => {
    const crypto = require('crypto');
    const hashVecchia = crypto.createHash('sha256').update(vecchia).digest('hex');
    const utente = getDb().prepare('SELECT id FROM utenti WHERE id = ? AND password = ?').get(userId, hashVecchia) as any;
    if (!utente) throw new Error('Password attuale non corretta');
    const hashNuova = crypto.createHash('sha256').update(nuova).digest('hex');
    getDb().prepare('UPDATE utenti SET password = ? WHERE id = ?').run(hashNuova, userId);
    return true;
  });

  // ===== GESTIONE UTENTI (solo admin) =====

  ipcMain.handle('db:utenti:getAll', () => {
    return getDb().prepare(`
      SELECT id, username, nome, ruolo, attivo, data_creazione FROM utenti ORDER BY nome
    `).all() as any[];
  });

  ipcMain.handle('db:utenti:add', (_event, utente: any) => {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(utente.password).digest('hex');
    const result = getDb().prepare(`
      INSERT INTO utenti (username, password, nome, ruolo) VALUES (?, ?, ?, ?)
    `).run(utente.username, hash, utente.nome, utente.ruolo || 'operatore');
    logMovimento('creazione', 'utente', result.lastInsertRowid as number, `Creato utente "${utente.nome}" (${utente.ruolo})`);
    return { ...utente, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:utenti:update', (_event, utente: any) => {
    getDb().prepare(`
      UPDATE utenti SET username = ?, nome = ?, ruolo = ?, attivo = ? WHERE id = ?
    `).run(utente.username, utente.nome, utente.ruolo, utente.attivo ? 1 : 0, utente.id);
    return utente;
  });

  ipcMain.handle('db:utenti:resetPassword', (_event, userId: number, nuovaPassword: string) => {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(nuovaPassword).digest('hex');
    getDb().prepare('UPDATE utenti SET password = ? WHERE id = ?').run(hash, userId);
    return true;
  });

  ipcMain.handle('db:utenti:delete', (_event, id: number) => {
    const utente = getDb().prepare('SELECT nome FROM utenti WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM utenti WHERE id = ?').run(id);
    if (utente) logMovimento('eliminazione', 'utente', id, `Eliminato utente "${utente.nome}"`);
    return true;
  });
  // ===== FORNITORI =====

  ipcMain.handle('db:fornitori:getAll', () => {
    return getDb().prepare('SELECT * FROM fornitori ORDER BY nome').all() as any[];
  });

  ipcMain.handle('db:fornitori:add', (_event, fornitore: any) => {
    const result = getDb().prepare(`
      INSERT INTO fornitori (nome, email, telefono, indirizzo, sito_web, categoria_merceologica, note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      fornitore.nome, fornitore.email, fornitore.telefono,
      fornitore.indirizzo, fornitore.sitoWeb, fornitore.categoriaMerceologica, fornitore.note
    );
    logMovimento('creazione', 'fornitore', result.lastInsertRowid as number, `Aggiunto fornitore "${fornitore.nome}"`);
    return { ...fornitore, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:fornitori:update', (_event, fornitore: any) => {
    getDb().prepare(`
      UPDATE fornitori SET nome = ?, email = ?, telefono = ?, indirizzo = ?,
        sito_web = ?, categoria_merceologica = ?, note = ?
      WHERE id = ?
    `).run(
      fornitore.nome, fornitore.email, fornitore.telefono,
      fornitore.indirizzo, fornitore.sitoWeb, fornitore.categoriaMerceologica,
      fornitore.note, fornitore.id
    );
    logMovimento('modifica', 'fornitore', fornitore.id, `Modificato fornitore "${fornitore.nome}"`);
    return fornitore;
  });

  ipcMain.handle('db:fornitori:delete', (_event, id: number) => {
    const fornitore = getDb().prepare('SELECT nome FROM fornitori WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM fornitori WHERE id = ?').run(id);
    if (fornitore) logMovimento('eliminazione', 'fornitore', id, `Eliminato fornitore "${fornitore.nome}"`);
    return true;
  });

  ipcMain.handle('db:fornitori:search', (_event, query: string) => {
    return getDb().prepare(`
      SELECT * FROM fornitori
      WHERE nome LIKE ? OR email LIKE ? OR categoria_merceologica LIKE ?
      ORDER BY nome
    `).all(`%${query}%`, `%${query}%`, `%${query}%`) as any[];
  });

    // ===== INTERVENTI =====

  ipcMain.handle('db:interventi:getAll', () => {
    return getDb().prepare('SELECT * FROM interventi ORDER BY data_creazione DESC').all() as any[];
  });

  ipcMain.handle('db:interventi:add', (_event, intervento: any) => {
    const result = getDb().prepare(`
      INSERT INTO interventi (cliente_nome, descrizione, problema, stato, priorita, note_risoluzione, data_intervento)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      intervento.clienteNome, intervento.descrizione, intervento.problema,
      intervento.stato || 'aperto', intervento.priorita || 'media',
      intervento.noteRisoluzione, intervento.dataIntervento
    );
    logMovimento('creazione', 'intervento', result.lastInsertRowid as number,
      `Nuovo intervento per "${intervento.clienteNome}": ${intervento.descrizione}`);
    return { ...intervento, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:interventi:update', (_event, intervento: any) => {
    getDb().prepare(`
      UPDATE interventi SET cliente_nome = ?, descrizione = ?, problema = ?,
        stato = ?, priorita = ?, note_risoluzione = ?, data_intervento = ?, data_risoluzione = ?
      WHERE id = ?
    `).run(
      intervento.clienteNome, intervento.descrizione, intervento.problema,
      intervento.stato, intervento.priorita, intervento.noteRisoluzione,
      intervento.dataIntervento, intervento.dataRisoluzione, intervento.id
    );
    logMovimento('modifica', 'intervento', intervento.id,
      `Modificato intervento #${intervento.id} per "${intervento.clienteNome}"`);
    return intervento;
  });

  ipcMain.handle('db:interventi:toggleStato', (_event, id: number) => {
    const intervento = getDb().prepare('SELECT * FROM interventi WHERE id = ?').get(id) as any;
    if (!intervento) return null;

    const nuovoStato = intervento.stato === 'risolto' ? 'aperto' : 'risolto';
    const dataRisoluzione = nuovoStato === 'risolto' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;

    getDb().prepare('UPDATE interventi SET stato = ?, data_risoluzione = ? WHERE id = ?')
      .run(nuovoStato, dataRisoluzione, id);

    logMovimento('modifica', 'intervento', id,
      `Intervento #${id} "${intervento.cliente_nome}" → ${nuovoStato}`);
    return { ...intervento, stato: nuovoStato, data_risoluzione: dataRisoluzione };
  });

  ipcMain.handle('db:interventi:delete', (_event, id: number) => {
    const intervento = getDb().prepare('SELECT cliente_nome, descrizione FROM interventi WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM interventi WHERE id = ?').run(id);
    if (intervento) logMovimento('eliminazione', 'intervento', id,
      `Eliminato intervento per "${intervento.cliente_nome}"`);
    return true;
  });
    // ===== CESPITI =====

  ipcMain.handle('db:cespiti:getAll', () => {
    return getDb().prepare('SELECT * FROM cespiti ORDER BY data_creazione DESC').all() as any[];
  });

  ipcMain.handle('db:cespiti:add', (_event, c: any) => {
    const result = getDb().prepare(`
      INSERT INTO cespiti (nome, descrizione, categoria, codice_inventario, numero_serie,
        data_acquisto, prezzo_acquisto, anni_ammortamento, fornitore_id, fornitore_nome,
        ubicazione, assegnato_a, stato, scadenza_garanzia,
        marca, modello, sistema_operativo, processore, ram, disco, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      c.nome, c.descrizione, c.categoria, c.codiceInventario, c.numeroSerie,
      c.dataAcquisto, c.prezzoAcquisto || 0, c.anniAmmortamento || 5,
      c.fornitoreId || null, c.fornitoreNome || null,
      c.ubicazione, c.assegnatoA, c.stato || 'in_uso', c.scadenzaGaranzia,
      c.marca, c.modello, c.sistemaOperativo, c.processore, c.ram, c.disco, c.note
    );
    logMovimento('creazione', 'cespite', result.lastInsertRowid as number,
      `Aggiunto cespite "${c.nome}" (${c.categoria})`);
    return { ...c, id: result.lastInsertRowid };
  });

  ipcMain.handle('db:cespiti:update', (_event, c: any) => {
    getDb().prepare(`
      UPDATE cespiti SET nome = ?, descrizione = ?, categoria = ?, codice_inventario = ?,
        numero_serie = ?, data_acquisto = ?, prezzo_acquisto = ?, anni_ammortamento = ?,
        fornitore_id = ?, fornitore_nome = ?, ubicazione = ?, assegnato_a = ?,
        stato = ?, scadenza_garanzia = ?,
        marca = ?, modello = ?, sistema_operativo = ?, processore = ?, ram = ?, disco = ?, note = ?
      WHERE id = ?
    `).run(
      c.nome, c.descrizione, c.categoria, c.codiceInventario, c.numeroSerie,
      c.dataAcquisto, c.prezzoAcquisto || 0, c.anniAmmortamento || 5,
      c.fornitoreId || null, c.fornitoreNome || null,
      c.ubicazione, c.assegnatoA, c.stato, c.scadenzaGaranzia,
      c.marca, c.modello, c.sistemaOperativo, c.processore, c.ram, c.disco, c.note,
      c.id
    );
    logMovimento('modifica', 'cespite', c.id, `Modificato cespite "${c.nome}"`);
    return c;
  });

  ipcMain.handle('db:cespiti:delete', (_event, id: number) => {
    const c = getDb().prepare('SELECT nome FROM cespiti WHERE id = ?').get(id) as any;
    getDb().prepare('DELETE FROM cespiti WHERE id = ?').run(id);
    if (c) logMovimento('eliminazione', 'cespite', id, `Eliminato cespite "${c.nome}"`);
    return true;
  });

  ipcMain.handle('db:cespiti:importa', (_event, lista: any[]) => {
    const stmt = getDb().prepare(`
      INSERT INTO cespiti (nome, descrizione, categoria, codice_inventario, numero_serie,
        data_acquisto, prezzo_acquisto, anni_ammortamento, fornitore_nome,
        ubicazione, assegnato_a, stato, scadenza_garanzia,
        marca, modello, sistema_operativo, processore, ram, disco, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    let importati = 0;
    const transaction = getDb().transaction(() => {
      for (const c of lista) {
        if (!c.nome) continue;
        stmt.run(
          c.nome, c.descrizione || '', c.categoria || 'altro', c.codiceInventario || '', c.numeroSerie || '',
          c.dataAcquisto || '', c.prezzoAcquisto || 0, c.anniAmmortamento || 5, c.fornitoreNome || '',
          c.ubicazione || '', c.assegnatoA || '', c.stato || 'in_uso', c.scadenzaGaranzia || '',
          c.marca || '', c.modello || '', c.sistemaOperativo || '', c.processore || '', c.ram || '', c.disco || '', c.note || ''
        );
        importati++;
      }
    });
    transaction();
    logMovimento('importazione', 'cespite', 0, `Importati ${importati} cespiti da Excel`);
    return { importati };
  });
}
