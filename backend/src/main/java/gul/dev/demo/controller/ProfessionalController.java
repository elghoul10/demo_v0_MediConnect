package gul.dev.demo.controller;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.service.ProfessionalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/api/public/professionals")
@RequiredArgsConstructor
@Tag(name = "Professional Discovery", description = "Public endpoints for searching and viewing professional profiles")
public class ProfessionalController {

    private final ProfessionalService professionalService;

    @GetMapping
    @Operation(summary = "Search professionals with filters")
    public ResponseEntity<List<Professional>> getAllProfessionals(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String subCategory) {
        return ResponseEntity.ok(professionalService.searchProfessionals(search, category, subCategory));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get professional details by ID")
    public ResponseEntity<Professional> getProfessionalById(@PathVariable Long id) {
        return ResponseEntity.ok(professionalService.findById(id));
    }

    @PostMapping("/admin")
    @Operation(summary = "Admin: Create a professional profile")
    public ResponseEntity<Professional> createProfessional(@RequestBody Professional professional) {
        return ResponseEntity.ok(professionalService.save(professional));
    }

    @GetMapping("/{id}/photo")
    @Operation(summary = "Get professional's profile photo")
    public ResponseEntity<byte[]> getProfessionalPhoto(@PathVariable Long id) {
        Professional pro = professionalService.findById(id);
        if (pro.getPhoto() == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                .body(pro.getPhoto());
    }

    @Autowired
    private gul.dev.demo.repository.ProfessionalImageRepository galleryRepository;

    @GetMapping("/gallery/image/{imageId}")
    @Operation(summary = "Get a gallery image by its ID")
    public ResponseEntity<byte[]> getGalleryImage(@PathVariable Long imageId) {
        return galleryRepository.findById(imageId)
                .map(img -> ResponseEntity.ok()
                        .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                        .body(img.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/gallery")
    @Operation(summary = "Get all gallery image IDs for a specific professional")
    public ResponseEntity<List<Long>> getProfessionalGallery(@PathVariable Long id) {
        return ResponseEntity.ok(galleryRepository.findByProfessionalId(id)
                .stream().map(gul.dev.demo.entity.ProfessionalImage::getId).toList());
    }

    @Autowired
    private gul.dev.demo.service.MessageService messageService;

    @GetMapping("/{id}/can-message")
    @Operation(summary = "Check if current user can message this professional")
    public ResponseEntity<Map<String, Object>> canMessage(@PathVariable Long id, Authentication auth) {
        if (auth == null) {
            return ResponseEntity.ok(Map.of("canMessage", false, "reason", "NOT_LOGGED_IN"));
        }
        Professional pro = professionalService.findById(id);
        boolean canMessage = messageService.canUserMessage(auth.getName(), pro.getUserId());
        return ResponseEntity.ok(Map.of("canMessage", canMessage));
    }

    @PutMapping("/me/messaging-settings")
    @Operation(summary = "Update professional's messaging privacy settings")
    public ResponseEntity<Void> updateMessagingSettings(@RequestBody Map<String, Boolean> body, Authentication auth) {
        if (auth == null)
            return ResponseEntity.status(401).build();
        messageService.updateProfessionalMessagingSettings(auth.getName(), body.get("allowAllPatientMessages"));
        return ResponseEntity.ok().build();
    }
}
