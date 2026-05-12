import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface UserDTO {
    id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    enabled: boolean;
    emailVerified: boolean;
    createdTimestamp: number;
    roles: string[];
    phone?: string;
    photoUrl?: string;
    age?: number;
    sexe?: string;
}

export interface ProfessionalRequest {
    id: number;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    specialtyId: number;
    experience: number;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: string;
    photoUrl?: string;
}

export interface UserResponse {
    users: UserDTO[];
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    activeCount: number;
    blockedCount: number;
}

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private apiUrl = `${environment.apiUrl}/admin/users`;

    constructor(private http: HttpClient) { }

    getUsers(page: number = 0, size: number = 20, search?: string, enabled?: boolean): Observable<UserResponse> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('size', size.toString());

        if (search) params = params.set('search', search);
        if (enabled !== undefined) params = params.set('enabled', enabled.toString());

        return this.http.get<UserResponse>(this.apiUrl, { params }).pipe(
            map((data: UserResponse) => {
                data.users = data.users.map(u => ({
                    ...u,
                    photoUrl: this.getFullPhotoUrl(u.photoUrl)
                }));
                return data;
            })
        );
    }

    getUserById(userId: string): Observable<UserDTO> {
        return this.http.get<UserDTO>(`${this.apiUrl}/${userId}`).pipe(
            map(u => ({ ...u, photoUrl: this.getFullPhotoUrl(u.photoUrl) }))
        );
    }

    createUser(user: any): Observable<any> {
        return this.http.post(this.apiUrl, user);
    }

    updateUserRoles(userId: string, roles: string[]): Observable<any> {
        return this.http.put(`${this.apiUrl}/${userId}/roles`, { roles });
    }

    setUserEnabled(userId: string, enabled: boolean): Observable<any> {
        return this.http.put(`${this.apiUrl}/${userId}/block`, null, {
            params: new HttpParams().set('enabled', enabled.toString())
        });
    }

    deleteUser(userId: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${userId}`);
    }

    searchUsers(username?: string, email?: string, enabled?: boolean): Observable<UserDTO[]> {
        let params = new HttpParams();
        if (username) params = params.set('username', username);
        if (email) params = params.set('email', email);
        if (enabled !== undefined) params = params.set('enabled', enabled.toString());

        return this.http.get<UserDTO[]>(`${this.apiUrl}/search`, { params }).pipe(
            map(users => users.map(u => ({ ...u, photoUrl: this.getFullPhotoUrl(u.photoUrl) })))
        );
    }

    updateUser(userId: string, user: Partial<UserDTO>): Observable<any> {
        return this.http.put(`${this.apiUrl}/${userId}`, user);
    }

    getAvailableRoles(): Observable<string[]> {
        return this.http.get<string[]>(`${this.apiUrl}/roles`);
    }

    addRoleToUser(userId: string, roleName: string): Observable<any> {
        return this.http.post(`${this.apiUrl}/${userId}/roles/${roleName}`, null);
    }

    removeRoleFromUser(userId: string, roleName: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${userId}/roles/${roleName}`);
    }

    getPendingSignupRequests(): Observable<ProfessionalRequest[]> {
        return this.http.get<ProfessionalRequest[]>(`${this.apiUrl}/signup-requests`).pipe(
            map(reqs => reqs.map(r => ({ ...r, photoUrl: this.getFullPhotoUrl(r.photoUrl) })))
        );
    }

    approveSignupRequest(requestId: number): Observable<any> {
        return this.http.post(`${this.apiUrl}/signup-requests/${requestId}/approve`, {});
    }

    rejectSignupRequest(requestId: number): Observable<any> {
        return this.http.post(`${this.apiUrl}/signup-requests/${requestId}/reject`, {});
    }

    getProfile(): Observable<UserDTO> {
        return this.http.get<UserDTO>(`${environment.apiUrl}/users/profile`).pipe(
            map(u => ({ ...u, photoUrl: this.getFullPhotoUrl(u.photoUrl) }))
        );
    }

    /** Calls /api/medical/my-profile — reads directly from the patients DB table.
     *  Returns phone, sexe (gender), age, and photoUrl stored during registration. */
    getPatientProfile(): Observable<any> {
        return this.http.get<any>(`${environment.apiUrl}/medical/my-profile`);
    }

    getFullPhotoUrl(photoUrl: string | undefined): string | undefined {
        if (!photoUrl) return undefined;
        if (photoUrl.startsWith('http')) return photoUrl;
        if (photoUrl.startsWith('/api')) {
            const baseUrl = environment.apiUrl.endsWith('/api')
                ? environment.apiUrl.substring(0, environment.apiUrl.length - 4)
                : environment.apiUrl;
            return `${baseUrl}${photoUrl}`;
        }
        return photoUrl;
    }
}
