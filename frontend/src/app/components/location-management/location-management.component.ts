import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LocationService, Location, LocationLevel } from '../../core/services/location.service';

@Component({
  selector: 'app-location-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './location-management.component.html',
  styleUrls: ['./location-management.component.css']
})
export class LocationManagementComponent implements OnInit {
  LocationLevel = LocationLevel; // Expose enum to template
  locations: Location[] = [];
  stats = { countries: 0, governorates: 0, cities: 0 };

  // Modal state
  showModal = false;
  modalMode: 'add' | 'edit' | 'delete' = 'add';
  modalLevel: LocationLevel = LocationLevel.COUNTRY;
  currentItem: Partial<Location> = {};
  parentItem?: Location;

  constructor(private locationService: LocationService) { }

  ngOnInit(): void {
    this.loadLocations();
  }

  loadLocations(): void {
    this.locationService.getLocations().subscribe({
      next: (data) => {
        this.locations = data;
        this.calculateStats();
      },
      error: (err) => console.error('Error loading locations:', err)
    });
  }

  calculateStats(): void {
    let gouvCount = 0;
    let cityCount = 0;
    this.locations.forEach(country => {
      gouvCount += country.children?.length || 0;
      country.children?.forEach(gouv => {
        cityCount += gouv.children?.length || 0;
      });
    });
    this.stats = {
      countries: this.locations.length,
      governorates: gouvCount,
      cities: cityCount
    };
  }

  openModal(mode: 'add' | 'edit' | 'delete', levelStr: string, item?: Location, parent?: Location): void {
    const level = levelStr as LocationLevel;
    this.modalMode = mode;
    this.modalLevel = level;
    this.parentItem = parent;

    if (mode === 'edit') {
      this.currentItem = { ...item };
    } else if (mode === 'delete') {
      this.currentItem = item || {};
    } else {
      this.currentItem = { name: '', arabicName: '', active: true, level };
    }

    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.currentItem = {};
    this.parentItem = undefined;
  }

  saveLocation(): void {
    if (this.modalMode === 'add') {
      if (this.modalLevel === LocationLevel.COUNTRY) {
        this.locationService.createCountry(this.currentItem).subscribe(() => this.onSuccess());
      } else {
        this.locationService.createChild(this.parentItem!.id, this.currentItem).subscribe(() => this.onSuccess());
      }
    } else if (this.modalMode === 'edit') {
      this.locationService.updateLocation(this.currentItem.id!, this.currentItem).subscribe(() => this.onSuccess());
    }
  }

  confirmDelete(): void {
    this.locationService.deleteLocation(this.currentItem.id!).subscribe(() => this.onSuccess());
  }

  onSuccess(): void {
    this.loadLocations();
    this.closeModal();
  }

  toggleActive(item: Location): void {
    const updated = { ...item, active: !item.active };
    this.locationService.updateLocation(item.id, updated).subscribe({
      next: () => this.loadLocations(),
      error: (err) => console.error('Error toggling active state:', err)
    });
  }

  getLocationLabel(level: LocationLevel): string {
    switch (level) {
      case LocationLevel.COUNTRY: return '🌍 Pays';
      case LocationLevel.GOVERNORATE: return '🏛️ Gouvernorat';
      case LocationLevel.CITY: return '🏙️ Ville / Délégation';
      default: return 'Lieu';
    }
  }
}
