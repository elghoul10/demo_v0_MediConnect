package gul.dev.demo.controller;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.service.ProfessionalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/professionals")
@RequiredArgsConstructor
@Tag(name = "Professional Profile Management", description = "Endpoints for professionals to manage their own profile")
@SecurityRequirement(name = "Keycloak")
public class ProfessionalProfileController {

    private final ProfessionalService professionalService;

    @GetMapping("/me")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get current professional's profile")
    public ResponseEntity<Professional> getMyProfile(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional profile = professionalService.findByUserId(userId);
        if (profile == null) {
            // Return a new empty profile with the userId pre-filled
            Professional newProfile = new Professional();
            newProfile.setUserId(userId);
            return ResponseEntity.ok(newProfile);
        }
        return ResponseEntity.ok(profile);
    }

    @PutMapping("/me")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Update current professional's profile")
    public ResponseEntity<Professional> updateMyProfile(JwtAuthenticationToken auth,
            @RequestBody Professional profileData) {
        String userId = auth.getToken().getSubject();
        return ResponseEntity.ok(professionalService.updateProfile(userId, profileData));
    }

    @PostMapping(value = "/me/photo", consumes = "multipart/form-data")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Upload professional's profile photo")
    public ResponseEntity<Professional> updateMyPhoto(JwtAuthenticationToken auth,
            @RequestPart("photo") org.springframework.web.multipart.MultipartFile photo) throws java.io.IOException {
        String userId = auth.getToken().getSubject();
        return ResponseEntity.ok(professionalService.updatePhoto(userId, photo.getBytes()));
    }

    // --- Blockage Management ---
    @Autowired
    private gul.dev.demo.service.ProfessionalBlockageService blockageService;

    @PostMapping("/me/blockages")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Create a new blockage (vacation, break, etc.)")
    public ResponseEntity<gul.dev.demo.entity.ProfessionalBlockage> createBlockage(
            JwtAuthenticationToken auth,
            @RequestBody gul.dev.demo.entity.ProfessionalBlockage blockage) {
        String userId = auth.getToken().getSubject();
        return ResponseEntity.ok(blockageService.createBlockage(userId, blockage));
    }

    @GetMapping("/me/blockages")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get all blockages for the current professional")
    public ResponseEntity<List<gul.dev.demo.entity.ProfessionalBlockage>> MyBlockages(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional pro = professionalService.findByUserId(userId);
        if (pro == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(blockageService.getBlockages(pro.getId()));
    }

    @DeleteMapping("/me/blockages/{id}")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Delete a blockage")
    public ResponseEntity<Void> deleteBlockage(JwtAuthenticationToken auth, @PathVariable Long id) {
        String userId = auth.getToken().getSubject();
        blockageService.deleteBlockage(id, userId);
        return ResponseEntity.ok().build();
    }

    // --- Gallery Management ---
    @Autowired
    private gul.dev.demo.repository.ProfessionalImageRepository galleryRepository;

    @GetMapping("/me/gallery")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Get all gallery image IDs for the current professional")
    public ResponseEntity<List<Long>> getMyGallery(JwtAuthenticationToken auth) {
        String userId = auth.getToken().getSubject();
        Professional pro = professionalService.findByUserId(userId);
        if (pro == null)
            return ResponseEntity.notFound().build();

        return ResponseEntity.ok(galleryRepository.findByProfessionalId(pro.getId())
                .stream().map(gul.dev.demo.entity.ProfessionalImage::getId).toList());
    }

    @PostMapping(value = "/me/gallery", consumes = "multipart/form-data")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Upload multiple images to gallery")
    public ResponseEntity<Void> uploadToGallery(JwtAuthenticationToken auth,
            @RequestPart("images") org.springframework.web.multipart.MultipartFile[] images)
            throws java.io.IOException {
        String userId = auth.getToken().getSubject();
        Professional pro = professionalService.findByUserId(userId);
        if (pro == null)
            return ResponseEntity.notFound().build();

        for (org.springframework.web.multipart.MultipartFile image : images) {
            gul.dev.demo.entity.ProfessionalImage galleryImg = gul.dev.demo.entity.ProfessionalImage.builder()
                    .data(image.getBytes())
                    .professional(pro)
                    .build();
            galleryRepository.save(galleryImg);
        }
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/me/gallery/{id}")
    @PreAuthorize("hasAuthority('ROLE_PROFESSIONAL')")
    @Operation(summary = "Delete an image from gallery")
    public ResponseEntity<Void> deleteFromGallery(JwtAuthenticationToken auth, @PathVariable Long id) {
        String userId = auth.getToken().getSubject();
        Professional pro = professionalService.findByUserId(userId);
        if (pro == null)
            return ResponseEntity.notFound().build();

        gul.dev.demo.entity.ProfessionalImage img = galleryRepository.findById(id).orElse(null);
        if (img != null && img.getProfessional().getId().equals(pro.getId())) {
            galleryRepository.delete(img);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}
