import { Injectable, NgZone } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DatabaseService {
  private get api() {
    return window.electronAPI;
  }

  constructor(private zone: NgZone) {}

 private runInZone<T>(promise: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    promise.then(
      result => this.zone.run(() => resolve(result)),
      error => this.zone.run(() => reject(error))
    );
  });
}


 // ===== DASHBOARD =====

  async getDashboardStats(): Promise<any> {
  return this.runInZone(this.api.dashboard.getStats());
  }

  // ===== CATEGORIE =====

  async getCategorie(): Promise<any[]> {
    return this.runInZone(this.api.categorie.getAll());
  }

  async addCategoria(nome: string): Promise<any> {
    return this.runInZone(this.api.categorie.add(nome));
  }

  async deleteCategoria(id: number): Promise<boolean> {
    return this.runInZone(this.api.categorie.delete(id));
  }

  // ===== COMPONENTI =====

  async getComponenti(): Promise<any[]> {
    return this.runInZone(this.api.componenti.getAll());
  }

  async getComponenteById(id: number): Promise<any> {
    return this.runInZone(this.api.componenti.getById(id));
  }

  async searchComponenti(query: string): Promise<any[]> {
    return this.runInZone(this.api.componenti.search(query));
  }

  async getComponentiByCategoria(categoria: string): Promise<any[]> {
    return this.runInZone(this.api.componenti.getByCategoria(categoria));
  }

  async addComponente(componente: any): Promise<any> {
    return this.runInZone(this.api.componenti.add(componente));
  }

  async updateComponente(componente: any): Promise<any> {
    return this.runInZone(this.api.componenti.update(componente));
  }

  async deleteComponente(id: number): Promise<boolean> {
    return this.runInZone(this.api.componenti.delete(id));
  }

  async importExcel(): Promise<any> {
  return this.runInZone(this.api.componenti.importExcel());
}

  // ===== ASSEMBLAGGI =====

  async getAssemblaggi(): Promise<any[]> {
   return this.runInZone(this.api.assemblaggi.getAll());
  }

  async createAssemblaggio(assemblaggio: any): Promise<{ id: number }> {
   return this.runInZone(this.api.assemblaggi.create(assemblaggio));
  }

  async updateAssemblaggio(assemblaggio: any): Promise<{ id: number }> {
  return this.runInZone(this.api.assemblaggi.update(assemblaggio));
}
  
  async deleteAssemblaggio(id: number): Promise<boolean> {
  return this.runInZone(this.api.assemblaggi.delete(id));
  }

  async selectImageAssemblaggio(): Promise<string | null> {
  return this.runInZone(this.api.assemblaggi.selectImage());
}

async getImageBase64(path: string): Promise<string | null> {
  return this.runInZone(this.api.assemblaggi.getImageBase64(path));
}

  // ===== CLIENTI =====

  async getClienti(): Promise<any[]> {
    return this.runInZone(this.api.clienti.getAll());
  }

  async getClienteById(id: number): Promise<any> {
    return this.runInZone(this.api.clienti.getById(id));
  }

  async searchClienti(query: string): Promise<any[]> {
    return this.runInZone(this.api.clienti.search(query));
  }

  async addCliente(cliente: any): Promise<any> {
    return this.runInZone(this.api.clienti.add(cliente));
  }

  async updateCliente(cliente: any): Promise<any> {
    return this.runInZone(this.api.clienti.update(cliente));
  }

  async deleteCliente(id: number): Promise<boolean> {
    return this.runInZone(this.api.clienti.delete(id));
  }

  // ===== VENDITE =====

  async getVendite(): Promise<any[]> {
    return this.runInZone(this.api.vendite.getAll());
  }

  async getVenditeByCliente(clienteId: number): Promise<any[]> {
    return this.runInZone(this.api.vendite.getByCliente(clienteId));
  }

  async createVendita(vendita: any): Promise<{ id: number }> {
    return this.runInZone(this.api.vendite.create(vendita));
  }

  async updateVendita(vendita: any): Promise<{ id: number }> {
  return this.runInZone(this.api.vendite.update(vendita));
}

  async deleteVendita(id: number): Promise<boolean> {
    return this.runInZone(this.api.vendite.delete(id));
  }



  // ===== MOVIMENTI =====

  async getMovimenti(limit?: number): Promise<any[]> {
    return this.runInZone(this.api.movimenti.getAll(limit));
  }

  async getMovimentiByEntita(entita: string, entitaId: number): Promise<any[]> {
    return this.runInZone(this.api.movimenti.getByEntita(entita, entitaId));
  }

  async searchMovimenti(query: string): Promise<any[]> {
    return this.runInZone(this.api.movimenti.search(query));
  }


    // ===== TODOS =====

  async getTodos(): Promise<any[]> {
    return this.runInZone(this.api.todos.getAll());
  }

  async addTodo(todo: any): Promise<any> {
    return this.runInZone(this.api.todos.add(todo));
  }

  async updateTodo(todo: any): Promise<any> {
    return this.runInZone(this.api.todos.update(todo));
  }

  async toggleStatoTodo(id: number, stato: string): Promise<boolean> {
    return this.runInZone(this.api.todos.toggleStato(id, stato));
  }

  async deleteTodo(id: number): Promise<boolean> {
    return this.runInZone(this.api.todos.delete(id));
  }

  // ===== LISTA SPESA =====

  async getListaSpesa(): Promise<any[]> {
    return this.runInZone(this.api.listaSpesa.getAll());
  }

  async addItemSpesa(item: any): Promise<any> {
    return this.runInZone(this.api.listaSpesa.add(item));
  }

  async toggleItemSpesa(id: number, completato: boolean): Promise<boolean> {
    return this.runInZone(this.api.listaSpesa.toggle(id, completato));
  }

  async deleteItemSpesa(id: number): Promise<boolean> {
    return this.runInZone(this.api.listaSpesa.delete(id));
  }

  async generaListaDaScorte(): Promise<{ aggiunti: number; totaleScorteBasse: number }> {
    return this.runInZone(this.api.listaSpesa.generaDaScorte());
  }

  async svuotaCompletatiSpesa(): Promise<{ rimossi: number }> {
    return this.runInZone(this.api.listaSpesa.svuotaCompletati());
  }




}
