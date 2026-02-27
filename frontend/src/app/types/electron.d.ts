export interface ElectronAPI {

  dashboard: {
  getStats(): Promise<any>;
  };

  categorie: {
    getAll(): Promise<any[]>;
    add(nome: string): Promise<any>;
    delete(id: number): Promise<boolean>;
  };

  componenti: {
    getAll(): Promise<any[]>;
    getById(id: number): Promise<any>;
    search(query: string): Promise<any[]>;
    getByCategoria(categoria: string): Promise<any[]>;
    add(componente: any): Promise<any>;
    update(componente: any): Promise<any>;
    delete(id: number): Promise<boolean>;
    updateQuantita(id: number, quantita: number): Promise<boolean>;
    importExcel(): Promise<{ importati: number; saltati: number; errori: number; totaleRighe?: number; annullato?: boolean }>;
  };

  assemblaggi: {
    getAll(): Promise<any[]>;
    create(assemblaggio: any): Promise<{ id: number }>;
    update(assemblaggio: any): Promise<{ id: number }>;
    delete(id: number): Promise<boolean>;
    selectImage(): Promise<string | null>;
    getImageBase64(path: string): Promise<string | null>;
  };

  clienti: {
    getAll(): Promise<any[]>;
    getById(id: number): Promise<any>;
    search(query: string): Promise<any[]>;
    add(cliente: any): Promise<any>;
    update(cliente: any): Promise<any>;
    delete(id: number): Promise<boolean>;
  };

  vendite: {
    getAll(): Promise<any[]>;
    getByCliente(clienteId: number): Promise<any[]>;
    create(vendita: any): Promise<{ id: number }>;
    update(vendita: any): Promise<{ id: number }>;
    delete(id: number): Promise<boolean>;
  };

  movimenti: {
    getAll(limit?: number): Promise<any[]>;
    getByEntita(entita: string, entitaId: number): Promise<any[]>;
    search(query: string): Promise<any[]>;
  };

    todos: {
    getAll(): Promise<any[]>;
    add(todo: any): Promise<any>;
    update(todo: any): Promise<any>;
    toggleStato(id: number, stato: string): Promise<boolean>;
    delete(id: number): Promise<boolean>;
  };
    listaSpesa: {
      getAll(): Promise<any[]>;
      add(item: any): Promise<any>;
      toggle(id: number, completato: boolean): Promise<boolean>;
      delete(id: number): Promise<boolean>;
      generaDaScorte(): Promise<{ aggiunti: number; totaleScorteBasse: number }>;
      svuotaCompletati(): Promise<{ rimossi: number }>;
  };

  auth: {
  login(username: string, password: string): Promise<any>;
  cambiaPassword(userId: number, vecchia: string, nuova: string): Promise<boolean>;
  setCurrentUser(user: any): Promise<boolean>;
  };
  
  utenti: {
    getAll(): Promise<any[]>;
    add(utente: any): Promise<any>;
    update(utente: any): Promise<any>;
    resetPassword(userId: number, password: string): Promise<boolean>;
    delete(id: number): Promise<boolean>;
  };
  fornitori: {
    getAll(): Promise<any[]>;
    add(fornitore: any): Promise<any>;
    update(fornitore: any): Promise<any>;
    delete(id: number): Promise<boolean>;
    search(query: string): Promise<any[]>;
  };

  interventi: {
    getAll(): Promise<any[]>;
    add(intervento: any): Promise<any>;
    update(intervento: any): Promise<any>;
    toggleStato(id: number): Promise<any>;
    delete(id: number): Promise<boolean>;
  };

  cespiti: {
    getAll(): Promise<any[]>;
    add(cespite: any): Promise<any>;
    update(cespite: any): Promise<any>;
    delete(id: number): Promise<boolean>;
    importa(lista: any[]): Promise<{ importati: number }>;
  };
    
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
