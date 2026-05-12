package gul.dev.demo.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class RegisterProfessionalRequest {
    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "First name is required")
    private String firstName;

    @NotBlank(message = "Last name is required")
    private String lastName;

    private String password;

    private String phone;

    @NotNull(message = "Specialty is required")
    private Long specialtyId;

    private Integer experience;

    private Integer age;
    private String sexe;
    private String photo; // Base64 coming from frontend
    private String address;
}
