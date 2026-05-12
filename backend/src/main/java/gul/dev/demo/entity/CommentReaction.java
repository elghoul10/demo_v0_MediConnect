package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "comment_reactions", uniqueConstraints = @UniqueConstraint(columnNames = { "comment_id", "userId",
        "emojiType" }))
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentReaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "comment_id", nullable = false)
    private ProfessionalComment comment;

    @Column(nullable = false)
    private String userId;

    @Column(nullable = false)
    private String emojiType; // e.g., "LIKE", "HEART", "SMILE"
}
