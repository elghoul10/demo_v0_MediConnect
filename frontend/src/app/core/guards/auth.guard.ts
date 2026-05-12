import { Injectable } from '@angular/core';
import {
    ActivatedRouteSnapshot,
    Router,
    RouterStateSnapshot
} from '@angular/router';
import { KeycloakAuthGuard, KeycloakService } from 'keycloak-angular';

@Injectable({
    providedIn: 'root'
})
export class AuthGuard extends KeycloakAuthGuard {
    constructor(
        protected override readonly router: Router,
        protected readonly keycloak: KeycloakService
    ) {
        super(router, keycloak);
    }

    public async isAccessAllowed(
        route: ActivatedRouteSnapshot,
        state: RouterStateSnapshot
    ): Promise<boolean> {
        console.log('[AuthGuard] Checking access for:', state.url);

        // Check if authenticated
        if (!this.authenticated) {
            // Loop detection
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('code')) {
                console.error('[AuthGuard] Loop detected! Returned from Keycloak with a code, but still not authenticated.');
                return false;
            }

            console.warn('[AuthGuard] User not authenticated. Redirecting to login...');
            this.router.navigate(['/login']);
            return false;
        }

        // Check for required roles in route data
        const requiredRoles = route.data['roles'] as Array<string>;

        // If no roles are required, allow access
        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        // Check if user has all required roles
        const hasAccess = requiredRoles.every((role) => {
            const roleUpper = role.toUpperCase();
            return this.roles.includes(role) ||
                this.roles.includes(roleUpper) ||
                this.roles.includes('ROLE_' + roleUpper);
        });

        if (!hasAccess) {
            console.warn('[AuthGuard] Access denied. User lacks required roles:', requiredRoles);
            this.router.navigate(['/dashboard']); // Redirect to dashboard if unauthorized
            return false;
        }

        return true;
    }
}
