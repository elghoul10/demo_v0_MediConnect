import { Component, OnInit, HostListener, ElementRef, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppointmentService, Appointment } from '../../core/services/appointment.service';
import { MedicalService } from '../../core/services/medical.service';
import { Patient } from '../../core/models/medical.model';
import { BlockageService, ProfessionalBlockage } from '../../core/services/blockage.service'; // Import BlockageService
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface CalendarDay {
  day: number | null;
  date?: Date;
  class: string;
  appointments: Appointment[];
}

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  providers: [DatePipe],
  templateUrl: './appointments.component.html',
  styleUrls: ['./appointments.component.css', './appointments-past.component.css']
})
export class AppointmentsComponent implements OnInit {
  currentView: 'calendar' | 'list' | 'timeline' = 'list';
  currentTab: 'upcoming' | 'completed' | 'cancelled' | 'availability' | 'waitlist' | 'confirmed' | 'past' = 'upcoming';
  isLoading = true;
  appointments: Appointment[] = [];
  filteredAppointments: Appointment[] = [];
  isProfessional = false;

  // Filters
  searchTerm = '';
  genderFilter = 'all';
  ageFilter = 'all';
  periodFilter = 'all';

  // New UI states
  showGenderPopover = false;
  showAgePopover = false;
  activeQF: any = { urgence: false, online: false };
  activeTypes: Set<string> = new Set();

  @ViewChild('genderFilterContainer') genderFilterContainer!: ElementRef;
  @ViewChild('ageFilterContainer') ageFilterContainer!: ElementRef;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    // Close gender popover if clicking outside
    if (this.showGenderPopover && this.genderFilterContainer && !this.genderFilterContainer.nativeElement.contains(target)) {
      this.showGenderPopover = false;
    }

    // Close age popover if clicking outside
    if (this.showAgePopover && this.ageFilterContainer && !this.ageFilterContainer.nativeElement.contains(target)) {
      this.showAgePopover = false;
    }
  }

  // Modal State
  showNewAppointmentModal = false;
  newAppointment: Partial<Appointment> = {
    patientFirstName: '',
    patientLastName: '',
    patientPhone: '',
    appointmentDate: '',
    startTime: '',
    endTime: '',
    type: 'Consultation',
    status: 'CONFIRMED' // Default to confirmed for manual phone entries
  };

  // Reschedule State
  showRescheduleModal = false;
  reschedulingApp: Appointment | null = null;
  rescheduleData = {
    appointmentDate: '',
    startTime: ''
  };

  // Details Modal
  showDetailsModal = false;
  selectedAppointment: Appointment | null = null;

  // Blockage State
  blockages: ProfessionalBlockage[] = [];
  showBlockageModal = false;
  newBlockage: Partial<ProfessionalBlockage> = {
    type: 'PAUSE',
    reason: ''
  };

  // Advanced features state
  showNoteInput: { [key: number]: boolean } = {};
  appointmentNotes: { [key: number]: string } = {};
  patientQuickHistories: { [key: number]: any } = {};
  showQuickHistory: { [key: number]: boolean } = {};
  transferredAppointmentIds: Set<number> = new Set();

  // Calendar data
  currentMonth = new Date().getMonth();
  currentYear = new Date().getFullYear();
  calendarDays: CalendarDay[] = [];

  // My Patients (for professionals — to check if a patient is already linked)
  myPatients: Patient[] = [];

  // Decorative floating symbols
  floatingSymbols: { icon: string; left: string; size: string; duration: string; delay: string }[] = [];

  // Timeline view hours (07 to 18)
  timelineHours: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

  // ── Quick Consultation Modal ──
  showConsultationModal = false;
  selectedCompletedApp: Appointment | null = null;
  newConsultationForm = {
    reason: '',
    diagnosis: '',
    treatment: '',
    evolution: 'STABLE',
    notes: '',
    nextVisitDate: '',
    nextVisitTime: '10:00'
  };

  // ── Quick Medication Modal ──
  showMedicationModal = false;
  newMedicationForm = {
    name: '',
    imageUrl: '',
    period: '',
    timesPerDay: 1,
    dosage: '',
    startDate: '',
    endDate: '',
    notes: ''
  };
  promotingWaitlistId: number | null = null;
  private _resolvedPatientId: number | null = null;

  constructor(
    private appointmentService: AppointmentService,
    private medicalService: MedicalService,
    private blockageService: BlockageService, // Inject BlockageService
    private route: ActivatedRoute,
    public authService: AuthService,
    private datePipe: DatePipe,
    private el: ElementRef
  ) { }

  ngOnInit() {
    this.checkUserRole();
    this.loadAppointments();

    // Check for query params to open specific tabs
    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.currentTab = params['tab'];
      }
    });

    // Load persisted transfers
    const stored = JSON.parse(localStorage.getItem('transferredIds') || '[]');
    this.transferredAppointmentIds = new Set(stored);

    // Generate floating medical symbols
    const icons = ['🩺', '❤️', '💊', '🔬', '🏥', '🦷', '🧬', '⚕️', '🩹', '🩻', '💉', '🫀', '🩸', '🧪'];
    this.floatingSymbols = icons.map(icon => ({
      icon,
      left: Math.random() * 100 + '%',
      size: (1.5 + Math.random() * 2.5) + 'rem',
      duration: (14 + Math.random() * 18) + 's',
      delay: -(Math.random() * 25) + 's'
    }));
  }

  loadBlockages() {
    if (!this.isProfessional) return;

    this.blockageService.getBlockages().subscribe({
      next: (data) => {
        this.blockages = data;
        // Reload calendar to reflect blockages if needed in future
      },
      error: (err) => console.error('Error loading blockages:', err)
    });
  }

  // ── Patient list helpers ──
  loadMyPatients() {
    if (!this.isProfessional) return;
    this.medicalService.getPatients().subscribe({
      next: (patients) => this.myPatients = patients,
      error: () => this.myPatients = []
    });
  }

  isPatientInMyList(app: Appointment): boolean {
    if (!app || !this.myPatients.length) return false;

    return this.myPatients.some(p => {
      // 1. Match by Keycloak patientId (Strongest match)
      if (app.patientId && p.patientId && app.patientId === p.patientId) return true;

      // 2. Fallback match by Identity (Phone or Email)
      // Essential for manual appointments or linking manual records to Keycloak accounts.
      const emailMatch = app.patientEmail && p.email === app.patientEmail;
      const phoneMatch = app.patientPhone && p.phone === app.patientPhone;

      return !!(emailMatch || phoneMatch);
    });
  }

  addToMyPatients(app: Appointment) {
    if (app.patientId) {
      this.medicalService.addPatientByUserId(app.patientId).subscribe({
        next: (patient) => {
          this.loadMyPatients(); // refresh list so buttons switch immediately
          alert(`✅ ${app.patientFirstName} ${app.patientLastName} ajouté(e) à vos patients !`);
        },
        error: (err) => {
          if (err.status === 409 || err.status === 400) {
            alert('ℹ️ Ce patient est déjà dans votre liste.');
            this.loadMyPatients();
          } else {
            alert('Erreur : ' + (err.error?.message || err.message));
          }
        }
      });
    } else if (app.id) {
      // Manual appointment - use transfer from appointment endpoint
      this.medicalService.addPatientFromAppointment(app.id).subscribe({
        next: (patient) => {
          this.loadMyPatients();
          alert(`✅ ${app.patientFirstName} ${app.patientLastName} ajouté(e) à vos dossiers.`);
        },
        error: (err) => alert('Erreur lors du transfert : ' + (err.error?.message || err.message))
      });
    }
  }


  getBlockageCount(type: string): number {
    return this.blockages.filter(b => b.type === type).length;
  }

  getBlockageStatus(b: any): 'active' | 'upcoming' {
    const now = new Date();
    const start = new Date(b.startDate);
    const end = new Date(b.endDate);
    if (now >= start && now <= end) return 'active';
    return 'upcoming';
  }

  editBlockage(b: any) {
    this.newBlockage = { ...b };
    this.showBlockageModal = true;
  }

  saveBlockage() {
    if (!this.newBlockage.startDate || !this.newBlockage.endDate) {
      alert('Veuillez sélectionner une date de début et de fin.');
      return;
    }

    if (this.newBlockage.type === 'PAUSE' && (!this.newBlockage.startTime || !this.newBlockage.endTime)) {
      alert('Pour une pause, veuillez spécifier les heures de début et de fin.');
      return;
    }

    this.blockageService.createBlockage(this.newBlockage as ProfessionalBlockage).subscribe({
      next: (created) => {
        alert('✅ Blocage ajouté avec succès');
        this.showBlockageModal = false;
        this.loadBlockages();
        this.newBlockage = { type: 'PAUSE', reason: '' }; // Reset form
      },
      error: (err) => {
        console.error('Error creating blockage:', err);
        alert('Erreur lors de la création du blocage.');
      }
    });
  }

  deleteBlockage(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce blocage ?')) {
      this.blockageService.deleteBlockage(id).subscribe({
        next: () => {
          alert('✅ Blocage supprimé');
          this.loadBlockages();
        },
        error: (err) => {
          console.error('Error deleting blockage:', err);
          alert('Erreur lors de la suppression.');
        }
      });
    }
  }

  // --- Waitlist Logic ---
  waitlist: any[] = [];

  loadWaitlist() {
    this.appointmentService.getWaitlist().subscribe({
      next: (data) => this.waitlist = data,
      error: (err) => console.error('Error loading waitlist:', err)
    });
  }

  promoteWaitlist(entry: any) {
    if (confirm(`Voulez-vous proposer un rendez-vous à ${entry.patientFirstName} ${entry.patientLastName} ?`)) {
      this.promotingWaitlistId = entry.id;
      this.newAppointment = {
        patientFirstName: entry.patientFirstName,
        patientLastName: entry.patientLastName,
        patientPhone: entry.patientPhone,
        patientEmail: entry.patientEmail,
        appointmentDate: entry.preferredDate,
        startTime: entry.startTime || '10:00',
        type: 'Consultation',
        status: 'CONFIRMED'
      };
      this.showNewAppointmentModal = true;
    }
  }

  setTab(tab: 'upcoming' | 'completed' | 'cancelled' | 'availability' | 'waitlist' | 'confirmed' | 'past') {
    this.currentTab = tab;
    this.showPastAppointmentsTab = false; // Disable past appointments view when switching tabs

    this.applyFilters();

    if (tab === 'availability' && this.isProfessional) {
      this.loadBlockages();
    }

    if (tab === 'waitlist' && this.isProfessional) {
      this.loadWaitlist();
    }
  }

  selectedDay: CalendarDay | null = null;
  dayAppointments: Appointment[] = [];

  monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];


  checkUserRole() {
    this.isProfessional = this.authService.isUserInRole('ROLE_PROFESSIONAL');
  }

  loadAppointments() {
    this.isLoading = true;
    const obs = this.isProfessional
      ? this.appointmentService.getMyAppointments()
      : this.appointmentService.getMyPatientAppointments();

    obs.subscribe({
      next: (data) => {
        this.appointments = data.map(app => ({
          ...app,
          status: app.status ? (app.status.toUpperCase() as any) : 'PENDING',
          // Handle legacy data or missing flags
          isEmergency: (app as any).isEmergency || false,
          professionalConfirmed: (app as any).professionalConfirmed || false,
          patientConfirmed: (app as any).patientConfirmed || false
        }));
        this.applyFilters();
        this.generateCalendar();
        this.isLoading = false;

        if (this.isProfessional) {
          this.loadBlockages();
          this.loadWaitlist();
          this.loadMyPatients();
        }

        // Auto-select today if not already selected
        if (!this.selectedDay) {
          this.selectToday();
        } else {
          // Refresh selected day data
          const refreshed = this.calendarDays.find(d =>
            d.date && this.selectedDay?.date && d.date.getTime() === this.selectedDay.date.getTime()
          );
          if (refreshed) this.selectDate(refreshed);

        }
      },
      error: (err) => {
        console.error('Error loading appointments:', err);
        this.isLoading = false;
      }
    });
  }


  selectToday() {
    const todayAtMidnight = new Date();
    todayAtMidnight.setHours(0, 0, 0, 0);

    const todayCell = this.calendarDays.find(d =>
      d.date && d.date.getTime() === todayAtMidnight.getTime()
    );

    if (todayCell) {
      this.selectDate(todayCell);
    } else if (this.calendarDays.length > 0) {
      const firstRealDay = this.calendarDays.find(d => d.day !== null);
      if (firstRealDay) this.selectDate(firstRealDay);
    }
  }

  setView(view: 'calendar' | 'list' | 'timeline') {
    this.currentView = view;
  }


  onSearch(event: any) {
    this.searchTerm = event.target.value.toLowerCase();
    this.applyFilters();
  }

  // --- New Filter Toggles ---
  toggleGenderPopover() {
    this.showGenderPopover = !this.showGenderPopover;
    this.showAgePopover = false;
  }

  toggleAgePopover() {
    this.showAgePopover = !this.showAgePopover;
    this.showGenderPopover = false;
  }

  setGenderFilter(val: string) {
    this.genderFilter = val;
    this.showGenderPopover = false;
    this.applyFilters();
  }

  setAgeFilter(val: string) {
    this.ageFilter = val;
    this.applyFilters();
  }

  toggleTypeFilter(type: string) {
    if (this.activeTypes.has(type)) {
      this.activeTypes.delete(type);
    } else {
      this.activeTypes.add(type);
    }
    this.applyFilters();
  }

  togglePeriodFilter(period: string) {
    if (this.periodFilter === period) {
      this.periodFilter = 'all';
    } else {
      this.periodFilter = period;
    }
    this.applyFilters();
  }

  toggleQF(filter: 'urgence' | 'online') {
    this.activeQF[filter] = !this.activeQF[filter];
    this.applyFilters();
  }

  resetFilters() {
    this.searchTerm = '';
    this.genderFilter = 'all';
    this.ageFilter = 'all';
    this.periodFilter = 'all';
    this.activeQF = { urgence: false, online: false };
    this.activeTypes.clear();
    this.applyFilters();
  }

  onFilterChange() {
    this.applyFilters();
  }

  applyFilters() {
    this.filteredAppointments = this.appointments.filter(app => {
      // Status filtering logic
      const statusMap: any = {
        'upcoming': ['PENDING', 'WAITLIST'],
        'confirmed': ['CONFIRMED'],
        'completed': ['COMPLETED'],
        'cancelled': ['CANCELLED']
      };

      let statusMatch = true;
      if (this.currentTab in statusMap) {
        statusMatch = app.status ? statusMap[this.currentTab].includes(app.status) : false;
      }

      // Search match
      const searchMatch = !this.searchTerm ||
        `${app.patientFirstName} ${app.patientLastName}`.toLowerCase().includes(this.searchTerm) ||
        (app.type && app.type.toLowerCase().includes(this.searchTerm));

      // Quick Filters
      if (this.activeQF.urgence && !app.isEmergency) return false;

      // Type match (Multi-select)
      let typeMatch = true;
      if (this.activeTypes.size > 0) {
        typeMatch = app.type ? this.activeTypes.has(app.type) : false;
      }

      // Gender match
      let genderMatch = true;
      if (this.genderFilter !== 'all') {
        genderMatch = app.patientGender === this.genderFilter;
      }

      // Age match
      let ageMatch = true;
      if (this.ageFilter !== 'all') {
        if (!app.patientBirthDate) {
          ageMatch = this.ageFilter === 'unknown';
        } else {
          const age = this.calculateAge(app.patientBirthDate);
          if (this.ageFilter === 'child') ageMatch = age < 18;
          else if (this.ageFilter === 'adult') ageMatch = age >= 18 && age < 60;
          else if (this.ageFilter === 'senior') ageMatch = age >= 60;
        }
      }

      // Period match
      let periodMatch = true;
      if (this.periodFilter !== 'all' && app.appointmentDate) {
        const now = new Date();
        const appDate = new Date(app.appointmentDate);

        if (this.periodFilter === 'today') {
          periodMatch = appDate.getDate() === now.getDate() &&
            appDate.getMonth() === now.getMonth() &&
            appDate.getFullYear() === now.getFullYear();
        } else if (this.periodFilter === 'thisWeek') {
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay() + 1);
          startOfWeek.setHours(0, 0, 0, 0);
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 6);
          endOfWeek.setHours(23, 59, 59, 999);
          periodMatch = appDate >= startOfWeek && appDate <= endOfWeek;
        } else if (this.periodFilter === 'thisMonth') {
          periodMatch = appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
        }
      }

      return statusMatch && searchMatch && typeMatch && genderMatch && ageMatch && periodMatch;
    });
    this.generateCalendar();
  }

  calculateAge(birthDate: string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  getAppointmentsCount(status: string): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.appointments.filter(a => {
      const appDate = new Date(a.appointmentDate);
      appDate.setHours(0, 0, 0, 0);

      if (status === 'UPCOMING') {
        return (a.status === 'PENDING' || a.status === 'WAITLIST') && appDate >= today;
      }
      if (status === 'CONFIRMED') {
        return a.status === 'CONFIRMED' && appDate >= today;
      }
      return a.status === status;
    }).length;
  }

  getAbsenceCount(): number {
    return this.pastAppointments.filter(a => (a as any).patientPresent === false).length;
  }

  changeMonth(dir: number) {
    this.currentMonth += dir;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.generateCalendar();
  }

  get currentMonthName(): string {
    return this.monthNames[this.currentMonth];
  }

  get selectedDayName(): string {
    if (!this.selectedDay || !this.selectedDay.date) return '';
    const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    return `${dayNames[this.selectedDay.date.getDay()]}, ${this.selectedDay.day} ${this.currentMonthName} ${this.currentYear}`;
  }

  generateCalendar() {
    this.calendarDays = [];
    const firstDay = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDay = firstDay === 0 ? 6 : firstDay - 1;
    for (let i = 0; i < startDay; i++) {
      this.calendarDays.push({ day: null, class: 'other-month', appointments: [] });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(this.currentYear, this.currentMonth, i);
      d.setHours(0, 0, 0, 0);
      const dateStr = this.datePipe.transform(d, 'yyyy-MM-dd');
      const dayApps = this.filteredAppointments.filter(a => a.appointmentDate === dateStr);

      let className = '';
      if (d.getTime() === today.getTime()) className = 'today';
      if (dayApps.length > 0) className += ' has-app';

      // Check for consultation
      const hasConsultation = dayApps.some(a => a.type === 'CONSULTATION');
      if (hasConsultation) className += ' has-consultation';

      if (this.selectedDay && this.selectedDay.date && this.selectedDay.date.getTime() === d.getTime()) {
        className += ' selected';
      }

      this.calendarDays.push({
        day: i,
        date: d,
        class: className,
        appointments: dayApps
      });
    }
  }

  selectDate(cell: CalendarDay) {
    if (cell.day === null) return;
    this.selectedDay = cell;
    this.dayAppointments = cell.appointments;

    this.calendarDays.forEach(d => {
      if (d.day !== null && d.date) {
        let className = '';
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (d.date.getTime() === today.getTime()) className = 'today';
        if (d.appointments.length > 0) className += ' has-app';
        if (d.date.getTime() === cell.date!.getTime()) className += ' selected';
        d.class = className;
      }
    });
  }

  // --- New Appointment Modal ---
  openNewAppointmentModal() {
    this.showNewAppointmentModal = true;
    this.newAppointment = {
      patientFirstName: '',
      patientLastName: '',
      patientPhone: '',
      appointmentDate: this.datePipe.transform(new Date(), 'yyyy-MM-dd') || '',
      startTime: '10:00',
      type: 'Consultation',
      status: 'CONFIRMED'
    };
  }

  closeNewAppointmentModal() {
    this.showNewAppointmentModal = false;
    this.promotingWaitlistId = null;
  }

  openRescheduleModal(app: Appointment) {
    this.reschedulingApp = app;
    this.rescheduleData = {
      appointmentDate: app.appointmentDate,
      startTime: app.startTime
    };
    this.showRescheduleModal = true;
  }

  closeRescheduleModal() {
    this.showRescheduleModal = false;
    this.reschedulingApp = null;
  }

  openDetailsModal(app: Appointment) {
    this.selectedAppointment = app;
    this.showDetailsModal = true;
  }

  closeDetailsModal() {
    this.showDetailsModal = false;
    this.selectedAppointment = null;
  }

  saveNewAppointment() {
    if (!this.newAppointment.patientFirstName || !this.newAppointment.patientLastName || !this.newAppointment.appointmentDate) {
      alert('Veuillez remplir les champs obligatoires.');
      return;
    }

    // In a real app, we would end time based on duration, let's just add 30 mins
    const [hours, minutes] = (this.newAppointment.startTime || '10:00').split(':').map(Number);
    const endMinutes = minutes + 30;
    const endHours = hours + Math.floor(endMinutes / 60);
    this.newAppointment.endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

    const obs = this.promotingWaitlistId
      ? this.appointmentService.promoteWaitlistEntry(this.promotingWaitlistId, this.newAppointment as Appointment)
      : this.appointmentService.createManualAppointment(this.newAppointment as Appointment);

    obs.subscribe({
      next: () => {
        alert(this.promotingWaitlistId ? '✅ Patient promu de la liste d\'attente !' : '✅ Rendez-vous créé !');
        this.closeNewAppointmentModal();
        this.loadAppointments();
        if (this.promotingWaitlistId) this.loadWaitlist();
      },
      error: (err) => alert('Erreur lors de l\'enregistrement : ' + err.message)
    });
  }

  // --- Actions ---
  confirmAppointment(app: Appointment) {
    if (!app.id) return;

    if (confirm('Voulez-vous accepter ce rendez-vous ?')) {
      this.appointmentService.updateStatus(app.id, 'CONFIRMED').subscribe({
        next: (updatedApp) => {
          app.status = 'CONFIRMED';
          app.professionalConfirmed = true;
          alert('Rendez-vous accepté et déplacé dans l\'onglet Confirmés.');
          this.loadAppointments();
        },
        error: (err) => console.error('Error confirming:', err)
      });
    }
  }

  cancelAppointment(app: Appointment) {
    if (!app.id) return;
    if (confirm('Voulez-vous vraiment annuler ce rendez-vous ?')) {
      this.appointmentService.updateStatus(app.id, 'CANCELLED').subscribe({
        next: () => this.loadAppointments(),
        error: (err) => console.error('Error cancelling:', err)
      });
    }
  }

  completeAppointment(app: Appointment) {
    if (!app.id) return;
    if (confirm('Marquer ce rendez-vous comme ✅ Complété ?')) {
      this.appointmentService.updateStatus(app.id, 'COMPLETED').subscribe({
        next: () => {
          app.status = 'COMPLETED';
          this.loadAppointments();
          alert('✅ Rendez-vous marqué comme complété !');
        },
        error: (err) => console.error('Error completing:', err)
      });
    }
  }

  rescheduleAppointment(app: Appointment) {
    this.openRescheduleModal(app);
  }

  saveReschedule() {
    if (!this.reschedulingApp || !this.reschedulingApp.id) return;
    if (!this.rescheduleData.appointmentDate || !this.rescheduleData.startTime) {
      alert('Veuillez remplir la date et l\'heure.');
      return;
    }

    // Calculate end time (30 mins duration)
    const [hours, minutes] = this.rescheduleData.startTime.split(':').map(Number);
    const endMinutes = minutes + 30;
    const endHours = hours + Math.floor(endMinutes / 60);
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

    const updateData: any = {
      appointmentDate: this.rescheduleData.appointmentDate,
      startTime: this.rescheduleData.startTime,
      endTime: endTime
    };

    this.appointmentService.updateAppointment(this.reschedulingApp.id, updateData as Appointment).subscribe({
      next: () => {
        alert('Rendez-vous reprogrammé avec succès !');
        this.closeRescheduleModal();
        this.loadAppointments();
      },
      error: (err) => alert('Erreur lors de la reprogrammation : ' + err.message)
    });
  }

  // --- Past Appointments Management ---
  pastAppointments: Appointment[] = [];
  showPastAppointmentsTab = false;

  loadPastAppointments() {
    if (!this.isProfessional) return;

    this.showPastAppointmentsTab = true;
    this.currentView = 'list'; // Force list view for better compatibility

    this.appointmentService.getPastAppointments().subscribe({
      next: (data) => {
        // Only show CONFIRMED appointments in this list as requested
        this.pastAppointments = data.filter(app => app.status === 'CONFIRMED');
      },
      error: (err) => console.error('Error loading past appointments:', err)
    });
  }

  markPresence(appointmentId: number, present: boolean) {
    if (!appointmentId) return;

    this.appointmentService.markPresence(appointmentId, present).subscribe({
      next: () => {
        const message = present
          ? '✅ Patient marqué comme PRÉSENT'
          : '❌ Patient marqué comme ABSENT';
        alert(message);
        this.loadPastAppointments();
      },
      error: (err) => {
        console.error('Error marking presence:', err);
        alert('Erreur lors du marquage de présence');
      }
    });
  }

  togglePastAppointments() {
    this.showPastAppointmentsTab = !this.showPastAppointmentsTab;

    if (this.showPastAppointmentsTab) {
      this.currentTab = 'past';
      if (this.pastAppointments.length === 0) {
        this.loadPastAppointments();
      }
    } else {
      this.currentTab = 'upcoming';
    }
  }

  isAlreadyTransferred(app: Appointment): boolean {
    return this.transferredAppointmentIds.has(app.id!);
  }

  transferToMyPatients(appointmentId: number) {
    if (!appointmentId || this.transferredAppointmentIds.has(appointmentId)) return;

    if (confirm('Voulez-vous ajouter ce patient à votre liste "Mes Patients" ?')) {
      this.medicalService.addPatientFromAppointment(appointmentId).subscribe({
        next: (patient) => {
          this.transferredAppointmentIds.add(appointmentId);
          // Persist in localStorage
          const stored = Array.from(this.transferredAppointmentIds);
          localStorage.setItem('transferredIds', JSON.stringify(stored));

          // Emit global event for refresh
          window.dispatchEvent(new CustomEvent('patientTransferred', { detail: patient }));

          alert(`✅ ${patient.firstName} ${patient.lastName} ajouté à Mes Patients !`);
        },
        error: (err) => {
          if (err.status === 409) {
            this.transferredAppointmentIds.add(appointmentId);
            const stored = Array.from(this.transferredAppointmentIds);
            localStorage.setItem('transferredIds', JSON.stringify(stored));
            alert('ℹ️ Ce patient existe déjà dans votre liste.');
          } else {
            console.error('Error transferring patient:', err);
            alert('Une erreur est survenue lors du transfert : ' + (err.error?.message || err.message));
          }
        }
      });
    }
  }

  isPastAppointment(app: Appointment): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const appDate = new Date(app.appointmentDate);
    return appDate < today;
  }

  getPresenceStatus(app: any): string {
    if (app.patientPresent === null || app.patientPresent === undefined) {
      return 'unknown';
    }
    return app.patientPresent ? 'present' : 'absent';
  }

  // --- Advanced Features Methods ---
  toggleNoteInput(id: number) {
    this.showNoteInput[id] = !this.showNoteInput[id];
    if (this.showNoteInput[id]) {
      const app = this.appointments.find(a => a.id === id);
      this.appointmentNotes[id] = app?.notes || '';
    }
  }

  saveNote(id: number) {
    const note = this.appointmentNotes[id];
    this.appointmentService.addNote(id, note).subscribe({
      next: (updated) => {
        const index = this.appointments.findIndex(a => a.id === id);
        if (index !== -1) this.appointments[index].notes = note;
        this.showNoteInput[id] = false;
        alert('✅ Note enregistrée');
      },
      error: (err) => alert('Erreur lors de l\'enregistrement de la note')
    });
  }

  toggleQuickHistory(patientId: number, appointmentId: number) {
    if (!this.showQuickHistory[appointmentId]) {
      this.medicalService.getPatientQuickHistory(patientId).subscribe({
        next: (history) => {
          this.patientQuickHistories[appointmentId] = history;
          this.showQuickHistory[appointmentId] = true;
        },
        error: (err) => {
          // Falls back to mock data for demonstration if API not implemented
          this.patientQuickHistories[appointmentId] = {
            lastConsultations: [
              { date: '2024-01-15', reason: 'Grippe', summary: 'Repos et hydratation' },
              { date: '2023-11-20', reason: 'Contrôle annuel', summary: 'Tout est normal' }
            ],
            riskBadges: ['Hypertension', 'Allergie Pénicilline'],
            lastStatus: 'COMPLETED'
          };
          this.showQuickHistory[appointmentId] = true;
        }
      });
    } else {
      this.showQuickHistory[appointmentId] = false;
    }
  }

  // ── Quick Consultation ──
  openQuickConsultation(app: Appointment) {
    this.selectedCompletedApp = app;
    this.newConsultationForm = { reason: '', diagnosis: '', treatment: '', evolution: 'STABLE', notes: '', nextVisitDate: '', nextVisitTime: '10:00' };
    this.showConsultationModal = true;
  }

  closeQuickConsultation() {
    this.showConsultationModal = false;
    this.selectedCompletedApp = null;
    this._resolvedPatientId = null;
  }

  saveQuickConsultation() {
    if (!this.selectedCompletedApp || !this.newConsultationForm.reason) return;

    const existingPatient = this.myPatients.find(p => p.patientId === this.selectedCompletedApp!.patientId);
    if (!existingPatient || !existingPatient.id) {
      alert('Erreur : Impossible de trouver le dossier du patient localement. Veuillez recharger la page.');
      return;
    }

    const now = new Date();
    const formattedDate = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0') + 'T' +
      String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0') + ':' +
      String(now.getSeconds()).padStart(2, '0');

    const consultation: any = {
      reason: this.newConsultationForm.reason,
      diagnosis: this.newConsultationForm.diagnosis,
      treatment: this.newConsultationForm.treatment,
      evolution: this.newConsultationForm.evolution,
      notes: this.newConsultationForm.notes,
      nextVisitDate: this.newConsultationForm.nextVisitDate ? `${this.newConsultationForm.nextVisitDate}T${this.newConsultationForm.nextVisitTime || '10:00'}:00` : undefined,
      type: 'PRESENTIEL',
      date: formattedDate
    };

    this.medicalService.createConsultation(existingPatient.id, consultation).subscribe({
      next: () => {
        alert('✅ Consultation enregistrée dans le dossier du patient !');

        if (this.newConsultationForm.nextVisitDate) {
          const newApp: Appointment = {
            patientFirstName: this.selectedCompletedApp!.patientFirstName,
            patientLastName: this.selectedCompletedApp!.patientLastName,
            patientPhone: this.selectedCompletedApp!.patientPhone,
            patientEmail: this.selectedCompletedApp!.patientEmail,
            appointmentDate: this.newConsultationForm.nextVisitDate,
            startTime: this.newConsultationForm.nextVisitTime || '10:00',
            endTime: this.selectedCompletedApp!.endTime,
            status: 'CONFIRMED',
            type: 'Suivi',
            professional: this.selectedCompletedApp!.professional,
            patientId: this.selectedCompletedApp!.patientId,
            patientGender: this.selectedCompletedApp!.patientGender,
            patientBirthDate: this.selectedCompletedApp!.patientBirthDate
          };

          this.appointmentService.bookAppointment(newApp).subscribe({
            next: () => {
              alert('📅 Rendez-vous de suivi créé avec statut CONFIRMÉ !');
              this.loadAppointments();
              this.closeQuickConsultation();
            },
            error: (err) => {
              alert('Erreur lors de la création du RDV de suivi : ' + (err.error?.message || err.message));
              this.closeQuickConsultation();
            }
          });
        } else {
          this.closeQuickConsultation();
        }
      },
      error: (err) => alert('Erreur : ' + (err.error?.message || err.message))
    });
  }

  // ── Quick Medication ──
  openQuickMedication(app: Appointment) {
    this.selectedCompletedApp = app;
    this.newMedicationForm = { name: '', imageUrl: '', period: '', timesPerDay: 1, dosage: '', startDate: '', endDate: '', notes: '' };
    this.showMedicationModal = true;
  }

  closeQuickMedication() {
    this.showMedicationModal = false;
    this.selectedCompletedApp = null;
    this._resolvedPatientId = null;
  }

  onMedImageSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e: any) => this.newMedicationForm.imageUrl = e.target.result;
    reader.readAsDataURL(file);
  }

  saveQuickMedication() {
    if (!this.selectedCompletedApp || !this.newMedicationForm.name) return;

    const existingPatient = this.myPatients.find(p => p.patientId === this.selectedCompletedApp!.patientId);
    if (!existingPatient || !existingPatient.id) {
      alert('Erreur : Impossible de trouver le dossier du patient localement. Veuillez recharger la page.');
      return;
    }

    // Ensure start/end dates are simple YYYY-MM-DD for LocalDate
    const medData = {
      ...this.newMedicationForm,
      startDate: this.newMedicationForm.startDate ? this.newMedicationForm.startDate.split('T')[0] : undefined,
      endDate: this.newMedicationForm.endDate ? this.newMedicationForm.endDate.split('T')[0] : undefined
    };

    this.medicalService.createMedication(existingPatient.id, medData).subscribe({
      next: () => {
        alert('💊 Médicament ajouté au dossier du patient !');
        this.showMedicationModal = false;
        this.selectedCompletedApp = null;
      },
      error: (err) => alert('Erreur : ' + (err.error?.message || err.message))
    });
  }

  /** Alias used by the new card action buttons */
  openConsultationModal(app: Appointment) {
    this.selectedCompletedApp = app;
    this.showConsultationModal = true;
    this.newConsultationForm = { reason: '', diagnosis: '', treatment: '', evolution: 'STABLE', notes: '', nextVisitDate: '', nextVisitTime: '10:00' };
  }

  /** Alias used by the new card action buttons */
  openMedicationModal(app: Appointment) {
    this.selectedCompletedApp = app;
    this.showMedicationModal = true;
    this.newMedicationForm = { name: '', imageUrl: '', period: '', timesPerDay: 1, dosage: '', startDate: '', endDate: '', notes: '' };
  }

  /** Returns true if at least one appointment falls within the given hour slot */
  hasAppointmentAtHour(hour: number): boolean {
    const h = hour < 10 ? '0' + hour : '' + hour;
    return this.filteredAppointments.some(a => (a.startTime || '').slice(0, 2) === h);
  }
}

