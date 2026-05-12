package gul.dev.demo.service;

import gul.dev.demo.entity.*;
import gul.dev.demo.repository.NotificationPreferencesRepository;
import gul.dev.demo.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationPreferencesRepository preferencesRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public Notification createNotification(String userId, NotificationType type, String title, String message,
            Map<String, Object> metadata, NotificationPriority priority) {

        Notification notification = Notification.builder()
                .userId(userId)
                .type(type)
                .title(title)
                .message(message)
                .priority(priority)
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build();

        notification.setMetadataMap(metadata);
        Notification saved = notificationRepository.save(notification);

        // Check preferences and send push if enabled
        NotificationPreferences prefs = getPreferences(userId);
        if (prefs.isPushEnabled()) {
            messagingTemplate.convertAndSendToUser(userId, "/queue/notifications", saved);
            log.info("Push notification sent to user: {}", userId);
        }

        // Trigger Email/SMS if needed (Stubs for now)
        if (priority == NotificationPriority.URGENT
                || (priority == NotificationPriority.HIGH && prefs.isEmailEnabled())) {
            triggerEmail(userId, saved);
        }

        if (priority == NotificationPriority.URGENT && prefs.isSmsEnabled()) {
            triggerSms(userId, saved);
        }

        return saved;
    }

    public List<Notification> getUserNotifications(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Notification> getUnreadNotifications(String userId) {
        return notificationRepository.findByUserIdAndIsReadOrderByCreatedAtDesc(userId, false);
    }

    @Transactional
    public void markAsRead(Long id, String userId) {
        notificationRepository.findById(id).ifPresent(n -> {
            if (n.getUserId().equals(userId)) {
                n.setRead(true);
                n.setReadAt(LocalDateTime.now());
                notificationRepository.save(n);
            }
        });
    }

    @Transactional
    public void markAllAsRead(String userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadOrderByCreatedAtDesc(userId, false);
        unread.forEach(n -> {
            n.setRead(true);
            n.setReadAt(LocalDateTime.now());
        });
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public void deleteNotification(Long id, String userId) {
        notificationRepository.findById(id).ifPresent(n -> {
            if (n.getUserId().equals(userId)) {
                notificationRepository.delete(n);
            }
        });
    }

    @Transactional
    public void deleteAllNotifications(String userId) {
        List<Notification> all = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        notificationRepository.deleteAll(all);
    }

    public Map<String, Long> getStats(String userId) {
        Map<String, Long> stats = new HashMap<>();
        stats.put("total", (long) notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).size());
        stats.put("unread", notificationRepository.countByUserIdAndIsRead(userId, false));
        stats.put("urgent",
                notificationRepository.countByUserIdAndPriorityAndIsRead(userId, NotificationPriority.URGENT, false));
        stats.put("treated",
                (long) notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).size() - stats.get("unread"));
        return stats;
    }

    public NotificationPreferences getPreferences(String userId) {
        return preferencesRepository.findById(userId)
                .orElseGet(() -> {
                    NotificationPreferences defaultPrefs = NotificationPreferences.builder()
                            .userId(userId)
                            .build();
                    return preferencesRepository.save(defaultPrefs);
                });
    }

    @Transactional
    public void updatePreferences(String userId, NotificationPreferences newPrefs) {
        newPrefs.setUserId(userId);
        preferencesRepository.save(newPrefs);
    }

    private void triggerEmail(String userId, Notification notification) {
        log.info("Email trigger for user {}: {}", userId, notification.getTitle());
        // Integration with a MailService will happen here
    }

    private void triggerSms(String userId, Notification notification) {
        log.info("SMS trigger for user {}: {}", userId, notification.getTitle());
        // Integration with a SmsService will happen here
    }
}
