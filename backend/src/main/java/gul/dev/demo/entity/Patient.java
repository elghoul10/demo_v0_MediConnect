package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "patients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    private String phone;
    private String email;
    private String gender;
    private Integer age;
    private java.time.LocalDate birthDate;
    private String photoUrl;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "photo", columnDefinition = "LONGBLOB")
    private byte[] photo;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "VARCHAR(50)")
    @Builder.Default
    private PatientStatus status = PatientStatus.NOUVEAU;

    @ElementCollection
    @CollectionTable(name = "patient_risk_badges", joinColumns = @JoinColumn(name = "patient_id"))
    @Column(name = "badge")
    @OnDelete(action = OnDeleteAction.CASCADE)
    @Builder.Default
    private List<String> riskBadges = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "professional_id", nullable = true)
    private Professional professional;

    private String patientId; // Keycloak Link

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
