package gul.dev.demo.repository;

import gul.dev.demo.entity.WaitlistEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface WaitlistEntryRepository extends JpaRepository<WaitlistEntry, Long> {
    List<WaitlistEntry> findByProfessionalIdAndActiveTrueOrderByRequestDateAsc(Long professionalId);

    List<WaitlistEntry> findByProfessionalIdAndPreferredDateAndActiveTrueOrderByRequestDateAsc(Long professionalId,
            LocalDate date);
}
