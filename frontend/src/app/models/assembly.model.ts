import { Componente } from './component.model';

export interface ComponenteUsato {
  componente: Componente;
  quantitaUsata: number;
}

export interface Assemblaggio {
  id?: number;
  nome: string;
  descrizione?: string;
  immagine?: string;          
  immaginePreview?: string;  
  dataAssemblaggio?: string;
  stato: string;
  componenti: ComponenteUsato[];
}