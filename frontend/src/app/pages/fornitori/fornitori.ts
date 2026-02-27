import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';

@Component({
  selector: 'app-fornitori',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './fornitori.html',
  styleUrls: ['./fornitori.css'],
})
export class FornitoriComponent implements OnInit {
  // Dati dal DB
  fornitori: any[] = [];
  fornitoriTutti: any[] = [];

  // UI
  showForm = false;
  isEditing = false;
  searchQuery = '';
  filtroCategoria = '';

  // Form
  form: any = this.emptyFornitore();

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadFornitori();
  }

  async loadFornitori() {
    try {
      this.fornitoriTutti = await this.db.getFornitori();
      this.fornitori = [...this.fornitoriTutti];
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento fornitori:', err);
    }
  }

  filtra() {
    this.fornitori = this.fornitoriTutti.filter(f => {
      const matchSearch = !this.searchQuery ||
        f.nome?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        f.email?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        f.categoria_merceologica?.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchCategoria = !this.filtroCategoria ||
        f.categoria_merceologica === this.filtroCategoria;
      return matchSearch && matchCategoria;
    });
  }

  getCategorie(): string[] {
    const set = new Set(this.fornitoriTutti
      .map(f => f.categoria_merceologica)
      .filter(c => c));
    return Array.from(set).sort();
  }

  openNuovo() {
    this.form = this.emptyFornitore();
    this.isEditing = false;
    this.showForm = true;
  }

  openModifica(f: any) {
    this.form = {
      id: f.id,
      nome: f.nome || '',
      email: f.email || '',
      telefono: f.telefono || '',
      indirizzo: f.indirizzo || '',
      sitoWeb: f.sito_web || '',
      categoriaMerceologica: f.categoria_merceologica || '',
      note: f.note || '',
    };
    this.isEditing = true;
    this.showForm = true;
  }

  chiudiForm() {
    this.showForm = false;
    this.form = this.emptyFornitore();
  }

  canSave(): boolean {
    return !!this.form.nome.trim();
  }

  async salva() {
    if (!this.canSave()) return;
    try {
      if (this.isEditing) {
        await this.db.updateFornitore(this.form);
      } else {
        await this.db.addFornitore(this.form);
      }
      this.chiudiForm();
      await this.loadFornitori();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Salvataggio fallito'));
    }
  }

  async elimina(id: number) {
    if (!confirm('Eliminare questo fornitore?')) return;
    try {
      await this.db.deleteFornitore(id);
      await this.loadFornitori();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  private emptyFornitore(): any {
    return {
      nome: '',
      email: '',
      telefono: '',
      indirizzo: '',
      sitoWeb: '',
      categoriaMerceologica: '',
      note: '',
    };
  }
}