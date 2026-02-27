import { Component, OnInit, ChangeDetectorRef  } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import { Componente } from '../../models/component.model';
import { Assemblaggio, ComponenteUsato } from '../../models/assembly.model';

interface RigaAssemblaggio {
  componenteId: number | null;
  quantitaUsata: number;
  componente?: Componente;
}

@Component({
  selector: 'app-assemblaggio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assemblaggio.html',
  styleUrls: ['./assemblaggio.css'],
})
export class AssemblaggioComponent implements OnInit {
  assemblaggi: Assemblaggio[] = [];
  componentiDisponibili: Componente[] = [];

  immagineAssemblaggio: string | null = null;   // path del file
  immaginePreview: string | null = null;        // base64 per visualizzazione

  showForm = false;
  isEditing = false;          
  editingId: number | null = null;  
  nomeAssemblaggio = '';
  descrizioneAssemblaggio = '';
  righe: RigaAssemblaggio[] = [];

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadAssemblaggi();
    await this.loadComponenti();
  }

 async loadAssemblaggi() {
  try {
    this.assemblaggi = await this.db.getAssemblaggi();

    // Carica le preview immagini
    for (const a of this.assemblaggi) {
      if ((a as any).immagine) {
        (a as any).immaginePreview = await this.db.getImageBase64((a as any).immagine);
      }
    }

    this.cdr.detectChanges();
  } catch (err) {
    console.error('Errore caricamento assemblaggi:', err);
  }
}

  async loadComponenti() {
    try {
      this.componentiDisponibili = await this.db.getComponenti();
    } catch (err) {
      console.error('Errore caricamento componenti:', err);
    }
  }

  // ===== FORM =====

  nuovoAssemblaggio() {
  this.isEditing = false;
  this.editingId = null;
  this.nomeAssemblaggio = '';
  this.descrizioneAssemblaggio = '';
  this.immagineAssemblaggio = null;   
  this.immaginePreview = null;          
  this.righe = [];
  this.aggiungiRiga();
  this.showForm = true;
}

 async openModifica(assemblaggio: Assemblaggio) {
  this.isEditing = true;
  this.editingId = assemblaggio.id!;
  this.nomeAssemblaggio = assemblaggio.nome;
  this.descrizioneAssemblaggio = assemblaggio.descrizione || '';
  this.immagineAssemblaggio = (assemblaggio as any).immagine || null;

  // Carica preview immagine
  if (this.immagineAssemblaggio) {
    this.immaginePreview = await this.db.getImageBase64(this.immagineAssemblaggio);
  } else {
    this.immaginePreview = null;
  }

  this.righe = assemblaggio.componenti.map((cu: ComponenteUsato) => ({
    componenteId: cu.componente.id!,
    quantitaUsata: cu.quantitaUsata,
    componente: cu.componente,
  }));

  this.showForm = true;
  this.cdr.detectChanges();
}

 chiudiForm() {
  this.showForm = false;
  this.isEditing = false;
  this.editingId = null;
  this.righe = [];
}
  aggiungiRiga() {
    this.righe.push({
      componenteId: null,
      quantitaUsata: 1,
    });
  }

  rimuoviRiga(index: number) {
    this.righe.splice(index, 1);
  }

  onComponenteSelezionato(index: number) {
    const riga = this.righe[index];
    if (riga.componenteId) {
      riga.componente = this.componentiDisponibili.find(c => c.id === riga.componenteId);
    }
  }

  isQuantitaValida(riga: RigaAssemblaggio): boolean {
    if (!riga.componente) return true;
    return riga.quantitaUsata <= riga.componente.quantita;
  }

  getQuantitaDisponibile(riga: RigaAssemblaggio): number {
    if (!riga.componente) return 0;
    const totaleUsato = this.righe
      .filter((r: RigaAssemblaggio) => r.componenteId === riga.componenteId && r !== riga)
      .reduce((sum: number, r: RigaAssemblaggio) => sum + r.quantitaUsata, 0);
    return riga.componente.quantita - totaleUsato;
  }

  getCostoTotale(): number {
    return this.righe.reduce((sum: number, riga: RigaAssemblaggio) => {
      if (riga.componente?.prezzoUnitario) {
        return sum + (riga.componente.prezzoUnitario * riga.quantitaUsata);
      }
      return sum;
    }, 0);
  }

  hasQuantitaInvalide(): boolean {
    return this.righe.some((r: RigaAssemblaggio) => !this.isQuantitaValida(r) && r.componenteId !== null);
  }

  // ===== SALVATAGGIO =====

  canSave(): boolean {
    if (!this.nomeAssemblaggio.trim()) return false;
    if (this.righe.length === 0) return false;
    return this.righe.every((r: RigaAssemblaggio) =>
      r.componenteId !== null &&
      r.quantitaUsata > 0 &&
      this.isQuantitaValida(r)
    );
  }

async salvaAssemblaggio() {
  if (!this.canSave()) return;

  try {
    const payload = {
      id: this.editingId,
      nome: this.nomeAssemblaggio.trim(),
      descrizione: this.descrizioneAssemblaggio.trim() || null,
      stato: 'completato',
      immagine: this.immagineAssemblaggio,
      componenti: this.righe.map((r: RigaAssemblaggio) => ({
        componenteId: r.componenteId,
        quantitaUsata: r.quantitaUsata,
      })),
    };

    if (this.isEditing) {
      await this.db.updateAssemblaggio(payload);
    } else {
      await this.db.createAssemblaggio(payload);
    }

    this.chiudiForm();
    this.cdr.detectChanges();       // ← SUBITO dopo chiudiForm, PRIMA degli await
    await this.loadAssemblaggi();
    await this.loadComponenti();
  } catch (err: any) {
    alert('Errore: ' + (err.message || 'Impossibile salvare assemblaggio'));
  }
}


async selezionaImmagine() {
  try {
    const path = await this.db.selectImageAssemblaggio();
    if (path) {
      this.immagineAssemblaggio = path;
      this.immaginePreview = await this.db.getImageBase64(path);
      this.cdr.detectChanges();
    }
  } catch (err) {
    console.error('Errore selezione immagine:', err);
  }
}

rimuoviImmagine() {
  this.immagineAssemblaggio = null;
  this.immaginePreview = null;
}
  // ===== AZIONI =====

  async eliminaAssemblaggio(id: number) {
    if (!confirm('Eliminare questo assemblaggio? Le quantità NON verranno ripristinate.')) return;
    try {
      await this.db.deleteAssemblaggio(id);
      await this.loadAssemblaggi();
    } catch (err) {
      console.error('Errore eliminazione assemblaggio:', err);
    }
  }

  getCostoAssemblaggio(assemblaggio: Assemblaggio): number {
    return assemblaggio.componenti.reduce((sum: number, cu: ComponenteUsato) => {
      if (cu.componente.prezzoUnitario) {
        return sum + (cu.componente.prezzoUnitario * cu.quantitaUsata);
      }
      return sum;
    }, 0);
  }
}
