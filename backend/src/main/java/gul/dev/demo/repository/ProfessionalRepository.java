package gul.dev.demo.repository;

import gul.dev.demo.entity.Professional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProfessionalRepository
                extends JpaRepository<Professional, Long>, JpaSpecificationExecutor<Professional> {
        Optional<Professional> findByUserId(String userId);
}
