import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfessionalService, Professional } from '../../core/services/professional.service';
import { CategoryService } from '../../core/services/category.service';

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

interface Shift {
    start: string;
    end: string;
}

interface DaySchedule {
    dayName: string;
    enabled: boolean;
    shifts: Shift[];
}

@Component({
    selector: 'app-profile-management',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './profile-management.component.html',
    styleUrls: ['./profile-management.component.css', './profile-gallery.component.css']
})
export class ProfileManagementComponent implements OnInit {
    profile: Professional = {
        name: '',
        title: '',
        specialty: '',
        city: '',
        active: true,
        about: '',
        services: '',
        education: '',
        location: '',
        workingHours: '',
        priceInfo: '',
        averageDuration: 30,
        availability: 'Lun - Sam',
        allowAllPatientMessages: false
    };

    messagingSettingsLoading = false;

    categories: any[] = [];
    subCategories: any[] = [];
    galleryImageIds: number[] = [];
    isLoading = true;
    isSaving = false;
    saveSuccess = false;

    // Map properties
    private map: any;
    private marker: any;

    // Structured Data for UI
    serviceList: Service[] = [];
    educationList: EducationEntry[] = [];
    schedule: DaySchedule[] = [
        { dayName: 'Lundi', enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
        { dayName: 'Mardi', enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
        { dayName: 'Mercredi', enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
        { dayName: 'Jeudi', enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
        { dayName: 'Vendredi', enabled: true, shifts: [{ start: '09:00', end: '18:00' }] },
        { dayName: 'Samedi', enabled: true, shifts: [{ start: '09:00', end: '13:00' }] },
        { dayName: 'Dimanche', enabled: false, shifts: [] }
    ];

    availableIcons = ['🩺', '📊', '❤️', '🔍', '💊', '🩹', '🧪', '🦴', '🧠', '🦷'];

    constructor(
        private professionalService: ProfessionalService,
        private categoryService: CategoryService
    ) { }

    ngOnInit() {
        this.loadProfile();
        this.loadCategories();
    }

    loadProfile() {
        this.isLoading = true;
        this.professionalService.getMyProfile().subscribe({
            next: (data) => {
                if (data) {
                    this.profile = { ...this.profile, ...data };

                    // Parse Structured Data
                    if (this.profile.services) {
                        try {
                            const parsed = JSON.parse(this.profile.services);
                            if (Array.isArray(parsed)) this.serviceList = parsed;
                        } catch (e) {
                            this.serviceList = [{ name: 'Prestation', price: this.profile.priceInfo || '', icon: '🩺' }];
                        }
                    }

                    if (this.profile.education) {
                        try {
                            const parsed = JSON.parse(this.profile.education);
                            if (Array.isArray(parsed)) this.educationList = parsed;
                        } catch (e) {
                            this.educationList = [{ period: '', title: 'Formations', description: this.profile.education }];
                        }
                    }

                    if (this.profile.workingHours) {
                        try {
                            const parsed = JSON.parse(this.profile.workingHours);
                            if (Array.isArray(parsed)) this.schedule = parsed;
                        } catch (e) { }
                    }

                    if (this.profile.category) {
                        this.onCategoryChange();
                    }

                    this.loadGallery();

                    // Initialize Map after small delay
                    setTimeout(() => this.initMap(), 500);
                }
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Error loading profile:', err);
                this.isLoading = false;
            }
        });
    }

    loadGallery() {
        this.professionalService.getMyGallery().subscribe({
            next: (data) => this.galleryImageIds = data || [],
            error: (err) => console.error('Error loading gallery:', err)
        });
    }

    triggerGalleryUpload() {
        const fileInput = document.getElementById('gallery-upload-input');
        if (fileInput) fileInput.click();
    }

    onGalleryFilesSelected(event: any) {
        const files: FileList = event.target.files;
        if (files && files.length > 0) {
            this.isSaving = true;
            this.professionalService.uploadGallery(files).subscribe({
                next: () => {
                    this.loadGallery();
                    this.isSaving = false;
                    alert('Images ajoutées à la galerie !');
                },
                error: (err) => {
                    console.error('Error uploading gallery images:', err);
                    this.isSaving = false;
                    alert('Erreur lors de l\'upload de la galerie.');
                }
            });
        }
    }

    deleteGalleryImage(id: number) {
        if (confirm('Voulez-vous vraiment supprimer cette image de la galerie ?')) {
            this.professionalService.deleteFromGallery(id).subscribe({
                next: () => {
                    this.galleryImageIds = this.galleryImageIds.filter(itemId => itemId !== id);
                    alert('Image supprimée !');
                },
                error: (err) => console.error('Error deleting gallery image:', err)
            });
        }
    }

    getGalleryImageUrl(id: number): string {
        return this.professionalService.getGalleryImageUrl(id);
    }

    loadCategories() {
        this.categoryService.getCategories().subscribe(data => {
            this.categories = data;
        });
    }

    onCategoryChange() {
        if (this.profile.category) {
            const selectedCat = this.categories.find(c => c.id === this.profile.category?.id);
            this.subCategories = selectedCat ? selectedCat.subCategories : [];
        } else {
            this.subCategories = [];
        }
    }

    saveProfile() {
        this.isSaving = true;
        this.saveSuccess = false;

        // Serialize Structured Data
        this.profile.services = JSON.stringify(this.serviceList);
        this.profile.education = JSON.stringify(this.educationList);
        this.profile.workingHours = JSON.stringify(this.schedule);

        this.professionalService.updateMyProfile(this.profile).subscribe({
            next: (data) => {
                this.profile = data;
                this.isSaving = false;
                this.saveSuccess = true;
                setTimeout(() => this.saveSuccess = false, 3000);
            },
            error: (err) => {
                console.error('Error saving profile:', err);
                this.isSaving = false;
                alert('Erreur lors de la sauvegarde du profil.');
            }
        });
    }

    onMessagingSettingsChange() {
        this.messagingSettingsLoading = true;
        this.professionalService.updateMessagingSettings(this.profile.allowAllPatientMessages || false).subscribe({
            next: () => {
                this.messagingSettingsLoading = false;
                this.saveSuccess = true;
                setTimeout(() => this.saveSuccess = false, 3000);
            },
            error: (err) => {
                console.error('Error updating messaging settings:', err);
                this.messagingSettingsLoading = false;
                alert('Erreur lors de la mise à jour des paramètres de messagerie.');
            }
        });
    }

    addService() {
        this.serviceList.push({ name: '', price: '', icon: '🩺' });
    }

    removeService(index: number) {
        this.serviceList.splice(index, 1);
    }

    addEducation() {
        this.educationList.push({ period: '', title: '', description: '' });
    }

    removeEducation(index: number) {
        this.educationList.splice(index, 1);
    }

    addShift(dayIndex: number) {
        this.schedule[dayIndex].shifts.push({ start: '09:00', end: '12:00' });
    }

    removeShift(dayIndex: number, shiftIndex: number) {
        this.schedule[dayIndex].shifts.splice(shiftIndex, 1);
    }

    onImageSelected(event: any) {
        // Trigger the hidden file input
        const fileInput = document.getElementById('profile-photo-input');
        if (fileInput) fileInput.click();
    }

    onFileSelected(event: any) {
        const file = event.target.files[0];
        if (file) {
            this.isSaving = true;
            this.professionalService.uploadPhoto(file).subscribe({
                next: (data) => {
                    this.profile = { ...this.profile, ...data };
                    this.isSaving = false;
                    alert('Photo de profil mise à jour !');
                    this.loadProfile();
                },
                error: (err) => {
                    console.error('Error uploading photo:', err);
                    this.isSaving = false;
                    alert('Erreur lors de l\'upload de la photo.');
                }
            });
        }
    }

    private initMap(retry = true) {
        if (typeof L === 'undefined') return;

        const mapElement = document.getElementById('profile-map');
        if (!mapElement) {
            if (retry) setTimeout(() => this.initMap(false), 1000);
            return;
        }

        const defaultLat = this.profile.latitude || 36.8065;
        const defaultLng = this.profile.longitude || 10.1787;

        if (this.map) this.map.remove();

        try {
            this.map = L.map('profile-map').setView([defaultLat, defaultLng], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(this.map);
            this.marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(this.map);

            this.marker.on('dragend', () => {
                const pos = this.marker.getLatLng();
                this.profile.latitude = pos.lat;
                this.profile.longitude = pos.lng;
            });

            this.map.on('click', (e: any) => {
                this.marker.setLatLng(e.latlng);
                this.profile.latitude = e.latlng.lat;
                this.profile.longitude = e.latlng.lng;
            });
        } catch (err) { }
    }

    getProfilePhotoUrl(): string | undefined {
        return this.professionalService.getProfilePhotoUrl(this.profile.imageUrl);
    }

    getInitials(): string {
        const name = this.profile.name || 'Votre Nom';
        const parts = name.split(' ');
        if (parts.length >= 2) {
            return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    }
}
