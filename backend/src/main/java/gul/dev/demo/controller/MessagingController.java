package gul.dev.demo.controller;

import gul.dev.demo.entity.*;
import gul.dev.demo.service.MessageService;
import gul.dev.demo.dto.ConversationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class MessagingController {

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;

    @GetMapping
    public ResponseEntity<List<ConversationDTO>> getConversations(Authentication auth) {
        return ResponseEntity.ok(messageService.getConversations(auth.getName()));
    }

    @PostMapping("/get-or-create")
    public ResponseEntity<Conversation> getOrCreateConversation(@RequestBody Map<String, String> body,
            Authentication auth) {
        String recipientId = body.get("recipientId");
        return ResponseEntity.ok(messageService.getOrCreateConversation(auth.getName(), recipientId));
    }

    @GetMapping("/{id}/messages")
    public ResponseEntity<List<Message>> getMessages(@PathVariable Long id) {
        return ResponseEntity.ok(messageService.getMessages(id));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id, Authentication auth) {
        messageService.markAsRead(id, auth.getName());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/privacy")
    public ResponseEntity<Void> updatePrivacy(@RequestBody Map<String, String> body, Authentication auth) {
        MessagingPrivacy privacy = MessagingPrivacy.valueOf(body.get("privacy"));
        messageService.updatePrivacy(auth.getName(), privacy);
        return ResponseEntity.ok().build();
    }

    // WebSocket Message Handler
    @MessageMapping("/send_message")
    public void handleSendMessage(@Payload Map<String, String> payload, Authentication auth) {
        String recipientId = payload.get("recipientId");
        String content = payload.get("content");
        String typeStr = payload.getOrDefault("type", "TEXT");
        MessageType type = MessageType.valueOf(typeStr);

        try {
            Message message = messageService.sendMessage(auth.getName(), recipientId, content, type);

            // Notify recipient
            messagingTemplate.convertAndSendToUser(recipientId, "/queue/messages", message);

            // Confirm to sender (optional if they use the response, but good for sync)
            messagingTemplate.convertAndSendToUser(auth.getName(), "/queue/messages_sent", message);

        } catch (Exception e) {
            messagingTemplate.convertAndSendToUser(auth.getName(), "/queue/errors",
                    Map.of("message", e.getMessage()));
        }
    }

    @MessageMapping("/typing")
    public void handleTyping(@Payload Map<String, String> payload, Authentication auth) {
        String recipientId = payload.get("recipientId");
        messagingTemplate.convertAndSendToUser(recipientId, "/queue/typing",
                Map.of("senderId", auth.getName()));
    }
}
