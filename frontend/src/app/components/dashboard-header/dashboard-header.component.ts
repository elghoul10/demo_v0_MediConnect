import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-dashboard-header',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './dashboard-header.component.html',
    styleUrls: ['./dashboard-header.component.css']
})
export class DashboardHeaderComponent {
    @Input() userName = 'Utilisateur';
    @Output() toggle = new EventEmitter<void>();

    toggleSidebar() {
        this.toggle.emit();
    }
}
