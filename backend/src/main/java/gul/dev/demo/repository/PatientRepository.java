package gul.dev.demo.repository;

import gul.dev.demo.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
        List<Patient> findByProfessionalId(Long professionalId);

        List<Patient> findByProfessionalIdAndFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCase(
                        Long professionalId, String firstName, String lastName);

        List<Patient> findByProfessionalIdAndPatientId(Long professionalId, String patientId);

        List<Patient> findByProfessionalIdAndPhone(Long professionalId, String phone);

        @Query("SELECT p FROM Patient p WHERE p.patientId = :userId AND p.professional.id = :professionalId")
        Optional<Patient> findByUserIdAndProfessionalId(@Param("userId") String userId,
                        @Param("professionalId") Long professionalId);

        Optional<Patient> findByPatientId(String patientId);
}
