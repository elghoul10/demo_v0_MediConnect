package gul.dev.demo.repository;

import gul.dev.demo.entity.Notification;
import gul.dev.demo.entity.NotificationPriority;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);

    List<Notification> findByUserIdAndIsReadOrderByCreatedAtDesc(String userId, boolean isRead);

    List<Notification> findByUserIdAndPriorityOrderByCreatedAtDesc(String userId, NotificationPriority priority);

    long countByUserIdAndIsRead(String userId, boolean isRead);

    long countByUserIdAndPriorityAndIsRead(String userId, NotificationPriority priority, boolean isRead);
}
