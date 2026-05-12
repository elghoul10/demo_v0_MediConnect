package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "conversations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String participant1Id; // Keycloak ID

    @Column(nullable = false)
    private String participant2Id; // Keycloak ID

    private LocalDateTime lastMessageAt;

    @Column(columnDefinition = "TEXT")
    private String lastMessage;

    @Builder.Default
    private Integer unreadCount1 = 0; // Unread for participant1

    @Builder.Default
    private Integer unreadCount2 = 0; // Unread for participant2

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
