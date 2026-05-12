package gul.dev.demo.service;

import gul.dev.demo.entity.Consultation;
import gul.dev.demo.entity.NotificationType;
import gul.dev.demo.entity.NotificationPriority;
import gul.dev.demo.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ConsultationService {

    private final ConsultationRepository consultationRepository;
    private final gul.dev.demo.repository.AppointmentRepository appointmentRepository;
    private final NotificationService notificationService;

    public List<Consultation> getConsultationsByPatient(Long patientId) {
        return consultationRepository.findByPatientIdOrderByDateDesc(patientId);
    }

    public List<Consultation> getConsultationsByProfessionalAndPatient(Long professionalId, Long patientId) {
        return consultationRepository.findByProfessionalIdAndPatientIdOrderByDateDesc(professionalId, patientId);
    }

    @Transactional
    public Consultation createConsultation(Consultation consultation) {
        Consultation savedConsultation = consultationRepository.save(consultation);

        // Notify patient if they have an account
        if (savedConsultation.getPatient().getPatientId() != null) {
            notificationService.createNotification(
                    savedConsultation.getPatient().getPatientId(),
                    NotificationType.RESULT, // Using RESULT type for medical records
                    "🏥 Nouveau dossier médical",
                    "Un nouveau compte-rendu de consultation est disponible dans votre dossier.",
                    java.util.Map.of("consultationId", savedConsultation.getId()),
                    NotificationPriority.MEDIUM);
        }

        // Removed redundant auto-creation of a COMPLETED appointment for the
        // consultation itself
        // since the consultation is usually created FROM an existing appointment
        // anyway.

        // Check if next visit is scheduled
        if (savedConsultation.getNextVisitDate() != null) {
            gul.dev.demo.entity.Appointment nextAppointment = gul.dev.demo.entity.Appointment.builder()
                    .professional(savedConsultation.getProfessional())
                    .patientId(savedConsultation.getPatient().getPatientId() != null
                            ? savedConsultation.getPatient().getPatientId()
                            : savedConsultation.getPatient().getId().toString())
                    .patientFirstName(savedConsultation.getPatient().getFirstName())
                    .patientLastName(savedConsultation.getPatient().getLastName())
                    .patientPhone(savedConsultation.getPatient().getPhone() != null
                            ? savedConsultation.getPatient().getPhone()
                            : "")
                    .patientEmail(savedConsultation.getPatient().getEmail())
                    .appointmentDate(savedConsultation.getNextVisitDate().toLocalDate())
                    .startTime(savedConsultation.getNextVisitDate().toLocalTime())
                    .endTime(savedConsultation.getNextVisitDate().toLocalTime().plusMinutes(30))
                    .status(gul.dev.demo.entity.AppointmentStatus.CONFIRMED)
                    .type("CONSULTATION")
                    .notes("Prochaine visite recommandée suite à la consultation du "
                            + savedConsultation.getDate().toLocalDate())
                    .professionalConfirmed(true)
                    .patientConfirmed(true)
                    .build();

            appointmentRepository.save(nextAppointment);
        }

        return savedConsultation;
    }

    @Transactional
    public Consultation updateConsultation(Long id, Consultation updatedData) {
        Consultation consultation = consultationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Consultation not found"));

        consultation.setReason(updatedData.getReason());
        consultation.setDiagnosis(updatedData.getDiagnosis());
        consultation.setTreatment(updatedData.getTreatment());
        consultation.setNotes(updatedData.getNotes());
        consultation.setNextVisitDate(updatedData.getNextVisitDate());
        consultation.setType(updatedData.getType());
        consultation.setEvolution(updatedData.getEvolution());
        // Date is generally not updated unless specifically requested

        return consultationRepository.save(consultation);
    }

    @Transactional
    public Consultation duplicateConsultation(Long id) {
        Consultation original = consultationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Consultation not found"));

        Consultation duplicate = Consultation.builder()
                .patient(original.getPatient())
                .professional(original.getProfessional())
                .reason(original.getReason())
                .diagnosis(original.getDiagnosis())
                .treatment(original.getTreatment())
                .notes(original.getNotes())
                .type(original.getType())
                .build();

        return consultationRepository.save(duplicate);
    }

    public void deleteConsultation(Long id) {
        consultationRepository.deleteById(id);
    }
}
