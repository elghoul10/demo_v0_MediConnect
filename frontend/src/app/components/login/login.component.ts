import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  rememberMe = false;
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  isLoggedInSuccessfully = false; // Flag for the success message animation

  constructor(
    private router: Router,
    private authService: AuthService
  ) { }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  async onSubmit() {
    if (!this.email || !this.password) {
      this.errorMessage = 'Veuillez remplir tous les champs.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const success = await this.authService.loginWithPassword(this.email, this.password);
      if (success) {
        this.isLoggedInSuccessfully = true;
        console.log('[LoginComponent] Login successful, redirecting in 2s...');

        // Brief delay to show success message before reload
        setTimeout(() => {
          // Use window.location.href to force a full reload. 
          // This ensures APP_INITIALIZER in keycloak-init.ts picks up the new tokens.
          window.location.href = window.location.origin + '/dashboard';
        }, 1500);
      } else {
        this.errorMessage = 'Identifiants invalides ou erreur de connexion.';
      }
    } catch (error: any) {
      console.error('[LoginComponent] Login error:', error);
      this.errorMessage = 'Erreur lors de la connexion. Vérifiez vos identifiants.';
      if (error.status === 401 || error.status === 400) {
        this.errorMessage = 'Identifiants incorrects ou accès non autorisé.';
      }
    } finally {
      if (!this.isLoggedInSuccessfully) {
        this.isLoading = false;
      }
    }
  }
}
