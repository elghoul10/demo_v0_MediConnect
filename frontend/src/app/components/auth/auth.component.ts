import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { KeycloakProfile } from 'keycloak-js';

@Component({
    selector: 'app-auth',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './auth.component.html',
    styleUrl: './auth.component.css'
})
export class AuthComponent implements OnInit {
    public loggedIn = false;
    public userProfile: KeycloakProfile | undefined;

    constructor(private readonly authService: AuthService) { }

    public async ngOnInit() {
        console.log('[AuthComponent] Checking login status...');
        this.loggedIn = await this.authService.isLoggedIn();
        console.log('[AuthComponent] Logged in:', this.loggedIn);
        if (this.loggedIn) {
            this.userProfile = await this.authService.getUserProfile();
            console.log('[AuthComponent] Profile loaded:', this.userProfile?.username);
        }
    }

    public login() {
        this.authService.login();
    }

    public logout() {
        this.authService.logout();
    }
}
