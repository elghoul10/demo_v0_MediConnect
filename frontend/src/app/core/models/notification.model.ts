export enum NotificationType {
    APPOINTMENT = 'APPOINTMENT',
    PATIENT = 'PATIENT',
    MESSAGE = 'MESSAGE',
    RESULT = 'RESULT',
    PAYMENT = 'PAYMENT',
    URGENT = 'URGENT'
}

export enum NotificationPriority {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    URGENT = 'URGENT'
}

export interface Notification {
    id: number;
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    priority: NotificationPriority;
    isRead: boolean;
    metadata?: string;
    createdAt: string;
    readAt?: string;
}

export interface NotificationStats {
    total: number;
    unread: number;
    urgent: number;
    treated: number;
}

export interface NotificationPreferences {
    userId: string;
    pushEnabled: boolean;
    emailEnabled: boolean;
    smsEnabled: boolean;
    labResultsEnabled: boolean;
    dailySummaryEnabled: boolean;
}
