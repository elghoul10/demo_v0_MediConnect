package gul.dev.demo.service;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.entity.Review;
import gul.dev.demo.repository.ProfessionalRepository;
import gul.dev.demo.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProfessionalRepository professionalRepository;

    public List<Review> getReviewsByProfessional(Long professionalId) {
        return reviewRepository.findByProfessionalIdOrderByCreatedAtDesc(professionalId);
    }

    @Transactional
    public Review saveReview(Review review) {
        // Ensure professional is loaded (and managed)
        Professional pro = professionalRepository.findById(review.getProfessional().getId())
                .orElseThrow(() -> new RuntimeException("Professional not found"));

        // Find if user already reviewed this professional
        Review reviewToSave = reviewRepository.findTopByProfessionalIdAndPatientUserIdOrderByCreatedAtDesc(
                pro.getId(), review.getPatientUserId()).map(existing -> {
                    // Modify existing: update rating and comment if provided
                    if (review.getRating() != null)
                        existing.setRating(review.getRating());
                    if (review.getComment() != null)
                        existing.setComment(review.getComment());
                    existing.setCreatedAt(java.time.LocalDateTime.now());
                    return existing;
                }).orElse(review);

        reviewToSave.setProfessional(pro);
        Review savedReview = reviewRepository.save(reviewToSave);
        reviewRepository.flush();

        // Update Professional Rating Stats
        List<Review> allReviews = reviewRepository.findByProfessionalIdOrderByCreatedAtDesc(pro.getId());

        int count = allReviews.size();
        double sum = allReviews.stream()
                .filter(r -> r.getRating() != null)
                .mapToInt(Review::getRating)
                .sum();

        double avg = count > 0 ? (double) sum / count : 0.0;
        avg = Math.round(avg * 10.0) / 10.0;

        pro.setRating(avg);
        pro.setAvis(count);
        professionalRepository.save(pro);

        return savedReview;
    }
}
