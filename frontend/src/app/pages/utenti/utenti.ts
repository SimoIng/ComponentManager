import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatabaseService } from '../../services/database.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-utenti',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './utenti.html',
  styleUrls: ['./utenti.css'],
})
export class UtentiComponent implements OnInit {
  utenti: any[] = [];
  showForm = false;
  isEditing = false;

  formUtente: any = this.emptyUtente();

  // Reset password
  showResetPassword = false;
  resetUserId: number | null = null;
  resetUserNome = '';
  nuovaPasswordReset = '';

  constructor(
    private db: DatabaseService,
    public auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadUtenti();
  }

  async loadUtenti() {
    try {
      this.utenti = await this.db.getUtenti();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('Errore caricamento utenti:', err);
    }
  }

  openNuovoUtente() {
    this.formUtente = this.emptyUtente();
    this.isEditing = false;
    this.showForm = true;
  }

  openModificaUtente(utente: any) {
    this.formUtente = {
      id: utente.id,
      username: utente.username,
      nome: utente.nome,
      ruolo: utente.ruolo,
      attivo: utente.attivo,
      password: '',
    };
    this.isEditing = true;
    this.showForm = true;
  }

  chiudiForm() {
    this.showForm = false;
    this.formUtente = this.emptyUtente();
  }

  canSave(): boolean {
    if (!this.formUtente.username.trim() || !this.formUtente.nome.trim()) return false;
    if (!this.isEditing && !this.formUtente.password) return false;
    return true;
  }

  async salvaUtente() {
    if (!this.canSave()) return;
    try {
      if (this.isEditing) {
        await this.db.updateUtente(this.formUtente);
      } else {
        await this.db.addUtente(this.formUtente);
      }
      this.chiudiForm();
      await this.loadUtenti();
    } catch (err: any) {
      alert('Errore: ' + (err.message || 'Username già esistente'));
    }
  }

  async eliminaUtente(id: number) {
    if (id === this.auth.getUtente().id) {
      alert('Non puoi eliminare te stesso!');
      return;
    }
    if (!confirm('Eliminare questo utente?')) return;
    try {
      await this.db.deleteUtente(id);
      await this.loadUtenti();
    } catch (err) {
      console.error('Errore eliminazione:', err);
    }
  }

  // Reset password
  openResetPassword(utente: any) {
    this.resetUserId = utente.id;
    this.resetUserNome = utente.nome;
    this.nuovaPasswordReset = '';
    this.showResetPassword = true;
  }

  chiudiResetPassword() {
    this.showResetPassword = false;
    this.resetUserId = null;
    this.nuovaPasswordReset = '';
  }

  async confermaResetPassword() {
    if (!this.nuovaPasswordReset || this.nuovaPasswordReset.length < 4) {
      alert('La password deve avere almeno 4 caratteri');
      return;
    }
    try {
      await this.db.resetPasswordUtente(this.resetUserId!, this.nuovaPasswordReset);
      alert(`Password di "${this.resetUserNome}" resettata con successo!`);
      this.chiudiResetPassword();
    } catch (err) {
      console.error('Errore reset password:', err);
    }
  }

  async toggleAttivo(utente: any) {
    if (utente.id === this.auth.getUtente().id) {
      alert('Non puoi disattivare te stesso!');
      return;
    }
    try {
      await this.db.updateUtente({ ...utente, attivo: utente.attivo ? 0 : 1 });
      await this.loadUtenti();
    } catch (err) {
      console.error('Errore:', err);
    }
  }

  private emptyUtente(): any {
    return {
      username: '',
      password: '',
      nome: '',
      ruolo: 'operatore',
      attivo: 1,
    };
  }
}