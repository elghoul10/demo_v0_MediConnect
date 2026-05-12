package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "app_users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppUser {

    @Id
    private String userId; // Keycloak UUID

    @Builder.Default
    private MessagingPrivacy messagingPrivacy = MessagingPrivacy.PATIENTS_ONLY;

    @Builder.Default
    private boolean allowAllPatientMessages = false;

    private boolean isOnline;

    private LocalDateTime lastSeen;
}
