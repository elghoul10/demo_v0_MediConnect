package gul.dev.demo.controller;

import gul.dev.demo.dto.CreateUserRequest;
import gul.dev.demo.dto.RegisterProfessionalRequest;
import gul.dev.demo.entity.Patient;
import gul.dev.demo.entity.ProfessionalRequest;
import gul.dev.demo.repository.PatientRepository;
import gul.dev.demo.repository.ProfessionalRequestRepository;
import gul.dev.demo.service.KeycloakAdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Public endpoints for registration")
public class AuthController {

    private final KeycloakAdminService keycloakAdminService;
    private final ProfessionalRequestRepository professionalRequestRepository;
    private final PatientRepository patientRepository;

    @PostMapping("/register/patient")
    @Operation(summary = "Register a new patient")
    public ResponseEntity<Map<String, String>> registerPatient(@Valid @RequestBody CreateUserRequest request) {
        // Create user in Keycloak
        String userId = keycloakAdminService.createUser(request);

        // Assign ROLE_PATIENT
        keycloakAdminService.updateUserRoles(userId, Collections.singletonList("ROLE_PATIENT"));

        // Create Patient profile in SQL
        Patient patient = Patient.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .gender(request.getSexe())
                .age(request.getAge())
                .patientId(userId) // Link to Keycloak
                .status(gul.dev.demo.entity.PatientStatus.NOUVEAU)
                .build();

        // Handle Photo if present
        if (request.getPhoto() != null && request.getPhoto().contains(",")) {
            try {
                String base64Image = request.getPhoto().split(",")[1];
                byte[] photoBytes = Base64.getDecoder().decode(base64Image);
                patient.setPhoto(photoBytes);
            } catch (Exception e) {
                // Ignore photo error
            }
        }

        patientRepository.save(patient);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Patient registered successfully");
        response.put("userId", userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/register/professional")
    @Operation(summary = "Submit a professional registration request")
    public ResponseEntity<Map<String, String>> registerProfessional(
            @Valid @RequestBody RegisterProfessionalRequest request) {

        byte[] photoBytes = null;
        if (request.getPhoto() != null && request.getPhoto().contains(",")) {
            try {
                String base64Image = request.getPhoto().split(",")[1];
                photoBytes = Base64.getDecoder().decode(base64Image);
            } catch (Exception e) {
            }
        }

        // Clean up old requests if they are not PENDING
        java.util.Optional<ProfessionalRequest> existingEmailReq = professionalRequestRepository
                .findByEmail(request.getEmail());
        if (existingEmailReq.isPresent()) {
            if (existingEmailReq.get().getStatus() == ProfessionalRequest.RequestStatus.PENDING) {
                Map<String, String> error = new HashMap<>();
                error.put("message", "Une demande avec cet email existe déjà et est en cours d'examen.");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
            }
            professionalRequestRepository.delete(existingEmailReq.get());
        }

        java.util.Optional<ProfessionalRequest> existingUsernameReq = professionalRequestRepository
                .findByUsername(request.getUsername());
        if (existingUsernameReq.isPresent()) {
            if (existingUsernameReq.get().getStatus() == ProfessionalRequest.RequestStatus.PENDING) {
                Map<String, String> error = new HashMap<>();
                error.put("message", "Ce nom d'utilisateur est déjà utilisé dans une demande en cours.");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
            }
            professionalRequestRepository.delete(existingUsernameReq.get());
        }

        ProfessionalRequest signupRequest = ProfessionalRequest.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .phone(request.getPhone())
                .password(request.getPassword())
                .specialtyId(request.getSpecialtyId())
                .experience(request.getExperience())
                .age(request.getAge())
                .gender(request.getSexe())
                .address(request.getAddress())
                .photo(photoBytes)
                .status(ProfessionalRequest.RequestStatus.PENDING)
                .build();

        professionalRequestRepository.save(signupRequest);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Professional registration request submitted and pending admin approval");

        return ResponseEntity.ok(response);
    }
}
