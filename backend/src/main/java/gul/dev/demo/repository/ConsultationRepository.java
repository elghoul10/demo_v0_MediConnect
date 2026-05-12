package gul.dev.demo.repository;

import gul.dev.demo.entity.Consultation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ConsultationRepository extends JpaRepository<Consultation, Long> {
    List<Consultation> findByPatientIdOrderByDateDesc(Long patientId);

    List<Consultation> findByProfessionalIdAndPatientIdOrderByDateDesc(Long professionalId, Long patientId);
}
