import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';

@Component({
  selector: 'app-attivita',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attivita.html',
  styleUrls: ['./attivita.css'],
})
export class AttivitaComponent implements OnInit {
  tabAttiva: 'todo' | 'spesa' = 'todo';

  // ===== TODOS =====
  todos: any[] = [];
  showFormTodo = false;
  isEditingTodo = false;
  formTodo: any = this.emptyTodo();

  // Dati per collegamento entità
  componentiDisponibili: any[] = [];
  assemblaggiDisponibili: any[] = [];

  // ===== LISTA SPESA =====
  listaSpesa: any[] = [];
  showFormSpesa = false;
  formSpesa: any = this.emptySpesa();

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadTodos();
    await this.loadListaSpesa();
    await this.loadEntita();
  }


  hasCompletati(): boolean {
  return this.listaSpesa.some(i => i.completato);
}

  // ===== TAB =====

  cambiaTab(tab: 'todo' | 'spesa') {
    this.tabAttiva = tab;
  }

  // ===== TODOS =====

  async loadTodos() {
    try {
      this.todos = await this.db.getTodos();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento todos:', err);
    }
  }

  async loadEntita() {
    try {
      this.componentiDisponibili = await this.db.getComponenti();
      this.assemblaggiDisponibili = await this.db.getAssemblaggi();
    } catch (err) {
      console.error('Errore caricamento entità:', err);
    }
  }

  openNuovoTodo() {
    this.formTodo = this.emptyTodo();
    this.isEditingTodo = false;
    this.showFormTodo = true;
  }

  openModificaTodo(todo: any) {
    this.formTodo = {
      id: todo.id,
      titolo: todo.titolo,
      descrizione: todo.descrizione || '',
      priorita: todo.priorita,
      dataScadenza: todo.data_scadenza || '',
      entitaTipo: todo.entita_tipo || '',
      entitaId: todo.entita_id || null,
      entitaNome: todo.entita_nome || '',
    };
    this.isEditingTodo = true;
    this.showFormTodo = true;
  }

  chiudiFormTodo() {
    this.showFormTodo = false;
    this.formTodo = this.emptyTodo();
  }

  onEntitaTipoChange() {
    this.formTodo.entitaId = null;
    this.formTodo.entitaNome = '';
  }

  onEntitaSelezionata() {
    if (this.formTodo.entitaTipo === 'componente' && this.formTodo.entitaId) {
      const comp = this.componentiDisponibili.find(c => c.id === this.formTodo.entitaId);
      this.formTodo.entitaNome = comp ? `${comp.nome} (${comp.codice})` : '';
    } else if (this.formTodo.entitaTipo === 'assemblaggio' && this.formTodo.entitaId) {
      const ass = this.assemblaggiDisponibili.find(a => a.id === this.formTodo.entitaId);
      this.formTodo.entitaNome = ass?.nome || '';
    }
  }

  canSaveTodo(): boolean {
    return this.formTodo.titolo.trim() !== '';
  }

  async salvaTodo() {
    if (!this.canSaveTodo()) return;
    try {
      if (this.isEditingTodo) {
        await this.db.updateTodo(this.formTodo);
      } else {
        await this.db.addTodo(this.formTodo);
      }
      this.chiudiFormTodo();
      await this.loadTodos();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Impossibile salvare'));
    }
  }

  async toggleTodo(todo: any) {
    const nuovoStato = todo.stato === 'completato' ? 'aperto' : 'completato';
    try {
      await this.db.toggleStatoTodo(todo.id, nuovoStato);
      await this.loadTodos();
    } catch (err) {
      console.error('Errore toggle todo:', err);
    }
  }

  async eliminaTodo(id: number) {
    if (!confirm('Eliminare questa attività?')) return;
    try {
      await this.db.deleteTodo(id);
      await this.loadTodos();
    } catch (err) {
      console.error('Errore eliminazione todo:', err);
    }
  }

  getPrioritaClass(priorita: string): string {
    return 'priorita-' + priorita;
  }

  isScaduto(dataScadenza: string): boolean {
    if (!dataScadenza) return false;
    return new Date(dataScadenza) < new Date();
  }

  getTodosAperti(): number {
    return this.todos.filter(t => t.stato !== 'completato').length;
  }

  // ===== LISTA SPESA =====

  async loadListaSpesa() {
    try {
      this.listaSpesa = await this.db.getListaSpesa();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento lista spesa:', err);
    }
  }

  openNuovaSpesa() {
    this.formSpesa = this.emptySpesa();
    this.showFormSpesa = true;
  }

  chiudiFormSpesa() {
    this.showFormSpesa = false;
    this.formSpesa = this.emptySpesa();
  }

  canSaveSpesa(): boolean {
    return this.formSpesa.nome.trim() !== '' && this.formSpesa.quantita > 0;
  }

  async salvaSpesa() {
    if (!this.canSaveSpesa()) return;
    try {
      await this.db.addItemSpesa(this.formSpesa);
      this.chiudiFormSpesa();
      await this.loadListaSpesa();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Impossibile salvare'));
    }
  }

  async toggleSpesa(item: any) {
    try {
      await this.db.toggleItemSpesa(item.id, !item.completato);
      await this.loadListaSpesa();
    } catch (err) {
      console.error('Errore toggle spesa:', err);
    }
  }

  async eliminaSpesa(id: number) {
    try {
      await this.db.deleteItemSpesa(id);
      await this.loadListaSpesa();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  async generaDaScorte() {
    try {
      const result = await this.db.generaListaDaScorte();
      if (result.aggiunti > 0) {
        alert(`Aggiunti ${result.aggiunti} componenti alla lista spesa!`);
      } else {
        alert('Nessun nuovo componente da aggiungere. Tutti i componenti con scorta bassa sono già in lista.');
      }
      await this.loadListaSpesa();
    } catch (err) {
      console.error('Errore generazione:', err);
    }
  }

  async svuotaCompletati() {
    if (!confirm('Rimuovere tutti gli articoli completati?')) return;
    try {
      await this.db.svuotaCompletatiSpesa();
      await this.loadListaSpesa();
    } catch (err) {
      console.error('Errore svuotamento:', err);
    }
  }

  getItemDaComprare(): number {
    return this.listaSpesa.filter(i => !i.completato).length;
  }

  // ===== UTILITY =====

  private emptyTodo(): any {
    return {
      titolo: '',
      descrizione: '',
      priorita: 'media',
      dataScadenza: '',
      entitaTipo: '',
      entitaId: null,
      entitaNome: '',
    };
  }

  private emptySpesa(): any {
    return {
      nome: '',
      quantita: 1,
      note: '',
      categoria: '',
      componenteId: null,
      automatico: false,
    };
  }
}