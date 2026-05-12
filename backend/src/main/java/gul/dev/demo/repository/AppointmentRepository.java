package gul.dev.demo.repository;

import gul.dev.demo.entity.Appointment;
import gul.dev.demo.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long>, JpaSpecificationExecutor<Appointment> {
    List<Appointment> findByProfessionalIdAndAppointmentDateAndStatusNot(Long professionalId, LocalDate date,
            AppointmentStatus status);

    List<Appointment> findByProfessionalIdOrderByAppointmentDateDescStartTimeAsc(Long professionalId);

    List<Appointment> findByPatientIdOrderByAppointmentDateDescStartTimeAsc(String patientId);

    List<Appointment> findByProfessionalIdAndAppointmentDateBefore(Long professionalId, LocalDate date);

    boolean existsByPatientIdAndProfessionalId(String patientId, Long professionalId);
}
