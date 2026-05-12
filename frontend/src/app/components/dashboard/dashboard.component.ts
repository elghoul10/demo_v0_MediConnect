import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  isSidebarActive = false;
  activeMenu = 'tableau-de-bord';
  userName = 'Utilisateur';

  constructor(private readonly authService: AuthService) { }

  async ngOnInit() {
    const profile = await this.authService.getUserProfile();
    if (profile) {
      this.userName = profile.firstName || profile.username || 'Utilisateur';
    }
  }

  toggleSidebar() {
    this.isSidebarActive = !this.isSidebarActive;
  }

  setActiveMenu(menu: string) {
    this.activeMenu = menu;
    // On mobile, close sidebar after clicking a menu item
    if (window.innerWidth <= 968) {
      this.isSidebarActive = false;
    }
  }

  async logout() {
    await this.authService.logout();
  }
}
