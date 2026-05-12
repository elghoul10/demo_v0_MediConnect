import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { KeycloakService } from 'keycloak-angular';
import { KeycloakProfile } from 'keycloak-js';
import { environment } from '../../../environments/environment';
import { firstValueFrom } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    constructor(
        private readonly keycloak: KeycloakService,
        private readonly http: HttpClient
    ) { }

    public async isLoggedIn(): Promise<boolean> {
        try {
            const loggedIn = await this.keycloak.isLoggedIn();
            return loggedIn;
        } catch (e) {
            return false;
        }
    }

    public async loginWithPassword(email: string, password: string): Promise<boolean> {
        const tokenUrl = `${environment.keycloak.url}/realms/${environment.keycloak.realm}/protocol/openid-connect/token`;

        const body = new HttpParams()
            .set('grant_type', 'password')
            .set('client_id', environment.keycloak.clientId)
            .set('username', email)
            .set('password', password)
            .set('scope', 'openid profile email');

        try {
            const response: any = await firstValueFrom(this.http.post(tokenUrl, body.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            }));

            if (response && response.access_token) {
                // Manually "inject" tokens into Keycloak instance
                // This is a bit of a hack because keycloak-js doesn't expose a clean way 
                // to set tokens manually after init without redirecting.
                const kc = this.keycloak.getKeycloakInstance();
                kc.token = response.access_token;
                kc.refreshToken = response.refresh_token;
                kc.idToken = response.id_token;
                kc.authenticated = true;

                // Save to localStorage so it persists on reload if needed
                localStorage.setItem('kc_token', response.access_token);
                localStorage.setItem('kc_refreshToken', response.refresh_token);
                localStorage.setItem('kc_idToken', response.id_token);

                console.log('[AuthService] Login successful via Direct Grant');
                return true;
            }
            return false;
        } catch (error: any) {
            console.error('[AuthService] Login failed with error:', error);
            if (error.status === 0) {
                console.error('[AuthService] Possible CORS error or Network failure. Ensure Keycloak permits Web Origins for this client.');
            }
            throw error;
        }
    }

    public async login(): Promise<void> {
        await this.keycloak.login();
    }

    public async logout(): Promise<void> {
        localStorage.clear();
        await this.keycloak.logout(window.location.origin);
    }

    public async getUserProfile(): Promise<KeycloakProfile | undefined> {
        try {
            // First try to parse from token for speed and to avoid extra requests
            const kc = this.keycloak.getKeycloakInstance();
            if (kc.tokenParsed) {
                const token = kc.tokenParsed as any;
                return {
                    id: token.sub,
                    username: token.preferred_username,
                    email: token.email,
                    firstName: token.given_name,
                    lastName: token.family_name,
                    enabled: true,
                    // Custom attributes from token
                    attributes: token
                } as any;
            }

            // Fallback to API if token parsing fails but we are logged in
            if (await this.isLoggedIn()) {
                return await this.keycloak.loadUserProfile();
            }
        } catch (error) {
            console.warn('[AuthService] Both token parsing and loadUserProfile failed:', error);
        }
        return undefined;
    }

    public getToken(): string {
        return this.keycloak.getKeycloakInstance().token || '';
    }

    public getUsername(): string {
        return this.keycloak.getUsername();
    }

    public isUserInRole(role: string): boolean {
        return this.keycloak.isUserInRole(role);
    }

    public registerPatient(data: any) {
        return this.http.post(`${environment.apiUrl}/auth/register/patient`, data);
    }

    public registerProfessional(data: any) {
        return this.http.post(`${environment.apiUrl}/auth/register/professional`, data);
    }
}
