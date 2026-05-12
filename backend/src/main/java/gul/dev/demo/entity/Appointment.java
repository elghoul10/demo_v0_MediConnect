package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "appointments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "professional_id", nullable = false)
    private Professional professional;

    @Column(nullable = false)
    private String patientFirstName;

    @Column(nullable = false)
    private String patientLastName;

    private String patientPhone;

    private String patientEmail;

    @Column(nullable = false)
    private LocalDate appointmentDate;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private AppointmentStatus status = AppointmentStatus.PENDING;

    private String type; // e.g., "Consultation", "ECG"

    @Column(columnDefinition = "TEXT")
    private String notes;

    private String patientId; // Keycloak User ID for logged-in patients

    @Builder.Default
    private boolean isEmergency = false;

    @Builder.Default
    private boolean professionalConfirmed = false;

    @Builder.Default
    private boolean patientConfirmed = false;

    private String patientGender; // M, F, OTHER
    private LocalDate patientBirthDate;

    // Presence tracking
    private Boolean patientPresent; // null = not marked, true = present, false = absent

    private java.time.LocalDateTime presenceMarkedAt;
}
