import { Injectable } from '@angular/core';
import { ArticoloInventario } from './inventario.model';

@Injectable({ providedIn: 'root' })
export class InventarioService {

  private articoli: ArticoloInventario[] = [
    { id: 1, nome: 'Pistone', codice: 'PST-001', quantita: 12 },
    { id: 2, nome: 'Candela', codice: 'CND-100', quantita: 0 },
  ];

  getAll() {
    return this.articoli;
  }

  add(articolo: ArticoloInventario) {
    this.articoli.push(articolo);
  }
}
