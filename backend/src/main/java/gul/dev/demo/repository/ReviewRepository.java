package gul.dev.demo.repository;

import gul.dev.demo.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProfessionalIdOrderByCreatedAtDesc(Long professionalId);

    Optional<Review> findTopByProfessionalIdAndPatientUserIdOrderByCreatedAtDesc(Long professionalId,
            String patientUserId);
}
