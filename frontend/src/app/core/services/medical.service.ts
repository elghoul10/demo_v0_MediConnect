import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Patient, Consultation, MedicalFile, Medication } from '../models/medical.model';

@Injectable({
    providedIn: 'root'
})
export class MedicalService {
    private apiUrl = `${environment.apiUrl}/medical`;

    constructor(private http: HttpClient) { }

    // --- Patients ---
    getPatients(query?: string): Observable<Patient[]> {
        return this.http.get<Patient[]>(`${this.apiUrl}/patients`, {
            params: query ? { query } : {}
        });
    }

    getPatientAlerts(): Observable<Patient[]> {
        return this.http.get<Patient[]>(`${this.apiUrl}/patients/alerts`);
    }

    getPatientById(id: number): Observable<Patient> {
        return this.http.get<Patient>(`${this.apiUrl}/patients/${id}`);
    }

    createPatient(patient: Patient): Observable<Patient> {
        return this.http.post<Patient>(`${this.apiUrl}/patients`, patient);
    }

    updatePatient(id: number, patient: Patient): Observable<Patient> {
        return this.http.put<Patient>(`${this.apiUrl}/patients/${id}`, patient);
    }

    addPatientFromAppointment(appointmentId: number): Observable<Patient> {
        return this.http.post<Patient>(`${this.apiUrl}/patients/from-appointment/${appointmentId}`, {});
    }

    // --- Consultations ---
    getConsultations(patientId: number): Observable<Consultation[]> {
        return this.http.get<Consultation[]>(`${this.apiUrl}/patients/${patientId}/consultations`);
    }

    createConsultation(patientId: number, consultation: Consultation): Observable<Consultation> {
        return this.http.post<Consultation>(`${this.apiUrl}/patients/${patientId}/consultations`, consultation);
    }

    duplicateConsultation(consultationId: number): Observable<Consultation> {
        return this.http.post<Consultation>(`${this.apiUrl}/consultations/${consultationId}/duplicate`, {});
    }

    // --- Files ---
    getFiles(patientId: number): Observable<MedicalFile[]> {
        return this.http.get<MedicalFile[]>(`${this.apiUrl}/patients/${patientId}/files`);
    }

    uploadFile(patientId: number, file: MedicalFile): Observable<MedicalFile> {
        return this.http.post<MedicalFile>(`${this.apiUrl}/patients/${patientId}/files`, file);
    }

    // --- Advanced Features ---
    getPatientQuickHistory(patientId: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/patients/${patientId}/quick-history`);
    }

    getPatientRating(patientId: number): Observable<number> {
        return this.http.get<number>(`${this.apiUrl}/patients/${patientId}/rating`);
    }

    searchUserByUsername(username: string): Observable<any> {
        return this.http.get(`${environment.apiUrl}/users/search?username=${username}`);
    }

    addPatientByUserId(userId: number | string): Observable<any> {
        return this.http.post(`${this.apiUrl}/patients/add-by-user/${userId}`, {});
    }

    updatePatientStatus(patientId: number, status: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/patients/${patientId}/status`, { status });
    }

    // --- Medications ---
    getMedications(patientId: number): Observable<Medication[]> {
        return this.http.get<Medication[]>(`${this.apiUrl}/patients/${patientId}/medications`);
    }

    createMedication(patientId: number, medication: Partial<Medication>): Observable<Medication> {
        return this.http.post<Medication>(`${this.apiUrl}/patients/${patientId}/medications`, medication);
    }

    toggleMedicationActive(medicationId: number): Observable<Medication> {
        return this.http.patch<Medication>(`${this.apiUrl}/medications/${medicationId}/toggle`, {});
    }

    deleteMedication(medicationId: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/medications/${medicationId}`);
    }
}
