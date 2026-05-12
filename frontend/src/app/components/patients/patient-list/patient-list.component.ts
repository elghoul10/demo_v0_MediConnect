import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MedicalService } from '../../../core/services/medical.service';
import { Patient, PatientStatus } from '../../../core/models/medical.model';

const GRADIENTS = [
    'linear-gradient(135deg,#667EEA,#764BA2)',
    'linear-gradient(135deg,#0EA5E9,#38BDF8)',
    'linear-gradient(135deg,#10B981,#34D399)',
    'linear-gradient(135deg,#F59E0B,#FCD34D)',
    'linear-gradient(135deg,#F43F5E,#FB7185)',
    'linear-gradient(135deg,#7C3AED,#A855F7)',
];

@Component({
    selector: 'app-patient-list',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './patient-list.component.html',
    styleUrls: ['./patient-list.component.css']
})
export class PatientListComponent implements OnInit, OnDestroy {
    patients: Patient[] = [];
    filteredPatients: Patient[] = [];
    alerts: Patient[] = [];

    // Search & filter
    searchTerm: string = '';
    statusFilter: string = 'all';
    genderFilter: string = 'all';
    ageMin: number = 0;
    ageMax: number = 120;
    selectedRisks: string[] = [];
    sortOption: string = 'name';

    // View
    viewMode: 'grid' | 'list' = 'grid';
    advOpen: boolean = false;

    // Available risks for filter chips
    availableRisks: string[] = [
        'Diabète', 'HTA', 'Fibrillation', 'Insuffisance cardiaque',
        'Obésité', 'Post-IDM', 'Pace-maker', 'Anxiété', 'BPCO', 'Dyslipidémie'
    ];

    // KPI computed
    get newCount(): number { return this.patients.filter(p => p.status === PatientStatus.NOUVEAU).length; }
    get archivedCount(): number { return this.patients.filter(p => p.status === PatientStatus.ARCHIVE).length; }
    get activeFilterCount(): number {
        let c = 0;
        if (this.genderFilter !== 'all') c++;
        if (this.ageMin > 0 || this.ageMax < 120) c++;
        c += this.selectedRisks.length;
        return c;
    }

    // Advanced features state
    waitlistPositions: { [key: number]: number } = {};

    statuses = Object.values(PatientStatus).filter(s => s !== PatientStatus.ARCHIVE);
    isModalOpen = false;
    isEditing = false;
    modalTab: 'manual' | 'search' = 'manual';
    searchUsername: string = '';
    foundUser: any = null;
    isSearching = false;

    newPatient: Patient = {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        gender: 'Homme',
        status: PatientStatus.NOUVEAU,
        riskBadges: []
    };
    riskBadgeInput: string = '';

    // Toast
    toastVisible = false;
    toastMsg = '';
    toastType = '';
    private toastTimer: any;

    private transferListener: any;

    constructor(private medicalService: MedicalService) { }

    ngOnInit(): void {
        this.loadPatients();
        this.loadAlerts();

        this.transferListener = () => {
            this.loadPatients();
        };
        window.addEventListener('patientTransferred', this.transferListener);
    }

    ngOnDestroy(): void {
        if (this.transferListener) {
            window.removeEventListener('patientTransferred', this.transferListener);
        }
    }

    loadPatients(): void {
        this.medicalService.getPatients().subscribe(data => {
            this.patients = data;
            this.applyFilters();
        });
    }

    loadAlerts(): void {
        this.medicalService.getPatientAlerts().subscribe(data => {
            this.alerts = data;
        });
    }

    applyFilters(): void {
        const q = this.searchTerm.toLowerCase().trim();
        this.filteredPatients = this.patients.filter(p => {
            // Status
            if (this.statusFilter === 'ALERT' && !this.isAtRisk(p)) return false;
            if (this.statusFilter !== 'all' && this.statusFilter !== 'ALERT' && p.status !== this.statusFilter) return false;
            // Gender
            if (this.genderFilter !== 'all' && p.gender !== this.genderFilter) return false;
            // Age
            const age = p.age || 0;
            if (age < this.ageMin || age > this.ageMax) return false;
            // Risks
            if (this.selectedRisks.length && !this.selectedRisks.some(r =>
                (p.riskBadges || []).some(b => b.toLowerCase().includes(r.toLowerCase()))
            )) return false;
            // Search
            if (q && !(
                (p.firstName + ' ' + p.lastName).toLowerCase().includes(q) ||
                (p.phone || '').includes(q) ||
                (p.email || '').toLowerCase().includes(q)
            )) return false;
            return true;
        });

        // Sort
        this.filteredPatients.sort((a, b) => {
            switch (this.sortOption) {
                case 'name': return (a.firstName + ' ' + a.lastName).localeCompare(b.firstName + ' ' + b.lastName);
                case 'name_d': return (b.firstName + ' ' + b.lastName).localeCompare(a.firstName + ' ' + a.lastName);
                case 'status': return a.status.localeCompare(b.status);
                case 'age_a': return (a.age || 0) - (b.age || 0);
                case 'age_d': return (b.age || 0) - (a.age || 0);
                default: return 0;
            }
        });
    }

    setChipStatus(s: string): void {
        this.statusFilter = s;
        this.applyFilters();
    }

    setView(v: 'grid' | 'list'): void {
        this.viewMode = v;
    }

    setGender(g: string): void {
        this.genderFilter = g;
        this.applyFilters();
    }

    toggleRisk(r: string): void {
        const idx = this.selectedRisks.indexOf(r);
        if (idx > -1) this.selectedRisks.splice(idx, 1);
        else this.selectedRisks.push(r);
        this.applyFilters();
    }

    resetAdv(): void {
        this.genderFilter = 'all';
        this.ageMin = 0;
        this.ageMax = 120;
        this.selectedRisks = [];
        this.applyFilters();
        this.showToast('Filtres réinitialisés');
    }

    getStatusClass(status: string): string {
        switch (status) {
            case 'NOUVEAU': return 's-nouveau';
            case 'SUIVI': return 's-suivi';
            case 'CHRONIQUE': return 's-chronique';
            case 'ARCHIVE': return 's-archive';
            default: return '';
        }
    }

    getStatusLabel(status: string): string {
        switch (status) {
            case 'NOUVEAU': return 'Nouveau';
            case 'SUIVI': return 'Suivi actif';
            case 'CHRONIQUE': return 'Chronique';
            case 'ARCHIVE': return 'Archivé';
            default: return status;
        }
    }

    getGradient(p: Patient): string {
        const idx = (p.id || 0) % GRADIENTS.length;
        return GRADIENTS[idx];
    }

    isAtRisk(patient: Patient): boolean {
        return this.alerts.some(a => a.id === patient.id);
    }

    openModal(): void {
        this.isModalOpen = true;
        this.isEditing = false;
        this.modalTab = 'manual';
    }

    editPatient(p: Patient): void {
        this.newPatient = JSON.parse(JSON.stringify(p));
        this.isEditing = true;
        this.isModalOpen = true;
        this.modalTab = 'manual';
    }

    closeModal(): void {
        this.isModalOpen = false;
        this.isEditing = false;
        this.resetNewPatient();
        this.foundUser = null;
        this.searchUsername = '';
    }

    setModalTab(tab: 'manual' | 'search'): void {
        this.modalTab = tab;
    }

    searchUser(): void {
        if (!this.searchUsername.trim()) return;
        this.isSearching = true;
        this.foundUser = null;

        this.medicalService.searchUserByUsername(this.searchUsername).subscribe({
            next: (user) => {
                this.foundUser = user;
                this.isSearching = false;
            },
            error: () => {
                this.isSearching = false;
                this.showToast('Aucun utilisateur trouvé', 'error');
            }
        });
    }

    addFoundUser(): void {
        if (!this.foundUser) return;

        this.medicalService.addPatientByUserId(this.foundUser.id).subscribe({
            next: (patient) => {
                this.showToast(`${patient.firstName} ${patient.lastName} ajouté !`, 'success');
                this.loadPatients();
                this.closeModal();
            },
            error: () => {
                this.showToast('Erreur lors de l\'ajout du patient', 'error');
            }
        });
    }

    archivePatient(p: Patient): void {
        this.medicalService.updatePatientStatus(p.id!, PatientStatus.ARCHIVE).subscribe({
            next: () => {
                this.loadPatients();
                this.showToast('Patient archivé', 'warn');
            }
        });
    }

    unarchivePatient(p: Patient): void {
        this.medicalService.updatePatientStatus(p.id!, PatientStatus.SUIVI).subscribe({
            next: () => {
                this.loadPatients();
                this.showToast('Patient désarchivé', 'success');
            }
        });
    }

    resetNewPatient(): void {
        this.newPatient = {
            firstName: '',
            lastName: '',
            email: '',
            phone: '',
            gender: 'Homme',
            status: PatientStatus.NOUVEAU,
            riskBadges: []
        };
        this.riskBadgeInput = '';
    }

    addRiskBadge(): void {
        if (this.riskBadgeInput.trim()) {
            this.newPatient.riskBadges.push(this.riskBadgeInput.trim());
            this.riskBadgeInput = '';
        }
    }

    removeRiskBadge(index: number): void {
        this.newPatient.riskBadges.splice(index, 1);
    }

    savePatient(): void {
        if (this.newPatient.firstName && this.newPatient.lastName) {
            const operation = this.isEditing && this.newPatient.id
                ? this.medicalService.updatePatient(this.newPatient.id, this.newPatient)
                : this.medicalService.createPatient(this.newPatient);

            operation.subscribe({
                next: () => {
                    this.loadPatients();
                    this.closeModal();
                    this.showToast(
                        `${this.newPatient.firstName} ${this.newPatient.lastName} ${this.isEditing ? 'mis à jour' : 'ajouté'} !`,
                        'success'
                    );
                },
                error: () => {
                    this.showToast('Erreur lors de la sauvegarde', 'error');
                }
            });
        }
    }

    getWaitlistPosition(patientId: number): number {
        if (!this.waitlistPositions[patientId]) {
            this.waitlistPositions[patientId] = Math.floor(Math.random() * 5) + 1;
        }
        return this.waitlistPositions[patientId];
    }

    getAppointmentUrgency(patient: Patient): 'none' | 'soon' | 'immediate' {
        const idStr = patient.id?.toString() || '';
        if (idStr.endsWith('1')) return 'immediate';
        if (idStr.endsWith('2')) return 'soon';
        return 'none';
    }

    showToast(msg: string, type: string = ''): void {
        if (this.toastTimer) clearTimeout(this.toastTimer);
        this.toastMsg = msg;
        this.toastType = type;
        this.toastVisible = true;
        this.toastTimer = setTimeout(() => { this.toastVisible = false; }, 3000);
    }
}
