import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { Notification, NotificationType, NotificationPriority, NotificationStats } from '../../core/models/notification.model';
import { Subscription, combineLatest, map } from 'rxjs';

@Component({
    selector: 'app-notifications',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './notifications.component.html',
    styleUrl: './notifications.component.css'
})
export class NotificationsComponent implements OnInit, OnDestroy {
    notifications: Notification[] = [];
    filteredNotifications: Notification[] = [];
    stats: NotificationStats = { total: 0, unread: 0, urgent: 0, treated: 0 };

    currentTab: 'ALL' | 'UNREAD' | 'READ' = 'ALL';
    currentCategory: string = 'ALL';

    private subs = new Subscription();

    constructor(private notificationService: NotificationService) { }

    ngOnInit(): void {
        this.subs.add(
            combineLatest([
                this.notificationService.notifications$,
                this.notificationService.stats$
            ]).subscribe(([notes, stats]) => {
                this.notifications = notes;
                this.stats = stats;
                this.applyFilters();
            })
        );
    }

    ngOnDestroy(): void {
        this.subs.unsubscribe();
    }

    setTab(tab: 'ALL' | 'UNREAD' | 'READ'): void {
        this.currentTab = tab;
        this.applyFilters();
    }

    setCategory(category: string): void {
        this.currentCategory = category;
        this.applyFilters();
    }

    applyFilters(): void {
        let list = [...this.notifications];

        // Status Filter
        if (this.currentTab === 'UNREAD') {
            list = list.filter(n => !n.isRead);
        } else if (this.currentTab === 'READ') {
            list = list.filter(n => n.isRead);
        }

        // Category Filter
        if (this.currentCategory !== 'ALL') {
            list = list.filter(n => n.type === this.currentCategory);
        }

        this.filteredNotifications = list;
    }

    markAsRead(id: number): void {
        this.notificationService.markAsRead(id).subscribe();
    }

    markAllAsRead(): void {
        this.notificationService.markAllAsRead().subscribe();
    }

    deleteNotification(id: number): void {
        this.notificationService.deleteNotification(id).subscribe();
    }

    deleteAll(): void {
        if (confirm('Voulez-vous vraiment supprimer toutes vos notifications ?')) {
            this.notificationService.deleteAllNotifications().subscribe();
        }
    }

    getIconClass(priority: NotificationPriority): string {
        switch (priority) {
            case NotificationPriority.URGENT: return 'urgent';
            case NotificationPriority.HIGH: return 'danger';
            case NotificationPriority.MEDIUM: return 'info';
            default: return 'success';
        }
    }

    getTypeIcon(type: NotificationType): string {
        switch (type) {
            case NotificationType.APPOINTMENT: return '📅';
            case NotificationType.PATIENT: return '👤';
            case NotificationType.MESSAGE: return '💬';
            case NotificationType.RESULT: return '🧪';
            case NotificationType.PAYMENT: return '💰';
            case NotificationType.URGENT: return '🚨';
            default: return '🔔';
        }
    }

    getTimeAgo(dateString: string): string {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffInSeconds < 60) return 'À l\'instant';
        if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
        if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)} h`;
        return `Il y a ${Math.floor(diffInSeconds / 86400)} j`;
    }

    getMetadata(metadataStr: string | undefined): any {
        if (!metadataStr) return {};
        try {
            return JSON.parse(metadataStr);
        } catch {
            return {};
        }
    }

    handleAction(notification: Notification): void {
        const meta = this.getMetadata(notification.metadata);
        console.log('Notification action:', notification.type, meta);
        // Implement navigation based on type
        // e.g., this.router.navigate(['/appointments', meta.appointmentId]);
    }
}
