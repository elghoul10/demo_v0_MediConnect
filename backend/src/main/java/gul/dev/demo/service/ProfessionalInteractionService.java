package gul.dev.demo.service;

import gul.dev.demo.entity.*;
import gul.dev.demo.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfessionalInteractionService {

    private final ProfessionalCommentRepository commentRepository;
    private final CommentReplyRepository replyRepository;
    private final CommentReactionRepository reactionRepository;
    private final ProfessionalRepository professionalRepository;
    private final NotificationService notificationService;

    public List<ProfessionalComment> getComments(Long professionalId) {
        return commentRepository.findByProfessionalIdOrderByCreatedAtDesc(professionalId);
    }

    @Transactional
    public ProfessionalComment addComment(Long professionalId, String userId, String userName, String content) {
        Professional pro = professionalRepository.findById(professionalId)
                .orElseThrow(() -> new RuntimeException("Professional not found"));

        ProfessionalComment comment = ProfessionalComment.builder()
                .professional(pro)
                .patientUserId(userId)
                .patientName(userName)
                .content(content)
                .build();

        ProfessionalComment saved = commentRepository.save(comment);

        // Notify professional
        if (pro.getUserId() != null) {
            notificationService.createNotification(
                    pro.getUserId(),
                    NotificationType.MESSAGE,
                    "💬 Nouveau commentaire",
                    "Le patient " + userName + " a laissé un commentaire sur votre profil.",
                    java.util.Map.of("commentId", saved.getId()),
                    NotificationPriority.MEDIUM);
        }

        return saved;
    }

    @Transactional
    public ProfessionalComment updateComment(Long id, String userId, String content) {
        ProfessionalComment comment = commentRepository.findById(id).orElseThrow();
        if (!comment.getPatientUserId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }
        comment.setContent(content);
        return commentRepository.save(comment);
    }

    @Transactional
    public void deleteComment(Long id, String userId, boolean isAdmin) {
        ProfessionalComment comment = commentRepository.findById(id).orElseThrow();
        if (!isAdmin && !comment.getPatientUserId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }
        commentRepository.delete(comment);
    }

    @Transactional
    public CommentReply addReply(Long commentId, String content, String authorName, boolean isFromProfessional) {
        ProfessionalComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        CommentReply reply = CommentReply.builder()
                .comment(comment)
                .content(content)
                .authorName(authorName)
                .isFromProfessional(isFromProfessional)
                .build();

        CommentReply saved = replyRepository.save(reply);

        // Notify other party
        if (isFromProfessional) {
            // Notify patient who made the comment
            if (comment.getPatientUserId() != null) {
                notificationService.createNotification(
                        comment.getPatientUserId(),
                        NotificationType.MESSAGE,
                        "💬 Réponse du professionnel",
                        authorName + " a répondu à votre commentaire.",
                        java.util.Map.of("commentId", comment.getId(), "replyId", saved.getId()),
                        NotificationPriority.MEDIUM);
            }
        } else {
            // Notify professional
            if (comment.getProfessional().getUserId() != null) {
                notificationService.createNotification(
                        comment.getProfessional().getUserId(),
                        NotificationType.MESSAGE,
                        "💬 Nouvelle réponse",
                        authorName + " a répondu à un commentaire sur votre profil.",
                        java.util.Map.of("commentId", comment.getId(), "replyId", saved.getId()),
                        NotificationPriority.MEDIUM);
            }
        }

        return saved;
    }

    @Transactional
    public void toggleReaction(Long commentId, String userId, String emojiType) {
        ProfessionalComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        reactionRepository.findByCommentIdAndUserIdAndEmojiType(commentId, userId, emojiType)
                .ifPresentOrElse(
                        reactionRepository::delete,
                        () -> {
                            CommentReaction reaction = CommentReaction.builder()
                                    .comment(comment)
                                    .userId(userId)
                                    .emojiType(emojiType)
                                    .build();
                            reactionRepository.save(reaction);
                        });
    }
}
