import { Injectable, NgZone } from '@angular/core';


@Injectable({
  providedIn: 'root',
})
export class DatabaseService {

  // URL base del server Express
  private baseUrl = 'http://localhost:3000';

  // Token JWT salvato dopo il login
  private token: string | null = null;

  // Accesso a Electron API (solo per funzioni locali)
  private get api() {
    return (window as any).electronAPI;
  }

  constructor(private zone: NgZone) {
    // Recupera token salvato (se presente)
    this.token = localStorage.getItem('auth_token');
  }

  // ===== HTTP HELPER =====

  private async http<T>(method: string, path: string, body?: any): Promise<T> {
    const headers: any = { 'Content-Type': 'application/json' };

    // Aggiungi token se presente
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const options: RequestInit = { method, headers };
    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${path}`, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Errore sconosciuto' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  private get<T>(path: string): Promise<T> {
    return this.http<T>('GET', path);
  }

  private post<T>(path: string, body: any): Promise<T> {
    return this.http<T>('POST', path, body);
  }

  private put<T>(path: string, body: any): Promise<T> {
    return this.http<T>('PUT', path, body);
  }

  private del<T>(path: string): Promise<T> {
    return this.http<T>('DELETE', path);
  }

  // ===== AUTH =====

  async login(username: string, password: string): Promise<any> {
    const result = await this.post<any>('/api/auth/login', { username, password });
    // Salva il token
    this.token = result.token;
    localStorage.setItem('auth_token', result.token);
    return result;
  }

  logout() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  async register(username: string, password: string, nome: string, ruolo: string): Promise<any> {
    return this.post('/api/auth/register', { username, password, nome, ruolo });
  }

  // ===== DASHBOARD =====

  async getDashboardStats(): Promise<any> {
  const raw = await this.get<any>('/api/dashboard/stats');

  // Mappa il formato server → formato dashboard
  return {
    totaleComponenti: raw.componenti?.totale || 0,
    totalePezzi: raw.componenti?.pezzi || 0,
    valoreInventario: raw.cespiti?.valore || 0,
    totaleAssemblaggi: raw.assemblaggi || 0,
    totaleClienti: raw.clienti || 0,
    totaleVendite: raw.vendite || 0,
    categorie: [],         // da implementare lato server
    scorteBasse: [],       // da implementare lato server
    ultimiAssemblaggi: [], // da implementare lato server
    topComponenti: [],     // da implementare lato server
  };
}
  // ===== COMPONENTI =====

  async getComponenti(): Promise<any[]> {
    return this.get('/api/componenti');
  }

  async getComponenteById(id: number): Promise<any> {
    return this.get(`/api/componenti/${id}`);
  }

  async searchComponenti(query: string): Promise<any[]> {
    return this.get(`/api/componenti/search?q=${encodeURIComponent(query)}`);
  }

  async getComponentiByCategoria(categoria: string): Promise<any[]> {
    return this.get(`/api/componenti/search?q=${encodeURIComponent(categoria)}`);
  }

  async addComponente(componente: any): Promise<any> {
    return this.post('/api/componenti', componente);
  }

  async updateComponente(componente: any): Promise<any> {
    return this.put(`/api/componenti/${componente.id}`, componente);
  }

  async deleteComponente(id: number): Promise<boolean> {
    await this.del(`/api/componenti/${id}`);
    return true;
  }

  // ===== ASSEMBLAGGI =====

  async getAssemblaggi(): Promise<any[]> {
    return this.get('/api/assemblaggi');
  }

  async createAssemblaggio(assemblaggio: any): Promise<{ id: number }> {
    return this.post('/api/assemblaggi', assemblaggio);
  }

  async updateAssemblaggio(assemblaggio: any): Promise<{ id: number }> {
    await this.put(`/api/assemblaggi/${assemblaggio.id}`, assemblaggio);
    return { id: assemblaggio.id };
  }

  async deleteAssemblaggio(id: number): Promise<boolean> {
    await this.del(`/api/assemblaggi/${id}`);
    return true;
  }

  // Funzioni Electron-only (restano IPC)
  async selectImageAssemblaggio(): Promise<string | null> {
    return this.api?.assemblaggi?.selectImage() || null;
  }

  async getImageBase64(path: string): Promise<string | null> {
    return this.api?.assemblaggi?.getImageBase64(path) || null;
  }

  // ===== CLIENTI =====

  async getClienti(): Promise<any[]> {
    return this.get('/api/clienti');
  }

  async getClienteById(id: number): Promise<any> {
    return this.get(`/api/clienti/${id}`);
  }

  async searchClienti(query: string): Promise<any[]> {
    return this.get(`/api/clienti/search?q=${encodeURIComponent(query)}`);
  }

  async addCliente(cliente: any): Promise<any> {
    return this.post('/api/clienti', cliente);
  }

  async updateCliente(cliente: any): Promise<any> {
    return this.put(`/api/clienti/${cliente.id}`, cliente);
  }

  async deleteCliente(id: number): Promise<boolean> {
    await this.del(`/api/clienti/${id}`);
    return true;
  }

  // ===== VENDITE =====

  async getVenditeByCliente(clienteId: number): Promise<any[]> {
    return this.get(`/api/vendite/cliente/${clienteId}`);
  }

  async createVendita(vendita: any): Promise<{ id: number }> {
    return this.post('/api/vendite', vendita);
  }

  async updateVendita(vendita: any): Promise<{ id: number }> {
    await this.put(`/api/vendite/${vendita.id}`, vendita);
    return { id: vendita.id };
  }

  async deleteVendita(id: number): Promise<boolean> {
    await this.del(`/api/vendite/${id}`);
    return true;
  }

  // ===== FORNITORI =====

  async getFornitori(): Promise<any[]> {
    return this.get('/api/fornitori');
  }

  async addFornitore(f: any): Promise<any> {
    return this.post('/api/fornitori', f);
  }

  async updateFornitore(f: any): Promise<any> {
    return this.put(`/api/fornitori/${f.id}`, f);
  }

  async deleteFornitore(id: number): Promise<boolean> {
    await this.del(`/api/fornitori/${id}`);
    return true;
  }

  async searchFornitori(query: string): Promise<any[]> {
    // Per ora filtro lato server con GET base
    const tutti = await this.getFornitori();
    const q = query.toLowerCase();
    return tutti.filter((f: any) =>
      f.nome?.toLowerCase().includes(q) ||
      f.categoria_merceologica?.toLowerCase().includes(q)
    );
  }

  // ===== INTERVENTI =====

  async getInterventi(): Promise<any[]> {
    return this.get('/api/interventi');
  }

  async addIntervento(i: any): Promise<any> {
    return this.post('/api/interventi', i);
  }

  async updateIntervento(i: any): Promise<any> {
    return this.put(`/api/interventi/${i.id}`, i);
  }

  async toggleStatoIntervento(id: number): Promise<any> {
    return this.put(`/api/interventi/${id}/toggle`, {});
  }

  async deleteIntervento(id: number): Promise<boolean> {
    await this.del(`/api/interventi/${id}`);
    return true;
  }

  // ===== CESPITI =====

  async getCespiti(): Promise<any[]> {
    return this.get('/api/cespiti');
  }

  async addCespite(c: any): Promise<any> {
    return this.post('/api/cespiti', c);
  }

  async updateCespite(c: any): Promise<any> {
    return this.put(`/api/cespiti/${c.id}`, c);
  }

  async deleteCespite(id: number): Promise<boolean> {
    await this.del(`/api/cespiti/${id}`);
    return true;
  }

  async importaCespiti(lista: any[]): Promise<{ importati: number }> {
    return this.post('/api/cespiti/importa', { lista });
  }

  // ===== MOVIMENTI / STORICO =====

  async getMovimenti(limit?: number): Promise<any[]> {
    return this.get(`/api/storico?limit=${limit || 100}`);
  }

  async getMovimentiByEntita(entita: string, entitaId: number): Promise<any[]> {
    // Filtra lato client per ora
    const tutti = await this.getMovimenti(500);
    return tutti.filter((m: any) => m.entita === entita && m.entita_id === entitaId);
  }

  async searchMovimenti(query: string): Promise<any[]> {
    const tutti = await this.getMovimenti(500);
    const q = query.toLowerCase();
    return tutti.filter((m: any) => m.descrizione?.toLowerCase().includes(q));
  }

  // ===== UTENTI (via API) =====

  async getUtenti(): Promise<any[]> {
    return this.get('/api/utenti');
  }

  async addUtente(utente: any): Promise<any> {
    return this.post('/api/auth/register', {
      username: utente.username,
      password: utente.password,
      nome: utente.nome,
      ruolo: utente.ruolo,
    });
  }

  async updateUtente(utente: any): Promise<any> {
    return this.put(`/api/utenti/${utente.id}`, utente);
  }

  async resetPasswordUtente(userId: number, password: string): Promise<boolean> {
    await this.put(`/api/utenti/${userId}/reset-password`, { password });
    return true;
  }

  async deleteUtente(id: number): Promise<boolean> {
    await this.del(`/api/utenti/${id}`);
    return true;
  }

  async cambiaPassword(userId: number, vecchia: string, nuova: string): Promise<boolean> {
    await this.put(`/api/utenti/${userId}/cambia-password`, {
      vecchiaPassword: vecchia,
      nuovaPassword: nuova,
    });
    return true;
  }

  async setCurrentUser(user: any): Promise<boolean> {
    // Non serve più — il token JWT contiene già i dati utente
    return true;
  }

  // ===== FUNZIONI ELECTRON-ONLY (restano IPC) =====

  async importExcel(): Promise<any> {
    return this.api?.componenti?.importExcel();
  }

  // ===== TODO + LISTA SPESA (da migrare — per ora restano IPC) =====

  async getTodos(): Promise<any[]> {
    return this.api?.todos?.getAll() || [];
  }

  async addTodo(todo: any): Promise<any> {
    return this.api?.todos?.add(todo);
  }

  async updateTodo(todo: any): Promise<any> {
    return this.api?.todos?.update(todo);
  }

  async toggleStatoTodo(id: number, stato: string): Promise<boolean> {
    return this.api?.todos?.toggleStato(id, stato) || false;
  }

  async deleteTodo(id: number): Promise<boolean> {
    return this.api?.todos?.delete(id) || false;
  }

  async getListaSpesa(): Promise<any[]> {
    return this.api?.listaSpesa?.getAll() || [];
  }

  async addItemSpesa(item: any): Promise<any> {
    return this.api?.listaSpesa?.add(item);
  }

  async toggleItemSpesa(id: number, completato: boolean): Promise<boolean> {
    return this.api?.listaSpesa?.toggle(id, completato) || false;
  }

  async deleteItemSpesa(id: number): Promise<boolean> {
    return this.api?.listaSpesa?.delete(id) || false;
  }

  async generaListaDaScorte(): Promise<{ aggiunti: number; totaleScorteBasse: number }> {
    return this.api?.listaSpesa?.generaDaScorte() || { aggiunti: 0, totaleScorteBasse: 0 };
  }

  async svuotaCompletatiSpesa(): Promise<{ rimossi: number }> {
    return this.api?.listaSpesa?.svuotaCompletati() || { rimossi: 0 };
  }

  // ===== CATEGORIE (da migrare — per ora restano IPC) =====

  async getCategorie(): Promise<any[]> {
    return this.api?.categorie?.getAll() || [];
  }

  async addCategoria(nome: string): Promise<any> {
    return this.api?.categorie?.add(nome);
  }

  async deleteCategoria(id: number): Promise<boolean> {
    return this.api?.categorie?.delete(id) || false;
  }
}