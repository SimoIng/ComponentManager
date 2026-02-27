import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';

@Component({
  selector: 'app-interventi',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './interventi.html',
  styleUrls: ['./interventi.css'],
})
export class InterventiComponent implements OnInit {
  // Dati dal DB
  interventi: any[] = [];
  interventiTutti: any[] = [];

  // UI
  showForm = false;
  isEditing = false;
  filtroStato = '';
  filtroPriorita = '';
  searchQuery = '';
  menuAperto: number | null = null;

  // Form
  form: any = this.emptyIntervento();

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadInterventi();
  }

  async loadInterventi() {
    try {
      this.interventiTutti = await this.db.getInterventi();
      this.filtra();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento interventi:', err);
    }
  }

  filtra() {
    this.interventi = this.interventiTutti.filter(i => {
      const matchSearch = !this.searchQuery ||
        i.cliente_nome?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        i.descrizione?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        i.problema?.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchStato = !this.filtroStato || i.stato === this.filtroStato;
      const matchPriorita = !this.filtroPriorita || i.priorita === this.filtroPriorita;
      return matchSearch && matchStato && matchPriorita;
    });
  }

  getConteggi(): { aperti: number; inCorso: number; risolti: number; totale: number } {
    return {
      aperti: this.interventiTutti.filter(i => i.stato === 'aperto').length,
      inCorso: this.interventiTutti.filter(i => i.stato === 'in_corso').length,
      risolti: this.interventiTutti.filter(i => i.stato === 'risolto').length,
      totale: this.interventiTutti.length,
    };
  }

  openNuovo() {
    this.form = this.emptyIntervento();
    this.isEditing = false;
    this.showForm = true;
  }

  openModifica(i: any) {
    this.form = {
      id: i.id,
      clienteNome: i.cliente_nome || '',
      descrizione: i.descrizione || '',
      problema: i.problema || '',
      stato: i.stato || 'aperto',
      priorita: i.priorita || 'media',
      noteRisoluzione: i.note_risoluzione || '',
      dataIntervento: i.data_intervento?.slice(0, 10) || '',
      dataRisoluzione: i.data_risoluzione || '',
    };
    this.isEditing = true;
    this.showForm = true;
    this.menuAperto = null;
  }

  chiudiForm() {
    this.showForm = false;
    this.form = this.emptyIntervento();
  }

  canSave(): boolean {
    return !!this.form.clienteNome.trim() && !!this.form.descrizione.trim();
  }

  async salva() {
    if (!this.canSave()) return;
    try {
      if (this.isEditing) {
        await this.db.updateIntervento(this.form);
      } else {
        await this.db.addIntervento(this.form);
      }
      this.chiudiForm();
      await this.loadInterventi();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Salvataggio fallito'));
    }
  }

  async toggleStato(id: number) {
    try {
      await this.db.toggleStatoIntervento(id);
      await this.loadInterventi();
    } catch (err) {
      console.error('Errore toggle stato:', err);
    }
  }

  async elimina(id: number) {
    if (!confirm('Eliminare questo intervento?')) return;
    try {
      await this.db.deleteIntervento(id);
      await this.loadInterventi();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  toggleMenu(id: number) {
    this.menuAperto = this.menuAperto === id ? null : id;
  }

  chiudiMenu() {
    this.menuAperto = null;
  }

  private emptyIntervento(): any {
    const oggi = new Date().toISOString().slice(0, 10);
    return {
      clienteNome: '',
      descrizione: '',
      problema: '',
      stato: 'aperto',
      priorita: 'media',
      noteRisoluzione: '',
      dataIntervento: oggi,
      dataRisoluzione: '',
    };
  }
}