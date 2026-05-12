import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export enum LocationLevel {
    COUNTRY = 'COUNTRY',
    GOVERNORATE = 'GOVERNORATE',
    CITY = 'CITY'
}

export interface Location {
    id: number;
    name: string;
    arabicName: string;
    level: LocationLevel;
    active: boolean;
    position: number;
    children?: Location[];
}

@Injectable({
    providedIn: 'root'
})
export class LocationService {
    private apiUrl = `${environment.apiUrl}/admin/locations`;

    constructor(private http: HttpClient) { }

    getLocations(): Observable<Location[]> {
        return this.http.get<Location[]>(this.apiUrl);
    }

    /** Public version — no auth header needed, used for public-facing filters */
    getPublicLocations(): Observable<Location[]> {
        return this.http.get<Location[]>(this.apiUrl);
    }

    createCountry(location: Partial<Location>): Observable<Location> {
        return this.http.post<Location>(this.apiUrl, location);
    }

    createChild(parentId: number, location: Partial<Location>): Observable<Location> {
        return this.http.post<Location>(`${this.apiUrl}/${parentId}/children`, location);
    }

    updateLocation(id: number, location: Partial<Location>): Observable<Location> {
        return this.http.put<Location>(`${this.apiUrl}/${id}`, location);
    }

    deleteLocation(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    reorderLocations(ids: number[]): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/reorder`, ids);
    }
}
