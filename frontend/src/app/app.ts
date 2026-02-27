import { Component } from '@angular/core';
import { AuthService } from './services/auth.service';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from './services/database.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
})
export class AppComponent {
  showCambioPassword = false;
  vecchiaPassword = '';
  nuovaPassword = '';
  confermaNuovaPassword = '';
  erroreCambioPassword = '';
  successoCambioPassword = '';

  constructor(public auth: AuthService, private db: DatabaseService) {}

  async cambiaPassword() {
    this.erroreCambioPassword = '';
    this.successoCambioPassword = '';

    if (!this.vecchiaPassword || !this.nuovaPassword) {
      this.erroreCambioPassword = 'Compila tutti i campi';
      return;
    }
    if (this.nuovaPassword !== this.confermaNuovaPassword) {
      this.erroreCambioPassword = 'Le password non coincidono';
      return;
    }
    if (this.nuovaPassword.length < 4) {
      this.erroreCambioPassword = 'La password deve avere almeno 4 caratteri';
      return;
    }

    try {
      await this.db.cambiaPassword(
        this.auth.getUtente().id,
        this.vecchiaPassword,
        this.nuovaPassword
      );
      this.successoCambioPassword = 'Password cambiata con successo!';
      this.vecchiaPassword = '';
      this.nuovaPassword = '';
      this.confermaNuovaPassword = '';
      setTimeout(() => {
        this.showCambioPassword = false;
        this.successoCambioPassword = '';
      }, 1500);
    } catch (err: any) {
      this.erroreCambioPassword = 'Password attuale non corretta';
    }
  }
}