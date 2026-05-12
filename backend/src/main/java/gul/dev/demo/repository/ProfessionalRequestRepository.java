package gul.dev.demo.repository;

import gul.dev.demo.entity.ProfessionalRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProfessionalRequestRepository extends JpaRepository<ProfessionalRequest, Long> {
    List<ProfessionalRequest> findByStatus(ProfessionalRequest.RequestStatus status);

    boolean existsByEmail(String email);

    java.util.Optional<ProfessionalRequest> findByEmail(String email);

    boolean existsByUsername(String username);

    java.util.Optional<ProfessionalRequest> findByUsername(String username);
}
