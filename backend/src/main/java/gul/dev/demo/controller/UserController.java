package gul.dev.demo.controller;

import gul.dev.demo.dto.UserDTO;
import gul.dev.demo.entity.Patient;
import gul.dev.demo.repository.PatientRepository;
import gul.dev.demo.service.KeycloakAdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User Search", description = "Endpoints for finding existing patients by account")
public class UserController {

    private final KeycloakAdminService keycloakAdminService;
    private final PatientRepository patientRepository;

    @GetMapping("/search")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Search users by username for patient import")
    public ResponseEntity<UserDTO> searchByUsername(@RequestParam String username) {
        List<UserDTO> results = keycloakAdminService.getAllUsers().stream()
                .filter(u -> u.getUsername().equalsIgnoreCase(username))
                .toList();

        if (results.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(results.get(0));
    }

    @GetMapping("/profile")
    @Operation(summary = "Get current user profile details (enriched with Patient DB data)")
    public ResponseEntity<UserDTO> getProfile(
            org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken auth) {

        String userId = auth.getToken().getSubject();

        // Get base data from Keycloak
        UserDTO user = keycloakAdminService.getUserById(userId);

        // Enrich with Patient table data (phone, gender/sexe, age, photo)
        Optional<Patient> patientOpt = patientRepository.findByPatientId(userId);
        if (patientOpt.isPresent()) {
            Patient patient = patientOpt.get();

            // Override/enrich with DB-stored data
            if (patient.getPhone() != null && !patient.getPhone().isBlank()) {
                user.setPhone(patient.getPhone());
            }
            if (patient.getGender() != null && !patient.getGender().isBlank()) {
                user.setSexe(patient.getGender());
            }
            if (patient.getAge() != null) {
                user.setAge(patient.getAge());
            }

            // Build photoUrl from stored bytes if no URL is already set
            if (user.getPhotoUrl() == null || user.getPhotoUrl().isBlank()) {
                if (patient.getPhotoUrl() != null && !patient.getPhotoUrl().isBlank()) {
                    user.setPhotoUrl(patient.getPhotoUrl());
                } else if (patient.getPhoto() != null && patient.getPhoto().length > 0) {
                    // Return as base64 data-url so the frontend can display it directly
                    String base64 = Base64.getEncoder().encodeToString(patient.getPhoto());
                    user.setPhotoUrl("data:image/jpeg;base64," + base64);
                }
            }
        }

        return ResponseEntity.ok(user);
    }
}
