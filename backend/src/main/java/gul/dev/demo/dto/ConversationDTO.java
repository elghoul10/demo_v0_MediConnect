package gul.dev.demo.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConversationDTO {
    private Long id;
    private String otherParticipantId;
    private String otherParticipantName;
    private String otherParticipantInitials;
    private String otherParticipantType; // "doctor" or "patient"
    private String otherParticipantTag; // e.g. Speciality
    private String lastMessage;
    private LocalDateTime lastMessageAt;
    private Integer unreadCount;
}
