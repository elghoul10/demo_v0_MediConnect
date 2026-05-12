package gul.dev.demo.repository;

import gul.dev.demo.entity.Medication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MedicationRepository extends JpaRepository<Medication, Long> {

    List<Medication> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<Medication> findByPatientIdAndProfessionalIdOrderByCreatedAtDesc(Long patientId, Long professionalId);
}
