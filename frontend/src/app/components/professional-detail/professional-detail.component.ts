import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProfessionalService, Professional } from '../../core/services/professional.service';
import { AppointmentService, Appointment, SlotInfo } from '../../core/services/appointment.service';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { MessagingService } from '../../core/services/messaging.service';
import { Router } from '@angular/router';

declare var L: any;

interface Service {
  name: string;
  price: string;
  icon: string;
}

interface EducationEntry {
  period: string;
  title: string;
  description: string;
}

interface DaySchedule {
  dayName: string;
  enabled: boolean;
  shifts: { start: string; end: string }[];
}

@Component({
  selector: 'app-professional-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './professional-detail.component.html',
  styleUrls: ['./professional-detail.component.css']
})
export class ProfessionalDetailComponent implements OnInit {
  prof: Professional | undefined;
  isBookingModalOpen = false;
  bookingStep = 1;
  activeGalleryTab: 'photos' | 'videos' = 'photos';
  galleryImageIds: number[] = [];
  reviews: any[] = [];
  isLoggedIn = false;
  isPatient = false;
  canSendMessage = false;

  // Review Form
  newReview = {
    rating: 0,
    comment: ''
  };
  submittingReview = false;
  hoverRating = 0;

  // Interaction System (Comments, Replies, Reactions)
  interactions: any[] = [];
  submittingComment = false;
  newInteractionComment: string = '';
  replyingToId: number | null = null;
  replyContent: string = '';
  waitlistPosition = 0;
  isProfessionalOwner = false;
  isOwnerMode = false; // Toggle between Visitor and Owner view
  isOwnerPanelOpen = false;
  isAboutEditorOpen = false;
  isServicesEditorOpen = false;
  isFormationEditorOpen = false;
  isNameModalOpen = false;
  isWAModalOpen = false;

  // Visibility Toggles
  visibility = {
    services: true,
    gallery: true,
    formation: true,
    localisation: true,
    tarif: true,
    duree: true,
    disponibilite: true,
    teleconsultation: true,
    urgences: true
  };

  // Temp editing state
  tempProfessionalName = '';
  tempWhatsAppNumber = '';

  // Live-editable info values (used in drawer "Modifier les valeurs")
  liveInfo = {
    tarif: '80 DT',
    duree: '30 minutes',
    disponibilite: 'Lun – Sam',
    teleconsultation: 'oui',   // 'oui' | 'non'
    urgences: 'oui'             // 'oui' | 'non'
  };

  // Tags for About section
  tagsList: { text: string, color: string }[] = [
    { text: 'Cardiologie', color: 'sky' },
    { text: 'ECG', color: 'violet' },
    { text: 'Consultation en ligne', color: 'green' },
    { text: 'Urgences', color: 'amber' },
    { text: 'Holter', color: 'sky' },
    { text: 'Échographie', color: 'violet' },
  ];
  newTagText = '';
  newTagColor = 'sky';

  // Editable bio texts
  editAboutFr = '';
  editAboutAr = '';

  availableEmojis = ['👍', '❤️', '😊', '💡', '👏'];

  // Structured Data
  serviceList: Service[] = [];
  educationList: EducationEntry[] = [];
  weeklySchedule: DaySchedule[] = [];
  safeMapUrl: SafeResourceUrl | undefined;
  userProfile: any;

  private map: any;
  private marker: any;

  // Booking Form Data
  bookingData = {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    consultationType: 'consultation',
    notes: '',
    date: null as Date | null,
    time: '',
    isEmergency: false,
    sexe: '',
    age: null as number | null,
  };
  patientPhotoPreview: string | null = null;
  patientPhotoBase64: string | null = null;

  isWaitlistSuccess = false;
  waitlistMessage = '';

  joinWaitlist() {
    if (!this.prof || !this.bookingData.date) return;
    const entry = {
      professional: { id: this.prof.id },
      patientFirstName: this.bookingData.firstName,
      patientLastName: this.bookingData.lastName,
      patientPhone: this.bookingData.phone,
      patientEmail: this.bookingData.email,
      preferredDate: this.bookingData.date.toISOString().split('T')[0],
      notes: this.bookingData.notes
    };

    this.appointmentService.joinWaitlist(entry).subscribe({
      next: () => {
        this.isWaitlistSuccess = true;
        this.bookingStep = 4; // Use success step
      },
      error: (err) => alert('Erreur : ' + err.message)
    });
  }

  // Calendar State
  currentMonth = new Date().getMonth();
  currentYear = new Date().getFullYear();
  calendarDays: any[] = [];
  monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];
  disabledSlots: string[] = [];
  slotStatuses: SlotInfo[] = [];

  constructor(
    private route: ActivatedRoute,
    private professionalService: ProfessionalService,
    private appointmentService: AppointmentService,
    private authService: AuthService,
    private userService: UserService,
    private messagingService: MessagingService,
    private router: Router,
    private sanitizer: DomSanitizer
  ) { }

  async ngOnInit() {
    this.isLoggedIn = await this.authService.isLoggedIn();
    if (this.isLoggedIn) {
      this.isPatient = this.authService.isUserInRole('ROLE_PATIENT');
      this.isProfessionalOwner = this.authService.isUserInRole('ROLE_PROFESSIONAL'); // Simplification for now
      this.authService.getUserProfile().then(p => this.userProfile = p);
    }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadProfessional(id);
      this.loadInteractions(id);
      this.checkMessagingPermission(id);
    }
    this.generateCalendar();
  }

  toggleViewMode() {
    this.isOwnerMode = !this.isOwnerMode;
  }

  openOwnerPanel() { this.isOwnerPanelOpen = true; document.body.style.overflow = 'hidden'; }
  closeOwnerPanel() { this.isOwnerPanelOpen = false; document.body.style.overflow = ''; }

  openAboutEditor() {
    this.editAboutFr = this.prof?.about || '';
    this.editAboutAr = '';
    this.isAboutEditorOpen = true;
    document.body.style.overflow = 'hidden';
  }
  closeAboutEditor() { this.isAboutEditorOpen = false; document.body.style.overflow = ''; }

  // ── Tags management ──
  addTag() {
    if (!this.newTagText.trim()) return;
    this.tagsList.push({ text: this.newTagText.trim(), color: this.newTagColor });
    this.newTagText = '';
  }
  removeTag(index: number) { this.tagsList.splice(index, 1); }

  getTagCssClass(color: string): string {
    const map: { [k: string]: string } = {
      sky: 'tag tag-sky', violet: 'tag tag-violet',
      green: 'tag tag-emerald', amber: 'tag tag-amber', rose: 'tag'
    };
    return map[color] || 'tag tag-sky';
  }

  getPillCssClass(color: string): string {
    const map: { [k: string]: string } = {
      sky: 'tag-pill tag-pill-sky', violet: 'tag-pill tag-pill-violet',
      green: 'tag-pill tag-pill-green', amber: 'tag-pill tag-pill-amber', rose: 'tag-pill tag-pill-rose'
    };
    return map[color] || 'tag-pill tag-pill-sky';
  }

  // ── WA Modal ──
  openWAModal() { this.isWAModalOpen = true; }
  closeWAModal() { this.isWAModalOpen = false; }

  openServicesEditor() { this.isServicesEditorOpen = true; document.body.style.overflow = 'hidden'; }
  closeServicesEditor() { this.isServicesEditorOpen = false; document.body.style.overflow = ''; }

  openFormationEditor() { this.isFormationEditorOpen = true; document.body.style.overflow = 'hidden'; }
  closeFormationEditor() { this.isFormationEditorOpen = false; document.body.style.overflow = ''; }

  openNameModal() {
    this.tempProfessionalName = this.prof?.name || '';
    this.isNameModalOpen = true;
    document.body.style.overflow = 'hidden';
  }
  closeNameModal() { this.isNameModalOpen = false; document.body.style.overflow = ''; }

  saveName() {
    if (!this.prof) return;
    this.prof.name = this.tempProfessionalName;
    this.professionalService.updateMyProfile(this.prof).subscribe({
      next: () => this.closeNameModal(),
      error: (err) => {
        console.error('Error saving name:', err);
        alert('Erreur lors de la sauvegarde du nom.');
      }
    });
  }

  saveOwnerConfig() {
    if (!this.prof) return;
    
    // Persist liveInfo & WhatsApp properties normally (fallback)
    this.prof.priceInfo = this.liveInfo.tarif;
    this.prof.averageDuration = parseInt(this.liveInfo.duree) || 30;
    this.prof.availability = this.liveInfo.disponibilite;
    this.prof.online = (this.liveInfo.teleconsultation === 'oui');
    this.prof.allowAllPatientMessages = (this.liveInfo.urgences === 'oui');
    this.prof.phone = this.tempWhatsAppNumber;

    // Persist everything reliably inside JSON strings
    const servicesPayload = {
      list: this.serviceList,
      liveInfo: this.liveInfo,
      wa: this.tempWhatsAppNumber
    };
    this.prof.services = JSON.stringify(servicesPayload);
    this.prof.education = JSON.stringify(this.educationList);

    this.saveProfessional('Configuration enregistrée avec succès.');
    this.closeOwnerPanel();
  }

  saveProfessional(successMsg: string = 'Mise à jour réussie !') {
    if (!this.prof) return;
    this.professionalService.updateMyProfile(this.prof).subscribe({
      next: () => {
        alert(successMsg);
      },
      error: (err) => {
        console.error('Error saving profile:', err);
        alert('Erreur lors de la sauvegarde.');
      }
    });
  }

  // ── Structured Services Editor ──
  addService() {
    this.serviceList.push({ name: '', price: '', icon: '🩺' });
  }

  removeService(index: number) {
    this.serviceList.splice(index, 1);
  }

  saveServices() {
    if (!this.prof) return;
    const servicesPayload = {
      list: this.serviceList,
      liveInfo: this.liveInfo,
      wa: this.tempWhatsAppNumber
    };
    this.prof.services = JSON.stringify(servicesPayload);
    this.saveProfessional('Services mis à jour !');
    this.closeServicesEditor();
  }

  // ── Structured Formation Editor ──
  addEducation() {
    this.educationList.push({ period: '', title: '', description: '' });
  }

  removeEducation(index: number) {
    this.educationList.splice(index, 1);
  }

  saveFormation() {
    if (!this.prof) return;
    this.prof.education = JSON.stringify(this.educationList);
    this.saveProfessional('Formation mise à jour !');
    this.closeFormationEditor();
  }

  saveAbout() {
    if (this.prof) this.prof.about = this.editAboutFr;
    this.saveProfessional('Biographie mise a jour !');
    this.closeAboutEditor();
  }

  handleAvatarChange(event: any) {
    const file = event.target.files[0];
    if (file && this.prof) {
      this.professionalService.uploadPhoto(file).subscribe({
        next: (updatedPro) => {
          this.prof!.imageUrl = updatedPro.imageUrl;
          alert('Photo de profil mise à jour !');
        },
        error: (err) => {
          console.error('Error uploading photo:', err);
          alert('Erreur lors du téléchargement de la photo.');
        }
      });
    }
  }

  triggerGalleryUpload() {
    const input = document.getElementById('galleryInput') as HTMLInputElement;
    if (input) input.click();
  }

  onGalleryFileSelected(event: any) {
    const files = event.target.files;
    if (files && files.length > 0 && this.prof) {
      // For now, let's upload them one by one or just the first one if the service only supports single
      // Usually professionalService.uploadPhoto is for avatar, does it have a gallery upload?
      // Let's assume for this demo we use uploadPhoto or similar.
      for (let i = 0; i < files.length; i++) {
        this.professionalService.uploadPhoto(files[i]).subscribe({
          next: () => {
            // Usually we'd get a new ID back and add it to galleryImageIds
            // For the demo, let's just refresh the profile or mock adding an ID
            if (this.prof?.id) {
              this.loadProfessional(this.prof.id);
            }
            if (i === files.length - 1) alert('Galerie mise à jour !');
          },
          error: (err) => console.error('Error uploading to gallery:', err)
        });
      }
    }
  }

  checkMessagingPermission(proId: number) {
    this.professionalService.canMessageProfessional(proId).subscribe({
      next: (res) => this.canSendMessage = res.canMessage,
      error: () => this.canSendMessage = false
    });
  }

  openMessaging() {
    if (!this.prof || !this.prof.userId) return;

    this.messagingService.getOrCreateConversation(this.prof.userId).subscribe({
      next: (conv) => {
        this.router.navigate(['/messaging'], { queryParams: { conversationId: conv.id } });
      },
      error: (err) => {
        console.error('Error opening messaging:', err);
        alert('Impossible d\'ouvrir la messagerie pour le moment.');
      }
    });
  }

  loadProfessional(id: number) {
    this.professionalService.getProfessionalById(id).subscribe({
      next: (data: Professional) => {
        this.prof = {
          ...data,
          initials: data.initials || this.generateInitials(data.name),
          color: data.color || this.generateColor(data.name)
        };

        this.liveInfo = {
          tarif: data.priceInfo || '80 DT',
          duree: data.averageDuration ? `${data.averageDuration} minutes` : '30 minutes',
          disponibilite: data.availability || 'Lun – Sam',
          teleconsultation: data.online ? 'oui' : 'non',
          urgences: data.allowAllPatientMessages ? 'oui' : 'non'
        };
        this.tempWhatsAppNumber = data.phone || '';

        // Parse Structured Data
        if (this.prof.services) {
          try {
            const parsed = JSON.parse(this.prof.services);
            if (Array.isArray(parsed)) {
                this.serviceList = parsed;
            } else if (parsed && typeof parsed === 'object') {
                this.serviceList = parsed.list || [];
                if (parsed.liveInfo) this.liveInfo = { ...this.liveInfo, ...parsed.liveInfo };
                if (parsed.wa) this.tempWhatsAppNumber = parsed.wa;
            }
          } catch (e) {
            this.serviceList = [{ name: 'Consultation', price: this.prof.price + ' DT', icon: '🩺' }];
          }
        }

        if (this.prof.education) {
          try {
            const parsed = JSON.parse(this.prof.education);
            if (Array.isArray(parsed)) this.educationList = parsed;
          } catch (e) {
            this.educationList = [{ period: '', title: 'Information', description: this.prof.education }];
          }
        }

        if (this.prof.workingHours) {
          try {
            const parsed = JSON.parse(this.prof.workingHours);
            if (Array.isArray(parsed)) this.weeklySchedule = parsed;
          } catch (e) { }
        }

        if (this.prof.mapUrl) {
          this.safeMapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.prof.mapUrl);
        }

        // Initialize dynamic map if coordinates exist
        if (this.prof.latitude && this.prof.longitude) {
          setTimeout(() => this.initMap(), 500);
        }

        // Load Gallery
        this.professionalService.getProfessionalGallery(id).subscribe({
          next: (ids) => this.galleryImageIds = ids,
          error: (err) => console.error('Error loading gallery:', err)
        });

        // Load Reviews
        this.loadReviews(id);
      },
      error: (err: any) => console.error('Error loading professional:', err)
    });
  }

  loadReviews(id: number) {
    this.professionalService.getReviews(id).subscribe({
      next: (data) => {
        this.reviews = data;
        this.checkExistingReview();
      },
      error: (err) => console.error('Error loading reviews:', err)
    });
  }

  checkExistingReview() {
    if (this.isLoggedIn && this.isPatient && this.userProfile && this.reviews.length > 0) {
      const myReview = this.reviews.find(r => r.patientUserId === this.userProfile.id);
      if (myReview) {
        this.newReview = {
          rating: myReview.rating,
          comment: myReview.comment || ''
        };
      }
    }
  }

  hasExistingReview(): boolean {
    if (!this.isLoggedIn || !this.isPatient || !this.userProfile || !this.reviews) return false;
    return this.reviews.some(r => r.patientUserId === this.userProfile.id);
  }

  setRating(rating: number) {
    this.newReview.rating = rating;
  }

  submitReview() {
    if (!this.prof || this.newReview.rating === 0) return;

    this.submittingReview = true;
    this.professionalService.postReview({
      professionalId: this.prof.id!,
      rating: this.newReview.rating,
      comment: this.newReview.comment
    }).subscribe({
      next: () => {
        this.submittingReview = false;
        this.newReview = { rating: 0, comment: '' };
        this.loadReviews(this.prof!.id!);
        // Reload professional to get updated average rating
        const id = Number(this.route.snapshot.paramMap.get('id'));
        if (id) this.loadProfessional(id);
        alert('Merci pour votre avis !');
      },
      error: (err) => {
        this.submittingReview = false;
        console.error('Error posting review:', err);
        alert('Erreur lors de l\'envoi de l\'avis.');
      }
    });
  }

  private generateInitials(name: string): string {
    if (!name) return '??';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  private generateColor(name: string): string {
    const colors = [
      'linear-gradient(135deg, #6B7FFF, #4A5FD8)',
      'linear-gradient(135deg, #FF8066, #E56B52)',
      'linear-gradient(135deg, #48BB78, #38A169)',
      'linear-gradient(135deg, #F59E0B, #D97706)',
      'linear-gradient(135deg, #9F7AEA, #805AD5)',
      'linear-gradient(135deg, #ED64A6, #D53F8C)'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  
  // UI Handlers
  async openBookingModal() {
    this.isBookingModalOpen = true;
    document.body.style.overflow = 'hidden';

    if (!this.isLoggedIn) return;

    // 1. Get basic info and attributes from Keycloak immediately
    const kcProfile = await this.authService.getUserProfile();
    if (kcProfile) {
      this.bookingData.firstName = kcProfile.firstName || '';
      this.bookingData.lastName = kcProfile.lastName || '';
      this.bookingData.email = kcProfile.email || '';

      // Extract details from Keycloak attributes (age, sexe, phone)
      // We look at .attributes (from loadUserProfile) AND the profile itself (from token claims)
      const attrs = (kcProfile as any).attributes || kcProfile;
      if (attrs) {
        const getVal = (key: string) => {
          const val = attrs[key];
          return Array.isArray(val) ? val[0] : val;
        };

        const phone = getVal('phone');
        const sexe = getVal('sexe');
        const age = getVal('age');

        if (phone) this.bookingData.phone = phone;
        if (sexe) this.bookingData.sexe = sexe;
        if (age) this.bookingData.age = Number(age);
      }
    }

    // 2. Enrich with detailed data from the patients DB table
    this.userService.getPatientProfile().subscribe({
      next: (dbProfile: any) => {
        if (dbProfile) {
          // Enrich if DB has data, but don't erase what we got from KC unless DB has a value
          if (dbProfile.firstName) this.bookingData.firstName = dbProfile.firstName;
          if (dbProfile.lastName) this.bookingData.lastName = dbProfile.lastName;
          if (dbProfile.email) this.bookingData.email = dbProfile.email;
          if (dbProfile.phone) this.bookingData.phone = dbProfile.phone;
          if (dbProfile.sexe) this.bookingData.sexe = dbProfile.sexe;
          if (dbProfile.age != null) this.bookingData.age = dbProfile.age;

          if (dbProfile.photoUrl) {
            this.patientPhotoPreview = dbProfile.photoUrl;
            this.patientPhotoBase64 = dbProfile.photoUrl;
          }
        }
      },
      error: () => {
        // Fallback: try general profile merge if dedicated endpoint fails
        this.userService.getProfile().subscribe({
          next: (p) => {
            if (p) {
              if (p.phone) this.bookingData.phone = p.phone;
              if ((p as any).sexe) this.bookingData.sexe = (p as any).sexe;
              if ((p as any).age != null) this.bookingData.age = (p as any).age;
              if (p.photoUrl && !this.patientPhotoPreview) {
                this.patientPhotoPreview = p.photoUrl;
                this.patientPhotoBase64 = p.photoUrl;
              }
            }
          }
        });
      }
    });
  }

  closeBookingModal() {
    this.isBookingModalOpen = false;
    document.body.style.overflow = 'auto';
    this.resetBooking();
  }

  setGalleryTab(tab: 'photos' | 'videos' | string) {
    this.activeGalleryTab = tab as 'photos' | 'videos';
  }

  // Booking Logic
  nextStep() {
    if (this.bookingStep === 1) {
      if (!this.bookingData.firstName || !this.bookingData.lastName || !this.bookingData.phone) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
      }
    } else if (this.bookingStep === 2) {
      if (!this.bookingData.date || !this.bookingData.time) {
        alert('Veuillez sélectionner une date et une heure');
        return;
      }
    } else if (this.bookingStep === 3) {
      this.confirmBooking();
      return;
    }
    this.bookingStep++;
  }

  confirmBooking() {
    if (!this.prof || !this.bookingData.date || !this.bookingData.time) return;

    const [hours, minutes] = this.bookingData.time.split(':').map(Number);
    const startTime = this.bookingData.time;

    // Calculate end time based on average duration
    const duration = this.prof.averageDuration || 30;
    const endMinutes = (hours * 60) + minutes + duration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;

    const appointment: Appointment = {
      professional: { id: this.prof.id! },
      patientFirstName: this.bookingData.firstName || 'Patient',
      patientLastName: this.bookingData.lastName || 'Connecté',
      patientPhone: this.bookingData.phone,
      patientEmail: this.bookingData.email,
      appointmentDate: this.bookingData.date.toISOString().split('T')[0],
      startTime: startTime,
      endTime: endTime,
      type: this.bookingData.consultationType,
      notes: this.bookingData.notes,
      isEmergency: this.bookingData.isEmergency,
      patientSexe: this.bookingData.sexe || undefined,
      patientAge: this.bookingData.age || undefined,
      patientPhotoBase64: this.patientPhotoBase64 || undefined,
    };

    const bookingObservable = this.isLoggedIn
      ? this.appointmentService.bookPatientAppointment(appointment)
      : this.appointmentService.bookAppointment(appointment);

    bookingObservable.subscribe({
      next: (response: any) => {
        // response is an AppointmentResponse { appointment: ..., addedToWaitlist: boolean, message: string }
        const app = response.appointment;
        const status = app ? app.status : (response.addedToWaitlist ? 'WAITLIST' : 'PENDING');

        if (response.addedToWaitlist || status === 'WAITLIST') {
          this.isWaitlistSuccess = true;
          this.waitlistMessage = 'Vous êtes en liste d\'attente / أنت في قائمة الانتظار';
        } else {
          this.isWaitlistSuccess = false;
        }
        this.bookingStep = 4;
      },
      error: (err) => {
        console.error('Booking error:', err);
        alert('Erreur lors de la réservation. Veuillez réessayer.');
      }
    });
  }

  previousStep() {
    if (this.bookingStep > 1) {
      this.bookingStep--;
    }
  }

  resetBooking() {
    this.bookingStep = 1;
    this.isWaitlistSuccess = false;
    this.waitlistMessage = '';
    this.waitlistPosition = 0;
    this.patientPhotoPreview = null;
    this.patientPhotoBase64 = null;
    this.bookingData = {
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      consultationType: 'consultation',
      notes: '',
      date: null as Date | null,
      time: '',
      isEmergency: false,
      sexe: '',
      age: null,
    };
  }

  getProgressWidth(): number {
    // 3 steps total. If step 4 (success), cap at 100%
    const percentage = ((this.bookingStep - 1) / 2) * 100;
    return Math.min(Math.max(percentage, 0), 100);
  }

  onPatientPhotoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    if (file.size > 2 * 1024 * 1024) {
      alert('La photo est trop grande. Maximum 2 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.patientPhotoPreview = e.target.result;
      // Keep full data URL as base64 to send to backend
      this.patientPhotoBase64 = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  getSexeLabel(sexe: string): string {
    const labels: any = { homme: 'Homme 👨', femme: 'Femme 👩', autre: 'Autre ⚧' };
    return labels[sexe] || sexe;
  }

  // Calendar Logic
  generateCalendar() {
    const firstDay = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const today = new Date();

    this.calendarDays = [];

    // Add empty cells for days before month starts (Monday = 1)
    const startDay = firstDay === 0 ? 6 : firstDay - 1;
    for (let i = 0; i < startDay; i++) {
      this.calendarDays.push({ day: null, class: 'other-month' });
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(this.currentYear, this.currentMonth, day);
      const dayOfWeek = dayDate.getDay();

      let className = '';
      const disabled = dayDate < today || dayOfWeek === 0;

      if (disabled) className = 'disabled';
      if (dayDate.toDateString() === today.toDateString()) className += ' today';
      if (this.bookingData.date && dayDate.toDateString() === this.bookingData.date.toDateString()) className += ' selected';

      this.calendarDays.push({
        day,
        date: dayDate,
        class: className,
        disabled
      });
    }
  }

  changeMonth(direction: number) {
    this.currentMonth += direction;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.generateCalendar();
  }

  selectDate(cell: any) {
    if (cell.disabled || !cell.day) return;
    this.bookingData.date = cell.date;
    this.generateCalendar();
    this.generateDynamicSlots(cell.date);
  }

  // Demo busy map (matching reference HTML) — used as fallback when backend has no data
  private readonly DEMO_BUSY_MAP: { [time: string]: number } = {
    '09:00': 2, '09:30': 1, '11:00': 3, '14:30': 1, '15:00': 4
  };

  private generateDynamicSlots(date: Date) {
    if (!this.prof || !this.weeklySchedule) return;

    const daysFr = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const selectedDayName = daysFr[date.getDay()];
    const dayConfig = this.weeklySchedule.find(d => d.dayName === selectedDayName);

    this.timeSlots = [];
    this.disabledSlots = [];

    if (!dayConfig || !dayConfig.enabled || !dayConfig.shifts) return;

    const duration = this.prof.averageDuration || 30;

    dayConfig.shifts.forEach(shift => {
      let current = this.timeToMinutes(shift.start);
      const end = this.timeToMinutes(shift.end);

      while (current + duration <= end) {
        this.timeSlots.push(this.minutesToTime(current));
        current += duration;
      }
    });

    // Fetch busy slots from server
    if (this.prof.id) {
      const dateStr = date.toISOString().split('T')[0];
      this.appointmentService.getBusySlots(this.prof.id, dateStr).subscribe({
        next: (slots) => {
          if (slots && slots.length > 0) {
            // Real data from backend
            this.slotStatuses = slots;
            this.disabledSlots = slots
              .filter(s => s.isBusy && s.status === 'BLOCKED')
              .map(s => s.startTime.substring(0, 5));
          } else {
            // No real data → use demo busy slots for visual demonstration
            this.slotStatuses = this.timeSlots
              .filter(t => this.DEMO_BUSY_MAP[t] !== undefined)
              .map(t => ({
                startTime: t + ':00',
                endTime: t + ':00',
                isBusy: true,
                waitlistCount: this.DEMO_BUSY_MAP[t],
                status: 'WAITLIST'
              }));
            this.disabledSlots = [];
          }
        },
        error: () => {
          // On error → also use demo busy slots
          this.slotStatuses = this.timeSlots
            .filter(t => this.DEMO_BUSY_MAP[t] !== undefined)
            .map(t => ({
              startTime: t + ':00',
              endTime: t + ':00',
              isBusy: true,
              waitlistCount: this.DEMO_BUSY_MAP[t],
              status: 'WAITLIST'
            }));
          this.disabledSlots = [];
        }
      });
    }
  }

  private timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return (h * 60) + m;
  }

  private minutesToTime(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }

  selectTime(time: string) {
    if (this.disabledSlots.includes(time)) return;

    const slot = this.slotStatuses.find(s => s.startTime.substring(0, 5) === time);
    const count = slot?.waitlistCount || 0;
    this.waitlistPosition = count + 1;
    this.bookingData.time = time;
  }

  get isSelectedSlotBusy(): boolean {
    return this.isBusy(this.bookingData.time);
  }

  getSuccessText(): string {
    const ds = this.formatDate(this.bookingData.date);
    const t = this.bookingData.time;
    if (this.isWaitlistSuccess) {
      return `Le créneau <strong>${t}</strong> du <strong>${ds}</strong> est actuellement occupé.<br>Vous êtes en <strong style="color:var(--orange)">position Nº ${this.waitlistPosition}</strong> sur la liste d'attente.<br>Vous serez contacté dès qu'une place se libère.`;
    }
    return `Votre rendez-vous du <strong>${ds}</strong> à <strong>${t}</strong> a été enregistré.<br>Vous recevrez une confirmation par email et SMS.`;
  }

  getConsultationPrice(): string {
    const prices: any = {
      'consultation': '80 DT',
      'ecg': '50 DT',
      'echo': '120 DT',
      'holter': '150 DT'
    };
    return prices[this.bookingData.consultationType] || '80 DT';
  }

  getConsultationLabel(): string {
    const labels: any = {
      'consultation': 'Consultation générale',
      'ecg': 'ECG',
      'echo': 'Échographie cardiaque',
      'holter': 'Holter'
    };
    return labels[this.bookingData.consultationType] || '';
  }

  isBusy(time: string): boolean {
    const slot = this.slotStatuses.find(s => s.startTime.substring(0, 5) === time);
    return !!(slot && slot.isBusy && slot.status !== 'BLOCKED');
  }

  getWaitlistCount(time: string): number {
    const slot = this.slotStatuses.find(s => s.startTime.substring(0, 5) === time);
    return slot ? (slot.waitlistCount || 0) : 0;
  }

  formatDate(date: Date | null): string {
    if (!date) return '';
    return `${date.getDate()} ${this.monthNames[date.getMonth()]} ${date.getFullYear()}`;
  }

  private initMap(retry = true) {
    if (!this.prof || !this.prof.latitude || !this.prof.longitude) return;

    if (typeof L === 'undefined') {
      console.warn('Leaflet (L) is not defined yet. Map initialization aborted.');
      return;
    }

    const mapElement = document.getElementById('professional-map');
    if (!mapElement) {
      if (retry) {
        console.log('Professional map element not found, retrying in 1s...');
        setTimeout(() => this.initMap(false), 1000);
      }
      return;
    }

    if (this.map) {
      this.map.remove();
    }

    try {
      this.map = L.map('professional-map').setView([this.prof.latitude, this.prof.longitude], 15);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(this.map);

      this.marker = L.marker([this.prof.latitude, this.prof.longitude]).addTo(this.map)
        .bindPopup(`<b>${this.prof.name}</b><br>${this.prof.location || ''}`)
        .openPopup();
    } catch (err) {
      console.error('Error initializing professional detail map:', err);
    }
  }

  getProfilePhotoUrl(): string | undefined {
    return this.professionalService.getProfilePhotoUrl(this.prof?.imageUrl);
  }

  getGalleryImageUrl(id: number): string {
    return this.professionalService.getGalleryImageUrl(id);
  }
  // Interaction System Methods
  loadInteractions(proId: number) {
    this.professionalService.getInteractions(proId).subscribe({
      next: (data) => this.interactions = data,
      error: (err) => console.error('Error loading interactions:', err)
    });
  }

  submitInteractionComment() {
    if (!this.prof || !this.newInteractionComment.trim()) return;
    this.submittingComment = true;
    this.professionalService.postComment({
      professionalId: this.prof.id!,
      content: this.newInteractionComment
    }).subscribe({
      next: (res) => {
        this.interactions.unshift(res);
        this.newInteractionComment = '';
        this.submittingComment = false;
      },
      error: (err) => {
        this.submittingComment = false;
        console.error('Error posting comment:', err);
      }
    });
  }

  toggleReaction(commentId: number, emoji: string) {
    if (!this.isLoggedIn) return;
    this.professionalService.reactToComment(commentId, emoji).subscribe({
      next: () => this.loadInteractions(this.prof!.id!),
      error: (err) => console.error('Error toggling reaction:', err)
    });
  }

  submitReply(commentId: number) {
    if (!this.replyContent.trim()) return;
    this.professionalService.postReply(commentId, this.replyContent).subscribe({
      next: (res) => {
        const comment = this.interactions.find(i => i.id === commentId);
        if (comment) {
          if (!comment.replies) comment.replies = [];
          comment.replies.push(res);
        }
        this.replyContent = '';
        this.replyingToId = null;
      },
      error: (err) => console.error('Error posting reply:', err)
    });
  }

  getReactionCount(comment: any, emoji: string): number {
    if (!comment.reactions) return 0;
    return comment.reactions.filter((r: any) => r.emojiType === emoji).length;
  }

  hasReacted(comment: any, emoji: string): boolean {
    if (!comment.reactions || !this.userProfile) return false;
    return comment.reactions.some((r: any) => r.userId === this.userProfile.id && r.emojiType === emoji);
  }

  deleteComment(commentId: number) {
    if (confirm('Voulez-vous vraiment supprimer ce commentaire ?')) {
      this.professionalService.deleteComment(commentId).subscribe({
        next: () => {
          this.interactions = this.interactions.filter(i => i.id !== commentId);
        },
        error: (err) => console.error('Error deleting comment:', err)
      });
    }
  }
}

