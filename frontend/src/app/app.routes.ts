import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { InventarioComponent } from './pages/inventario/inventario';
import { AssemblaggioComponent } from './pages/assemblaggio/assemblaggio';
import { ClientiComponent } from './pages/clienti/clienti';
import { StoricoComponent } from './pages/storico/storico';
import { AttivitaComponent } from './pages/attivita/attivita';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },  // ← pagina iniziale
  { path: 'dashboard', component: DashboardComponent },
  { path: 'inventario', component: InventarioComponent },
  { path: 'assemblaggio', component: AssemblaggioComponent },
  { path: 'clienti', component: ClientiComponent },
  { path: 'storico', component: StoricoComponent },
  { path: 'attivita', component: AttivitaComponent },
];
