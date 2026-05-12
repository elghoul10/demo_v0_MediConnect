package gul.dev.demo.service;

import gul.dev.demo.dto.CreateUserRequest;
import gul.dev.demo.dto.UserDTO;
import jakarta.ws.rs.core.Response;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class KeycloakAdminService {

    private final Keycloak keycloak;
    private final gul.dev.demo.repository.ProfessionalRepository professionalRepository;
    private final gul.dev.demo.repository.PatientRepository patientRepository;

    @Value("${keycloak.admin.realm}")
    private String realm;

    public KeycloakAdminService(Keycloak keycloak,
            gul.dev.demo.repository.ProfessionalRepository professionalRepository,
            gul.dev.demo.repository.PatientRepository patientRepository) {
        this.keycloak = keycloak;
        this.professionalRepository = professionalRepository;
        this.patientRepository = patientRepository;
    }

    private RealmResource getRealmResource() {
        return keycloak.realm(realm);
    }

    private UsersResource getUsersResource() {
        return getRealmResource().users();
    }

    /**
     * Get all users
     */
    public List<UserDTO> getAllUsers() {
        List<UserRepresentation> users = getUsersResource().list();
        return users.stream()
                .map(this::convertToUserDTO)
                .collect(Collectors.toList());
    }

    /**
     * Get user by ID
     */
    public UserDTO getUserById(String userId) {
        UserRepresentation user = getUsersResource().get(userId).toRepresentation();
        return convertToUserDTO(user);
    }

    /**
     * Create a new user
     */
    public String createUser(CreateUserRequest request) {
        // Check if user already exists
        List<UserRepresentation> existingUsers = getUsersResource().search(request.getUsername(), true);
        if (!existingUsers.isEmpty()) {
            return existingUsers.get(0).getId();
        }

        UserRepresentation user = new UserRepresentation();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEnabled(request.isEnabled());
        user.setEmailVerified(request.isEmailVerified());

        // Add custom attributes
        if (request.getAge() != null) {
            user.singleAttribute("age", String.valueOf(request.getAge()));
        }
        if (request.getSexe() != null) {
            user.singleAttribute("sexe", request.getSexe());
        }
        if (request.getPhone() != null) {
            user.singleAttribute("phone", request.getPhone());
        }

        // Create user
        try (Response response = getUsersResource().create(user)) {
            if (response.getStatus() == 409) {
                // Conflict - User already exists (secondary check)
                existingUsers = getUsersResource().search(request.getUsername(), true);
                if (!existingUsers.isEmpty()) {
                    return existingUsers.get(0).getId();
                }
            }

            if (response.getStatus() != 201) {
                String errorDetails = response.readEntity(String.class);
                throw new RuntimeException("Failed to create Keycloak user. Status: " + response.getStatus()
                        + ", Details: " + errorDetails);
            }

            // Extract user ID from location header
            String locationHeader = response.getHeaderString("Location");
            String userId = locationHeader.substring(locationHeader.lastIndexOf('/') + 1);

            // Set password
            CredentialRepresentation credential = new CredentialRepresentation();
            credential.setType(CredentialRepresentation.PASSWORD);
            credential.setValue(request.getPassword());
            credential.setTemporary(false);

            getUsersResource().get(userId).resetPassword(credential);

            // Assign roles if provided
            if (request.getRoles() != null && !request.getRoles().isEmpty()) {
                updateUserRoles(userId, request.getRoles());
            }

            return userId;
        } catch (Exception e) {
            if (e instanceof RuntimeException)
                throw (RuntimeException) e;
            throw new RuntimeException("Error communicating with Keycloak: " + e.getMessage(), e);
        }
    }

    /**
     * Update user roles
     */
    public void updateUserRoles(String userId, List<String> roleNames) {
        UserResource userResource = getUsersResource().get(userId);

        // Get current realm roles
        List<RoleRepresentation> currentRoles = userResource.roles().realmLevel().listAll();

        // Remove all current roles
        if (!currentRoles.isEmpty()) {
            userResource.roles().realmLevel().remove(currentRoles);
        }

        // Add new roles
        List<RoleRepresentation> rolesToAdd = new ArrayList<>();
        for (String roleName : roleNames) {
            RoleRepresentation role = getRealmResource().roles().get(roleName).toRepresentation();
            rolesToAdd.add(role);
        }

        if (!rolesToAdd.isEmpty()) {
            userResource.roles().realmLevel().add(rolesToAdd);
        }
    }

    /**
     * Block or unblock user
     */
    public void setUserEnabled(String userId, boolean enabled) {
        UserResource userResource = getUsersResource().get(userId);
        UserRepresentation user = userResource.toRepresentation();
        user.setEnabled(enabled);
        userResource.update(user);
    }

    /**
     * Update user basic information
     */
    public void updateUser(String userId, UserDTO userDTO) {
        UserResource userResource = getUsersResource().get(userId);
        UserRepresentation user = userResource.toRepresentation();
        user.setFirstName(userDTO.getFirstName());
        user.setLastName(userDTO.getLastName());
        user.setEmail(userDTO.getEmail());
        userResource.update(user);
    }

    /**
     * Get all available realm roles
     */
    public List<String> getAvailableRoles() {
        return getRealmResource().roles().list().stream()
                .map(RoleRepresentation::getName)
                .collect(Collectors.toList());
    }

    /**
     * Add a role to a user
     */
    public void addRoleToUser(String userId, String roleName) {
        UserResource userResource = getUsersResource().get(userId);
        RoleRepresentation role = getRealmResource().roles().get(roleName).toRepresentation();
        userResource.roles().realmLevel().add(Collections.singletonList(role));
    }

    /**
     * Remove a role from a user
     */
    public void removeRoleFromUser(String userId, String roleName) {
        UserResource userResource = getUsersResource().get(userId);
        RoleRepresentation role = getRealmResource().roles().get(roleName).toRepresentation();
        userResource.roles().realmLevel().remove(Collections.singletonList(role));
    }

    /**
     * Delete user
     */
    public void deleteUser(String userId) {
        getUsersResource().get(userId).remove();
    }

    /**
     * Get user roles
     */
    public List<String> getUserRoles(String userId) {
        UserResource userResource = getUsersResource().get(userId);
        List<RoleRepresentation> roles = userResource.roles().realmLevel().listAll();
        return roles.stream()
                .map(RoleRepresentation::getName)
                .collect(Collectors.toList());
    }

    /**
     * Convert UserRepresentation to UserDTO
     */
    private UserDTO convertToUserDTO(UserRepresentation user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setEnabled(user.isEnabled());
        dto.setEmailVerified(user.isEmailVerified());
        dto.setCreatedTimestamp(user.getCreatedTimestamp());

        // Get phone from attributes
        if (user.getAttributes() != null && user.getAttributes().containsKey("phone")) {
            List<String> phones = user.getAttributes().get("phone");
            if (phones != null && !phones.isEmpty()) {
                dto.setPhone(phones.get(0));
            }
        }

        // Get user roles
        List<String> roles = Collections.emptyList();
        try {
            roles = getUserRoles(user.getId());
            dto.setRoles(roles);
        } catch (Exception e) {
            dto.setRoles(Collections.emptyList());
        }

        // Set Photo URL based on roles
        if (roles.contains("ROLE_PROFESSIONAL") || roles.contains("professional")) {
            professionalRepository.findByUserId(user.getId()).ifPresent(pro -> {
                if (pro.getPhoto() != null) {
                    dto.setPhotoUrl("/api/public/professionals/" + pro.getId() + "/photo");
                }
            });
        } else if (roles.contains("ROLE_PATIENT") || roles.contains("patient")) {
            patientRepository.findByPatientId(user.getId()).ifPresent(patient -> {
                if (patient.getPhoto() != null) {
                    dto.setPhotoUrl("/api/admin/users/patients/" + patient.getPatientId() + "/photo");
                }
            });
        }

        return dto;
    }
}
