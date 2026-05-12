package gul.dev.demo.controller;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.entity.Review;
import gul.dev.demo.service.ProfessionalService;
import gul.dev.demo.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Reviews", description = "Endpoints for professional reviews and ratings")
public class ReviewController {

    private final ReviewService reviewService;
    private final ProfessionalService professionalService;

    @GetMapping("/api/public/reviews/professional/{id}")
    @Operation(summary = "Get all reviews for a professional")
    public ResponseEntity<List<Review>> getProfessionalReviews(@PathVariable Long id) {
        return ResponseEntity.ok(reviewService.getReviewsByProfessional(id));
    }

    @PostMapping("/api/reviews")
    @PreAuthorize("hasAuthority('ROLE_PATIENT')")
    @SecurityRequirement(name = "Keycloak")
    @Operation(summary = "Post a review for a professional")
    public ResponseEntity<?> postReview(
            JwtAuthenticationToken auth,
            @RequestBody ReviewRequest request) {
        try {
            String userId = auth.getToken().getSubject();
            String name = (String) auth.getToken().getClaims().getOrDefault("name", "Patient");

            Professional pro = professionalService.findById(request.getProfessionalId());

            Review review = Review.builder()
                    .professional(pro)
                    .patientName(name)
                    .patientUserId(userId)
                    .rating(request.getRating())
                    .comment(request.getComment())
                    .build();

            return ResponseEntity.ok(reviewService.saveReview(review));
        } catch (Exception e) {
            System.err.println("[ReviewController] ERROR: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("Error: " + e.getMessage());
        }
    }

    @lombok.Data
    public static class ReviewRequest {
        private Long professionalId;
        private Integer rating;
        private String comment;
    }
}
