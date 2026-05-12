package gul.dev.demo.repository;

import gul.dev.demo.entity.MedicalFile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MedicalFileRepository extends JpaRepository<MedicalFile, Long> {
    List<MedicalFile> findByPatientIdOrderByUploadDateDesc(Long patientId);

    List<MedicalFile> findByProfessionalIdAndPatientIdOrderByUploadDateDesc(Long professionalId, Long patientId);
}
