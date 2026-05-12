package gul.dev.demo.repository;

import gul.dev.demo.entity.ProfessionalImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProfessionalImageRepository extends JpaRepository<ProfessionalImage, Long> {
    List<ProfessionalImage> findByProfessionalId(Long professionalId);
}
