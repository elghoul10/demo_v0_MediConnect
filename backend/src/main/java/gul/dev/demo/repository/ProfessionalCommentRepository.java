package gul.dev.demo.repository;

import gul.dev.demo.entity.ProfessionalComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProfessionalCommentRepository extends JpaRepository<ProfessionalComment, Long> {
    List<ProfessionalComment> findByProfessionalIdOrderByCreatedAtDesc(Long professionalId);

    List<ProfessionalComment> findByPatientUserIdOrderByCreatedAtDesc(String patientUserId);
}
