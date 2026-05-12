import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class MessagingService {
    private apiUrl = `${environment.apiUrl}/conversations`;

    constructor(private http: HttpClient) { }

    getConversations(): Observable<any[]> {
        return this.http.get<any[]>(this.apiUrl);
    }

    getOrCreateConversation(recipientId: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/get-or-create`, { recipientId });
    }

    getMessages(conversationId: number): Observable<any[]> {
        return this.getMessagesByConvId(conversationId);
    }

    getMessagesByConvId(conversationId: number): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/${conversationId}/messages`);
    }

    markAsRead(conversationId: number): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${conversationId}/read`, {});
    }

    updatePrivacy(privacy: string): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/privacy`, { privacy });
    }
}
