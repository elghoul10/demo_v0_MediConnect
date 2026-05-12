import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { NotificationType, NotificationPriority } from '../models/notification.model';

export interface Toast {
    id: number;
    type: string; // urgent, patient, message, result, payment, appointment
    title: string;
    message: string;
    icon: string;
    label: string;
    duration?: number;
    actions?: ToastAction[];
}

export interface ToastAction {
    label: string;
    cls: 'toast-action-primary' | 'toast-action-ghost';
    onClick: () => void;
}

@Injectable({
    providedIn: 'root'
})
export class ToastService {
    private toasts: Toast[] = [];
    private toastSubject = new Subject<Toast[]>();
    toasts$ = this.toastSubject.asObservable();

    private counter = 0;

    show(toast: Omit<Toast, 'id'>) {
        console.log('ToastService: show called', toast);
        const id = this.counter++;
        const newToast = { ...toast, id };
        this.toasts.push(newToast);
        this.toastSubject.next([...this.toasts]);

        if (toast.duration !== 0) {
            setTimeout(() => this.dismiss(id), toast.duration || 6000);
        }
    }

    dismiss(id: number) {
        console.log('ToastService: dismissing toast', id);
        this.toasts = this.toasts.filter(t => t.id !== id);
        this.toastSubject.next([...this.toasts]);
    }

    // Helper to map Notification to Toast
    showNotification(notification: any) {
        console.log('ToastService: mapping notification to toast', notification);
        const typeMap: Record<string, string> = {
            'URGENT': 'urgent',
            'PATIENT': 'patient',
            'MESSAGE': 'message',
            'RESULT': 'result',
            'PAYMENT': 'payment',
            'APPOINTMENT': 'appointment'
        };

        const iconMap: Record<string, string> = {
            'URGENT': '🚨',
            'PATIENT': '👤',
            'MESSAGE': '💬',
            'RESULT': '🧪',
            'PAYMENT': '💳',
            'APPOINTMENT': '📅'
        };

        this.show({
            type: typeMap[notification.type] || 'appointment',
            title: notification.title,
            message: notification.message,
            icon: iconMap[notification.type] || '🔔',
            label: notification.type,
            duration: 6000
        });
    }
}
