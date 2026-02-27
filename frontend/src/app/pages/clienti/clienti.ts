import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import { Cliente } from '../../models/customer.model';
import { Vendita, VenditaItem } from '../../models/sale.model';
import { Componente } from '../../models/component.model';
import { Assemblaggio } from '../../models/assembly.model';

interface RigaVendita {
  tipo: 'componente' | 'assemblaggio';
  riferimentoId: number | null;
  quantita: number;
  nome?: string;
}

@Component({
  selector: 'app-clienti',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './clienti.html',
  styleUrls: ['./clienti.css'],
})
export class ClientiComponent implements OnInit {
  clienti: Cliente[] = [];
  filtroRicerca = '';

  // Form cliente
  showFormCliente = false;
  isEditingCliente = false;
  formCliente: Cliente = this.emptyCliente();

  // Dettaglio cliente selezionato
  clienteSelezionato: Cliente | null = null;
  venditeCliente: Vendita[] = [];

  // Form vendita
  showFormVendita = false;
  isEditingVendita = false;           
  editingVenditaId: number | null = null;  
  noteVendita = '';
  righeVendita: RigaVendita[] = [];
  componentiDisponibili: Componente[] = [];
  assemblaggiDisponibili: Assemblaggio[] = [];

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    console.log('ClientiComponent INIT');
    await this.loadClienti();
  }

  // ===== CLIENTI =====

  async loadClienti() {
  try {
    if (this.filtroRicerca) {
      this.clienti = await this.db.searchClienti(this.filtroRicerca);
    } else {
      this.clienti = await this.db.getClienti();
    }
    console.log('Clienti caricati:', this.clienti);
    this.cdr.detectChanges();
  } catch (err) {
    console.error('Errore caricamento clienti:', err);
  }
}

  async onRicerca() {
    await this.loadClienti();
  }

  openNuovoCliente() {
    this.formCliente = this.emptyCliente();
    this.isEditingCliente = false;
    this.showFormCliente = true;
  }

  openModificaCliente(cliente: Cliente) {
    this.formCliente = { ...cliente };
    this.isEditingCliente = true;
    this.showFormCliente = true;
  }

  closeFormCliente() {
    this.showFormCliente = false;
    this.formCliente = this.emptyCliente();
  }

  async salvaCliente() {
  try {
    if (this.isEditingCliente) {
      await this.db.updateCliente(this.formCliente);
    } else {
      await this.db.addCliente(this.formCliente);
    }
    this.closeFormCliente();
    this.cdr.detectChanges();        // ← AGGIUNGI QUI
    await this.loadClienti();

    if (this.clienteSelezionato && this.isEditingCliente && this.formCliente.id === this.clienteSelezionato.id) {
      this.clienteSelezionato = { ...this.formCliente };
    }
  } catch (err: any) {
    alert('Errore: ' + (err.message || 'Impossibile salvare il cliente'));
  }
}

  async eliminaCliente(id: number) {
    if (!confirm('Eliminare questo cliente e tutte le sue vendite?')) return;
    try {
      await this.db.deleteCliente(id);
      if (this.clienteSelezionato?.id === id) {
        this.clienteSelezionato = null;
        this.venditeCliente = [];
      }
      await this.loadClienti();
    } catch (err) {
      console.error('Errore eliminazione cliente:', err);
    }
  }

  // ===== DETTAGLIO CLIENTE =====

  async selezionaCliente(cliente: Cliente) {
    this.clienteSelezionato = cliente;
    this.cdr.detectChanges();
    await this.loadVenditeCliente();
  }

  chiudiDettaglio() {
    this.clienteSelezionato = null;
    this.venditeCliente = [];
  }

  async loadVenditeCliente() {
    if (!this.clienteSelezionato?.id) return;
    try {
      this.venditeCliente = await this.db.getVenditeByCliente(this.clienteSelezionato.id);
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento vendite:', err);
    }
  }

  // ===== FORM VENDITA =====

  async apriFormVendita() {
    this.isEditingVendita = false;        
    this.editingVenditaId = null;        
    this.noteVendita = '';
    this.righeVendita = [];
    this.aggiungiRigaVendita();

    try {
      this.componentiDisponibili = await this.db.getComponenti();
      this.assemblaggiDisponibili = await this.db.getAssemblaggi();
    } catch (err) {
      console.error('Errore caricamento dati:', err);
    }

    this.showFormVendita = true;
  }

  async openModificaVendita(vendita: Vendita) {
  this.isEditingVendita = true;
  this.editingVenditaId = vendita.id!;
  this.noteVendita = vendita.note || '';

  // Pre-popola le righe con gli items esistenti
  this.righeVendita = vendita.items.map((item: VenditaItem) => ({
    tipo: item.tipo,
    riferimentoId: item.riferimentoId,
    quantita: item.quantita,
    nome: item.nome,
  }));

  try {
    this.componentiDisponibili = await this.db.getComponenti();
    this.assemblaggiDisponibili = await this.db.getAssemblaggi();
  } catch (err) {
    console.error('Errore caricamento dati:', err);
  }

  this.showFormVendita = true;
}

 chiudiFormVendita() {
  this.showFormVendita = false;
  this.isEditingVendita = false;
  this.editingVenditaId = null;
  this.righeVendita = [];
}

  aggiungiRigaVendita() {
    this.righeVendita.push({
      tipo: 'componente',
      riferimentoId: null,
      quantita: 1,
    });
  }

  rimuoviRigaVendita(index: number) {
    this.righeVendita.splice(index, 1);
  }

  onTipoCambiato(index: number) {
    this.righeVendita[index].riferimentoId = null;
    this.righeVendita[index].nome = undefined;
  }

  onItemSelezionato(index: number) {
    const riga = this.righeVendita[index];
    if (riga.tipo === 'componente' && riga.riferimentoId) {
      const comp = this.componentiDisponibili.find(c => c.id === riga.riferimentoId);
      riga.nome = comp?.nome;
    } else if (riga.tipo === 'assemblaggio' && riga.riferimentoId) {
      const ass = this.assemblaggiDisponibili.find(a => a.id === riga.riferimentoId);
      riga.nome = ass?.nome;
    }
  }

  canSaveVendita(): boolean {
    if (this.righeVendita.length === 0) return false;
    return this.righeVendita.every((r: RigaVendita) =>
      r.riferimentoId !== null && r.quantita > 0
    );
  }

 async salvaVendita() {
  if (!this.canSaveVendita() || !this.clienteSelezionato?.id) return;

  try {
    const payload = {
      id: this.editingVenditaId,
      clienteId: this.clienteSelezionato.id,
      note: this.noteVendita.trim() || null,
      items: this.righeVendita.map((r: RigaVendita) => ({
        tipo: r.tipo,
        riferimentoId: r.riferimentoId,
        quantita: r.quantita,
      })),
    };

    if (this.isEditingVendita) {
      await this.db.updateVendita(payload);
    } else {
      await this.db.createVendita(payload);
    }

    this.chiudiFormVendita();           // ← PRIMA chiudi
    this.cdr.detectChanges();           // ← SUBITO dopo
    await this.loadVenditeCliente();    // ← POI ricarica
  } catch (err: any) {
    alert('Errore: ' + (err.message || 'Impossibile salvare la vendita'));
  }
}

  async eliminaVendita(id: number) {
    if (!confirm('Eliminare questa vendita?')) return;
    try {
      await this.db.deleteVendita(id);
      await this.loadVenditeCliente();  
    } catch (err) {
      console.error('Errore eliminazione vendita:', err);
    }
  }

  // ===== UTILITY =====

  private emptyCliente(): Cliente {
    return {
      nome: '',
      telefono: '',
      email: '',
      indirizzo: '',
      citta: '',
    };
  }

  getTipoLabel(tipo: string): string {
    return tipo === 'componente' ? '🔌' : '🔧';
  }
}
