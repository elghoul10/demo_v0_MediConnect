package gul.dev.demo.repository;

import gul.dev.demo.entity.CommentReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.List;

@Repository
public interface CommentReactionRepository extends JpaRepository<CommentReaction, Long> {
    Optional<CommentReaction> findByCommentIdAndUserIdAndEmojiType(Long commentId, String userId, String emojiType);

    List<CommentReaction> findByCommentId(Long commentId);
}
