package gul.dev.demo.repository;

import gul.dev.demo.entity.ProfessionalBlockage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
import java.util.List;

public interface ProfessionalBlockageRepository extends JpaRepository<ProfessionalBlockage, Long> {
    List<ProfessionalBlockage> findByProfessionalId(Long professionalId);

    @Query("SELECT b FROM ProfessionalBlockage b WHERE b.professional.id = :professionalId AND " +
            "((b.startDate <= :date AND b.endDate >= :date))")
    List<ProfessionalBlockage> findActiveBlockages(Long professionalId, LocalDate date);

    List<ProfessionalBlockage> findByProfessionalIdAndStartDateBetween(Long professionalId, LocalDate startDate,
            LocalDate endDate);

}
