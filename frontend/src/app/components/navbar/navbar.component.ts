import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive],
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
    isLoggedIn = false;
    isDropdownOpen = false;
    isMobileMenuOpen = false;
    isAppointmentsExpanded = false;
    isAdmin = false;
    isProfessional = false;

    userName = 'Utilisateur';
    userProfile: any = null;

    constructor(
        private readonly router: Router,
        private readonly keycloak: KeycloakService,
        private readonly authService: AuthService,
        private readonly userService: UserService
    ) { }

    async ngOnInit() {
        this.isLoggedIn = await this.keycloak.isLoggedIn();
        if (this.isLoggedIn) {
            // Fetch basic profile from Keycloak
            const profile = await this.authService.getUserProfile();

            // Fetch rich profile from our API for photoUrl
            this.userService.getProfile().subscribe({
                next: (fullProfile) => {
                    this.userProfile = fullProfile;
                    if (fullProfile.firstName) {
                        this.userName = fullProfile.firstName;
                    }
                },
                error: (err) => {
                    console.warn('Could not fetch rich user profile:', err);
                    this.userProfile = profile;
                    if (profile && profile.firstName) {
                        this.userName = profile.firstName;
                    }
                }
            });

            const roles = this.keycloak.getUserRoles();
            this.isAdmin = roles.includes('ROLE_ADMIN') || roles.includes('admin');
            this.isProfessional = roles.includes('ROLE_PROFESSIONAL') || roles.includes('professional');
        }
    }

    toggleDropdown() {
        this.isDropdownOpen = !this.isDropdownOpen;
    }

    closeDropdown() {
        this.isDropdownOpen = false;
    }

    toggleMobileMenu() {
        this.isMobileMenuOpen = !this.isMobileMenuOpen;
    }

    closeMobileMenu() {
        this.isMobileMenuOpen = false;
    }

    toggleAppointments() {
        this.isAppointmentsExpanded = !this.isAppointmentsExpanded;
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent) {
        const target = event.target as HTMLElement;
        if (!target.closest('.user-section')) {
            this.closeDropdown();
        }
    }

    getInitials(user: any): string {
        if (!user) return 'U';
        const first = user.firstName || '';
        const last = user.lastName || '';
        if (first && last) {
            return (first.charAt(0) + last.charAt(0)).toUpperCase();
        }
        return (first || last || user.username || 'U').substring(0, 2).toUpperCase();
    }

    async login() {
        this.router.navigate(['/login']);
    }

    async logout() {
        await this.authService.logout();
    }
}
