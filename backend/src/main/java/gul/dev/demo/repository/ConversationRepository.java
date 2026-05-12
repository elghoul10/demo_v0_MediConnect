package gul.dev.demo.repository;

import gul.dev.demo.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, Long> {

        @Query("SELECT c FROM Conversation c WHERE " +
                        "(c.participant1Id = :p1 AND c.participant2Id = :p2) OR " +
                        "(c.participant1Id = :p2 AND c.participant2Id = :p1)")
        Optional<Conversation> findBetweenTwoParticipants(@Param("p1") String p1, @Param("p2") String p2);

        @Query("SELECT c FROM Conversation c WHERE c.participant1Id = :userId OR c.participant2Id = :userId " +
                        "ORDER BY COALESCE(c.lastMessageAt, c.createdAt) DESC")
        List<Conversation> findAllByUserId(@Param("userId") String userId);
}
