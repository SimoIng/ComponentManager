import { Cliente } from './customer.model';
import { Componente } from './component.model';
import { Assemblaggio } from './assembly.model';

export interface VenditaItem {
  id?: number;
  tipo: 'componente' | 'assemblaggio';
  riferimentoId: number;
  quantita: number;
  // Per visualizzazione
  nome?: string;
  codice?: string;
}


export interface Vendita {
  id?: number;
  clienteId: number;
  cliente?: Cliente;
  note?: string;
  dataVendita?: string;
  data_vendita?: string;  // alias da SQLite
  items: VenditaItem[];
}