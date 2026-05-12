package gul.dev.demo.service;

import gul.dev.demo.entity.Patient;
import gul.dev.demo.entity.PatientStatus;
import gul.dev.demo.entity.NotificationType;
import gul.dev.demo.entity.NotificationPriority;
import gul.dev.demo.repository.PatientRepository;
import gul.dev.demo.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PatientService {

    private final PatientRepository patientRepository;
    private final ConsultationRepository consultationRepository;
    private final gul.dev.demo.repository.AppointmentRepository appointmentRepository;
    private final NotificationService notificationService;
    private final gul.dev.demo.service.KeycloakAdminService keycloakAdminService;
    private final gul.dev.demo.service.MessageService messageService;

    public List<Patient> searchPatients(Long professionalId, String query) {
        return patientRepository.findByProfessionalId(professionalId).stream()
                .filter(p -> (p.getFirstName() + " " + p.getLastName()).toLowerCase().contains(query.toLowerCase()))
                .collect(Collectors.toList());
    }

    public List<Patient> getPatientsByProfessional(Long professionalId) {
        return patientRepository.findByProfessionalId(professionalId);
    }

    public List<Patient> getChronicPatientsAlert(Long professionalId, int days) {
        // Mock logic
        return patientRepository.findByProfessionalId(professionalId).stream()
                .filter(p -> p.getStatus() == PatientStatus.CHRONIQUE)
                .collect(Collectors.toList());
    }

    public Patient getById(Long id) {
        return patientRepository.findById(id).orElse(null);
    }

    @Transactional
    public Patient updatePatient(Long id, Patient updated) {
        Patient existing = patientRepository.findById(id).orElseThrow();
        existing.setFirstName(updated.getFirstName());
        existing.setLastName(updated.getLastName());
        existing.setPhone(updated.getPhone());
        existing.setEmail(updated.getEmail());
        existing.setGender(updated.getGender());
        existing.setBirthDate(updated.getBirthDate());
        existing.setStatus(updated.getStatus());
        return patientRepository.save(existing);
    }

    @Transactional
    public Patient createPatient(Patient patient) {
        Patient saved = patientRepository.save(patient);

        if (saved.getProfessional() != null && saved.getProfessional().getUserId() != null) {
            notificationService.createNotification(
                    saved.getProfessional().getUserId(),
                    NotificationType.PATIENT,
                    "👤 Nouveau patient enregistré",
                    "Le patient " + saved.getFirstName() + " " + saved.getLastName() + " a été ajouté à votre liste.",
                    Map.of("patientId", saved.getId()),
                    NotificationPriority.LOW);
        }

        if (saved.getPatientId() != null && saved.getProfessional() != null
                && saved.getProfessional().getUserId() != null) {
            messageService.getOrCreateConversation(saved.getPatientId(), saved.getProfessional().getUserId());
        }

        return saved;
    }

    @Transactional
    public Patient addPatientFromAppointment(Long appointmentId, gul.dev.demo.entity.Professional professional) {
        gul.dev.demo.entity.Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        // Check if patient already exists for this professional
        List<Patient> existingPatients = patientRepository.findByProfessionalId(professional.getId());
        for (Patient p : existingPatients) {
            // Check by patientId (Keycloak ID) or email/phone match
            boolean idMatch = appointment.getPatientId() != null && !appointment.getPatientId().trim().isEmpty()
                    && appointment.getPatientId().equals(p.getPatientId());
            boolean emailMatch = appointment.getPatientEmail() != null
                    && !appointment.getPatientEmail().trim().isEmpty()
                    && appointment.getPatientEmail().equals(p.getEmail());
            boolean phoneMatch = appointment.getPatientPhone() != null
                    && !appointment.getPatientPhone().trim().isEmpty()
                    && appointment.getPatientPhone().equals(p.getPhone());

            if (idMatch || emailMatch || phoneMatch) {
                return p; // Return existing instead of duplicating
            }
        }

        Patient newPatient = Patient.builder()
                .firstName(appointment.getPatientFirstName())
                .lastName(appointment.getPatientLastName())
                .phone(appointment.getPatientPhone())
                .email(appointment.getPatientEmail())
                .gender(appointment.getPatientGender())
                .birthDate(appointment.getPatientBirthDate())
                .patientId(appointment.getPatientId())
                .professional(professional)
                .status(PatientStatus.NOUVEAU)
                .createdAt(LocalDateTime.now())
                .build();

        Patient saved = patientRepository.save(newPatient);

        if (professional.getUserId() != null) {
            notificationService.createNotification(
                    professional.getUserId(),
                    NotificationType.PATIENT,
                    "👤 Nouveau patient via RDV",
                    "Le patient " + saved.getFirstName() + " " + saved.getLastName()
                            + " a été créé via son rendez-vous.",
                    Map.of("patientId", saved.getId(), "appointmentId", appointmentId),
                    NotificationPriority.LOW);
        }

        if (saved.getPatientId() != null && professional.getUserId() != null) {
            messageService.getOrCreateConversation(saved.getPatientId(), professional.getUserId());
        }

        return saved;
    }

    @Transactional
    public Patient updatePatientStatus(Long id, PatientStatus status) {
        Patient existing = patientRepository.findById(id).orElseThrow();
        existing.setStatus(status);
        return patientRepository.save(existing);
    }

    @Transactional
    public Patient addPatientByUserId(String userId, gul.dev.demo.entity.Professional professional) {
        // 1. Get user details from Keycloak
        gul.dev.demo.dto.UserDTO user = keycloakAdminService.getUserById(userId);

        // 2. Check if already exists for this pro
        List<Patient> existing = patientRepository.findByProfessionalId(professional.getId());
        for (Patient p : existing) {
            if (userId.equals(p.getPatientId())) {
                throw new RuntimeException("Le patient est déjà dans votre liste.");
            }
        }

        // 3. Create patient
        Patient newPatient = Patient.builder()
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .patientId(user.getId())
                .professional(professional)
                .status(PatientStatus.SUIVI)
                .createdAt(LocalDateTime.now())
                .build();

        Patient saved = patientRepository.save(newPatient);

        if (professional.getUserId() != null) {
            notificationService.createNotification(
                    professional.getUserId(),
                    NotificationType.PATIENT,
                    "👤 Nouveau patient (Compte lié)",
                    "Le patient " + saved.getFirstName() + " " + saved.getLastName()
                            + " a été importé depuis son compte.",
                    Map.of("patientId", saved.getId()),
                    NotificationPriority.LOW);
        }

        if (professional.getUserId() != null) {
            messageService.getOrCreateConversation(userId, professional.getUserId());
        }

        return saved;
    }
}
