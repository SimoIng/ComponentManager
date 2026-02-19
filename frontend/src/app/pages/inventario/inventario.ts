import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import { Componente } from '../../models/component.model';
import { Categoria } from '../../models/category.model';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventario.html',
  styleUrls: ['./inventario.css'],
})
export class InventarioComponent implements OnInit {
  componenti: Componente[] = [];
  categorie: Categoria[] = [];
  filtroCategoria = '';
  filtroRicerca = '';

  // Form
  showForm = false;
  isEditing = false;
  formComponente: Componente = this.emptyComponente();

  // Nuova categoria
  showNuovaCategoria = false;
  nuovaCategoria = '';

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadCategorie();
    await this.loadComponenti();
  }

  // ===== CARICAMENTO DATI =====

  async loadComponenti() {
    try {
      if (this.filtroCategoria) {
        this.componenti = await this.db.getComponentiByCategoria(this.filtroCategoria);
        console.log('Componenti caricati:', this.componenti);
      } else if (this.filtroRicerca) {
        this.componenti = await this.db.searchComponenti(this.filtroRicerca);
      } else {
        this.componenti = await this.db.getComponenti();
      }
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento componenti:', err);
    }
  }

  async loadCategorie() {
    try {
      this.categorie = await this.db.getCategorie();
      this.cdr.detectChanges();
    }     
    catch (err) {
      console.error('Errore caricamento categorie:', err);
    }
  }

  // ===== FILTRI =====

  async onFiltroCategoria() {
    this.filtroRicerca = '';
    await this.loadComponenti();
  }

  async onRicerca() {
    this.filtroCategoria = '';
    await this.loadComponenti();
  }

  async resetFiltri() {
    this.filtroCategoria = '';
    this.filtroRicerca = '';
    await this.loadComponenti();
  }

  // ===== FORM COMPONENTE =====

  openNuovo() {
    this.formComponente = this.emptyComponente();
    this.isEditing = false;
    this.showForm = true;
  }

  openModifica(comp: Componente) {
    this.formComponente = { ...comp };
    this.isEditing = true;
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.formComponente = this.emptyComponente();
  }

  async salvaComponente() {
    try {
      if (this.isEditing) {
        await this.db.updateComponente(this.formComponente);
      } else {
        await this.db.addComponente(this.formComponente);
      }
      this.closeForm();
      await this.loadComponenti();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Impossibile salvare il componente'));
    }
  }

  async eliminaComponente(id: number) {
    if (!confirm('Sei sicuro di voler eliminare questo componente?')) return;
    try {
      await this.db.deleteComponente(id);
      await this.loadComponenti();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  async importaExcel() {
  try {
    const result = await this.db.importExcel();
    if (result.annullato) return;
    
    alert(`Importazione completata!\nImportati: ${result.importati}\nSaltati (duplicati): ${result.saltati}\nErrori: ${result.errori}`);
    
    await this.loadComponenti();
    await this.loadCategorie();
  } catch (err: any) {
    alert('Errore importazione: ' + err.message);
  }
}

  // ===== CATEGORIE DINAMICHE =====

  async aggiungiCategoria() {
    const nome = this.nuovaCategoria.trim();
    if (!nome) return;

    try {
      await this.db.addCategoria(nome);
      await this.loadCategorie();
      this.nuovaCategoria = '';
      this.showNuovaCategoria = false;
      // Seleziona automaticamente la nuova categoria nel form
      this.formComponente.categoria = nome;
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Categoria già esistente'));
    }
  }

  async rimuoviCategoria(cat: Categoria) {
    if (!confirm(`Eliminare la categoria "${cat.nome}"?`)) return;
    try {
      await this.db.deleteCategoria(cat.id!);
      await this.loadCategorie();
    } catch (err) {
      console.error('Errore eliminazione categoria:', err);
    }
  }

  // ===== UTILITY =====

  private emptyComponente(): Componente {
    return {
      nome: '',
      codice: '',
      categoria: '',
      quantita: 0,
      descrizione: '',
      fornitore: '',
      prezzoUnitario: 0,
      barcode: '',              
      firmwareDispositivo: '',  
      firmwareModem: '',        
    };
  }

  getQuantitaClass(qta: number): string {
    if (qta === 0) return 'qta-zero';
    if (qta <= 5) return 'qta-bassa';
    return 'qta-ok';
  }


  canSaveComponente(): boolean {
  return this.formComponente.nome.trim() !== '' && 
         this.formComponente.codice.trim() !== '' && 
         this.formComponente.categoria !== '';
}
}
