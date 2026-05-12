import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Appointment {
    id?: number;
    professional?: { id: number; name?: string };
    patientFirstName: string;
    patientLastName: string;
    patientPhone: string;
    patientEmail?: string;
    appointmentDate: string; // ISO Date YYYY-MM-DD
    startTime: string; // HH:mm
    endTime: string; // HH:mm
    status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'WAITLIST';
    type?: string;
    notes?: string;
    patientId?: string; // Keycloak user ID
    isEmergency?: boolean;
    professionalConfirmed?: boolean;
    patientConfirmed?: boolean;
    patientGender?: 'M' | 'F' | 'OTHER';
    patientBirthDate?: string;
    patientPresent?: boolean;
    patientSexe?: string;
    patientAge?: number;
    patientPhotoBase64?: string;
}

export interface AppointmentResponse {
    appointment?: Appointment;
    addedToWaitlist: boolean;
    message: string;
}

export interface SlotInfo {
    startTime: string;
    endTime: string;
    isBusy: boolean;
    waitlistCount: number;
    status: string;
}

@Injectable({
    providedIn: 'root'
})
export class AppointmentService {
    private apiUrl = `${environment.apiUrl}/appointments`;
    private publicUrl = `${environment.apiUrl}/public/appointments`;

    constructor(private http: HttpClient) { }

    // Public
    bookAppointment(appointment: Appointment): Observable<AppointmentResponse> {
        return this.http.post<AppointmentResponse>(this.publicUrl, appointment);
    }

    getBusySlots(professionalId: number, date: string): Observable<SlotInfo[]> {
        return this.http.get<SlotInfo[]>(`${this.publicUrl}/busy-slots`, {
            params: { professionalId: professionalId.toString(), date }
        });
    }

    // Authenticated (Common)
    updateStatus(id: number, status: string): Observable<Appointment> {
        return this.http.patch<Appointment>(`${this.apiUrl}/${id}/status`, null, {
            params: { status }
        });
    }

    updateAppointment(id: number, appointment: Appointment): Observable<Appointment> {
        return this.http.put<Appointment>(`${this.apiUrl}/${id}`, appointment);
    }

    // Authenticated (Professional)
    getMyAppointments(): Observable<Appointment[]> {
        return this.http.get<Appointment[]>(`${this.apiUrl}/me`);
    }

    createManualAppointment(appointment: Appointment): Observable<Appointment> {
        return this.http.post<Appointment>(`${this.apiUrl}/me`, appointment);
    }

    // Authenticated (Patient)
    bookPatientAppointment(appointment: Appointment): Observable<AppointmentResponse> {
        return this.http.post<AppointmentResponse>(this.apiUrl, appointment);
    }

    getMyPatientAppointments(): Observable<Appointment[]> {
        return this.http.get<Appointment[]>(`${this.apiUrl}/patient/me`);
    }

    // --- Intelligent Slot Management ---

    // Blockages (Professional)
    getMyBlockages(): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/blockages`);
    }

    createBlockage(blockage: any): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/blockages`, blockage);
    }

    deleteBlockage(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/blockages/${id}`);
    }

    // Waitlist
    joinWaitlist(entry: any): Observable<any> {
        return this.http.post<any>(`${this.publicUrl}/waitlist`, entry);
    }

    getWaitlist(date?: string): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/waitlist`, {
            params: date ? { date } : {}
        });
    }

    promoteWaitlistEntry(id: number, appointment: Appointment): Observable<Appointment> {
        return this.http.post<Appointment>(`${this.apiUrl}/waitlist/${id}/promote`, appointment);
    }

    // Double Confirmation
    confirmAppointment(id: number): Observable<Appointment> {
        return this.http.post<Appointment>(`${this.apiUrl}/${id}/confirm`, {});
    }

    // Past Appointments & Presence Marking
    getPastAppointments(): Observable<Appointment[]> {
        return this.http.get<Appointment[]>(`${environment.apiUrl}/professional/appointments/past`);
    }

    markPresence(id: number, present: boolean): Observable<Appointment> {
        return this.http.post<Appointment>(`${this.apiUrl}/${id}/mark-presence`, null, {
            params: { present: present.toString() }
        });
    }

    addNote(id: number, note: string): Observable<Appointment> {
        return this.http.patch<Appointment>(`${this.apiUrl}/${id}/note`, { note });
    }
}
