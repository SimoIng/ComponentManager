import pool from './database';

export async function logMovimento(
  tipo: string,
  entita: string,
  entitaId: number,
  descrizione: string,
  utenteNome?: string
) {
  try {
    await pool.query(
      `INSERT INTO movimenti (tipo, entita, entita_id, descrizione, utente_nome)
       VALUES ($1, $2, $3, $4, $5)`,
      [tipo, entita, entitaId, descrizione, utenteNome || null]
    );
  } catch (err) {
    console.error('Errore log movimento:', err);
    // Non blocchiamo l'operazione se il log fallisce
  }
}