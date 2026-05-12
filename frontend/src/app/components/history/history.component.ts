import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-history',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './history.component.html',
    styleUrl: './history.component.css'
})
export class HistoryComponent {
    // Mock data for history could be added here
    constructor() { }
}
