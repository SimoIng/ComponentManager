import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import { Componente } from '../../models/component.model';
import { Categoria } from '../../models/category.model';
import * as XLSX from 'xlsx';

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
  messaggioErrore = '';
  saving = false;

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
  this.messaggioErrore = '';
  this.formComponente = this.emptyComponente();
}

 async salvaComponente() {
  if (this.saving) return;  // ← blocca doppio click

  const campiMancanti: string[] = [];
  if (!this.formComponente.nome.trim()) campiMancanti.push('Nome');
  if (!this.formComponente.codice.trim()) campiMancanti.push('Codice');
  if (!this.formComponente.categoria) campiMancanti.push('Categoria');

  if (campiMancanti.length > 0) {
    this.messaggioErrore = `Compila i campi obbligatori: ${campiMancanti.join(', ')}`;
    console.warn('⚠️ Validazione fallita:', this.messaggioErrore);
    this.cdr.detectChanges();
    return;
  }

  this.messaggioErrore = '';
  this.saving = true;  // ← blocca

  try {
    if (this.isEditing) {
      await this.db.updateComponente(this.formComponente);
    } else {
      await this.db.addComponente(this.formComponente);
    }
    this.closeForm();
    await this.loadComponenti();
  } catch (err: any) {
    this.messaggioErrore = err.message || 'Impossibile salvare il componente';
    this.cdr.detectChanges();
  } finally {
    this.saving = false;  // ← sblocca sempre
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

  async onFileSelected(event: any) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const data = await this.leggiExcel(file);
    if (data.length === 0) {
      this.messaggioErrore = 'Nessun dato trovato nel file';
      this.cdr.detectChanges();
      return;
    }

    // Mostra conferma
    if (!confirm(`Trovati ${data.length} componenti. Procedere con l'importazione?`)) {
      event.target.value = ''; // reset input
      return;
    }

    let importati = 0;
    let errori = 0;
    let saltati = 0;

    for (const comp of data) {
      if (!comp.nome) { saltati++; continue; }
      try {
        await this.db.addComponente(comp);
        importati++;
      } catch (err) {
        errori++;
        console.warn('Errore import componente:', comp.nome, err);
      }
    }

    alert(`Importazione completata!\nImportati: ${importati}\nSaltati: ${saltati}\nErrori: ${errori}`);

    event.target.value = ''; // reset input per permettere reimport stesso file
    await this.loadComponenti();
    await this.loadCategorie();
  } catch (err: any) {
    alert('Errore lettura file: ' + err.message);
    event.target.value = '';
  }
}

private leggiExcel(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e: any) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const righe: any[] = XLSX.utils.sheet_to_json(sheet);

        // Mappa colonne Excel → campi componente
        const componenti = righe.map(r => ({
          nome: r['Nome'] || r['nome'] || r['NOME'] || '',
          codice: r['Codice'] || r['codice'] || r['CODICE'] || r['Part Number'] || '',
          categoria: r['Categoria'] || r['categoria'] || r['CATEGORIA'] || '',
          quantita: parseInt(r['Quantità'] || r['quantita'] || r['Quantita'] || r['QUANTITA'] || '0') || 0,
          descrizione: r['Descrizione'] || r['descrizione'] || r['Note'] || '',
          fornitore: r['Fornitore'] || r['fornitore'] || r['FORNITORE'] || '',
          prezzoUnitario: parseFloat(r['Prezzo'] || r['prezzo'] || r['Prezzo Unitario'] || '0') || 0,
          barcode: r['Barcode'] || r['barcode'] || '',
          firmwareDispositivo: r['FW Dispositivo'] || r['Firmware'] || '',
          firmwareModem: r['FW Modem'] || '',
        }));

        resolve(componenti);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(new Error('Errore lettura file'));
    reader.readAsBinaryString(file);
  });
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
