package gul.dev.demo.service;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.repository.ProfessionalRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfessionalService {

    private final ProfessionalRepository professionalRepository;

    public List<Professional> findAll() {
        return professionalRepository.findAll();
    }

    public List<Professional> searchProfessionals(String searchTerm, String categoryName, String subCategoryName) {
        List<Professional> results = professionalRepository.findAll((Specification<Professional>) (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (searchTerm != null && !searchTerm.isEmpty()) {
                String likePattern = "%" + searchTerm.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), likePattern),
                        cb.like(cb.lower(root.get("title")), likePattern),
                        cb.like(cb.lower(root.get("specialty")), likePattern)));
            }

            if (categoryName != null && !categoryName.equals("all")) {
                predicates.add(cb.equal(root.get("category").get("name"), categoryName));
            }

            if (subCategoryName != null && !subCategoryName.isEmpty()) {
                predicates.add(cb.equal(root.get("subCategory").get("name"), subCategoryName));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        });
        results.forEach(this::processImageUrl);
        return results;
    }

    public Professional save(Professional professional) {
        return professionalRepository.save(professional);
    }

    public void delete(Long id) {
        professionalRepository.deleteById(id);
    }

    public Professional findById(Long id) {
        Professional pro = professionalRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Professional not found"));
        processImageUrl(pro);
        return pro;
    }

    private void processImageUrl(Professional pro) {
        if (pro.getPhoto() != null && pro.getPhoto().length > 0) {
            pro.setImageUrl("/api/public/professionals/" + pro.getId() + "/photo");
        }
    }

    public Professional findByUserId(String userId) {
        return professionalRepository.findByUserId(userId).map(pro -> {
            processImageUrl(pro);
            return pro;
        }).orElse(null);
    }

    @org.springframework.transaction.annotation.Transactional
    public Professional saveOrUpdate(Professional professional) {
        return professionalRepository.save(professional);
    }

    @org.springframework.transaction.annotation.Transactional
    public Professional updateProfile(String userId, Professional profileData) {
        Professional existing = professionalRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Professional p = new Professional();
                    p.setUserId(userId);
                    return p;
                });

        // Update basic info
        existing.setName(profileData.getName());
        existing.setTitle(profileData.getTitle());
        existing.setSpecialty(profileData.getSpecialty());
        existing.setCategory(profileData.getCategory());
        existing.setSubCategory(profileData.getSubCategory());
        existing.setCity(profileData.getCity());
        // Do not update imageUrl if it's our own internal photo endpoint
        if (profileData.getImageUrl() != null && !profileData.getImageUrl().contains("/photo")) {
            existing.setImageUrl(profileData.getImageUrl());
        }

        // Update detailed profile
        existing.setAbout(profileData.getAbout());
        existing.setServices(profileData.getServices());
        existing.setEducation(profileData.getEducation());
        existing.setLocation(profileData.getLocation());
        existing.setWorkingHours(profileData.getWorkingHours());
        existing.setPriceInfo(profileData.getPriceInfo());
        existing.setAverageDuration(profileData.getAverageDuration());
        existing.setAvailability(profileData.getAvailability());
        existing.setLatitude(profileData.getLatitude());
        existing.setLongitude(profileData.getLongitude());

        Professional saved = professionalRepository.save(existing);
        processImageUrl(saved);
        return saved;
    }

    @org.springframework.transaction.annotation.Transactional
    public Professional updatePhoto(String userId, byte[] photo) {
        Professional existing = professionalRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Professional not found"));
        existing.setPhoto(photo);
        Professional saved = professionalRepository.save(existing);
        processImageUrl(saved);
        return saved;
    }
}
