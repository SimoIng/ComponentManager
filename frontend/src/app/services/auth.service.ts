import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { DatabaseService } from './database.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private utenteCorrente: any = null;

  constructor(private db: DatabaseService, private router: Router) {}

  async login(username: string, password: string): Promise<any> {
    const utente = await this.db.login(username, password);
    this.utenteCorrente = utente;
    await this.db.setCurrentUser({ id: utente.id, nome: utente.nome });
    return utente;
  }

  logout() {
    this.utenteCorrente = null;
    this.router.navigate(['/login']);
  }

  getUtente(): any {
    return this.utenteCorrente;
  }

  isLoggedIn(): boolean {
    return this.utenteCorrente !== null;
  }

  isAdmin(): boolean {
    return this.utenteCorrente?.ruolo === 'admin';
  }

  getNomeUtente(): string {
    return this.utenteCorrente?.nome || '';
  }
}