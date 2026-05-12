package gul.dev.demo.service;

import gul.dev.demo.entity.Medication;
import gul.dev.demo.repository.MedicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MedicationService {

    private final MedicationRepository medicationRepository;

    public List<Medication> getMedications(Long patientId) {
        return medicationRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public List<Medication> getMedicationsByProfessional(Long patientId, Long professionalId) {
        return medicationRepository.findByPatientIdAndProfessionalIdOrderByCreatedAtDesc(patientId, professionalId);
    }

    @Transactional
    public Medication saveMedication(Medication medication) {
        if (medication.getCreatedAt() == null) {
            medication.setCreatedAt(LocalDateTime.now());
        }
        return medicationRepository.save(medication);
    }

    @Transactional
    public Medication toggleActive(Long id) {
        Medication med = medicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Medication not found"));
        med.setActive(!med.isActive());
        return medicationRepository.save(med);
    }

    @Transactional
    public void deleteMedication(Long id) {
        medicationRepository.deleteById(id);
    }
}
