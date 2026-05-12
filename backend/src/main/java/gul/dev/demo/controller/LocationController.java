package gul.dev.demo.controller;

import gul.dev.demo.entity.Location;
import gul.dev.demo.service.LocationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/locations")
@RequiredArgsConstructor
@Tag(name = "Location Management", description = "Endpoints for managing countries, governorates and cities")
public class LocationController {

    private final LocationService locationService;

    @GetMapping
    @Operation(summary = "Get all locations (hierarchical)")
    public ResponseEntity<List<Location>> getAllLocations() {
        return ResponseEntity.ok(locationService.getAllLocations());
    }

    @PostMapping
    @Operation(summary = "Create a new country")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Location> createCountry(@RequestBody Location location) {
        location.setLevel(Location.LocationLevel.COUNTRY);
        return ResponseEntity.ok(locationService.saveLocation(location));
    }

    @PostMapping("/{parentId}/children")
    @Operation(summary = "Create a child location (Gouv or City)")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Location> createChild(@PathVariable Long parentId, @RequestBody Location child) {
        return ResponseEntity.ok(locationService.createChild(parentId, child));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a location")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Location> updateLocation(@PathVariable Long id, @RequestBody Location location) {
        Location existing = locationService.getLocationById(id);
        existing.setName(location.getName());
        existing.setArabicName(location.getArabicName());
        existing.setActive(location.isActive());
        return ResponseEntity.ok(locationService.saveLocation(existing));
    }

    @PutMapping("/reorder")
    @Operation(summary = "Reorder locations")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Void> reorderLocations(@RequestBody List<Long> ids) {
        locationService.reorderLocations(ids);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a location")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteLocation(@PathVariable Long id) {
        locationService.deleteLocation(id);
        return ResponseEntity.noContent().build();
    }
}
