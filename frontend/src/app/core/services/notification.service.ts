import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification, NotificationStats, NotificationPreferences } from '../models/notification.model';
import { RxStomp, RxStompConfig, IMessage } from '@stomp/rx-stomp';
// Removed SockJS import
import { KeycloakService } from 'keycloak-angular';
import { ToastService } from './toast.service';

@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private apiUrl = `${environment.apiUrl}/notifications`;
    private rxStomp: RxStomp;

    private unreadCountSubject = new BehaviorSubject<number>(0);
    unreadCount$ = this.unreadCountSubject.asObservable();

    private notificationsSubject = new BehaviorSubject<Notification[]>([]);
    notifications$ = this.notificationsSubject.asObservable();

    private statsSubject = new BehaviorSubject<NotificationStats>({ total: 0, unread: 0, urgent: 0, treated: 0 });
    stats$ = this.statsSubject.asObservable();

    constructor(
        private http: HttpClient,
        private keycloakService: KeycloakService,
        private toastService: ToastService
    ) {
        this.rxStomp = new RxStomp();
        this.initWebSocket();
    }

    private async initWebSocket() {
        const isLoggedIn = await this.keycloakService.isLoggedIn();
        if (!isLoggedIn) return;

        const userId = this.keycloakService.getKeycloakInstance().subject;
        if (!userId) return;

        const token = await this.keycloakService.getToken();
        const stompConfig: RxStompConfig = {
            brokerURL: environment.wsUrl,
            connectHeaders: {
                'Authorization': `Bearer ${token}`
            },
            heartbeatIncoming: 0,
            heartbeatOutgoing: 20000,
            reconnectDelay: 5000,
            debug: (msg: string) => console.log(new Date(), msg),
        };

        this.rxStomp.configure(stompConfig);
        this.rxStomp.activate();

        // Log connection states
        this.rxStomp.connected$.subscribe(() => {
            console.log('Successfully connected to WebSocket');
        });

        this.rxStomp.stompErrors$.subscribe(error => {
            console.error('STOMP Error:', error);
        });

        this.rxStomp.webSocketErrors$.subscribe(error => {
            console.error('WebSocket Error:', error);
        });

        // Subscribe to user notifications
        console.log('Subscribing to /user/queue/notifications');
        this.rxStomp.watch(`/user/queue/notifications`).subscribe((message: IMessage) => {
            console.log('Received notification via WebSocket:', message.body);
            const notification: Notification = JSON.parse(message.body);
            this.handleNewNotification(notification);
        });

        // Initial fetch
        this.refreshData();
    }

    private handleNewNotification(notification: Notification) {
        console.log('NotificationService: Handling new notification', notification);
        this.toastService.showNotification(notification);
        const current = this.notificationsSubject.value;
        this.notificationsSubject.next([notification, ...current]);
        this.refreshStats();
    }

    refreshData() {
        this.getNotifications().subscribe(notes => this.notificationsSubject.next(notes));
        this.refreshStats();
    }

    refreshStats() {
        this.getStats().subscribe(stats => {
            this.statsSubject.next(stats);
            this.unreadCountSubject.next(stats.unread);
        });
    }

    // REST API Methods
    getNotifications(): Observable<Notification[]> {
        return this.http.get<Notification[]>(this.apiUrl);
    }

    getUnreadNotifications(): Observable<Notification[]> {
        return this.http.get<Notification[]>(`${this.apiUrl}/unread`);
    }

    getStats(): Observable<NotificationStats> {
        return this.http.get<NotificationStats>(`${this.apiUrl}/stats`);
    }

    markAsRead(id: number): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${id}/read`, {}).pipe(
            tap(() => this.refreshData())
        );
    }

    markAllAsRead(): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/mark-all-read`, {}).pipe(
            tap(() => this.refreshData())
        );
    }

    deleteNotification(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
            tap(() => this.refreshData())
        );
    }

    deleteAllNotifications(): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/delete-all`).pipe(
            tap(() => this.refreshData())
        );
    }

    getPreferences(): Observable<NotificationPreferences> {
        return this.http.get<NotificationPreferences>(`${this.apiUrl}/preferences`);
    }

    updatePreferences(prefs: NotificationPreferences): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/preferences`, prefs);
    }
}
