package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.Map;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userId; // Keycloak ID

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationType type;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationPriority priority;

    @Builder.Default
    private boolean isRead = false;

    @Column(columnDefinition = "TEXT")
    private String metadata; // Stored as JSON string

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime readAt;

    // Helper to get metadata as map
    public Map<String, Object> getMetadataMap() {
        try {
            if (metadata == null || metadata.isEmpty())
                return Map.of();
            return new ObjectMapper().readValue(metadata, new TypeReference<Map<String, Object>>() {
            });
        } catch (Exception e) {
            return Map.of();
        }
    }

    public void setMetadataMap(Map<String, Object> map) {
        try {
            this.metadata = new ObjectMapper().writeValueAsString(map);
        } catch (Exception e) {
            this.metadata = "{}";
        }
    }
}
