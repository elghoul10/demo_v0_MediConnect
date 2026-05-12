package gul.dev.demo.controller;

import gul.dev.demo.entity.*;
import gul.dev.demo.repository.PatientRepository;
import gul.dev.demo.service.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/medical")
@RequiredArgsConstructor
@Tag(name = "Medical Management", description = "Endpoints for professional medical tracking (Patients, Consultations, Files)")
@SecurityRequirement(name = "Keycloak")
public class PatientController {

    private final PatientService patientService;
    private final ConsultationService consultationService;
    private final MedicalFileService medicalFileService;
    private final ProfessionalService professionalService;
    private final MedicationService medicationService;
    private final PatientRepository patientRepository;

    private Professional getProfessional(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null) {
            throw new RuntimeException("Logged in user is not a registered professional");
        }
        return prof;
    }

    private final KeycloakAdminService keycloakAdminService;

    // --- Patient Management ---

    @GetMapping("/patients")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get all patients for the professional")
    public List<Patient> getPatients(JwtAuthenticationToken auth, @RequestParam(required = false) String query) {
        Professional prof = getProfessional(auth);
        if (query != null && !query.isEmpty()) {
            return patientService.searchPatients(prof.getId(), query);
        }
        return patientService.getPatientsByProfessional(prof.getId());
    }

    @GetMapping("/patients/alerts")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get chronic patients who need a follow-up")
    public List<Patient> getAlerts(JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        return patientService.getChronicPatientsAlert(prof.getId(), 3); // 3 months threshold
    }

    @PostMapping("/patients")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Create a new patient record")
    public Patient createPatient(@RequestBody Patient patient, JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        patient.setProfessional(prof);
        return patientService.createPatient(patient);
    }

    @PostMapping("/patients/from-appointment/{appointmentId}")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Transfer a patient from a past appointment to the professional's patient list")
    public ResponseEntity<Patient> addPatientFromAppointment(
            @PathVariable Long appointmentId,
            JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        try {
            Patient newPatient = patientService.addPatientFromAppointment(appointmentId, prof);
            return ResponseEntity.ok(newPatient);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/patients/{id}")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public Patient getPatient(@PathVariable Long id) {
        return patientService.getById(id);
    }

    @PatchMapping("/patients/{id}/status")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Update patient status")
    public Patient updatePatientStatus(@PathVariable Long id, @RequestBody Map<String, String> statusUpdate) {
        String statusStr = statusUpdate.get("status");
        PatientStatus status = PatientStatus.valueOf(statusStr);
        return patientService.updatePatientStatus(id, status);
    }

    @PostMapping("/patients/add-by-user/{userId}")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Import a user as a patient")
    public Patient addPatientByUserId(@PathVariable String userId, JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        return patientService.addPatientByUserId(userId, prof);
    }

    // --- Consultation Management ---

    @GetMapping("/patients/{id}/consultations")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public List<Consultation> getConsultations(@PathVariable Long id, JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        return consultationService.getConsultationsByProfessionalAndPatient(prof.getId(), id);
    }

    @PostMapping("/patients/{id}/consultations")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public Consultation createConsultation(@PathVariable Long id, @RequestBody Consultation consultation,
            JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        Patient patient = patientService.getById(id);

        consultation.setPatient(patient);
        consultation.setProfessional(prof);
        return consultationService.createConsultation(consultation);
    }

    @PostMapping("/consultations/{id}/duplicate")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public Consultation duplicateConsultation(@PathVariable Long id) {
        return consultationService.duplicateConsultation(id);
    }

    // --- Medical File Management ---

    @GetMapping("/patients/{id}/files")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public List<MedicalFile> getFiles(@PathVariable Long id, JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        return medicalFileService.getFilesByProfessionalAndPatient(prof.getId(), id);
    }

    @PostMapping("/patients/{id}/files")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    public MedicalFile uploadFile(@PathVariable Long id, @RequestBody MedicalFile file, JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        Patient patient = patientService.getById(id);

        file.setPatient(patient);
        file.setProfessional(prof);
        return medicalFileService.saveFile(file);
    }

    // --- Medication Management ---

    @GetMapping("/patients/{id}/medications")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get all medications for a patient")
    public List<gul.dev.demo.entity.Medication> getMedications(
            @PathVariable Long id,
            JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        return medicationService.getMedicationsByProfessional(id, prof.getId());
    }

    @PostMapping("/patients/{id}/medications")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Add a medication to a patient's dossier")
    public gul.dev.demo.entity.Medication addMedication(
            @PathVariable Long id,
            @RequestBody gul.dev.demo.entity.Medication medication,
            JwtAuthenticationToken auth) {
        Professional prof = getProfessional(auth);
        Patient patient = patientService.getById(id);
        medication.setPatient(patient);
        medication.setProfessional(prof);
        return medicationService.saveMedication(medication);
    }

    @PatchMapping("/medications/{id}/toggle")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Toggle active status of a medication")
    public gul.dev.demo.entity.Medication toggleMedication(@PathVariable Long id) {
        return medicationService.toggleActive(id);
    }

    @DeleteMapping("/medications/{id}")
    @PreAuthorize("hasRole('ROLE_PROFESSIONAL')")
    @Operation(summary = "Delete a medication")
    public ResponseEntity<Void> deleteMedication(@PathVariable Long id) {
        medicationService.deleteMedication(id);
        return ResponseEntity.noContent().build();
    }

    // ─── PATIENT SELF-PROFILE ────────────────────────────────────────────
    /**
     * GET /api/medical/my-profile
     * Returns the authenticated patient's own profile data from the patients table.
     * Used to pre-fill the booking form (phone, sexe/gender, age, photo).
     * No role restriction — any authenticated user can access their own record.
     */
    @GetMapping("/my-profile")
    @Operation(summary = "Get logged-in patient profile data (phone, gender, age, photo)")
    public ResponseEntity<Map<String, Object>> getMyPatientProfile(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();

        // Look up the patient record linked to this Keycloak user
        java.util.Optional<Patient> optionalPatient = patientRepository.findByPatientId(userId);

        if (optionalPatient.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Patient patient = optionalPatient.get();
        Map<String, Object> profile = new java.util.HashMap<>();

        // Basic fields - Return null if blank so frontend knows to fall back
        profile.put("firstName",
                (patient.getFirstName() != null && !patient.getFirstName().isBlank()) ? patient.getFirstName() : null);
        profile.put("lastName",
                (patient.getLastName() != null && !patient.getLastName().isBlank()) ? patient.getLastName() : null);
        profile.put("email", (patient.getEmail() != null && !patient.getEmail().isBlank()) ? patient.getEmail() : null);
        profile.put("phone", (patient.getPhone() != null && !patient.getPhone().isBlank()) ? patient.getPhone() : null);
        profile.put("sexe",
                (patient.getGender() != null && !patient.getGender().isBlank()) ? patient.getGender() : null);
        profile.put("age", patient.getAge());

        // Photo — prefer photoUrl string, then fall back to base64-encoded blob
        if (patient.getPhotoUrl() != null && !patient.getPhotoUrl().isBlank()) {
            profile.put("photoUrl", patient.getPhotoUrl());
        } else if (patient.getPhoto() != null && patient.getPhoto().length > 0) {
            String b64 = java.util.Base64.getEncoder().encodeToString(patient.getPhoto());
            profile.put("photoUrl", "data:image/jpeg;base64," + b64);
        } else {
            profile.put("photoUrl", null);
        }

        return ResponseEntity.ok(profile);
    }
}
