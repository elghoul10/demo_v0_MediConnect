package gul.dev.demo.controller;

import gul.dev.demo.entity.*;
import gul.dev.demo.service.ProfessionalInteractionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Professional Interactions", description = "Endpoints for comments, replies, and reactions")
public class ProfessionalInteractionController {

    private final ProfessionalInteractionService interactionService;

    @GetMapping("/api/public/interactions/professional/{id}")
    @Operation(summary = "Get all comments and interactions for a professional")
    public ResponseEntity<List<ProfessionalComment>> getInteractions(@PathVariable Long id) {
        return ResponseEntity.ok(interactionService.getComments(id));
    }

    @PostMapping("/api/interactions/comment")
    @PreAuthorize("hasAuthority('ROLE_PATIENT')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Post a comment")
    public ResponseEntity<ProfessionalComment> postComment(
            JwtAuthenticationToken auth,
            @RequestBody CommentRequest request) {

        String userId = auth.getToken().getSubject();
        String name = (String) auth.getToken().getClaims().getOrDefault("name", "Patient");

        return ResponseEntity.ok(interactionService.addComment(
                request.getProfessionalId(), userId, name, request.getContent()));
    }

    @PutMapping("/api/interactions/comment/{id}")
    @PreAuthorize("hasAuthority('ROLE_PATIENT')")
    @SecurityRequirement(name = "Keycloak")
    public ResponseEntity<ProfessionalComment> updateComment(
            JwtAuthenticationToken auth,
            @PathVariable Long id,
            @RequestBody CommentRequest request) {

        String userId = auth.getToken().getSubject();
        return ResponseEntity.ok(interactionService.updateComment(id, userId, request.getContent()));
    }

    @DeleteMapping("/api/interactions/comment/{id}")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "Keycloak")
    public ResponseEntity<Void> deleteComment(
            JwtAuthenticationToken auth,
            @PathVariable Long id) {

        String userId = auth.getToken().getSubject();
        boolean isPro = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PROFESSIONAL"));

        interactionService.deleteComment(id, userId, isPro);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/interactions/comment/{id}/reply")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "Keycloak")
    public ResponseEntity<CommentReply> postReply(
            JwtAuthenticationToken auth,
            @PathVariable Long id,
            @RequestBody ReplyRequest request) {

        String name = (String) auth.getToken().getClaims().getOrDefault("name", "User");
        boolean isPro = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PROFESSIONAL"));

        return ResponseEntity.ok(interactionService.addReply(id, request.getContent(), name, isPro));
    }

    @PostMapping("/api/interactions/comment/{id}/react")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "Keycloak")
    public ResponseEntity<Void> toggleReaction(
            JwtAuthenticationToken auth,
            @PathVariable Long id,
            @RequestParam String emojiType) {

        String userId = auth.getToken().getSubject();
        interactionService.toggleReaction(id, userId, emojiType);
        return ResponseEntity.ok().build();
    }

    @Data
    public static class CommentRequest {
        private Long professionalId;
        private String content;
    }

    @Data
    public static class ReplyRequest {
        private String content;
    }
}
