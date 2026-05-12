import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Professional {
    id?: number;
    userId?: string;
    name: string;
    title: string;
    specialty: string;
    category?: { id: number; name: string };
    subCategory?: { id: number; name: string };
    city: string;
    governorate?: string;
    imageUrl?: string;
    active: boolean;
    about?: string;
    services?: string;
    education?: string;
    location?: string;
    workingHours?: string;
    priceInfo?: string;
    averageDuration?: number;
    availability?: string;
    rating?: number;
    avis?: number;
    experience?: number;
    price?: number;
    online?: boolean;
    color?: string;
    initials?: string;
    patients?: number;
    mapUrl?: string;
    latitude?: number;
    longitude?: number;
    phone?: string;
    allowAllPatientMessages?: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class ProfessionalService {
    private apiUrl = `${environment.apiUrl}/professionals`;
    private publicUrl = `${environment.apiUrl}/public/professionals`;

    constructor(private http: HttpClient) { }

    getProfessionals(search?: string, category?: string, subCategory?: string): Observable<Professional[]> {
        let params: any = {};
        if (search) params.search = search;
        if (category) params.category = category;
        if (subCategory) params.subCategory = subCategory;

        return this.http.get<Professional[]>(this.publicUrl, { params });
    }

    getProfessionalById(id: number): Observable<Professional> {
        return this.http.get<Professional>(`${this.publicUrl}/${id}`);
    }

    getProfessionalGallery(id: number): Observable<number[]> {
        return this.http.get<number[]>(`${this.publicUrl}/${id}/gallery`);
    }

    getMyProfile(): Observable<Professional> {
        return this.http.get<Professional>(`${this.apiUrl}/me`);
    }

    updateMyProfile(profile: Professional): Observable<Professional> {
        return this.http.put<Professional>(`${this.apiUrl}/me`, profile);
    }

    uploadPhoto(file: File): Observable<Professional> {
        const formData = new FormData();
        formData.append('photo', file);
        return this.http.post<Professional>(`${this.apiUrl}/me/photo`, formData);
    }

    getMyGallery(): Observable<number[]> {
        return this.http.get<number[]>(`${this.apiUrl}/me/gallery`);
    }

    uploadGallery(files: FileList): Observable<void> {
        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
            formData.append('images', files[i]);
        }
        return this.http.post<void>(`${this.apiUrl}/me/gallery`, formData);
    }

    deleteFromGallery(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/me/gallery/${id}`);
    }

    getGalleryImageUrl(id: number): string {
        return `${this.publicUrl}/gallery/image/${id}`;
    }

    getProfilePhotoUrl(imageUrl: string | undefined): string | undefined {
        if (!imageUrl) return undefined;
        if (imageUrl.startsWith('http')) return imageUrl;
        if (imageUrl.startsWith('/api')) {
            // apiUrl is http://localhost:8083/api, imageUrl is /api/public/...
            // We should remove the duplicate /api
            const baseUrl = environment.apiUrl.endsWith('/api')
                ? environment.apiUrl.substring(0, environment.apiUrl.length - 4)
                : environment.apiUrl;
            return `${baseUrl}${imageUrl}`;
        }
        return imageUrl;
    }

    getReviews(proId: number): Observable<any[]> {
        return this.http.get<any[]>(`${environment.apiUrl}/public/reviews/professional/${proId}`);
    }

    postReview(request: { professionalId: number, rating: number, comment: string }): Observable<any> {
        return this.http.post<any>(`${environment.apiUrl}/reviews`, request);
    }

    // Interaction System (Comments, Replies, Reactions)
    getInteractions(proId: number): Observable<any[]> {
        return this.http.get<any[]>(`${environment.apiUrl}/public/interactions/professional/${proId}`);
    }

    postComment(request: { professionalId: number, content: string }): Observable<any> {
        return this.http.post<any>(`${environment.apiUrl}/interactions/comment`, request);
    }

    updateComment(commentId: number, content: string): Observable<any> {
        return this.http.put<any>(`${environment.apiUrl}/interactions/comment/${commentId}`, { content });
    }

    deleteComment(commentId: number): Observable<void> {
        return this.http.delete<void>(`${environment.apiUrl}/interactions/comment/${commentId}`);
    }

    postReply(commentId: number, content: string): Observable<any> {
        return this.http.post<any>(`${environment.apiUrl}/interactions/comment/${commentId}/reply`, { content });
    }

    reactToComment(commentId: number, emojiType: string): Observable<void> {
        return this.http.post<void>(`${environment.apiUrl}/interactions/comment/${commentId}/react`, {}, { params: { emojiType } });
    }

    canMessageProfessional(id: number): Observable<{ canMessage: boolean; reason?: string }> {
        return this.http.get<{ canMessage: boolean; reason?: string }>(`${this.publicUrl}/${id}/can-message`);
    }

    updateMessagingSettings(allowAllPatientMessages: boolean): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/me/messaging-settings`, { allowAllPatientMessages });
    }
}
