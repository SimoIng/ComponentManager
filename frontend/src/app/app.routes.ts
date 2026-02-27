import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { InventarioComponent } from './pages/inventario/inventario';
import { AssemblaggioComponent } from './pages/assemblaggio/assemblaggio';
import { ClientiComponent } from './pages/clienti/clienti';
import { StoricoComponent } from './pages/storico/storico';
import { AttivitaComponent } from './pages/attivita/attivita';
import { SplashComponent } from './pages/splash/splash';
import { LoginComponent } from './pages/login/login';
import { authGuard } from './guards/auth.guard';
import { UtentiComponent } from './pages/utenti/utenti';
import { FornitoriComponent } from './pages/fornitori/fornitori';
import { InterventiComponent } from './pages/interventi/interventi';
import { CespitiComponent } from './pages/cespiti/cespiti';

export const routes: Routes = [
  { path: '', component: SplashComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'inventario', component: InventarioComponent, canActivate: [authGuard] },
  { path: 'assemblaggio', component: AssemblaggioComponent, canActivate: [authGuard] },
  { path: 'clienti', component: ClientiComponent, canActivate: [authGuard] },
  { path: 'storico', component: StoricoComponent, canActivate: [authGuard] },
  { path: 'attivita', component: AttivitaComponent, canActivate: [authGuard] },
  { path: 'utenti', component: UtentiComponent, canActivate: [authGuard] },
  { path: 'fornitori', component: FornitoriComponent, canActivate: [authGuard] },
  { path: 'interventi', component: InterventiComponent, canActivate: [authGuard] },
  { path: 'cespiti', component: CespitiComponent, canActivate: [authGuard] },  
  { path: '**', redirectTo: '' },
];