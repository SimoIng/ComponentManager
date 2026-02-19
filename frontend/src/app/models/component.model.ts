export interface Componente {
  id?: number;
  nome: string;
  codice: string;           // part number univoco
  categoria: string;        // categoria dinamica
  quantita: number;
  descrizione?: string;
  fornitore?: string;
  prezzoUnitario?: number;
  barcode?: string;              
  firmwareDispositivo?: string;  
  firmwareModem?: string;        
  dataCreazione?: string;
}
