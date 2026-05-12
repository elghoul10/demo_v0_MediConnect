import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProfessionalService, Professional } from '../../core/services/professional.service';
import { CategoryService, Category, SubCategory } from '../../core/services/category.service';
import { LocationService, Location as Loc } from '../../core/services/location.service';

@Component({
  selector: 'app-professionals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './professionals.component.html',
  styleUrls: ['./professionals.component.css']
})
export class ProfessionalsComponent implements OnInit {
  // Filter state
  selectedCategory: string = 'all';
  searchTerm: string = '';
  selectedGovernorate: string = '';
  selectedCity: string = '';
  maxPrice: number = 300;

  // Mobile filter panel state
  mobileFiltersOpen: boolean = false;
  activeFilterCount: number = 0;

  // CHANGE THIS: Make specialtyFilters dynamic instead of hardcoded
  specialtyFilters: { [key: string]: boolean } = {};

  // NEW: Store available specialties for current category
  availableSpecialties: SubCategory[] = [];

  availabilityFilters: { [key: string]: boolean } = {
    'today': false,
    'week': false,
    'online': false,
    'urgence': false
  };

  ratingFilters: { [key: string]: boolean } = {
    '5': false,
    '4': false,
    '3': false
  };

  professionals: Professional[] = [];
  filteredProfessionals: Professional[] = [];
  categories: Category[] = [];

  // ── Location data from DB ──
  locationTree: Loc[] = [];          // COUNTRY nodes (each has .children = GOVERNORATEs, each has .children = CITYs)
  countries: Loc[] = [];
  governorates: Loc[] = [];          // current governorates shown in dropdown
  cities: Loc[] = [];                // current cities shown in dropdown

  selectedCountry: number | '' = '';
  selectedGovId: number | '' = '';
  selectedCityId: number | '' = '';

  // String names used for filtering (derived from selected IDs)
  // NOTE: selectedGovernorate / selectedCity already declared above at line 20-21

  constructor(
    private professionalService: ProfessionalService,
    private categoryService: CategoryService,
    private locationService: LocationService
  ) { }

  ngOnInit() {
    this.loadProfessionals();
    this.loadCategories();
    this.loadLocations();
  }

  loadLocations(): void {
    this.locationService.getPublicLocations().subscribe({
      next: (data) => {
        this.locationTree = data;
        // top-level nodes are either COUNTRY or (if no countries) GOVERNORATE
        this.countries = data.filter(l => l.level === 'COUNTRY' as any);
        // If the DB only has one country (Tunisia), auto-populate governorates
        if (this.countries.length === 1) {
          this.governorates = this.countries[0].children?.filter(l => l.active) || [];
        }
      },
      error: (err) => console.error('Error loading locations:', err)
    });
  }

  loadProfessionals() {
    this.professionalService.getProfessionals(
      this.searchTerm,
      this.selectedCategory === 'all' ? undefined : this.selectedCategory
    ).subscribe({
      next: (data: Professional[]) => {
        this.professionals = data.map(p => ({
          ...p,
          imageUrl: this.professionalService.getProfilePhotoUrl(p.imageUrl),
          initials: p.initials || this.getProfessionalInitials(p.name),
          color: p.color || this.getProfessionalColor(p.name)
        }));
        this.applyLocalFilters();
      },
      error: (err: any) => console.error('Error loading professionals:', err)
    });
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.updateAvailableSpecialties(); // ← Initialize specialties
      },
      error: (err) => console.error('Error loading categories:', err)
    });
  }

  // NEW METHOD: Update available specialties based on selected category
  updateAvailableSpecialties() {
    if (this.selectedCategory === 'all') {
      // Show ALL subcategories from ALL categories
      this.availableSpecialties = this.categories.flatMap(cat => cat.subCategories || []);
    } else {
      // Show only subcategories for selected category
      const selectedCat = this.categories.find(cat => cat.name === this.selectedCategory);
      this.availableSpecialties = selectedCat?.subCategories || [];
    }

    // Rebuild specialtyFilters object dynamically
    this.specialtyFilters = {};
    this.availableSpecialties.forEach(spec => {
      this.specialtyFilters[spec.name.toLowerCase()] = false;
    });
  }

  applyLocalFilters() {
    this.filteredProfessionals = this.professionals.filter(p => {
      // 1. Governorate filter
      if (this.selectedGovernorate && !p.governorate?.toLowerCase().includes(this.selectedGovernorate.toLowerCase())) {
        return false;
      }

      // 2. City filter
      if (this.selectedCity && !p.city?.toLowerCase().includes(this.selectedCity.toLowerCase())) {
        return false;
      }

      // 3. Specialty checkboxes
      const activeSpecialties = Object.keys(this.specialtyFilters).filter(k => this.specialtyFilters[k]);
      if (activeSpecialties.length > 0) {
        const proSpecialty = p.specialty?.toLowerCase() || '';
        const match = activeSpecialties.some(s => proSpecialty.includes(s));
        if (!match) return false;
      }

      // 4. Availability checkboxes
      const activeAvail = Object.keys(this.availabilityFilters).filter(k => this.availabilityFilters[k]);
      if (activeAvail.length > 0) {
        // Simple mock logic for availability
        if (this.availabilityFilters['online'] && !p.online) return false;
        // In a real app we'd check slots
      }

      // 5. Rating checkboxes
      const activeRatings = Object.keys(this.ratingFilters).filter(k => this.ratingFilters[k]);
      if (activeRatings.length > 0) {
        const proRating = p.rating || 0;
        const match = activeRatings.some(r => proRating >= parseInt(r));
        if (!match) return false;
      }

      // 6. Price filter
      if ((p.price || 0) > this.maxPrice) return false;

      return true;
    });
    this.updateFilterBadge();
  }

  updateFilterBadge() {
    this.activeFilterCount = [
      !!this.selectedGovernorate,
      this.availabilityFilters['online'],
      this.availabilityFilters['urgence'],
      Object.values(this.ratingFilters).some(v => v),
      this.maxPrice < 300,
      Object.values(this.specialtyFilters).some(v => v),
    ].filter(Boolean).length;
  }



  clearSpecialties() {
    Object.keys(this.specialtyFilters).forEach(k => this.specialtyFilters[k] = false);
    this.applyLocalFilters();
  }

  openMobileFilters() {
    this.mobileFiltersOpen = true;
    document.body.style.overflow = 'hidden';
  }

  closeMobileFilters() {
    this.mobileFiltersOpen = false;
    document.body.style.overflow = '';
  }

  selectCategory(categoryName: string) {
    this.selectedCategory = categoryName;
    this.updateAvailableSpecialties();
    this.loadProfessionals();
  }

  onSearch() {
    this.loadProfessionals();
  }

  onCountryChange(): void {
    this.selectedGovId = '';
    this.selectedCityId = '';
    this.selectedGovernorate = '';
    this.selectedCity = '';
    this.cities = [];
    if (this.selectedCountry !== '') {
      const country = this.countries.find(c => c.id === Number(this.selectedCountry));
      this.governorates = country?.children?.filter(l => l.active) || [];
    } else {
      // If only one country exists, always show its governorates
      if (this.countries.length === 1) {
        this.governorates = this.countries[0].children?.filter(l => l.active) || [];
      } else {
        this.governorates = [];
      }
    }
    this.applyLocalFilters();
  }

  onGovernorateChange(): void {
    this.selectedCityId = '';
    this.selectedCity = '';
    this.cities = [];
    if (this.selectedGovId !== '') {
      const gov = this.governorates.find(g => g.id === Number(this.selectedGovId));
      this.selectedGovernorate = gov?.name || '';
      this.cities = gov?.children?.filter(l => l.active) || [];
    } else {
      this.selectedGovernorate = '';
    }
    this.applyLocalFilters();
  }

  onCityChange(): void {
    if (this.selectedCityId !== '') {
      const city = this.cities.find(c => c.id === Number(this.selectedCityId));
      this.selectedCity = city?.name || '';
    } else {
      this.selectedCity = '';
    }
    this.applyLocalFilters();
  }

  resetFilters() {
    this.searchTerm = '';
    this.selectedCategory = 'all';
    this.selectedCountry = '';
    this.selectedGovId = '';
    this.selectedCityId = '';
    this.selectedGovernorate = '';
    this.selectedCity = '';
    this.cities = [];
    // Re-init governorates if single country
    if (this.countries.length === 1) {
      this.governorates = this.countries[0].children?.filter(l => l.active) || [];
    }
    this.maxPrice = 300;
    this.updateAvailableSpecialties();
    Object.keys(this.availabilityFilters).forEach(k => this.availabilityFilters[k] = false);
    Object.keys(this.ratingFilters).forEach(k => this.ratingFilters[k] = false);
    this.loadProfessionals();
  }

  clearLocation(): void {
    this.selectedCountry = '';
    this.selectedGovId = '';
    this.selectedCityId = '';
    this.selectedGovernorate = '';
    this.selectedCity = '';
    this.cities = [];
    if (this.countries.length === 1) {
      this.governorates = this.countries[0].children?.filter(l => l.active) || [];
    } else {
      this.governorates = [];
    }
    this.applyLocalFilters();
  }

  getProfessionalInitials(name: string): string {
    if (!name) return '??';
    const parts = name.split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  }

  getProfessionalColor(name: string): string {
    const colors = ['#0EA5E9', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  getIconForCategory(name: string): string {
    const icons: { [key: string]: string } = {
      'Médecin': '👨‍⚕️',
      'Dentiste': '🦷',
      'Pharmacy': '💊',
      'Pharmacie': '💊',
      'Clinique': '🏥',
      'Laboratoire': '🔬',
      'Vétérinaire': '🐾'
    };
    return icons[name] || '⚕️';
  }

  translateCategory(name: string): string {
    const ar: { [key: string]: string } = {
      'Médecin': 'طبيب',
      'Dentiste': 'طبيب أسنان',
      'Pharmacie': 'صيدلية',
      'Clinique': 'عيادة',
      'Laboratoire': 'مختبر',
      'Vétérinaire': 'طبيب بيطري'
    };
    return ar[name] || 'طبي';
  }
}
