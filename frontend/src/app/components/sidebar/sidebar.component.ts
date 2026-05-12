import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { AuthService } from '../../core/services/auth.service';
import { KeycloakProfile } from 'keycloak-js';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
    @Input() isActive = false;
    @Input() activeMenu = 'tableau-de-bord';
    @Output() menuChange = new EventEmitter<string>();
    @Output() toggle = new EventEmitter<void>();
    @Output() logoutEvent = new EventEmitter<void>();

    isAdmin = false;
    isProfessional = false;
    userProfile?: KeycloakProfile;
    isAppointmentsExpanded = false; // Closed by default

    constructor(
        private readonly keycloak: KeycloakService,
        private readonly authService: AuthService
    ) { }

    async ngOnInit() {
        // Robust role check: check 'ROLE_ADMIN' as primary
        const roles = this.keycloak.getUserRoles();
        this.isAdmin = roles.includes('ROLE_ADMIN') || roles.includes('admin');
        this.isProfessional = roles.includes('ROLE_PROFESSIONAL') || roles.includes('professional');

        console.log('[Sidebar] User roles:', roles);
        console.log('[Sidebar] Is Admin:', this.isAdmin);
        console.log('[Sidebar] Is Professional:', this.isProfessional);

        // Fetch real user profile
        this.userProfile = await this.authService.getUserProfile();
    }

    setActiveMenu(menu: string) {
        this.menuChange.emit(menu);
    }

    toggleSidebar() {
        this.toggle.emit();
    }

    toggleAppointments() {
        this.isAppointmentsExpanded = !this.isAppointmentsExpanded;
    }

    logout() {
        this.logoutEvent.emit();
    }
}
