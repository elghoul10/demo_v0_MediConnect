package gul.dev.demo.controller;

import gul.dev.demo.dto.AppointmentResponse;
import gul.dev.demo.entity.Appointment;
import gul.dev.demo.entity.AppointmentStatus;
import gul.dev.demo.entity.Professional;
import gul.dev.demo.service.AppointmentService;
import gul.dev.demo.service.ProfessionalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Appointment Management", description = "Endpoints for booking and managing appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final ProfessionalService professionalService;

    // Authenticated endpoints
    @PostMapping("/api/appointments")
    @PreAuthorize("hasAnyAuthority('ROLE_USER', 'ROLE_PATIENT')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Patient: Book a new appointment (linked to account)")
    public ResponseEntity<AppointmentResponse> bookPatientAppointment(
            @RequestBody Appointment appointment,
            JwtAuthenticationToken auth) {
        // Extract professional ID and fetch the full entity
        if (appointment.getProfessional() != null && appointment.getProfessional().getId() != null) {
            Professional professional = professionalService.findById(appointment.getProfessional().getId());
            if (professional == null) {
                return ResponseEntity.badRequest().build();
            }
            appointment.setProfessional(professional);
        }

        appointment.setPatientId(auth.getToken().getSubject());
        Appointment result = appointmentService.createAppointment(appointment);

        // Check if added to waitlist (result is null)
        if (result == null || result.getStatus() == AppointmentStatus.WAITLIST) {
            AppointmentResponse response = AppointmentResponse.builder()
                    .addedToWaitlist(true)
                    .message("Le créneau demandé est déjà occupé. Vous avez été ajouté à la liste d'attente.")
                    .build();
            return ResponseEntity.status(202).body(response); // 202 Accepted
        }

        // Appointment created successfully
        AppointmentResponse response = AppointmentResponse.builder()
                .appointment(result)
                .addedToWaitlist(false)
                .message("Rendez-vous créé avec succès.")
                .build();
        return ResponseEntity.ok(response);
    }

    // Public endpoints
    @PostMapping("/api/public/appointments")
    @Operation(summary = "Client: Book a new appointment")
    public ResponseEntity<AppointmentResponse> bookAppointment(
            @RequestBody Appointment appointment,
            JwtAuthenticationToken auth) {
        // Extract professional ID and fetch the full entity
        if (appointment.getProfessional() != null && appointment.getProfessional().getId() != null) {
            Professional professional = professionalService.findById(appointment.getProfessional().getId());
            if (professional == null) {
                return ResponseEntity.badRequest().build();
            }
            appointment.setProfessional(professional);
        }

        // If user is authenticated, link the appointment to them
        if (auth != null) {
            appointment.setPatientId(auth.getToken().getSubject());
        }

        Appointment result = appointmentService.createAppointment(appointment);

        // Check if added to waitlist (result is null)
        if (result == null || result.getStatus() == AppointmentStatus.WAITLIST) {
            AppointmentResponse response = AppointmentResponse.builder()
                    .addedToWaitlist(true)
                    .message("Le créneau demandé est déjà occupé. Vous avez été ajouté à la liste d'attente.")
                    .build();
            return ResponseEntity.status(202).body(response); // 202 Accepted
        }

        // Appointment created successfully
        AppointmentResponse response = AppointmentResponse.builder()
                .appointment(result)
                .addedToWaitlist(false)
                .message("Rendez-vous créé avec succès.")
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/public/appointments/busy-slots")
    @Operation(summary = "Client: Get busy slots for a professional on a specific date")
    public ResponseEntity<List<gul.dev.demo.dto.SlotInfoDTO>> getBusySlots(
            @RequestParam Long professionalId,
            @RequestParam String date) {
        LocalDate localDate = LocalDate.parse(date);
        return ResponseEntity.ok(appointmentService.getBusySlots(professionalId, localDate));
    }

    // Patient endpoints (Authenticated)
    @GetMapping("/api/appointments/patient/me")
    @PreAuthorize("hasAnyAuthority('ROLE_USER', 'ROLE_PATIENT')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Patient: Get my appointments")
    public ResponseEntity<List<Appointment>> getMyPatientAppointments(JwtAuthenticationToken auth) {
        String patientId = auth.getToken().getSubject();
        return ResponseEntity.ok(appointmentService.getPatientAppointments(patientId));
    }

    // Professional endpoints (Authenticated)
    @GetMapping("/api/appointments/me")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Get my appointments")
    public ResponseEntity<List<Appointment>> getMyAppointments(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(appointmentService.getProfessionalAppointments(prof.getId()));
    }

    @PatchMapping("/api/appointments/{id}/status")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Update appointment status")
    public ResponseEntity<Appointment> updateStatus(
            @PathVariable Long id,
            @RequestParam AppointmentStatus status) {
        return ResponseEntity.ok(appointmentService.updateStatus(id, status));
    }

    @PutMapping("/api/appointments/{id}")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Update/Reschedule appointment")
    public ResponseEntity<Appointment> updateAppointment(
            @PathVariable Long id,
            @RequestBody Appointment appointment) {
        return ResponseEntity.ok(appointmentService.updateAppointment(id, appointment));
    }

    @PostMapping("/api/appointments/me")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Create a manual appointment")
    public ResponseEntity<Appointment> createManualAppointment(
            JwtAuthenticationToken auth,
            @RequestBody Appointment appointment) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();

        appointment.setProfessional(prof);
        return ResponseEntity.ok(appointmentService.createAppointment(appointment));
    }

    // --- Blockage Endpoints ---
    @GetMapping("/api/appointments/blockages")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Get my blockages (pauses, conges)")
    public ResponseEntity<List<gul.dev.demo.entity.ProfessionalBlockage>> getMyBlockages(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(appointmentService.getProfessionalBlockages(prof.getId()));
    }

    @PostMapping("/api/appointments/blockages")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Professional: Create a blockage")
    public ResponseEntity<gul.dev.demo.entity.ProfessionalBlockage> createBlockage(
            JwtAuthenticationToken auth,
            @RequestBody gul.dev.demo.entity.ProfessionalBlockage blockage) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();
        blockage.setProfessional(prof);
        return ResponseEntity.ok(appointmentService.createBlockage(blockage));
    }

    @DeleteMapping("/api/appointments/blockages/{id}")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @SecurityRequirement(name = "Keycloak")
    public ResponseEntity<Void> deleteBlockage(@PathVariable Long id) {
        appointmentService.deleteBlockage(id);
        return ResponseEntity.noContent().build();
    }

    // --- Waitlist Endpoints ---
    @PostMapping("/api/public/appointments/waitlist")
    @Operation(summary = "Patient: Join a waiting list")
    public ResponseEntity<gul.dev.demo.entity.WaitlistEntry> joinWaitlist(
            @RequestBody gul.dev.demo.entity.WaitlistEntry entry,
            JwtAuthenticationToken auth) {
        if (auth != null) {
            entry.setPatientId(auth.getToken().getSubject());
        }
        return ResponseEntity.ok(appointmentService.joinWaitlist(entry));
    }

    @GetMapping("/api/appointments/waitlist")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Professional: Get waitlist entries")
    public ResponseEntity<List<gul.dev.demo.entity.WaitlistEntry>> getWaitlist(
            JwtAuthenticationToken auth,
            @RequestParam(required = false) String date) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();

        LocalDate localDate = date != null ? LocalDate.parse(date) : null;
        return ResponseEntity.ok(appointmentService.getWaitlist(prof.getId(), localDate));
    }

    @PostMapping("/api/appointments/waitlist/{id}/promote")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Professional: Promote a waitlist entry to an appointment")
    public ResponseEntity<Appointment> promoteWaitlist(
            @PathVariable Long id,
            @RequestBody Appointment appointment) {
        return ResponseEntity.ok(appointmentService.promoteWaitlistEntry(id, appointment));
    }

    // --- Confirmation Endpoint ---
    @PostMapping("/api/appointments/{id}/confirm")
    @PreAuthorize("hasAnyAuthority('ROLE_PROFESSIONAL', 'ROLE_USER', 'ROLE_PATIENT')")
    @Operation(summary = "Confirm an appointment (Double confirmation logic)")
    public ResponseEntity<Appointment> confirmAppointment(
            @PathVariable Long id,
            JwtAuthenticationToken auth) {
        boolean isProfessional = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PROFESSIONAL"));
        return ResponseEntity.ok(appointmentService.confirmAppointment(id, isProfessional));
    }

    // --- Past Appointments & Presence Marking ---
    @GetMapping("/api/professional/appointments/past")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get all past appointments for professional")
    public ResponseEntity<List<Appointment>> getPastAppointments(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional prof = professionalService.findByUserId(userId);
        if (prof == null)
            return ResponseEntity.notFound().build();

        return ResponseEntity.ok(appointmentService.getPastAppointments(prof.getId()));
    }

    @PostMapping("/api/appointments/{id}/mark-presence")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Mark patient presence/absence for a past appointment")
    public ResponseEntity<Appointment> markPresence(
            @PathVariable Long id,
            @RequestParam Boolean present) {
        return ResponseEntity.ok(appointmentService.markPresence(id, present));
    }
}
