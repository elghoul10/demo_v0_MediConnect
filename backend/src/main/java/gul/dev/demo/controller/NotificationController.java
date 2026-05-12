package gul.dev.demo.controller;

import gul.dev.demo.entity.Notification;
import gul.dev.demo.entity.NotificationPreferences;
import gul.dev.demo.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin(origins = "*") // In production, restrict to Angular origin
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<Notification>> getNotifications(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(notificationService.getUserNotifications(jwt.getSubject()));
    }

    @GetMapping("/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(notificationService.getUnreadNotifications(jwt.getSubject()));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getStats(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(notificationService.getStats(jwt.getSubject()));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        notificationService.markAsRead(id, jwt.getSubject());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/mark-all-read")
    public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {
        notificationService.markAllAsRead(jwt.getSubject());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        notificationService.deleteNotification(id, jwt.getSubject());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/delete-all")
    public ResponseEntity<Void> deleteAll(@AuthenticationPrincipal Jwt jwt) {
        notificationService.deleteAllNotifications(jwt.getSubject());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<NotificationPreferences> getPreferences(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(notificationService.getPreferences(jwt.getSubject()));
    }

    @PutMapping("/preferences")
    public ResponseEntity<Void> updatePreferences(@RequestBody NotificationPreferences prefs,
            @AuthenticationPrincipal Jwt jwt) {
        notificationService.updatePreferences(jwt.getSubject(), prefs);
        return ResponseEntity.ok().build();
    }
}
