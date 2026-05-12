package gul.dev.demo.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "professionals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Professional {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String title;
    private String specialty;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "subcategory_id")
    private Category subCategory;

    private Double rating;
    private Integer avis;
    private Integer experience;
    private Double price;
    private String city;
    private boolean online;
    private String initials;
    private String color;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    // New profile fields
    @Column(unique = true)
    private String userId; // Keycloak User ID

    @Column(columnDefinition = "TEXT")
    private String about;

    @Column(columnDefinition = "TEXT")
    private String services;

    @Column(columnDefinition = "TEXT")
    private String education;

    @Column(columnDefinition = "TEXT")
    private String location;

    @Column(columnDefinition = "TEXT")
    private String workingHours;

    private String priceInfo; // e.g., "80 DT"
    private Integer averageDuration; // in minutes
    private String availability; // e.g., "Lun - Sam"

    @Column(columnDefinition = "TEXT")
    private String mapUrl; // Google Maps Iframe URL (Legacy)

    private Double latitude;
    private Double longitude;

    @Builder.Default
    private Integer emergencySlotsPerDay = 2; // Default 2 slots reserved for emergencies

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "photo", columnDefinition = "LONGBLOB")
    private byte[] photo;
}
