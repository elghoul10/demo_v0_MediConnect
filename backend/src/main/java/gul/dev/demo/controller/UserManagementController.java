package gul.dev.demo.controller;

import gul.dev.demo.dto.CreateUserRequest;
import gul.dev.demo.dto.UpdateUserRolesRequest;
import gul.dev.demo.dto.UserDTO;
import gul.dev.demo.service.KeycloakAdminService;
import jakarta.validation.Valid;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@Tag(name = "User Management", description = "Admin endpoints for managing users (ROLE_ADMIN required)")
@SecurityRequirement(name = "bearerAuth")
public class UserManagementController {

        private final KeycloakAdminService keycloakAdminService;
        private final gul.dev.demo.repository.ProfessionalRequestRepository professionalRequestRepository;
        private final gul.dev.demo.repository.ProfessionalRepository professionalRepository;
        private final gul.dev.demo.repository.CategoryRepository categoryRepository;
        private final gul.dev.demo.service.ExternalNotificationService externalNotificationService;
        private final gul.dev.demo.repository.PatientRepository patientRepository;

        public UserManagementController(
                        KeycloakAdminService keycloakAdminService,
                        gul.dev.demo.repository.ProfessionalRequestRepository professionalRequestRepository,
                        gul.dev.demo.repository.ProfessionalRepository professionalRepository,
                        gul.dev.demo.repository.CategoryRepository categoryRepository,
                        gul.dev.demo.service.ExternalNotificationService externalNotificationService,
                        gul.dev.demo.repository.PatientRepository patientRepository) {
                this.keycloakAdminService = keycloakAdminService;
                this.professionalRequestRepository = professionalRequestRepository;
                this.professionalRepository = professionalRepository;
                this.categoryRepository = categoryRepository;
                this.externalNotificationService = externalNotificationService;
                this.patientRepository = patientRepository;
        }

        @GetMapping("/signup-requests")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get all pending professional signup requests")
        public ResponseEntity<List<gul.dev.demo.entity.ProfessionalRequest>> getPendingRequests() {
                List<gul.dev.demo.entity.ProfessionalRequest> requests = professionalRequestRepository
                                .findByStatus(gul.dev.demo.entity.ProfessionalRequest.RequestStatus.PENDING);

                requests.forEach(req -> {
                        if (req.getPhoto() != null) {
                                req.setPhotoUrl("/api/admin/users/signup-requests/" + req.getId() + "/photo");
                        }
                });

                return ResponseEntity.ok(requests);
        }

        @PostMapping("/signup-requests/{id}/approve")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Approve a professional signup request")
        public ResponseEntity<Map<String, String>> approveRequest(@PathVariable Long id) {
                gul.dev.demo.entity.ProfessionalRequest request = professionalRequestRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("Request not found"));

                if (request.getStatus() != gul.dev.demo.entity.ProfessionalRequest.RequestStatus.PENDING) {
                        Map<String, String> response = new HashMap<>();
                        response.put("message", "Request is already " + request.getStatus());
                        return ResponseEntity.badRequest().body(response);
                }

                // 1. Create or Get Keycloak User
                String tempPassword = request.getPassword();
                if (tempPassword == null || tempPassword.isEmpty()) {
                        // Generate a simple temporary password
                        tempPassword = java.util.UUID.randomUUID().toString().substring(0, 8);
                }

                CreateUserRequest keycloakRequest = new CreateUserRequest();
                keycloakRequest.setUsername(request.getUsername());
                keycloakRequest.setEmail(request.getEmail());
                keycloakRequest.setFirstName(request.getFirstName());
                keycloakRequest.setLastName(request.getLastName());
                keycloakRequest.setPassword(tempPassword);
                keycloakRequest.setEnabled(true);
                keycloakRequest.setEmailVerified(true);

                String userId = keycloakAdminService.createUser(keycloakRequest);

                // IMPORTANTE: Supprimer tout profil patient existant pour cet ID Keycloak
                // pour éviter qu'il ne soit identifié à tort comme patient
                patientRepository.findByPatientId(userId).ifPresent(patient -> {
                        System.out.println("Nettoyage : Suppression du profil patient existant pour " + userId);
                        patientRepository.delete(patient);
                });

                // 2. Assign ROLE_PROFESSIONAL (Assumes role exists in realm)
                try {
                        keycloakAdminService.updateUserRoles(userId, List.of("ROLE_PROFESSIONAL"));
                } catch (Exception e) {
                        // Log and continue, as the user is at least created
                        System.err.println("Warning: Could not assign ROLE_PROFESSIONAL to user " + userId + ": "
                                        + e.getMessage());
                }

                // 3. Create or Link Professional Entity
                gul.dev.demo.entity.Professional professional = professionalRepository.findByUserId(userId)
                                .orElse(null);

                if (professional == null) {
                        gul.dev.demo.entity.Category category = categoryRepository.findById(request.getSpecialtyId())
                                        .orElse(null);

                        professional = gul.dev.demo.entity.Professional.builder()
                                        .name(request.getFirstName() + " " + request.getLastName())
                                        .userId(userId)
                                        .category(category)
                                        .experience(request.getExperience())
                                        .photo(request.getPhoto())
                                        .active(true)
                                        .build();

                        professionalRepository.save(professional);
                }

                // 4. Update Request Status
                request.setStatus(gul.dev.demo.entity.ProfessionalRequest.RequestStatus.APPROVED);
                professionalRequestRepository.save(request);

                // 5. Send Notification
                try {
                        externalNotificationService.sendApprovalNotification(
                                        request.getFirstName(),
                                        request.getEmail(),
                                        request.getPhone(),
                                        tempPassword);
                } catch (Exception e) {
                        System.err.println("Warning: Could not send notifications: " + e.getMessage());
                }

                Map<String, String> response = new HashMap<>();
                response.put("message", "Request approved successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @PostMapping("/signup-requests/{id}/reject")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Reject a professional signup request")
        public ResponseEntity<Map<String, String>> rejectRequest(@PathVariable Long id) {
                gul.dev.demo.entity.ProfessionalRequest request = professionalRequestRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("Request not found"));

                request.setStatus(gul.dev.demo.entity.ProfessionalRequest.RequestStatus.REJECTED);
                professionalRequestRepository.save(request);

                Map<String, String> response = new HashMap<>();
                response.put("message", "Request rejected successfully");

                return ResponseEntity.ok(response);
        }

        @GetMapping
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get all users", description = "Retrieve a paginated list of all users (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Successfully retrieved users", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UserDTO.class))),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required")
        })
        public ResponseEntity<Map<String, Object>> getAllUsers(
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "20") int size,
                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) Boolean enabled) {

                List<UserDTO> allUsers = keycloakAdminService.getAllUsers();

                // Apply search and status filters
                List<UserDTO> filteredUsers = allUsers.stream()
                                .filter(user -> search == null || search.isEmpty() ||
                                                user.getUsername().toLowerCase().contains(search.toLowerCase()) ||
                                                (user.getEmail() != null &&
                                                                user.getEmail().toLowerCase()
                                                                                .contains(search.toLowerCase()))
                                                ||
                                                user.getFirstName().toLowerCase().contains(search.toLowerCase()) ||
                                                user.getLastName().toLowerCase().contains(search.toLowerCase()))
                                .filter(user -> enabled == null || user.isEnabled() == enabled)
                                .toList();

                int start = page * size;
                int end = Math.min(start + size, filteredUsers.size());
                List<UserDTO> pageUsers = start < filteredUsers.size() ? filteredUsers.subList(start, end) : List.of();

                long activeCount = allUsers.stream().filter(UserDTO::isEnabled).count();
                long blockedCount = allUsers.size() - activeCount;

                Map<String, Object> response = new HashMap<>();
                response.put("users", pageUsers);
                response.put("currentPage", page);
                response.put("pageSize", size);
                response.put("totalItems", filteredUsers.size());
                response.put("totalPages", (int) Math.ceil((double) filteredUsers.size() / size));
                response.put("activeCount", activeCount);
                response.put("blockedCount", blockedCount);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/{userId}")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get user by ID", description = "Retrieve a specific user by their ID (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Successfully retrieved user", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UserDTO.class))),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<UserDTO> getUserById(@PathVariable String userId) {
                UserDTO user = keycloakAdminService.getUserById(userId);
                return ResponseEntity.ok(user);
        }

        @PostMapping
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Create new user", description = "Create a new user in Keycloak (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "201", description = "User created successfully"),
                        @ApiResponse(responseCode = "400", description = "Invalid request data"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "409", description = "User already exists")
        })
        public ResponseEntity<Map<String, String>> createUser(@Valid @RequestBody CreateUserRequest request) {
                String userId = keycloakAdminService.createUser(request);

                // Handle photo if provided
                if (request.getPhoto() != null && !request.getPhoto().isEmpty()) {
                        try {
                                String base64Image = request.getPhoto();
                                if (base64Image.contains(",")) {
                                        base64Image = base64Image.split(",")[1];
                                }
                                byte[] imageBytes = java.util.Base64.getDecoder().decode(base64Image);

                                // Determine which entity to create based on roles
                                if (request.getRoles() != null && request.getRoles().contains("ROLE_PROFESSIONAL")) {
                                        gul.dev.demo.entity.Professional pro = gul.dev.demo.entity.Professional
                                                        .builder()
                                                        .userId(userId)
                                                        .name(request.getFirstName() + " " + request.getLastName())
                                                        .photo(imageBytes)
                                                        .active(true)
                                                        .build();
                                        professionalRepository.save(pro);
                                } else {
                                        // Default to Patient for ROLE_USER or other
                                        gul.dev.demo.entity.Patient patient = gul.dev.demo.entity.Patient.builder()
                                                        .patientId(userId)
                                                        .firstName(request.getFirstName())
                                                        .lastName(request.getLastName())
                                                        .photo(imageBytes)
                                                        .build();
                                        patientRepository.save(patient);
                                }
                        } catch (Exception e) {
                                System.err.println("Warning: Could not save profile photo: " + e.getMessage());
                        }
                }

                Map<String, String> response = new HashMap<>();
                response.put("message", "User created successfully");
                response.put("userId", userId);

                return ResponseEntity.status(HttpStatus.CREATED).body(response);
        }

        @PutMapping("/{userId}")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Update user information", description = "Update first name, last name, and email of a user (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User updated successfully"),
                        @ApiResponse(responseCode = "400", description = "Invalid request data"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<Map<String, String>> updateUser(
                        @PathVariable String userId,
                        @Valid @RequestBody UserDTO userDTO) {

                keycloakAdminService.updateUser(userId, userDTO);

                Map<String, String> response = new HashMap<>();
                response.put("message", "User updated successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @PutMapping("/{userId}/roles")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Update user roles (Replace all)", description = "Replace all roles assigned to a user with a new list (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Roles updated successfully"),
                        @ApiResponse(responseCode = "400", description = "Invalid request data"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<Map<String, String>> updateUserRoles(
                        @PathVariable String userId,
                        @Valid @RequestBody UpdateUserRolesRequest request) {

                keycloakAdminService.updateUserRoles(userId, request.getRoles());

                Map<String, String> response = new HashMap<>();
                response.put("message", "User roles updated successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @PutMapping("/{userId}/block")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Block/Unblock user", description = "Enable or disable a user account (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User status updated successfully"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<Map<String, String>> blockUser(
                        @PathVariable String userId,
                        @RequestParam boolean enabled) {

                keycloakAdminService.setUserEnabled(userId, enabled);

                Map<String, String> response = new HashMap<>();
                response.put("message", enabled ? "User enabled successfully" : "User blocked successfully");
                response.put("userId", userId);
                response.put("enabled", String.valueOf(enabled));

                return ResponseEntity.ok(response);
        }

        @DeleteMapping("/{userId}")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Delete user", description = "Permanently delete a user (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User deleted successfully"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<Map<String, String>> deleteUser(@PathVariable String userId) {
                keycloakAdminService.deleteUser(userId);

                Map<String, String> response = new HashMap<>();
                response.put("message", "User deleted successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/{userId}/roles")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get user roles", description = "Retrieve all roles assigned to a user (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Successfully retrieved user roles"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User not found")
        })
        public ResponseEntity<Map<String, Object>> getUserRoles(@PathVariable String userId) {
                List<String> roles = keycloakAdminService.getUserRoles(userId);

                Map<String, Object> response = new HashMap<>();
                response.put("userId", userId);
                response.put("roles", roles);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/roles")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get all realm roles", description = "Retrieve all available roles in the realm (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Successfully retrieved realm roles"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required")
        })
        public ResponseEntity<List<String>> getAllRealmRoles() {
                return ResponseEntity.ok(keycloakAdminService.getAvailableRoles());
        }

        @PostMapping("/{userId}/roles/{roleName}")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Add role to user", description = "Assign a specific role to a user (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Role added successfully"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User or role not found")
        })
        public ResponseEntity<Map<String, String>> addRoleToUser(
                        @PathVariable String userId,
                        @PathVariable String roleName) {

                keycloakAdminService.addRoleToUser(userId, roleName);

                Map<String, String> response = new HashMap<>();
                response.put("message", "Role " + roleName + " added successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @DeleteMapping("/{userId}/roles/{roleName}")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Remove role from user", description = "Remove a specific role from a user (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Role removed successfully"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required"),
                        @ApiResponse(responseCode = "404", description = "User or role not found")
        })
        public ResponseEntity<Map<String, String>> removeRoleFromUser(
                        @PathVariable String userId,
                        @PathVariable String roleName) {

                keycloakAdminService.removeRoleFromUser(userId, roleName);

                Map<String, String> response = new HashMap<>();
                response.put("message", "Role " + roleName + " removed successfully");
                response.put("userId", userId);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/search")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Search users", description = "Search users by username, email, or enabled status (ADMIN only)")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Successfully retrieved users"),
                        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing token"),
                        @ApiResponse(responseCode = "403", description = "Forbidden - ADMIN role required")
        })
        public ResponseEntity<List<UserDTO>> searchUsers(
                        @RequestParam(required = false) String username,
                        @RequestParam(required = false) String email,
                        @RequestParam(required = false) Boolean enabled) {

                List<UserDTO> allUsers = keycloakAdminService.getAllUsers();

                List<UserDTO> filteredUsers = allUsers.stream()
                                .filter(user -> username == null
                                                || user.getUsername().toLowerCase().contains(username.toLowerCase()))
                                .filter(user -> email == null
                                                || (user.getEmail() != null && user.getEmail().toLowerCase()
                                                                .contains(email.toLowerCase())))
                                .filter(user -> enabled == null || user.isEnabled() == enabled)
                                .toList();

                return ResponseEntity.ok(filteredUsers);
        }

        @GetMapping("/signup-requests/{id}/photo")
        @PreAuthorize("hasAuthority('ROLE_ADMIN')")
        @Operation(summary = "Get professional signup request photo")
        public ResponseEntity<byte[]> getRequestPhoto(@PathVariable Long id) {
                java.util.Optional<gul.dev.demo.entity.ProfessionalRequest> reqOpt = professionalRequestRepository
                                .findById(id);
                if (reqOpt.isPresent() && reqOpt.get().getPhoto() != null) {
                        return ResponseEntity.ok()
                                        .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                                        .body(reqOpt.get().getPhoto());
                }
                return ResponseEntity.notFound().build();
        }

        @GetMapping("/patients/{patientId}/photo")
        @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_PROFESSIONAL')")
        @Operation(summary = "Get patient profile photo by Keycloak ID")
        public ResponseEntity<byte[]> getPatientPhoto(@PathVariable String patientId) {
                java.util.Optional<gul.dev.demo.entity.Patient> patientOpt = patientRepository
                                .findByPatientId(patientId);
                if (patientOpt.isPresent() && patientOpt.get().getPhoto() != null) {
                        return ResponseEntity.ok()
                                        .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                                        .body(patientOpt.get().getPhoto());
                }
                return ResponseEntity.notFound().build();
        }
}
