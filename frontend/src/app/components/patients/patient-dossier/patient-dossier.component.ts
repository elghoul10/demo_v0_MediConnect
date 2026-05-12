import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MedicalService } from '../../../core/services/medical.service';
import {
    Patient, Consultation, MedicalFile,
    ConsultationType, EvolutionStatus, Medication
} from '../../../core/models/medical.model';

@Component({
    selector: 'app-patient-dossier',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './patient-dossier.component.html',
    styleUrls: ['./patient-dossier.component.css']
})
export class PatientDossierComponent implements OnInit {
    patient: Patient | undefined;
    consultations: Consultation[] = [];
    files: MedicalFile[] = [];
    medications: Medication[] = [];

    activeTab: 'history' | 'files' | 'info' | 'medications' = 'history';
    errorMessage: string | null = null;
    loading = true;

    // Modals
    isConsultationModalOpen = false;
    isMedModalOpen = false;
    isFileModalOpen = false;

    // Toast
    toastMsg = '';
    toastType = '';
    toastVisible = false;
    private toastTimer: any;

    // Consultation form
    nextVisitDateTime = '';
    newConsultation: Consultation = {
        patientId: 0,
        date: new Date().toISOString(),
        reason: '',
        diagnosis: '',
        treatment: '',
        type: ConsultationType.PRESENTIEL,
        evolution: EvolutionStatus.STABLE
    };

    // Medication form
    newMedication: Partial<Medication> = {
        name: '',
        dosage: '',
        timesPerDay: 1,
        period: '',
        active: true,
        notes: ''
    };
    medImgPreview = '';
    newMedStartDate = '';
    newMedEndDate = '';

    // File upload
    newFile: Partial<MedicalFile> = { category: 'ANALYSIS', fileType: 'PDF' };
    showUploadModal = false;

    constructor(
        private route: ActivatedRoute,
        private medicalService: MedicalService
    ) { }

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            const numericId = +id;
            if (isNaN(numericId)) {
                this.errorMessage = `Identifiant patient invalide : ${id}`;
                this.loading = false;
            } else {
                this.loadData(numericId);
            }
        } else {
            this.errorMessage = "Aucun identifiant patient trouvé dans l'URL.";
            this.loading = false;
        }
    }

    loadData(id: number): void {
        this.loading = true;
        this.errorMessage = null;
        this.medicalService.getPatientById(id).subscribe({
            next: (patient) => {
                this.patient = patient;
                if (this.patient.birthDate) {
                    this.patient.age = this.calculateAge(new Date(this.patient.birthDate));
                }
                this.newConsultation.patientId = patient.id!;
                this.loadConsultations(id);
                this.loadFiles(id);
                this.loadMedications(id);
                this.loading = false;
            },
            error: (err) => {
                this.errorMessage = `Erreur API (${err.status}): ${err.message || 'Serveur injoignable'}`;
                this.loading = false;
            }
        });
    }

    calculateAge(birthDate: Date): number {
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
        return age;
    }

    loadConsultations(patientId: number): void {
        this.medicalService.getConsultations(patientId).subscribe(data => {
            this.consultations = data;
        });
    }

    loadFiles(patientId: number): void {
        this.medicalService.getFiles(patientId).subscribe(data => {
            this.files = data;
        });
    }

    loadMedications(patientId: number): void {
        this.medicalService.getMedications(patientId).subscribe({
            next: (data) => this.medications = data,
            error: () => this.medications = []
        });
    }

    // ── Tab ──
    setActiveTab(tab: 'history' | 'files' | 'info' | 'medications'): void {
        this.activeTab = tab;
    }

    // ── Consultation Modal ──
    openConsultationModal(): void {
        this.newConsultation = {
            patientId: this.patient?.id || 0,
            date: new Date().toISOString(),
            reason: '',
            diagnosis: '',
            treatment: '',
            type: ConsultationType.PRESENTIEL,
            evolution: EvolutionStatus.STABLE
        };
        this.nextVisitDateTime = '';
        this.isConsultationModalOpen = true;
    }

    closeConsultationModal(): void {
        this.isConsultationModalOpen = false;
    }

    saveConsultation(): void {
        if (!this.newConsultation.reason.trim()) {
            this.showToast('Le motif de visite est obligatoire', 'warn');
            return;
        }
        if (this.patient?.id) {
            const now = new Date();
            this.newConsultation.date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
            // next visit is OPTIONAL — only set if filled
            if (this.nextVisitDateTime) {
                // Ensure format like YYYY-MM-DDTHH:MM:SS (no 'Z') for LocalDateTime compatibility
                const d = new Date(this.nextVisitDateTime);
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const hours = String(d.getHours()).padStart(2, '0');
                const mins = String(d.getMinutes()).padStart(2, '0');
                const secs = String(d.getSeconds()).padStart(2, '0');
                this.newConsultation.nextVisitDate = `${year}-${month}-${day}T${hours}:${mins}:${secs}`;
            }
            else {
                delete this.newConsultation.nextVisitDate;
            }
            this.medicalService.createConsultation(this.patient.id, this.newConsultation).subscribe({
                next: () => {
                    this.loadConsultations(this.patient!.id!);
                    this.closeConsultationModal();
                    this.showToast('Consultation enregistrée !', 'success');
                },
                error: () => this.showToast('Erreur lors de la sauvegarde', 'error')
            });
        }
    }

    duplicateConsultation(id: number): void {
        this.medicalService.duplicateConsultation(id).subscribe({
            next: () => {
                if (this.patient?.id) this.loadConsultations(this.patient.id);
                this.showToast('Consultation dupliquée', 'success');
            }
        });
    }

    // ── Medication Modal ──
    openMedModal(): void {
        this.newMedication = { name: '', dosage: '', timesPerDay: 1, period: '', active: true, notes: '' };
        this.newMedStartDate = '';
        this.newMedEndDate = '';
        this.medImgPreview = '';
        this.isMedModalOpen = true;
    }

    closeMedModal(): void {
        this.isMedModalOpen = false;
    }

    onMedImageSelected(event: any): void {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e: any) => { this.medImgPreview = e.target.result; };
        reader.readAsDataURL(file);
    }

    saveMedication(): void {
        if (!this.newMedication.name?.trim()) {
            this.showToast('Le nom du médicament est obligatoire', 'warn');
            return;
        }
        if (!this.patient?.id) return;
        const med: Medication = {
            patientId: this.patient.id,
            name: this.newMedication.name!,
            dosage: this.newMedication.dosage || '',
            timesPerDay: this.newMedication.timesPerDay || 1,
            period: this.newMedication.period || '',
            active: this.newMedication.active ?? true,
            notes: this.newMedication.notes || '',
            imageUrl: this.medImgPreview || '',
            startDate: this.newMedStartDate || undefined,
            endDate: this.newMedEndDate || undefined
        };
        this.medicalService.createMedication(this.patient.id, med).subscribe({
            next: () => {
                this.loadMedications(this.patient!.id!);
                this.closeMedModal();
                this.showToast(`${med.name} ajouté avec succès !`, 'success');
            },
            error: () => this.showToast("Erreur lors de l'ajout du médicament", 'error')
        });
    }

    // ── File Modal ──
    openUploadModal(): void { this.showUploadModal = true; }
    closeUploadModal(): void { this.showUploadModal = false; }

    onFileSelected(event: any): void {
        const file = event.target.files[0];
        if (file) this.newFile.fileName = file.name;
    }

    uploadFile(): void {
        if (!this.newFile.fileName) return;
        this.medicalService.uploadFile(this.patient!.id!, this.newFile as MedicalFile).subscribe({
            next: (file) => {
                this.files.unshift(file);
                this.closeUploadModal();
                this.showToast('Document ajouté avec succès', 'success');
            },
            error: () => this.showToast("Erreur lors de l'envoi du fichier", 'error')
        });
    }

    // ── Helpers ──
    hasMissedAppointmentsAlert(): boolean {
        return (this.patient?.id || 0) % 3 === 0;
    }

    getNextVisit(): Consultation | undefined {
        return this.consultations.find(c => c.nextVisitDate);
    }

    getActiveMedCount(): number {
        return this.medications.filter(m => m.active).length;
    }

    getStatusClass(status: string): string {
        const m: any = { NOUVEAU: 'sp-nouveau', SUIVI: 'sp-suivi', CHRONIQUE: 'sp-chronique', ARCHIVE: 'sp-archive' };
        return m[status] || '';
    }

    getStatusRingClass(status: string): string {
        const m: any = { CHRONIQUE: 's-chrn', ARCHIVE: 's-arch' };
        return m[status] || '';
    }

    getEvoClass(evo: string): string {
        const m: any = { AMELIORATION: 'evo-a', STABLE: 'evo-s', AGGRAVATION: 'evo-ag' };
        return m[evo] || 'evo-s';
    }

    getEvoLabel(evo: string): string {
        const m: any = { AMELIORATION: 'Amélioration ↗', STABLE: 'Stable →', AGGRAVATION: 'Aggravation ↘' };
        return m[evo] || evo;
    }

    getTlDotClass(evo: string): string {
        const m: any = { AMELIORATION: 'evo-a', STABLE: 'evo-s', AGGRAVATION: 'evo-ag' };
        return m[evo] || '';
    }

    getFileIcoClass(fileType: string): string {
        const m: any = { PDF: 'pdf', IMG: 'img', LAB: 'lab' };
        return m[fileType] || '';
    }

    showToast(msg: string, type = ''): void {
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastMsg = msg;
        this.toastType = type;
        this.toastVisible = true;
        this.toastTimer = setTimeout(() => { this.toastVisible = false; }, 3000);
    }
}
