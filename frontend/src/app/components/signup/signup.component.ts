import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CategoryService, Category } from '../../core/services/category.service';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

export interface DoctorResult {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  specialty: string;
}

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HttpClientModule],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignUpComponent implements OnInit {

  currentStep = 1;
  accountType: 'patient' | 'professional' | 'secretary' | '' = '';
  categories: Category[] = [];
  photoPreviewUrl: string | null = null;

  formData = {
    username: '',
    firstName: '',
    lastName: '',
    sexe: '',
    age: null as number | null,
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    specialtyId: null as number | null,
    experience: null as number | null,
    address: '',
    termsAccepted: false,
    newsletter: false
  };

  // Doctor search (Secretary)
  doctorSearchQuery = '';
  doctorResults: DoctorResult[] = [];
  selectedDoctor: DoctorResult | null = null;
  doctorSearchLoading = false;
  private searchSubject = new Subject<string>();

  // UI state
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  passwordStrength = 0;
  passwordStrengthText = '—';
  pwStrengthColor = '#94A3B8';

  // Toast
  toastMsg = '';
  toastType = '';
  toastVisible = false;
  private toastTimer: any;

  // Decorative dots
  dots: string[] = [];

  constructor(
    private router: Router,
    private categoryService: CategoryService,
    private authService: AuthService,
    private http: HttpClient
  ) { }

  ngOnInit() {
    this.loadCategories();
    this.generateDots();
    this.setupDoctorSearch();
  }

  /** Generate floating decorative dots */
  generateDots() {
    const colors = ['rgba(102,126,234,.18)', 'rgba(124,58,237,.14)', 'rgba(14,165,233,.16)', 'rgba(16,185,129,.13)'];
    this.dots = Array.from({ length: 12 }, () => {
      const sz = 4 + Math.random() * 8;
      return `left:${Math.random() * 98}%;width:${sz}px;height:${sz}px;` +
        `animation-duration:${12 + Math.random() * 20}s;` +
        `animation-delay:${Math.random() * -30}s;` +
        `background:${colors[Math.floor(Math.random() * colors.length)]}`;
    });
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (data) => { this.categories = data; },
      error: (err) => { console.error('Failed to load categories', err); }
    });
  }

  // ── Role helpers ───────────────────────────────────────────────────────
  get roleBadgeClass(): string {
    const map: Record<string, string> = { patient: 'p', professional: 'pro', secretary: 'sec' };
    return map[this.accountType] || '';
  }

  get roleBadgeLabel(): string {
    const map: Record<string, string> = {
      patient: 'Patient',
      professional: 'Professionnel de santé',
      secretary: 'Secrétaire médicale'
    };
    return map[this.accountType] || '';
  }

  get sexeLabel(): string {
    const map: Record<string, string> = { homme: 'Homme', femme: 'Femme', autre: 'Autre' };
    return map[this.formData.sexe] || this.formData.sexe;
  }

  // ── Step navigation ────────────────────────────────────────────────────
  selectAccountType(type: 'patient' | 'professional' | 'secretary') {
    this.accountType = type;
    setTimeout(() => { this.currentStep = 2; }, 280);
  }

  nextStep() {
    if (!this.validateStep(this.currentStep)) return;

    // Skip Security step for professionals (they don't need a password for the request)
    if (this.currentStep === 2 && this.accountType === 'professional') {
      this.currentStep = 4; // Go straight to summary
      return;
    }

    if (this.currentStep === 4) {
      this.submitForm();
      return;
    }

    this.currentStep++;
  }

  previousStep() {
    if (this.currentStep === 4 && this.accountType === 'professional') {
      this.currentStep = 2;
      return;
    }
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  validateStep(step: number): boolean {
    if (step === 1) {
      if (!this.accountType) {
        this.showToast('Choisissez un type de compte', 'warn');
        return false;
      }
    } else if (step === 2) {
      const { username, firstName, lastName, email, phone, sexe, age } = this.formData;
      if (!username || username.trim().length < 3) {
        this.showToast('Nom d\'utilisateur : min. 3 caractères', 'warn'); return false;
      }
      if (!firstName || !lastName) {
        this.showToast('Prénom et nom obligatoires', 'warn'); return false;
      }
      if (!sexe) { this.showToast('Veuillez sélectionner votre sexe', 'warn'); return false; }
      if (!age || age < 1 || age > 120) { this.showToast('Âge invalide', 'warn'); return false; }
      if (!email || !this.validateEmail(email)) { this.showToast('Email invalide', 'warn'); return false; }
      if (!phone) { this.showToast('Téléphone obligatoire', 'warn'); return false; }

      if (this.accountType === 'professional' && !this.formData.specialtyId) {
        this.showToast('Veuillez choisir une spécialité', 'warn'); return false;
      }
    } else if (step === 3) {
      const { password, confirmPassword, termsAccepted } = this.formData;
      if (password.length < 8) {
        this.showToast('Mot de passe : au moins 8 caractères', 'warn'); return false;
      }
      if (password !== confirmPassword) {
        this.showToast('Les mots de passe ne correspondent pas', 'warn'); return false;
      }
      if (!termsAccepted) {
        this.showToast('Acceptez les conditions d\'utilisation', 'warn'); return false;
      }
    }
    return true;
  }

  validateEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ── Photo upload ──────────────────────────────────────────────────────
  handlePhotoUpload(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.showToast('Photo trop lourde (max 5 Mo)', 'warn'); return;
    }
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.photoPreviewUrl = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ── Password ──────────────────────────────────────────────────────────
  onPasswordInput() {
    const pw = this.formData.password;
    if (!pw) {
      this.passwordStrength = 0;
      this.passwordStrengthText = '—';
      return;
    }
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^a-zA-Z0-9]/.test(pw)) s++;
    this.passwordStrength = s;
    if (s <= 1) { this.passwordStrengthText = 'Faible'; this.pwStrengthColor = '#F43F5E'; }
    else if (s <= 3) { this.passwordStrengthText = 'Moyen'; this.pwStrengthColor = '#F59E0B'; }
    else { this.passwordStrengthText = 'Fort'; this.pwStrengthColor = '#10B981'; }
  }

  togglePassword() { this.showPassword = !this.showPassword; }
  toggleConfirmPassword() { this.showConfirmPassword = !this.showConfirmPassword; }

  // ── Doctor search (Secretary) ─────────────────────────────────────────
  setupDoctorSearch() {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(query => {
        if (query.trim().length < 2) { this.doctorResults = []; return of([]); }
        this.doctorSearchLoading = true;
        return this.http.get<DoctorResult[]>(
          `${environment.apiUrl}/users/search-professionals?query=${encodeURIComponent(query)}`
        ).pipe(catchError(() => of([])));
      })
    ).subscribe(results => {
      this.doctorResults = results;
      this.doctorSearchLoading = false;
    });
  }

  onDoctorSearch() {
    this.selectedDoctor = null;
    this.searchSubject.next(this.doctorSearchQuery);
  }

  selectDoctor(doc: DoctorResult) {
    this.selectedDoctor = doc;
    this.doctorResults = [];
    this.doctorSearchQuery = '';
  }

  removeDoctor() {
    this.selectedDoctor = null;
  }

  // ── Summary helper ────────────────────────────────────────────────────
  getSelectedSpecialtyName(): string {
    const cat = this.categories.find(c => c.id === Number(this.formData.specialtyId));
    return cat ? `${cat.name} / ${cat.arabicName}` : 'Non spécifiée';
  }

  // ── Submit ────────────────────────────────────────────────────────────
  submitForm() {
    this.isLoading = true;

    const base = {
      username: this.formData.username,
      email: this.formData.email,
      firstName: this.formData.firstName,
      lastName: this.formData.lastName,
      password: this.formData.password,
      phone: this.formData.phone,
      sexe: this.formData.sexe,
      age: this.formData.age,
      photo: this.photoPreviewUrl // Base64
    };

    const onSuccess = () => { this.isLoading = false; this.currentStep = 5; };
    const onError = (msg: string) => (err: any) => {
      this.isLoading = false;
      console.error(msg, err);
      const errorMsg = err.error?.message || 'L\'inscription a échoué. Réessayez.';
      this.showToast(errorMsg, 'error');
    };

    if (this.accountType === 'patient') {
      this.authService.registerPatient(base).subscribe({
        next: onSuccess, error: onError('Patient registration failed')
      });
    } else if (this.accountType === 'professional') {
      this.authService.registerProfessional({
        ...base,
        specialtyId: this.formData.specialtyId,
        experience: this.formData.experience,
        address: this.formData.address
      }).subscribe({ next: onSuccess, error: onError('Professional registration failed') });
    } else {
      // secretary
      this.authService.registerPatient({
        ...base,
        linkedDoctorId: this.selectedDoctor?.id
      } as any).subscribe({ next: onSuccess, error: onError('Secretary registration failed') });
    }
  }

  // ── Navigation ────────────────────────────────────────────────────────
  goToLogin() { this.router.navigate(['/login']); }
  goToHome() { this.router.navigate(['/']); }

  // ── Toast ─────────────────────────────────────────────────────────────
  showToast(msg: string, type: 'success' | 'error' | 'warn' | '' = '') {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMsg = msg;
    this.toastType = type;
    this.toastVisible = true;
    this.toastTimer = setTimeout(() => { this.toastVisible = false; }, 3200);
  }
}
