import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ProfessionalBlockage {
    id?: number;
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
    startTime?: string; // HH:mm
    endTime?: string; // HH:mm
    type: 'PAUSE' | 'CONGE' | 'OTHER';
    reason?: string;
}

@Injectable({
    providedIn: 'root'
})
export class BlockageService {
    private apiUrl = `${environment.apiUrl}/professionals/me/blockages`;

    constructor(private http: HttpClient) { }

    getBlockages(): Observable<ProfessionalBlockage[]> {
        return this.http.get<ProfessionalBlockage[]>(this.apiUrl);
    }

    createBlockage(blockage: ProfessionalBlockage): Observable<ProfessionalBlockage> {
        return this.http.post<ProfessionalBlockage>(this.apiUrl, blockage);
    }

    deleteBlockage(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
