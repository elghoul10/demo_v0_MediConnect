package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "waitlist_entries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WaitlistEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "professional_id", nullable = false)
    private Professional professional;

    private String patientId; // Keycloak ID if logged in

    @Column(nullable = false)
    private String patientFirstName;

    @Column(nullable = false)
    private String patientLastName;

    @Column(nullable = false)
    private String patientPhone;

    private String patientEmail;

    @Column(nullable = false)
    private LocalDate preferredDate;

    @Builder.Default
    private LocalDateTime requestDate = LocalDateTime.now();

    private String notes;

    @Column(columnDefinition = "TIME")
    private java.time.LocalTime startTime;

    @Column(columnDefinition = "TIME")
    private java.time.LocalTime endTime;

    @Builder.Default
    private boolean active = true;
}
