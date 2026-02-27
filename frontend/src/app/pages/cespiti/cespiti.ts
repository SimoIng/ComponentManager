import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-cespiti',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cespiti.html',
  styleUrls: ['./cespiti.css'],
})
export class CespitiComponent implements OnInit {
  // Dati
  cespiti: any[] = [];
  cespitiTutti: any[] = [];
  fornitori: any[] = [];

  // UI
  showForm = false;
  isEditing = false;
  showImport = false;
  searchQuery = '';
  filtroCategoria = '';
  filtroStato = '';
  expandedId: number | null = null;

  // Import
  importPreview: any[] = [];
  importFile: File | null = null;

  // Categorie fisse
  categorie = [
    { value: 'it', label: 'IT (PC, Stampanti, Monitor)' },
    { value: 'veicoli', label: 'Veicoli' },
    { value: 'attrezzature', label: 'Attrezzature / Strumenti' },
    { value: 'arredamento', label: 'Arredamento' },
    { value: 'altro', label: 'Altro' },
  ];

  stati = [
    { value: 'in_uso', label: 'In uso' },
    { value: 'in_magazzino', label: 'In magazzino' },
    { value: 'in_manutenzione', label: 'In manutenzione' },
    { value: 'dismesso', label: 'Dismesso' },
  ];

  // Form
  form: any = this.emptyForm();

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadCespiti();
    await this.loadFornitori();
  }

  async loadCespiti() {
    try {
      this.cespitiTutti = await this.db.getCespiti();
      this.filtra();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento cespiti:', err);
    }
  }

  async loadFornitori() {
    try {
      this.fornitori = await this.db.getFornitori();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento fornitori:', err);
    }
  }

  filtra() {
    this.cespiti = this.cespitiTutti.filter(c => {
      const matchSearch = !this.searchQuery ||
        c.nome?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        c.codice_inventario?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        c.marca?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        c.modello?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        c.assegnato_a?.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchCat = !this.filtroCategoria || c.categoria === this.filtroCategoria;
      const matchStato = !this.filtroStato || c.stato === this.filtroStato;
      return matchSearch && matchCat && matchStato;
    });
  }

  // ===== KPI =====
  getValoreTotale(): number {
    return this.cespitiTutti.reduce((sum, c) => sum + (c.prezzo_acquisto || 0), 0);
  }

  getValoreResiduo(): number {
    return this.cespitiTutti.reduce((sum, c) => sum + this.calcolaResiduo(c), 0);
  }

  getInGaranzia(): number {
    const oggi = new Date().toISOString().slice(0, 10);
    return this.cespitiTutti.filter(c => c.scadenza_garanzia && c.scadenza_garanzia >= oggi).length;
  }

  // ===== AMMORTAMENTO =====
  calcolaResiduo(c: any): number {
    if (!c.prezzo_acquisto || !c.data_acquisto || !c.anni_ammortamento) return c.prezzo_acquisto || 0;
    const acquisto = new Date(c.data_acquisto);
    const oggi = new Date();
    const anniTrascorsi = (oggi.getTime() - acquisto.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    const ammortamentoAnnuo = c.prezzo_acquisto / c.anni_ammortamento;
    const residuo = c.prezzo_acquisto - (ammortamentoAnnuo * anniTrascorsi);
    return Math.max(0, Math.round(residuo * 100) / 100);
  }

  getPercentualeAmmortamento(c: any): number {
    if (!c.prezzo_acquisto) return 0;
    const residuo = this.calcolaResiduo(c);
    return Math.round((1 - residuo / c.prezzo_acquisto) * 100);
  }

  isGaranziaAttiva(c: any): boolean {
    if (!c.scadenza_garanzia) return false;
    return c.scadenza_garanzia >= new Date().toISOString().slice(0, 10);
  }

  isGaranziaInScadenza(c: any): boolean {
    if (!c.scadenza_garanzia) return false;
    const oggi = new Date();
    const scadenza = new Date(c.scadenza_garanzia);
    const diffGiorni = (scadenza.getTime() - oggi.getTime()) / (1000 * 60 * 60 * 24);
    return diffGiorni > 0 && diffGiorni <= 30;
  }

  isIT(): boolean {
    return this.form.categoria === 'it';
  }

  getCategoriaLabel(val: string): string {
    const cat = this.categorie.find(c => c.value === val);
    return cat ? cat.label : val;
  }

  getStatoLabel(val: string): string {
    const s = this.stati.find(x => x.value === val);
    return s ? s.label : val;
  }

  toggleExpand(id: number) {
    this.expandedId = this.expandedId === id ? null : id;
  }

  // ===== FORM =====
  openNuovo() {
    this.form = this.emptyForm();
    this.isEditing = false;
    this.showForm = true;
  }

  openModifica(c: any) {
    this.form = {
      id: c.id,
      nome: c.nome || '',
      descrizione: c.descrizione || '',
      categoria: c.categoria || 'altro',
      codiceInventario: c.codice_inventario || '',
      numeroSerie: c.numero_serie || '',
      dataAcquisto: c.data_acquisto?.slice(0, 10) || '',
      prezzoAcquisto: c.prezzo_acquisto || 0,
      anniAmmortamento: c.anni_ammortamento || 5,
      fornitoreId: c.fornitore_id || null,
      fornitoreNome: c.fornitore_nome || '',
      ubicazione: c.ubicazione || '',
      assegnatoA: c.assegnato_a || '',
      stato: c.stato || 'in_uso',
      scadenzaGaranzia: c.scadenza_garanzia?.slice(0, 10) || '',
      marca: c.marca || '',
      modello: c.modello || '',
      sistemaOperativo: c.sistema_operativo || '',
      processore: c.processore || '',
      ram: c.ram || '',
      disco: c.disco || '',
      note: c.note || '',
    };
    this.isEditing = true;
    this.showForm = true;
    this.expandedId = null;
  }

  chiudiForm() {
    this.showForm = false;
    this.form = this.emptyForm();
  }

  canSave(): boolean {
    return !!this.form.nome.trim();
  }

  onFornitoreChange() {
    if (this.form.fornitoreId) {
      const f = this.fornitori.find(x => x.id === Number(this.form.fornitoreId));
      this.form.fornitoreNome = f ? f.nome : '';
    } else {
      this.form.fornitoreNome = '';
    }
  }

  async salva() {
    if (!this.canSave()) return;
    try {
      if (this.isEditing) {
        await this.db.updateCespite(this.form);
      } else {
        await this.db.addCespite(this.form);
      }
      this.chiudiForm();
      await this.loadCespiti();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Salvataggio fallito'));
    }
  }

  async elimina(id: number) {
    if (!confirm('Eliminare questo cespite?')) return;
    try {
      await this.db.deleteCespite(id);
      await this.loadCespiti();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  // ===== IMPORT EXCEL =====
  openImport() {
    this.showImport = true;
    this.importPreview = [];
    this.importFile = null;
  }

  chiudiImport() {
    this.showImport = false;
    this.importPreview = [];
    this.importFile = null;
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    this.importFile = file;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(sheet) as any[];

        this.importPreview = jsonData.map(row => ({
          nome: row['Nome'] || row['nome'] || '',
          descrizione: row['Descrizione'] || row['descrizione'] || '',
          categoria: (row['Categoria'] || row['categoria'] || 'altro').toLowerCase(),
          codiceInventario: row['Codice Inventario'] || row['codice_inventario'] || '',
          numeroSerie: row['Numero Serie'] || row['numero_serie'] || '',
          dataAcquisto: this.parseExcelDate(row['Data Acquisto'] || row['data_acquisto']),
          prezzoAcquisto: Number(row['Prezzo'] || row['prezzo_acquisto'] || 0),
          anniAmmortamento: Number(row['Anni Ammortamento'] || row['anni_ammortamento'] || 5),
          fornitoreNome: row['Fornitore'] || row['fornitore_nome'] || '',
          ubicazione: row['Ubicazione'] || row['ubicazione'] || '',
          assegnatoA: row['Assegnato A'] || row['assegnato_a'] || '',
          stato: (row['Stato'] || row['stato'] || 'in_uso').toLowerCase().replace(/ /g, '_'),
          scadenzaGaranzia: this.parseExcelDate(row['Scadenza Garanzia'] || row['scadenza_garanzia']),
          marca: row['Marca'] || row['marca'] || '',
          modello: row['Modello'] || row['modello'] || '',
          sistemaOperativo: row['Sistema Operativo'] || row['sistema_operativo'] || '',
          processore: row['Processore'] || row['processore'] || '',
          ram: row['RAM'] || row['ram'] || '',
          disco: row['Disco'] || row['disco'] || '',
          note: row['Note'] || row['note'] || '',
        }));
        this.cdr.detectChanges();
      } catch (err) {
        alert('Errore lettura file Excel');
        console.error(err);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  parseExcelDate(val: any): string {
    if (!val) return '';
    if (typeof val === 'number') {
      const date = new Date((val - 25569) * 86400000);
      return date.toISOString().slice(0, 10);
    }
    return String(val);
  }

  async confermaImport() {
    if (this.importPreview.length === 0) return;
    try {
      const result = await this.db.importaCespiti(this.importPreview);
      alert(`Importati ${result.importati} cespiti con successo!`);
      this.chiudiImport();
      await this.loadCespiti();
    } catch (err: any) {
      alert('Errore importazione: ' + (err.message || ''));
    }
  }

  async scaricaTemplate() {
    const headers = [
      'Nome', 'Descrizione', 'Categoria', 'Codice Inventario', 'Numero Serie',
      'Data Acquisto', 'Prezzo', 'Anni Ammortamento', 'Fornitore', 'Ubicazione',
      'Assegnato A', 'Stato', 'Scadenza Garanzia', 'Marca', 'Modello',
      'Sistema Operativo', 'Processore', 'RAM', 'Disco', 'Note'
    ];
    const esempio = [
      'Notebook Dell Latitude', 'Laptop sviluppatore', 'it', 'INV-001', 'SN12345',
      '2024-01-15', '1200', '5', 'Dell Italia', 'Ufficio principale',
      'Mario Rossi', 'in_uso', '2027-01-15', 'Dell', 'Latitude 5540',
      'Windows 11 Pro', 'Intel i7-1365U', '16GB DDR5', '512GB NVMe', 'Con docking station'
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, esempio]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Cespiti');
    XLSX.writeFile(wb, 'template_cespiti.xlsx');
  }

  private emptyForm(): any {
    return {
      nome: '', descrizione: '', categoria: 'altro',
      codiceInventario: '', numeroSerie: '',
      dataAcquisto: new Date().toISOString().slice(0, 10),
      prezzoAcquisto: 0, anniAmmortamento: 5,
      fornitoreId: null, fornitoreNome: '',
      ubicazione: '', assegnatoA: '', stato: 'in_uso', scadenzaGaranzia: '',
      marca: '', modello: '', sistemaOperativo: '', processore: '', ram: '', disco: '',
      note: '',
    };
  }
}