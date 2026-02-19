import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';

@Component({
  selector: 'app-storico',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './storico.html',
  styleUrls: ['./storico.css'],
})
export class StoricoComponent implements OnInit {
  movimenti: any[] = [];
  filtroRicerca = '';
  filtroTipo = '';

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadMovimenti();
  }

  async loadMovimenti() {
    try {
      if (this.filtroRicerca) {
        this.movimenti = await this.db.searchMovimenti(this.filtroRicerca);
      } else {
        this.movimenti = await this.db.getMovimenti(200);
      }
      if (this.filtroTipo) {
        this.movimenti = this.movimenti.filter(m => m.tipo === this.filtroTipo);
      }
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento movimenti:', err);
    }
  }

  async onRicerca() {
    await this.loadMovimenti();
  }

  async onFiltroTipo() {
    await this.loadMovimenti();
  }

  resetFiltri() {
    this.filtroRicerca = '';
    this.filtroTipo = '';
    this.loadMovimenti();
  }

  getIcona(tipo: string): string {
    const icone: Record<string, string> = {
      'creazione': '➕',
      'modifica': '✏️',
      'eliminazione': '🗑️',
      'vendita': '🛒',
      'assemblaggio': '🔧',
      'import': '📥',
    };
    return icone[tipo] || '📋';
  }

  getClasseTipo(tipo: string): string {
    return 'tipo-' + tipo;
  }
}