import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DatabaseService } from '../../services/database.service';

interface DashboardStats {
  totaleComponenti: number;
  totalePezzi: number;
  valoreInventario: number;
  totaleAssemblaggi: number;
  totaleClienti: number;
  totaleVendite: number;
  categorie: { nome: string; count: number; valore: number }[];
  scorteBasse: { id: number; nome: string; codice: string; quantita: number; categoria: string }[];
  ultimiAssemblaggi: { id: number; nome: string; stato: string; data: string }[];
  topComponenti: { nome: string; codice: string; usato: number }[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats = {
    totaleComponenti: 0,
    totalePezzi: 0,
    valoreInventario: 0,
    totaleAssemblaggi: 0,
    totaleClienti: 0,
    totaleVendite: 0,
    categorie: [],
    scorteBasse: [],
    ultimiAssemblaggi: [],
    topComponenti: [],
  };

  loading = true;

  // Colori per le categorie nel grafico
  coloriCategorie = [
    '#2563eb', '#7c3aed', '#059669', '#d97706',
    '#dc2626', '#0891b2', '#4f46e5', '#ca8a04',
    '#9333ea', '#0d9488',
  ];

  constructor(private db: DatabaseService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.loadStats();
  }

  async loadStats() {
    try {
      this.loading = true;
      this.stats = await this.db.getDashboardStats();
      this.loading = false;
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento dashboard:', err);
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  // Per il grafico a barre delle categorie
  getMaxCategoria(): number {
    if (this.stats.categorie.length === 0) return 1;
    return Math.max(...this.stats.categorie.map(c => c.count));
  }

  getBarWidth(count: number): number {
    return (count / this.getMaxCategoria()) * 100;
  }

  getColore(index: number): string {
    return this.coloriCategorie[index % this.coloriCategorie.length];
  }

  // Per il grafico top componenti
  getMaxUsato(): number {
    if (this.stats.topComponenti.length === 0) return 1;
    return Math.max(...this.stats.topComponenti.map(c => c.usato));
  }

  getBarWidthTop(usato: number): number {
    return (usato / this.getMaxUsato()) * 100;
  }

  getQuantitaClass(qta: number): string {
    if (qta === 0) return 'qta-zero';
    if (qta <= 5) return 'qta-bassa';
    return 'qta-media';
  }
}
