package gul.dev.demo.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import gul.dev.demo.entity.Appointment;
import gul.dev.demo.entity.AppointmentStatus;
import gul.dev.demo.entity.Professional;
import gul.dev.demo.entity.ProfessionalBlockage;
import gul.dev.demo.entity.WaitlistEntry;
import gul.dev.demo.entity.NotificationType;
import gul.dev.demo.entity.NotificationPriority;
import gul.dev.demo.repository.AppointmentRepository;
import gul.dev.demo.repository.ProfessionalBlockageRepository;
import gul.dev.demo.repository.WaitlistEntryRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ProfessionalBlockageRepository blockageRepository;
    private final WaitlistEntryRepository waitlistRepository;
    private final gul.dev.demo.repository.PatientRepository patientRepository;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<gul.dev.demo.dto.SlotInfoDTO> getBusySlots(Long professionalId, LocalDate date) {
        List<Appointment> apps = appointmentRepository.findByProfessionalIdAndAppointmentDateAndStatusNot(
                professionalId, date, AppointmentStatus.CANCELLED);
        List<ProfessionalBlockage> blocks = blockageRepository.findActiveBlockages(professionalId, date);

        Map<java.time.LocalTime, gul.dev.demo.dto.SlotInfoDTO> slotMap = new java.util.HashMap<>();

        // Process Appointments
        for (Appointment a : apps) {
            java.time.LocalTime start = a.getStartTime();
            gul.dev.demo.dto.SlotInfoDTO dto = slotMap.getOrDefault(start, gul.dev.demo.dto.SlotInfoDTO.builder()
                    .startTime(start)
                    .endTime(a.getEndTime())
                    .waitlistCount(0)
                    .isBusy(false)
                    .build());

            if (a.getStatus() == AppointmentStatus.CONFIRMED) {
                dto.setBusy(true);
                dto.setStatus("CONFIRMED");
            } else if (a.getStatus() == AppointmentStatus.PENDING || a.getStatus() == AppointmentStatus.WAITLIST) {
                dto.setBusy(true);
                if (dto.getStatus() == null) {
                    dto.setStatus("PENDING");
                }
                dto.setWaitlistCount(dto.getWaitlistCount() + 1);
            }
            slotMap.put(start, dto);
        }

        // Process Blockages
        for (ProfessionalBlockage b : blocks) {
            java.time.LocalTime start = b.getStartTime();
            gul.dev.demo.dto.SlotInfoDTO dto = slotMap.getOrDefault(start, gul.dev.demo.dto.SlotInfoDTO.builder()
                    .startTime(start)
                    .endTime(b.getEndTime())
                    .waitlistCount(0)
                    .build());

            dto.setBusy(true);
            dto.setStatus("BLOCKED");
            slotMap.put(start, dto);
        }

        return new ArrayList<>(slotMap.values());
    }

    private boolean isSlotCompatible(Appointment appointment) {
        return appointment.getStartTime().isBefore(appointment.getEndTime());
    }

    private boolean hasConfirmedConflict(Appointment appointment) {
        List<Appointment> existing = appointmentRepository.findByProfessionalIdAndAppointmentDateAndStatusNot(
                appointment.getProfessional().getId(), appointment.getAppointmentDate(), AppointmentStatus.CANCELLED);
        for (Appointment e : existing) {
            if (e.getStatus() != AppointmentStatus.CONFIRMED)
                continue;

            if (appointment.getStartTime().isBefore(e.getEndTime()) &&
                    e.getStartTime().isBefore(appointment.getEndTime())) {
                return true;
            }
        }
        return false;
    }

    @Transactional
    public Appointment createAppointment(Appointment appointment) {
        if (appointment.getStatus() == null) {
            appointment.setStatus(AppointmentStatus.PENDING);
        }

        if (appointment.getProfessional() != null) {
            List<gul.dev.demo.entity.Patient> patients = patientRepository.findByProfessionalIdAndPhone(
                    appointment.getProfessional().getId(), appointment.getPatientPhone());
            if (!patients.isEmpty()) {
                gul.dev.demo.entity.Patient p = patients.get(0);
                if (appointment.getPatientGender() == null)
                    appointment.setPatientGender(p.getGender());
                if (appointment.getPatientBirthDate() == null)
                    appointment.setPatientBirthDate(p.getBirthDate());
            }
        }

        boolean isUrgent = Boolean.TRUE.equals(appointment.isEmergency());
        if (isUrgent) {
            appointment.setType("URGENCE: " + (appointment.getType() != null ? appointment.getType() : "Consultation"));
        }

        boolean hasConfirmed = hasConfirmedConflict(appointment);
        if (!isUrgent && hasConfirmed) {
            // Set status to WAITLIST only if there is a CONFIRMED conflict
            appointment.setStatus(AppointmentStatus.WAITLIST);

            // Auto-save to waitlist entity for compatibility with components relying on it
            if (appointment.getProfessional() != null) {
                WaitlistEntry entry = WaitlistEntry.builder()
                        .professional(appointment.getProfessional())
                        .patientId(appointment.getPatientId())
                        .patientFirstName(appointment.getPatientFirstName())
                        .patientLastName(appointment.getPatientLastName())
                        .patientPhone(appointment.getPatientPhone())
                        .patientEmail(appointment.getPatientEmail())
                        .preferredDate(appointment.getAppointmentDate())
                        .startTime(appointment.getStartTime())
                        .endTime(appointment.getEndTime())
                        .notes(appointment.getNotes())
                        .active(true)
                        .requestDate(java.time.LocalDateTime.now())
                        .build();
                waitlistRepository.save(entry);

                // Notify professional
                if (appointment.getProfessional().getUserId() != null) {
                    notificationService.createNotification(
                            appointment.getProfessional().getUserId(),
                            NotificationType.APPOINTMENT,
                            "⏳ Nouveau patient en liste d'attente (RDV)",
                            appointment.getPatientFirstName() + " " + appointment.getPatientLastName()
                                    + " est en attente pour le " + appointment.getAppointmentDate(),
                            new HashMap<>(),
                            NotificationPriority.MEDIUM);
                }
            }
            // Save and return the appointment (now in WAITLIST status)
            return appointmentRepository.save(appointment);
        }

        Appointment saved = appointmentRepository.save(appointment);

        if (saved.getProfessional() != null && saved.getProfessional().getUserId() != null) {
            Map<String, Object> metadata = new HashMap<>();
            metadata.put("appointmentId", saved.getId());
            metadata.put("patientName", saved.getPatientFirstName() + " " + saved.getPatientLastName());

            notificationService.createNotification(
                    saved.getProfessional().getUserId(),
                    isUrgent ? NotificationType.URGENT : NotificationType.APPOINTMENT,
                    isUrgent ? "🚨 RDV URGENT demandé" : "📅 Nouveau rendez-vous",
                    isUrgent ? "Une demande de RDV urgent a été reçue pour " + saved.getPatientFirstName() + " "
                            + saved.getPatientLastName()
                            : "Un nouveau rendez-vous a été pris par " + saved.getPatientFirstName() + " "
                                    + saved.getPatientLastName(),
                    metadata,
                    isUrgent ? NotificationPriority.URGENT : NotificationPriority.MEDIUM);
        }

        return saved;
    }

    public List<Appointment> getPatientAppointments(String patientId) {
        return appointmentRepository.findByPatientIdOrderByAppointmentDateDescStartTimeAsc(patientId);
    }

    public List<Appointment> getProfessionalAppointments(Long professionalId) {
        return appointmentRepository.findByProfessionalIdOrderByAppointmentDateDescStartTimeAsc(professionalId);
    }

    @Transactional
    public Appointment confirmAppointment(Long id, boolean isProfessional) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        if (isProfessional) {
            appointment.setProfessionalConfirmed(true);
        } else {
            appointment.setPatientConfirmed(true);
        }

        if (appointment.isProfessionalConfirmed() && appointment.isPatientConfirmed()) {
            appointment.setStatus(AppointmentStatus.CONFIRMED);
            // Move other pending appointments for this slot to WAITLIST
            moveOtherPendingToWaitlist(appointment);
        }

        Appointment saved = appointmentRepository.save(appointment);

        String notifyUserId = isProfessional ? saved.getPatientId() : saved.getProfessional().getUserId();
        if (notifyUserId != null) {
            notificationService.createNotification(
                    notifyUserId,
                    NotificationType.APPOINTMENT,
                    "✅ Rendez-vous confirmé",
                    "Votre rendez-vous du " + saved.getAppointmentDate() + " est désormais confirmé.",
                    Map.of("appointmentId", saved.getId()),
                    NotificationPriority.MEDIUM);
        }

        return saved;
    }

    private void moveOtherPendingToWaitlist(Appointment confirmedApp) {
        List<Appointment> conflicts = appointmentRepository.findByProfessionalIdAndAppointmentDateAndStatusNot(
                confirmedApp.getProfessional().getId(), confirmedApp.getAppointmentDate(), AppointmentStatus.CANCELLED);

        for (Appointment a : conflicts) {
            if (a.getId().equals(confirmedApp.getId()))
                continue;
            if (a.getStatus() != AppointmentStatus.PENDING)
                continue;

            // Check overlap
            if (confirmedApp.getStartTime().isBefore(a.getEndTime()) &&
                    a.getStartTime().isBefore(confirmedApp.getEndTime())) {

                a.setStatus(AppointmentStatus.WAITLIST);
                appointmentRepository.save(a);

                // Notify patient
                if (a.getPatientId() != null) {
                    notificationService.createNotification(
                            a.getPatientId(),
                            NotificationType.APPOINTMENT,
                            "⏳ Déplacé en liste d'attente",
                            "Le créneau de " + a.getStartTime()
                                    + " a été réservé. Vous êtes maintenant en liste d'attente.",
                            Map.of("appointmentId", a.getId()),
                            NotificationPriority.MEDIUM);
                }
            }
        }
    }

    @Transactional
    public Appointment updateStatus(Long id, AppointmentStatus status) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));
        appointment.setStatus(status);
        Appointment saved = appointmentRepository.save(appointment);

        if (status == AppointmentStatus.CONFIRMED) {
            moveOtherPendingToWaitlist(saved);
        }

        if (saved.getPatientId() != null) {
            notificationService.createNotification(
                    saved.getPatientId(),
                    NotificationType.APPOINTMENT,
                    status == AppointmentStatus.CANCELLED ? "❌ Rendez-vous annulé" : "📋 Statut mis à jour",
                    "Le statut de votre rendez-vous a été changé en : " + status,
                    Map.of("appointmentId", saved.getId()),
                    status == AppointmentStatus.CANCELLED ? NotificationPriority.HIGH : NotificationPriority.MEDIUM);
        }

        return saved;
    }

    @Transactional
    public Appointment updateAppointment(Long id, Appointment updatedData) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        appointment.setAppointmentDate(updatedData.getAppointmentDate());
        appointment.setStartTime(updatedData.getStartTime());
        appointment.setEndTime(updatedData.getEndTime());
        if (updatedData.getStatus() != null) {
            appointment.setStatus(updatedData.getStatus());
        }
        Appointment saved = appointmentRepository.save(appointment);

        if (saved.getPatientId() != null) {
            notificationService.createNotification(
                    saved.getPatientId(),
                    NotificationType.APPOINTMENT,
                    "🔄 Rendez-vous reprogrammé",
                    "Votre rendez-vous a été reprogrammé pour le " + saved.getAppointmentDate(),
                    Map.of("appointmentId", saved.getId()),
                    NotificationPriority.MEDIUM);
        }

        return saved;
    }

    public void delete(Long id) {
        appointmentRepository.deleteById(id);
    }

    @Transactional
    public ProfessionalBlockage createBlockage(ProfessionalBlockage blockage) {
        return blockageRepository.save(blockage);
    }

    public List<ProfessionalBlockage> getProfessionalBlockages(Long professionalId) {
        return blockageRepository.findByProfessionalId(professionalId);
    }

    public void deleteBlockage(Long id) {
        blockageRepository.deleteById(id);
    }

    @Transactional
    public WaitlistEntry joinWaitlist(WaitlistEntry entry) {
        entry.setActive(true);
        entry.setRequestDate(java.time.LocalDateTime.now());
        return waitlistRepository.save(entry);
    }

    public List<WaitlistEntry> getWaitlist(Long professionalId, LocalDate date) {
        if (date != null) {
            return waitlistRepository
                    .findByProfessionalIdAndPreferredDateAndActiveTrueOrderByRequestDateAsc(professionalId, date);
        }
        return waitlistRepository.findByProfessionalIdAndActiveTrueOrderByRequestDateAsc(professionalId);
    }

    @Transactional
    public Appointment markPresence(Long id, Boolean present) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));
        appointment.setPatientPresent(present);
        appointment.setPresenceMarkedAt(java.time.LocalDateTime.now());
        return appointmentRepository.save(appointment);
    }

    @Transactional
    public Appointment promoteWaitlistEntry(Long entryId, Appointment appointment) {
        WaitlistEntry entry = waitlistRepository.findById(entryId)
                .orElseThrow(() -> new RuntimeException("Waitlist entry not found"));

        // Mark as inactive
        entry.setActive(false);
        waitlistRepository.save(entry);

        // Ensure professional is set from entry if not in appointment
        if (appointment.getProfessional() == null) {
            appointment.setProfessional(entry.getProfessional());
        }

        // Create the appointment
        return createAppointment(appointment);
    }

    public List<Appointment> getPastAppointments(Long professionalId) {
        return appointmentRepository.findByProfessionalIdAndAppointmentDateBefore(professionalId, LocalDate.now());
    }
}
