package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "notification_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreferences {

    @Id
    private String userId; // Keycloak ID (Primary Key)

    @Builder.Default
    private boolean pushEnabled = true;

    @Builder.Default
    private boolean emailEnabled = true;

    @Builder.Default
    private boolean smsEnabled = false;

    @Builder.Default
    private boolean labResultsEnabled = true;

    @Builder.Default
    private boolean dailySummaryEnabled = false;
}
